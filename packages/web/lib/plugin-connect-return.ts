/**
 * Brings people back to /connect-plugin when Clerk loses the way.
 *
 * /sign-in keeps its redirect_url, but "Sign up" goes to Clerk's hosted page on
 * another domain, which can drop it and send the new account to the home page.
 * middleware.ts therefore remembers the plugin's request in a cookie before
 * sending someone to sign in, and picks it up if they land on the home page.
 *
 * Runs in middleware, so no Node crypto here. The values are not secret (they
 * are in the URL already) and the page validates them again.
 */

export const CONNECT_RETURN_COOKIE = 'nc_plugin_connect';
/** As long as the plugin itself waits (PENDING_TTL_MS in the plugin). */
export const CONNECT_RETURN_MAX_AGE_SECONDS = 15 * 60;

// base64url tokens, as the plugin generates them; neither can contain a dot
const COOKIE_PATTERN = /^([A-Za-z0-9_-]{43,128})\.([A-Za-z0-9_-]{16,128})$/;

/** The cookie value for a /connect-plugin request, or null if it is incomplete. */
export function connectReturnValue(params: URLSearchParams): string | null {
  const value = `${params.get('challenge') ?? ''}.${params.get('state') ?? ''}`;
  return COOKIE_PATTERN.test(value) ? value : null;
}

/** Where to send a home page visitor who came from the plugin, or null. */
export function connectReturnPath(
  pathname: string,
  cookieValue: string | undefined
): string | null {
  const match = pathname === '/' && cookieValue ? COOKIE_PATTERN.exec(cookieValue) : null;
  if (!match) return null;
  return `/connect-plugin?${new URLSearchParams({ challenge: match[1], state: match[2] })}`;
}
