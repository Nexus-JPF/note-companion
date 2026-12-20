const DASHBOARD_URL = "https://app.notecompanion.ai/dashboard";

// The one message for every plugin sign-in failure caused by the credentials:
// unknown email, wrong password, or a social-login account with no password.
// It is the same in all three cases on purpose, so it does not reveal whether
// an account exists or how it signs in (OWASP: generic authentication errors).
//
// In PostHog, every failed plugin sign-in was a missing account or a
// social-login account, so the message names both ways out instead of only
// "check your password". Older plugins show it as-is; newer ones also show a
// Sign up button and a license key field after any failure.
export const SIGN_IN_FAILED_ERROR = `We couldn't sign you in with that email and password. New to Note Companion? Choose Sign up to create a free account. Signed up with Google or another social login? Your account has no password: sign in at ${DASHBOARD_URL}, copy your license key, and paste it into the plugin.`;
