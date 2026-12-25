/**
 * Whether the sign-in form should offer both ways out (create an account,
 * paste a license key) after the server refuses.
 *
 * The server answers every credential failure (unknown email, wrong password,
 * social-login account with no password) with the same 400 so it does not
 * reveal which one it was. Missing accounts and social-login accounts are what
 * users actually hit, so both ways out are always offered together. Rate
 * limits (429) and server errors (5xx) get neither: retrying later is the fix.
 */
export function shouldOfferSignInWaysOut(isSignup: boolean, status: number): boolean {
  return !isSignup && status === 400;
}

/**
 * The error to show on the form. The server's text for a refused sign-in also
 * explains both ways out, for older plugins that have no other hint. This form
 * shows them as links, so it only needs the short version.
 */
export function authErrorText(
  isSignup: boolean,
  status: number,
  serverError: string | undefined
): string {
  if (shouldOfferSignInWaysOut(isSignup, status)) {
    return "That email and password didn't work.";
  }
  return serverError || "Something went wrong. Please try again.";
}
