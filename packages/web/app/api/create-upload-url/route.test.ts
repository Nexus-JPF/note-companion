import { NextRequest } from 'next/server';
import {
  AuthorizationError,
  handleAuthorizationV2,
} from '@/lib/handleAuthorization';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

jest.mock('@aws-sdk/s3-request-presigner', () => ({ getSignedUrl: jest.fn() }));
jest.mock('@/lib/r2-client', () => ({
  signedOrPublicR2Url: async (key: string) => `https://pub.example.dev/${key}`,
}));

const mockAuth = handleAuthorizationV2 as jest.Mock;
const mockGetSignedUrl = getSignedUrl as jest.Mock;

const R2_ENV = {
  R2_BUCKET: 'bucket',
  R2_ENDPOINT: 'https://r2.example.dev',
  R2_ACCESS_KEY_ID: 'test-id',
  R2_SECRET_ACCESS_KEY: 'test-secret',
  R2_PUBLIC_URL: 'https://pub.example.dev',
};

const req = () =>
  new NextRequest('http://localhost/api/create-upload-url', {
    method: 'POST',
    body: JSON.stringify({
      filename: 'my lecture.mp3',
      contentType: 'audio/mp3',
    }),
  });

describe('POST /api/create-upload-url', () => {
  const originalEnv = process.env;
  let POST: typeof import('./route').POST;

  beforeAll(async () => {
    // The route reads the R2 settings when it is loaded
    process.env = { ...originalEnv, ...R2_ENV };
    ({ POST } = await import('./route'));
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  beforeEach(() => {
    mockAuth.mockReset().mockResolvedValue({ userId: 'user_1' });
    mockGetSignedUrl
      .mockReset()
      .mockResolvedValue('https://r2.example.dev/signed');
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the upload URL, key and public URL', async () => {
    const res = await POST(req());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      uploadUrl: 'https://r2.example.dev/signed',
      key: expect.stringMatching(/^uploads\/user_1\/.+-my_lecture\.mp3$/),
      publicUrl: `https://pub.example.dev/${body.key}`,
    });
  });

  it.each([
    [401, 'Unauthorized'],
    [403, 'Subscription inactive'],
    [
      429,
      'Token limit exceeded. Used 100/100 tokens. Please upgrade your plan for more tokens.',
    ],
  ])(
    'passes a %i refusal through with its message',
    async (status, message) => {
      mockAuth.mockRejectedValue(new AuthorizationError(message, status));
      const res = await POST(req());
      expect(res.status).toBe(status);
      expect(await res.json()).toEqual({ error: message });
      expect(mockGetSignedUrl).not.toHaveBeenCalled();
    }
  );

  it.each([
    [
      'signing fails',
      () => mockGetSignedUrl.mockRejectedValue(new Error('boom')),
    ],
    [
      'the authorization check itself fails',
      () => mockAuth.mockRejectedValue(new AuthorizationError('boom', 500)),
    ],
    [
      'a storage error carries a 403 of its own',
      () =>
        mockGetSignedUrl.mockRejectedValue(
          Object.assign(new Error('boom'), { status: 403 })
        ),
    ],
  ])('returns 500 when %s', async (_case, arrange) => {
    arrange();
    const res = await POST(req());
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: 'Failed to create upload URL',
      details: 'boom',
    });
  });
});
