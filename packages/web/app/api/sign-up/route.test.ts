import { NextRequest } from 'next/server';
import { POST } from './route';
import { resetRateLimitsForTests } from '@/lib/auth-rate-limit';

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
    // Keeps plugin accounts out of web_account_created
    expect(mockCreateUser).toHaveBeenCalledWith(
      expect.objectContaining({ privateMetadata: { createdVia: 'plugin' } })
    );
  });

  it('does not reveal whether an existing account uses a social login', async () => {
    mockGetUserList.mockResolvedValueOnce({ data: [{ id: 'u', passwordEnabled: true }] });
    const pwRes = await POST(req({ email: 'a@b.com', password: 'longenough' }));
    mockGetUserList.mockResolvedValueOnce({ data: [{ id: 'g', passwordEnabled: false }] });
    const socialRes = await POST(req({ email: 'g@b.com', password: 'longenough' }));

    expect(pwRes.status).toBe(400);
    expect(socialRes.status).toBe(400);
    expect(await pwRes.json()).toEqual(await socialRes.json());
    expect(mockCreateUser).not.toHaveBeenCalled();
  });
});
