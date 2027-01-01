import MainPage from '@/app/page';
import { withQuery } from './with-query';

const mockBillingCycle = jest.fn();

jest.mock('next/navigation', () => ({
  // The real redirect() stops the page by throwing
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
jest.mock('@clerk/nextjs/server', () => ({
  auth: jest.fn().mockResolvedValue({ userId: 'user_1' }),
}));
jest.mock('@/lib/account-server', () => ({
  getUserBillingCycleForUser: (...args: unknown[]) => mockBillingCycle(...args),
}));

describe('withQuery', () => {
  it('keeps every value, encoded', () => {
    expect(withQuery('/a', { q: 'x y&z', tag: ['1', '2'], none: undefined })).toBe(
      '/a?q=x+y%26z&tag=1&tag=2'
    );
  });

  it('leaves the path alone without params', () => {
    expect(withQuery('/a', {})).toBe('/a');
  });
});

describe('home page redirect', () => {
  const originalEnv = process.env;
  const open = () =>
    MainPage({
      searchParams: Promise.resolve({
        utm_source: 'obsidian',
        utm_campaign: 'signup',
      }),
    });
  const tags = 'utm_source=obsidian&utm_campaign=signup';

  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    process.env = {
      ...originalEnv,
      ENABLE_USER_MANAGEMENT: 'true',
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk',
      CLERK_SECRET_KEY: 'sk',
    };
  });
  afterAll(() => {
    process.env = originalEnv;
  });

  it('keeps the UTM tags for someone without a plan', async () => {
    mockBillingCycle.mockResolvedValue('');
    await expect(open()).rejects.toThrow(`redirect:/onboarding?${tags}`);
  });

  it('keeps the UTM tags for a subscriber, who lands on the dashboard', async () => {
    mockBillingCycle.mockResolvedValue('subscription');
    await expect(open()).rejects.toThrow(`redirect:/dashboard?${tags}`);
  });

  it('sends a server without user management to the self-hosted page', async () => {
    process.env.ENABLE_USER_MANAGEMENT = 'false';
    await expect(open()).rejects.toThrow('redirect:/dashboard/self-hosted');
  });
});
