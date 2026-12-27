jest.mock("obsidian", () => ({ requestUrl: jest.fn() }), { virtual: true });

import {
  PLUGIN_VERSION_HEADER,
  REQUEST_SOURCE_HEADER,
  runAsInboxRequests,
  setServerRequestContext,
  withPluginVersionHeader,
} from "./obsidian-fetch";

describe("withPluginVersionHeader", () => {
  beforeEach(() => {
    setServerRequestContext(() => "https://app.notecompanion.ai/", "3.6.55");
  });

  it("tags requests to the Note Companion server with the plugin version", () => {
    expect(
      withPluginVersionHeader("https://app.notecompanion.ai/api/vision", {
        Authorization: "Bearer k",
      })
    ).toEqual({ Authorization: "Bearer k", [PLUGIN_VERSION_HEADER]: "3.6.55" });
  });

  it("leaves requests to other hosts unchanged", () => {
    const headers = { Accept: "application/json" };
    expect(
      withPluginVersionHeader("https://www.youtube.com/watch?v=x", headers)
    ).toBe(headers);
    // A host that merely starts with the server name is not the server
    expect(
      withPluginVersionHeader("https://app.notecompanion.ai.evil.example/api", headers)
    ).toBe(headers);
  });

  it("follows a self-hosting URL change without a reload", () => {
    let url = "https://app.notecompanion.ai";
    setServerRequestContext(() => url, "3.6.55");
    url = "http://localhost:3010";
    expect(
      withPluginVersionHeader("http://localhost:3010/api/folders/v2", {})
    ).toEqual({ [PLUGIN_VERSION_HEADER]: "3.6.55" });
  });
});

describe("inbox request marking", () => {
  beforeEach(() => {
    setServerRequestContext(() => "https://app.notecompanion.ai", "3.6.56");
  });

  it("marks server requests made while an inbox file is processed", async () => {
    let seen: Record<string, string> = {};
    await runAsInboxRequests(async () => {
      seen = withPluginVersionHeader("https://app.notecompanion.ai/api/format", {});
    });
    expect(seen[REQUEST_SOURCE_HEADER]).toBe("inbox");
  });

  it("stops marking once the inbox run ends, even when it fails", async () => {
    await expect(
      runAsInboxRequests(async () => {
        throw new Error("step failed");
      })
    ).rejects.toThrow("step failed");
    expect(
      withPluginVersionHeader("https://app.notecompanion.ai/api/chat", {})
    ).toEqual({ [PLUGIN_VERSION_HEADER]: "3.6.56" });
  });

  it("never marks requests to other hosts", async () => {
    await runAsInboxRequests(async () => {
      expect(withPluginVersionHeader("https://www.youtube.com/x", {})).toEqual({});
    });
  });
});
