import type { NextRequest } from 'next/server';

/**
 * Where to send a signed-out visitor who opened a page that needs an account:
 * /sign-in, and back to the same URL afterwards. Null when the request should
 * pass through.
 *
 * /sign-in is a catch-all route, so Clerk's later steps (password, second
 * factor, Google callback) have somewhere to go. The form the root layout shows
 * in place of other pages cannot route them.
 *
 * Only full page loads are redirected. Next's own data requests and server
 * actions do not accept HTML, and can carry a session token that is about to be
 * refreshed, so redirecting them could interrupt a signed-in user.
 */
export function signInRedirectUrl(req: NextRequest): URL | null {
  if (req.method !== 'GET') return null;
  if (!req.headers.get('accept')?.includes('text/html')) return null;

  // One leading slash only: "//host" would be read as a link to another site
  const path = req.nextUrl.pathname.replace(/^[/\\]+/, '/');
  const signIn = new URL('/sign-in', req.url);
  signIn.searchParams.set('redirect_url', path + req.nextUrl.search);
  // Analytics reads campaign tags from the page's own URL, so repeat them here:
  // someone who leaves at the sign-in form still counts towards the campaign
  req.nextUrl.searchParams.forEach((value, key) => {
    if (key.startsWith('utm_')) signIn.searchParams.append(key, value);
  });
  return signIn;
}
