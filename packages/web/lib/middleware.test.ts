import { NextRequest } from 'next/server';

let mockUserId: string | null = null;

jest.mock('@clerk/nextjs/server', () => ({
  clerkMiddleware: (handler: any) => (req: any) =>
    handler(async () => ({ userId: mockUserId }), req),
  createRouteMatcher: (patterns: string[]) => (req: any) =>
    patterns.some(p => new RegExp(`^${p}$`).test(req.nextUrl.pathname)),
}));

const visit = async (path: string, accept = 'text/html') => {
  const { default: middleware } = await import('../middleware');
  const res: Response = await (middleware as any)(
    new NextRequest(`https://app.test${path}`, { headers: { accept } })
  );
  return res.headers.get('location');
};

describe('middleware for page loads', () => {
  const env = process.env;
  beforeAll(() => {
    process.env = {
      ...env,
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_x',
      CLERK_SECRET_KEY: 'sk_test_x',
      ENABLE_USER_MANAGEMENT: 'true',
    };
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  beforeEach(() => {
    mockUserId = null;
  });
  afterAll(() => {
    process.env = env;
  });

  it.each(['/', '/dashboard?x=1', '/onboarding', '/connect-plugin?challenge=c&state=s'])(
    'sends a signed-out visit to %s through /sign-in',
    async path => {
      const location = new URL((await visit(path))!);
      expect(location.pathname).toBe('/sign-in');
      expect(location.searchParams.get('redirect_url')).toBe(path);
    }
  );

  it.each(['/sign-in', '/sign-in/sso-callback', '/api/health', '/webhook', '/top-up-success', '/top-up-cancelled'])(
    'does not redirect the public route %s',
    async path => {
      expect(await visit(path)).toBeNull();
    }
  );

  it('sends "Use a different account" to /sign-in, which arrives as a data request', async () => {
    const path = '/connect-plugin?challenge=c&state=s';
    const location = new URL((await visit(path, '*/*'))!);
    expect(location.pathname).toBe('/sign-in');
    expect(location.searchParams.get('redirect_url')).toBe(path);
    expect(await visit('/dashboard', '*/*')).toBeNull();
  });

  it('does not redirect a signed-in user', async () => {
    mockUserId = 'user_1';
    expect(await visit('/dashboard')).toBeNull();
  });
});
