import { NextRequest } from 'next/server';
import { POST } from './route';
import { ocrPdfFromBuffer } from '@/lib/ocr-pdf';
import { captureApiException } from '@/lib/capture-api-exception';

jest.mock('@/lib/capture-api-exception', () => ({
  captureApiException: jest.fn(),
}));
jest.mock('@/lib/incrementAndLogTokenUsage', () => ({
  incrementAndLogTokenUsage: jest.fn(),
}));
jest.mock('@/lib/ocr-pdf', () => ({
  PDF_OCR_PAGE_LIMIT: 10,
  ocrPdfFromBuffer: jest.fn(),
}));
jest.mock('@/lib/handleAuthorization', () => ({
  handleAuthorizationV2: jest.fn().mockResolvedValue({ userId: 'test-user-id' }),
  AuthorizationError: class AuthorizationError extends Error {},
}));

const post = () =>
  POST(
    new NextRequest('http://localhost:3000/api/pdf-ocr', {
      method: 'POST',
      body: JSON.stringify({
        pdf: Buffer.from('%PDF-1.4 test').toString('base64'),
      }),
    })
  );

describe('POST /api/(newai)/pdf-ocr error tracking', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reports the error behind a failed OCR', async () => {
    const cause = new Error('provider down');
    (ocrPdfFromBuffer as jest.Mock).mockResolvedValueOnce({
      textContent: '',
      tokensUsed: 0,
      error: cause.message,
      cause,
    });

    expect((await post()).status).toBe(500);
    expect(captureApiException).toHaveBeenCalledWith(cause, expect.anything());
  });

  it('does not report a model refusal', async () => {
    (ocrPdfFromBuffer as jest.Mock).mockResolvedValueOnce({
      textContent: '',
      tokensUsed: 10,
      error: 'could not read',
      refused: true,
    });

    expect((await post()).status).toBe(500);
    expect(captureApiException).not.toHaveBeenCalled();
  });
});
