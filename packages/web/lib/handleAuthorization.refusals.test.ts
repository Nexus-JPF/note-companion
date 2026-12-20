import { NextRequest } from 'next/server';
import { handleAuthorizationV2 } from './handleAuthorization';

jest.mock('@unkey/api', () => ({
  Unkey: jest.fn().mockImplementation(() => ({
    keys: {
      verifyKey: jest.fn().mockResolvedValue({
        data: { valid: true, identity: { externalId: 'user_refused' } },
        error: null,
      }),
    },
  })),
}));

jest.mock('@clerk/nextjs/server', () => ({
  auth: jest.fn().mockResolvedValue({ userId: null }),
  clerkClient: jest.fn(),
}));

jest.mock('../drizzle/schema', () => {
  const limit = jest.fn();
  (global as any).__refusalLimit = limit;
  const chain = {
    select: jest.fn().mockReturnThis(),
    from: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    limit,
  };
  return {
    checkTokenUsage: jest.fn(),
    createEmptyUserUsage: jest.fn().mockResolvedValue(undefined),
    UserUsageTable: { paymentStatus: 'paymentStatus' },
    db: chain,
    initializeTierConfig: jest.fn().mockResolvedValue(undefined),
    isSubscriptionActive: jest.fn(),
  };
});

jest.mock('./posthog', () => ({
  __esModule: true,
  default: jest.fn().mockReturnValue(null),
}));

jest.mock('./server-analytics', () => ({
  captureServerEvent: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('./capture-api-exception', () => ({
  ...jest.requireActual('./capture-api-exception'),
  captureApiException: jest.fn().mockResolvedValue(undefined),
}));

const schema = jest.requireMock('../drizzle/schema');
const { captureServerEvent } = jest.requireMock('./server-analytics');
const limit = () => (global as any).__refusalLimit as jest.Mock;

const pluginRequest = () =>
  new NextRequest('http://localhost:3000/api/classify1', {
    method: 'POST',
    headers: {
      authorization: 'Bearer nc_valid_key_123',
      'x-note-companion-version': '3.6.56',
    },
  });

describe('handleAuthorizationV2 refused requests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.ENABLE_USER_MANAGEMENT = 'true';
    process.env.UNKEY_ROOT_KEY = 'test-root-key';
    limit().mockReset();
  });

  afterEach(() => {
    delete process.env.ENABLE_USER_MANAGEMENT;
    delete process.env.UNKEY_ROOT_KEY;
  });

  it('records an ended plan with the refused payment status', async () => {
    const user = { userId: 'user_refused', paymentStatus: 'canceled', tier: 'monthly' };
    limit().mockResolvedValue([user]);
    schema.isSubscriptionActive.mockResolvedValue(false);

    await expect(handleAuthorizationV2(pluginRequest())).rejects.toMatchObject({
      message: 'Subscription inactive',
      status: 403,
    });

    expect(captureServerEvent).toHaveBeenCalledWith(
      'api_request_refused',
      expect.objectContaining({
        reason: 'ended_plan',
        route: '/api/classify1',
        plugin_version: '3.6.56',
        payment_status: 'canceled',
      }),
      'user_refused'
    );
  });

  it('records a used-up quota', async () => {
    const user = { userId: 'user_refused', tokenUsage: 5000, maxTokenUsage: 5000 };
    limit().mockResolvedValue([user]);
    schema.isSubscriptionActive.mockResolvedValue(true);
    schema.checkTokenUsage.mockResolvedValue({ remaining: 0, usageError: false });

    await expect(handleAuthorizationV2(pluginRequest())).rejects.toMatchObject({
      status: 429,
    });

    expect(captureServerEvent).toHaveBeenCalledWith(
      'api_request_refused',
      expect.objectContaining({ reason: 'used_up_quota', route: '/api/classify1' }),
      'user_refused'
    );
  });

  it('records nothing for an authorized request', async () => {
    limit().mockResolvedValue([{ userId: 'user_refused' }]);
    schema.isSubscriptionActive.mockResolvedValue(true);
    schema.checkTokenUsage.mockResolvedValue({ remaining: 100, usageError: false });

    await expect(handleAuthorizationV2(pluginRequest())).resolves.toEqual({
      userId: 'user_refused',
    });
    expect(captureServerEvent).not.toHaveBeenCalled();
  });
});
