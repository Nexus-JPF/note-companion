/**
 * "Use a different account" on /connect-plugin: sign out, then come back to the
 * same plugin request signed in as someone else. The marker travels inside
 * /sign-in's redirect_url, so the form knows to ask Google which account to use;
 * otherwise Google silently picks the one just signed out of.
 */
const SWITCH_PARAM = 'switch';

export function switchAccountPath(challenge: string, state: string): string {
  return `/connect-plugin?${new URLSearchParams({ challenge, state, [SWITCH_PARAM]: '1' })}`;
}

/** Whether a /sign-in redirect_url came from switchAccountPath. */
export function isSwitchingAccount(redirectUrl: string | null | undefined): boolean {
  if (!redirectUrl) return false;
  try {
    // Clerk may rewrite the relative path we set into an absolute URL
    const url = new URL(redirectUrl, 'https://relative.invalid');
    return url.pathname === '/connect-plugin' && url.searchParams.has(SWITCH_PARAM);
  } catch {
    return false;
  }
}
