import { NextRequest } from 'next/server';

const mockSession = jest.fn();
const mockVerify = jest.fn();
const mockAuth = jest.fn();
const mockCreateUser = jest.fn();
const mockEnsureUsage = jest.fn();

jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    checkout: { sessions: { create: (args: unknown) => mockSession(args) } },
  })),
}));
jest.mock('@clerk/nextjs/server', () => ({ auth: () => mockAuth() }));
jest.mock('@/lib/unkey-client', () => ({
  verifyUnkeyApiKey: (key: string) => mockVerify(key),
  extractUserId: (r: { identity?: { externalId?: string } }) =>
    r?.identity?.externalId,
}));
jest.mock('@/lib/handleAuthorization', () => ({
  getToken: (r: NextRequest) =>
    r.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || null,
  // What the real one does for the people who top up: refuse them
  handleAuthorizationV2: jest.fn(async () => {
    throw Object.assign(new Error('Token limit exceeded'), { status: 429 });
  }),
}));
jest.mock('@/drizzle/schema', () => ({
  db: {},
  UserUsageTable: {},
  createEmptyUserUsage: (id: string) => mockEnsureUsage(id),
}));
jest.mock('@/app/api/anon', () => ({
  createAnonymousUser: () => mockCreateUser(),
}));
jest.mock('@/lib/account-server', () => ({
  createLicenseKeyFromUserId: async () => ({ key: { key: 'new-key' } }),
}));
jest.mock('@/lib/getUrl', () => ({ getUrl: () => 'https://app.example.dev' }));
jest.mock('@/srm.config', () => ({
  PRICES: { TOP_UP: 1500, TOP_UP_LARGE: 3000, TOP_UP_MINUTES: 1000 },
  config: {
    products: {
      PayOnceTopUp: { metadata: { type: 'top_up', plan: 'top_up' } },
      PayOnceTopUpMinutes: { metadata: { plan: 'top_up_minutes' } },
    },
  },
}));

import { POST as topUpTokens } from '@/app/api/top-up/route';
import { POST as topUpMinutes } from '@/app/api/top-up-minutes/route';

const req = (key?: string) =>
  new NextRequest('http://localhost/api/top-up', {
    method: 'POST',
    headers: key ? { authorization: `Bearer ${key}` } : {},
  });

describe.each([
  ['tokens', topUpTokens],
  ['minutes', topUpMinutes],
])('top-up of %s', (_name, POST) => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ENABLE_USER_MANAGEMENT = 'true';
    mockAuth.mockResolvedValue({ userId: null });
    mockSession.mockResolvedValue({ url: 'https://checkout.example.dev/1' });
    mockCreateUser.mockResolvedValue({ id: 'user_new' });
    for (const m of ['log', 'warn', 'error'] as const)
      jest.spyOn(console, m).mockImplementation(() => {});
  });
  afterEach(() => {
    delete process.env.ENABLE_USER_MANAGEMENT;
    jest.restoreAllMocks();
  });

  it('stays on the account of the key, even when that account is refused AI requests', async () => {
    mockVerify.mockResolvedValue({
      result: { valid: true, identity: { externalId: 'user_1' } },
      error: null,
    });
    const res = await POST(req('my-key'));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      url: 'https://checkout.example.dev/1',
      licenseKey: 'my-key',
    });
    const session = mockSession.mock.calls[0][0];
    // The webhook credits the account named in the checkout metadata
    expect(session.metadata.userId).toBe('user_1');
    expect(session.payment_intent_data.metadata.userId).toBe('user_1');
    expect(mockCreateUser).not.toHaveBeenCalled();
  });

  it.each([
    ['gives no answer', { result: null, error: null }],
    ['answers with an error', { result: { valid: false }, error: { message: 'down' } }],
    ['gives no reason', { result: { valid: false }, error: null }],
    ['is limiting requests', { result: { valid: false, code: 'RATE_LIMITED' }, error: null }],
  ])('sells nothing when the key service %s', async (_case, answer) => {
    mockVerify.mockResolvedValue(answer);
    const res = await POST(req('my-key'));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/try again/i);
    expect(mockCreateUser).not.toHaveBeenCalled();
    expect(mockSession).not.toHaveBeenCalled();
  });

  it.each(['DISABLED', 'EXPIRED', 'USAGE_EXCEEDED', 'FORBIDDEN'])(
    'sells nothing for a key that exists but is %s',
    async code => {
      mockVerify.mockResolvedValue({
        result: { valid: false, code },
        error: null,
      });
      const res = await POST(req('my-key'));
      expect(res.status).toBe(403);
      expect((await res.json()).error).toMatch(/sign in again/i);
      expect(mockCreateUser).not.toHaveBeenCalled();
      expect(mockSession).not.toHaveBeenCalled();
    }
  );

  it('does not blame the key when the database is down', async () => {
    mockVerify.mockResolvedValue({
      result: { valid: true, identity: { externalId: 'user_1' } },
      error: null,
    });
    mockEnsureUsage.mockRejectedValueOnce(new Error('connection refused'));
    const res = await POST(req('my-key'));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/try again/i);
    expect(mockSession).not.toHaveBeenCalled();
  });

  it('needs no database for the shared self-hosted user', async () => {
    delete process.env.ENABLE_USER_MANAGEMENT;
    const res = await POST(req('any-key'));
    expect(res.status).toBe(200);
    expect(mockSession.mock.calls[0][0].metadata.userId).toBe('user');
    expect(mockEnsureUsage).not.toHaveBeenCalled();
  });

  it.each([
    ['without a key', undefined],
    ['with a key that does not exist', 'wrong-key'],
  ])('still makes a new account %s', async (_case, key) => {
    mockVerify.mockResolvedValue({
      result: { valid: false, code: 'NOT_FOUND' },
      error: null,
    });
    const res = await POST(req(key));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.licenseKey).toBe('new-key');
    // Only the minutes route has ever told the plugin about the new account
    if (POST === topUpMinutes) {
      expect(body.anonymousUserCreated).toBe(true);
      expect(body.invalidKeyDetected).toBe(key ? true : undefined);
    }
    expect(mockSession.mock.calls[0][0].metadata.userId).toBe('user_new');
    expect(mockEnsureUsage).toHaveBeenCalledWith('user_new');
  });
});
