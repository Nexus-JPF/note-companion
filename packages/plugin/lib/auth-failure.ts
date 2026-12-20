/**
 * What the sign-in / sign-up form should offer after the server refuses.
 * The server sends a `code` with each failure (see packages/web/lib/sign-in-errors.ts);
 * servers older than that send none, and the form then only shows `error`.
 */
export type AuthNextStep = "switch_to_signup" | "switch_to_signin" | "paste_license_key";

export function nextStepForAuthFailure(code: unknown): AuthNextStep | null {
  switch (code) {
    case "no_account":
      return "switch_to_signup";
    case "account_exists":
      return "switch_to_signin";
    case "social_account":
      // Social-login accounts have no password: the license key is the way in
      return "paste_license_key";
    default:
      return null;
  }
}
