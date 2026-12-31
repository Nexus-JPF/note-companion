/** @jest-environment node */
const mockRequestUrl = jest.fn();
jest.mock("obsidian", () => ({ requestUrl: mockRequestUrl }), { virtual: true });

import { answerRequestUrl } from "../__mocks__/request-url";
import { requestAuth } from "./auth-request";

const credentials = { email: "a@example.com", password: "pw" };

const serverAnswers = (status: number, body: unknown) =>
  answerRequestUrl(mockRequestUrl, status, body);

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

  it.each([
    [false, "https://s/api/sign-in"],
    [true, "https://s/api/sign-up"],
  ])("returns the license key from the right endpoint (signup: %s)", async (isSignup, url) => {
    serverAnswers(200, { success: true, licenseKey: "k" });
    const result = await requestAuth("https://s", isSignup, credentials);
    expect(result.data.licenseKey).toBe("k");
    expect(mockRequestUrl).toHaveBeenLastCalledWith(
      expect.objectContaining({ url, method: "POST" })
    );
  });
});
