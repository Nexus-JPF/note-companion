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
