import { NextRequest } from 'next/server';
import { GET as getUsage } from '@/app/api/usage/route';
import { GET as getPublicUsage } from '@/app/api/public-usage/route';

const mockLimit = jest.fn();

jest.mock('@/lib/handleAuthorization', () => ({
  handleAuthorizationV2: jest.fn().mockResolvedValue({ userId: 'user_1' }),
  getToken: jest.fn(() => 'token'),
  AuthorizationError: class AuthorizationError extends Error {},
}));

jest.mock('@/lib/unkey-client', () => ({
  verifyUnkeyApiKey: jest.fn().mockResolvedValue({ result: { valid: true } }),
  extractUserId: jest.fn(() => 'user_1'),
}));

jest.mock('@/drizzle/schema', () => ({
  UserUsageTable: { userId: 'userId' },
  db: {
    select: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => ({ limit: (...a: unknown[]) => mockLimit(...a) })),
      })),
    })),
  },
}));

const routes = [
  ['/api/usage', getUsage],
  ['/api/public-usage', getPublicUsage],
] as const;

describe.each(routes)('GET %s isActive', (path, GET) => {
  const isActive = async (row: Record<string, unknown>) => {
    mockLimit.mockResolvedValue([row]);
    const res = await GET(new NextRequest(`http://localhost${path}`));
    expect(res.status).toBe(200);
    return (await res.json()).isActive;
  };

  // 'paid' is what the invoice webhook stores for every paying subscriber
  it.each(['active', 'paid', 'trialing', 'past_due'])(
    'is true for %s',
    async (subscriptionStatus) => {
      expect(await isActive({ subscriptionStatus })).toBe(true);
    }
  );

  it.each(['canceled', 'unpaid', 'inactive', null])(
    'is false for %s',
    async (subscriptionStatus) => {
      expect(await isActive({ subscriptionStatus })).toBe(false);
    }
  );

  it('is true for a lifetime owner whatever the status', async () => {
    expect(
      await isActive({ subscriptionStatus: 'canceled', billingCycle: 'lifetime' })
    ).toBe(true);
  });
});
