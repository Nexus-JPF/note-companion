import { NextRequest } from 'next/server';
import { randomBytes } from 'crypto';
import { POST } from './route';
import { resetRateLimitsForTests } from '@/lib/auth-rate-limit';
import { challengeForVerifier, sealConnectCode } from '@/lib/plugin-connect';

const mockCreateKey = jest.fn();
const mockCapture = jest.fn().mockResolvedValue(undefined);

jest.mock('@/lib/account-server', () => ({
  createLicenseKeyFromUserId: (...a: any[]) => mockCreateKey(...a),
}));
jest.mock('@/drizzle/schema', () => ({
  createEmptyUserUsage: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/lib/server-analytics', () => ({
  captureServerEvent: (...a: any[]) => mockCapture(...a),
}));

const req = (body: any, ip = '1.1.1.1') =>
  new NextRequest('http://localhost/api/plugin-connect/token', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });

describe('POST /api/plugin-connect/token', () => {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = challengeForVerifier(verifier);

  beforeEach(() => {
    jest.clearAllMocks();
    resetRateLimitsForTests();
    process.env.CLERK_SECRET_KEY = 'sk_test_route';
    mockCreateKey.mockResolvedValue({ key: { key: 'lic_123' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('trades a valid code and verifier for a license key', async () => {
    const code = sealConnectCode('user_1', challenge);
    const res = await POST(req({ code, verifier }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, licenseKey: 'lic_123', userId: 'user_1' });
    expect(mockCreateKey).toHaveBeenCalledWith('user_1');
    expect(mockCapture).toHaveBeenCalledWith('plugin_browser_signin_succeeded', {}, 'user_1');
  });

  it('issues no key for the wrong verifier', async () => {
    const code = sealConnectCode('user_1', challenge);
    const res = await POST(req({ code, verifier: randomBytes(32).toString('base64url') }));
    expect(res.status).toBe(400);
    expect((await res.json()).licenseKey).toBeUndefined();
    expect(mockCreateKey).not.toHaveBeenCalled();
    expect(mockCapture).toHaveBeenCalledWith('plugin_browser_signin_failed', {
      reason: 'verifier_mismatch',
    });
  });

  it('requires a code and a verifier', async () => {
    const res = await POST(req({ code: 'x' }));
    expect(res.status).toBe(400);
    expect(mockCreateKey).not.toHaveBeenCalled();
  });

  it('rate limits repeated attempts per IP', async () => {
    let last = 0;
    for (let i = 0; i < 21; i++) {
      last = (await POST(req({ code: 'bad', verifier }, '9.9.9.9'))).status;
    }
    expect(last).toBe(429);
  });
});
