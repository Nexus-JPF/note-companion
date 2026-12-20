const DASHBOARD_URL = "https://app.notecompanion.ai/dashboard";

// Plugin sign-in and sign-up failures, with one message each. These used to
// share one generic message, but /api/sign-up has always said whether an email
// has an account, so the generic text hid nothing from an attacker and left
// real users guessing: in PostHog, every failed plugin sign-in was a missing
// account or a social-login account, and users retried the same email until
// the rate limit stopped them. The rate limits in the routes still cap guessing.
//
// The plugin reads `code` to offer the next step (switch to Sign up or Sign in,
// paste a license key). Older plugins only show `error`, so each message must
// make sense on its own.
export type SignInFailureCode = "no_account" | "social_account" | "wrong_password";
export type SignUpFailureCode = "account_exists" | "social_account";

export const SIGN_IN_ERRORS: Record<SignInFailureCode, string> = {
  no_account:
    "No Note Companion account uses this email. Check the spelling, or choose Sign up to create a free account.",
  social_account: `This account signs in with Google or another social login, so it has no password. Sign in at ${DASHBOARD_URL}, copy your license key, and paste it into the plugin.`,
  wrong_password: `Wrong password. Forgot it? Reset it from the sign-in page at ${DASHBOARD_URL}.`,
};

export const SIGN_UP_ERRORS: Record<SignUpFailureCode, string> = {
  account_exists:
    "An account with this email already exists. Choose Sign in instead.",
  social_account: SIGN_IN_ERRORS.social_account,
};
