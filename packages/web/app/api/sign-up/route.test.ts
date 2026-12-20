import { NextRequest } from 'next/server';
import { POST } from './route';
import { resetRateLimitsForTests } from '@/lib/auth-rate-limit';
import { SIGN_UP_ERRORS } from '@/lib/sign-in-errors';

const mockGetUserList = jest.fn();
const mockCreateUser = jest.fn();
const mockCreateKey = jest.fn();

jest.mock('@clerk/nextjs/server', () => ({
  auth: jest.fn().mockResolvedValue({ userId: null }),
  clerkClient: jest.fn(async () => ({
    users: {
      getUserList: (...a: any[]) => mockGetUserList(...a),
      createUser: (...a: any[]) => mockCreateUser(...a),
    },
  })),
}));
jest.mock('@/lib/account-server', () => ({
  createLicenseKeyFromUserId: (...a: any[]) => mockCreateKey(...a),
}));
jest.mock('@/drizzle/schema', () => ({
  initializeTierConfig: jest.fn().mockResolvedValue(undefined),
  createEmptyUserUsage: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/lib/server-analytics', () => ({
  captureServerEvent: jest.fn().mockResolvedValue(undefined),
}));

const req = (body: any, ip = '1.1.1.1') =>
  new NextRequest('http://localhost/api/sign-up', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });

describe('POST /api/sign-up', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetRateLimitsForTests();
    mockCreateKey.mockResolvedValue({ key: { key: 'lic_123' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('creates an account and returns a license key', async () => {
    mockGetUserList.mockResolvedValue({ data: [] });
    mockCreateUser.mockResolvedValue({ id: 'user_new' });
    const res = await POST(req({ email: 'new@b.com', password: 'longenough' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, licenseKey: 'lic_123', userId: 'user_new' });
  });

  it('sends an existing password account to Sign in', async () => {
    mockGetUserList.mockResolvedValue({ data: [{ id: 'u', passwordEnabled: true }] });
    const res = await POST(req({ email: 'a@b.com', password: 'longenough' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      success: false,
      code: 'account_exists',
      error: SIGN_UP_ERRORS.account_exists,
    });
    expect(mockCreateUser).not.toHaveBeenCalled();
  });

  it('sends an existing social-login account to the dashboard, not to Sign in', async () => {
    mockGetUserList.mockResolvedValue({ data: [{ id: 'g', passwordEnabled: false }] });
    const json = await (await POST(req({ email: 'g@b.com', password: 'longenough' }))).json();
    expect(json.code).toBe('social_account');
    expect(json.error).toMatch(/license key/);
    expect(mockCreateUser).not.toHaveBeenCalled();
  });
});
