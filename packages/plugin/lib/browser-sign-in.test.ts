const mockRequestUrl = jest.fn();
jest.mock("obsidian", () => ({ requestUrl: mockRequestUrl }), { virtual: true });

import { createHash } from "crypto";
import {
  BrowserSignIn,
  PENDING_TTL_MS,
  challengeForVerifier,
  exchangeCode,
} from "./browser-sign-in";

describe("BrowserSignIn", () => {
  it("opens the connect page with the challenge and state, never the verifier", async () => {
    const flow = new BrowserSignIn();
    const url = new URL(await flow.start("https://app.notecompanion.ai/"));
    expect(url.origin + url.pathname).toBe("https://app.notecompanion.ai/connect-plugin");

    const state = url.searchParams.get("state")!;
    const verifier = flow.verifierFor(state)!;
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(url.searchParams.get("challenge")).toBe(await challengeForVerifier(verifier));
    expect(url.toString()).not.toContain(verifier);
  });

  it("hashes the verifier the way the server does", async () => {
    const verifier = "abc_DEF-123";
    expect(await challengeForVerifier(verifier)).toBe(
      createHash("sha256").update(verifier).digest("base64url")
    );
  });

  it("refuses a callback whose state does not match (injected by another site)", async () => {
    const flow = new BrowserSignIn();
    await flow.start("https://app.notecompanion.ai");
    expect(flow.verifierFor("someone-elses-state")).toBeNull();
  });

  it("accepts a pasted code without a state while an attempt is waiting", async () => {
    const flow = new BrowserSignIn();
    expect(flow.verifierFor(null)).toBeNull();
    await flow.start("https://app.notecompanion.ai");
    expect(flow.verifierFor(null)).not.toBeNull();
  });

  it("forgets the attempt once finished or expired", async () => {
    let now = 0;
    const flow = new BrowserSignIn(() => now);
    const state = new URL(await flow.start("https://x.test")).searchParams.get("state")!;
    flow.finish();
    expect(flow.verifierFor(state)).toBeNull();

    const state2 = new URL(await flow.start("https://x.test")).searchParams.get("state")!;
    now = PENDING_TTL_MS + 1;
    expect(flow.isWaiting()).toBe(false);
    expect(flow.verifierFor(state2)).toBeNull();
  });
});

describe("exchangeCode", () => {
  const reply = (status: number, body: unknown) => async () => ({
    status,
    json: async () => body,
  });

  it("posts the code and verifier and returns the license key", async () => {
    const post = jest.fn(reply(200, { success: true, licenseKey: "lic_1" }));
    await expect(exchangeCode("https://x.test/", " code \n", "ver", post)).resolves.toEqual({
      ok: true,
      licenseKey: "lic_1",
    });
    expect(post).toHaveBeenCalledWith("https://x.test/api/plugin-connect/token", {
      code: "code",
      verifier: "ver",
    });
  });

  it("returns the server's error, or the status when there is none", async () => {
    await expect(
      exchangeCode("https://x.test", "c", "v", reply(400, { success: false, error: "expired" }))
    ).resolves.toEqual({ ok: false, error: "expired" });
    await expect(exchangeCode("https://x.test", "c", "v", reply(502, null))).resolves.toEqual({
      ok: false,
      error: "Sign-in failed (HTTP 502)",
    });
  });

  it("reads the server's message from a refused code instead of throwing", async () => {
    // Like Obsidian: a 4xx throws unless the caller passes throw: false
    mockRequestUrl.mockImplementation(async (request: { throw?: boolean }) => {
      if (request.throw !== false) throw new Error("Request failed, status 400");
      const json = { success: false, error: "This code has expired" };
      return { status: 400, json, text: JSON.stringify(json), headers: {} };
    });
    await expect(exchangeCode("https://x.test", "c", "v")).resolves.toEqual({
      ok: false,
      error: "This code has expired",
    });
  });
});
