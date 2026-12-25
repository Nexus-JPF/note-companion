/** @jest-environment node */
const mockRequestUrl = jest.fn();
jest.mock("obsidian", () => ({ requestUrl: mockRequestUrl }), { virtual: true });

import { requestAuth } from "./auth-request";

const credentials = { email: "a@example.com", password: "pw" };

// Like Obsidian: a 4xx or 5xx throws unless the caller passes throw: false
function serverAnswers(status: number, json: unknown) {
  mockRequestUrl.mockImplementation(async (request: { throw?: boolean }) => {
    if (status >= 400 && request.throw !== false) {
      throw Object.assign(new Error(`Request failed, status ${status}`), { status });
    }
    return { status, json, text: JSON.stringify(json), headers: {} };
  });
}

describe("requestAuth", () => {
  it.each([
    [false, 400, "We couldn't sign you in"],
    [false, 429, "Too many sign-in attempts"],
    [true, 400, "A user with this email already exists"],
  ])("returns the server's message (signup: %s, status %s)", async (isSignup, status, error) => {
    serverAnswers(status, { success: false, error });
    await expect(requestAuth("https://s", isSignup, credentials)).resolves.toEqual({
      status,
      data: { success: false, error },
    });
  });

  it("returns the license key and calls the right endpoint", async () => {
    serverAnswers(200, { success: true, licenseKey: "k" });
    const result = await requestAuth("https://s", false, credentials);
    expect(result.data.licenseKey).toBe("k");
    expect(mockRequestUrl).toHaveBeenLastCalledWith(
      expect.objectContaining({ url: "https://s/api/sign-in", method: "POST" })
    );
  });
});
