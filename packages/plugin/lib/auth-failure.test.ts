import { shouldOfferSignInWaysOut } from "./auth-failure";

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
