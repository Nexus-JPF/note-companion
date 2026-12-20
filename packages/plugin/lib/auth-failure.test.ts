import { nextStepForAuthFailure } from "./auth-failure";

describe("nextStepForAuthFailure", () => {
  it("sends an unknown email to Sign up", () => {
    expect(nextStepForAuthFailure("no_account")).toBe("switch_to_signup");
  });

  it("sends an existing email to Sign in", () => {
    expect(nextStepForAuthFailure("account_exists")).toBe("switch_to_signin");
  });

  it("asks a social-login account for its license key", () => {
    expect(nextStepForAuthFailure("social_account")).toBe("paste_license_key");
  });

  it("offers nothing for a wrong password or an older server without a code", () => {
    expect(nextStepForAuthFailure("wrong_password")).toBeNull();
    expect(nextStepForAuthFailure(undefined)).toBeNull();
  });
});
