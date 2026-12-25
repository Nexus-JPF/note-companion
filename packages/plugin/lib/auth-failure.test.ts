import { authErrorText, shouldOfferSignInWaysOut } from "./auth-failure";

describe("shouldOfferSignInWaysOut", () => {
  it("offers Sign up and the license key after a refused sign-in", () => {
    expect(shouldOfferSignInWaysOut(false, 400)).toBe(true);
  });

  it("offers nothing when the fix is to retry later", () => {
    expect(shouldOfferSignInWaysOut(false, 429)).toBe(false);
    expect(shouldOfferSignInWaysOut(false, 500)).toBe(false);
  });

  it("offers nothing on the sign-up form", () => {
    expect(shouldOfferSignInWaysOut(true, 400)).toBe(false);
  });
});

describe("authErrorText", () => {
  it("is short after a refused sign-in, where the form shows the ways out", () => {
    expect(authErrorText(false, 400, "long server text")).toBe(
      "That email and password didn't work."
    );
  });

  it("keeps the server's text for everything else", () => {
    expect(authErrorText(false, 429, "Too many sign-in attempts")).toBe(
      "Too many sign-in attempts"
    );
    expect(authErrorText(true, 400, "A user with this email already exists")).toBe(
      "A user with this email already exists"
    );
  });

  it("never shows an empty error", () => {
    expect(authErrorText(true, 500, undefined)).toBe(
      "Something went wrong. Please try again."
    );
  });
});
