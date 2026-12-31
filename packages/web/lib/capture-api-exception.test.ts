const captureException = jest.fn();
const shutdown = jest.fn().mockResolvedValue(undefined);
let mockClient: unknown = { captureException, shutdown };

jest.mock('@/lib/posthog', () => ({
  __esModule: true,
  default: () => mockClient,
}));

import OpenAI from 'openai';
import {
  PLUGIN_VERSION_HEADER,
  captureApiException,
  captureApiExceptionLater,
  rememberRequestUser,
  scrubError,
  shouldCaptureApiError,
} from './capture-api-exception';

class AuthorizationError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'AuthorizationError';
    this.status = status;
  }
}

function makeRequest(headers: Record<string, string> = {}) {
  const h = new Headers(headers);
  return {
    method: 'POST',
    url: 'https://app.notecompanion.ai/api/folders/v2',
    headers: h,
  };
}

describe('shouldCaptureApiError', () => {
  it.each([401, 404, 429, 500])('records an OpenAI SDK %i error', (status) => {
    const error = OpenAI.APIError.generate(
      status,
      { error: { message: 'x' } },
      'x',
      new Headers() as any
    );
    expect(shouldCaptureApiError(error)).toBe(true);
  });

  it('records a plugin request with no key, which signed-out plugins should never send', () => {
    const error = new AuthorizationError('Unauthorized', 401);
    expect(
      shouldCaptureApiError(error, { fromAuth: true, hadToken: false, fromPlugin: true })
    ).toBe(true);
  });

  it('skips keyless requests from browsers, bots and scanners', () => {
    const error = new AuthorizationError('Unauthorized', 401);
    expect(shouldCaptureApiError(error, { fromAuth: true, hadToken: false })).toBe(false);
    expect(
      shouldCaptureApiError(error, { fromAuth: true, hadToken: false, fromPlugin: false })
    ).toBe(false);
  });

  it('skips expected authorization outcomes', () => {
    const fromAuth = { fromAuth: true, hadToken: true };
    expect(shouldCaptureApiError(new AuthorizationError('Unauthorized', 401), fromAuth)).toBe(false);
    expect(shouldCaptureApiError(new AuthorizationError('Subscription inactive', 403), fromAuth)).toBe(false);
    expect(shouldCaptureApiError(new AuthorizationError('Token limit exceeded', 429), fromAuth)).toBe(false);
  });

  it('records internal authorization failures', () => {
    const error = new AuthorizationError('Internal server error', 500);
    expect(shouldCaptureApiError(error, { fromAuth: true })).toBe(true);
  });

  it('leaves authorization errors to the auth layer, so routes do not record them twice', () => {
    expect(shouldCaptureApiError(new AuthorizationError('Unauthorized', 401), { hadToken: false })).toBe(false);
    expect(shouldCaptureApiError(new AuthorizationError('Internal server error', 500))).toBe(false);
  });

  it('records route failures but not deliberate 4xx responses', () => {
    expect(shouldCaptureApiError(new Error('Invalid body: failed to parse JSON value'))).toBe(true);
    expect(shouldCaptureApiError({ status: 502, message: 'Bad gateway' })).toBe(true);
    expect(shouldCaptureApiError({ status: 400, message: 'Missing content' })).toBe(false);
  });
});

describe('scrubError', () => {
  it('removes emails and cuts long messages, keeping the stack frames', () => {
    const source = new Error(`Failed for jane.doe@example.com: ${'x'.repeat(500)}`);
    const scrubbed = scrubError(source);
    expect(scrubbed.message).not.toContain('jane.doe@example.com');
    expect(scrubbed.message).toContain('[email]');
    expect(scrubbed.message.length).toBeLessThanOrEqual(301);
    expect(scrubbed.stack?.split('\n')[0]).toBe(`Error: ${scrubbed.message}`);
    expect(scrubbed.stack?.split('\n').length).toBe(source.stack?.split('\n').length);
  });

  it('keeps a multi-line message to one scrubbed, shortened line', () => {
    const source = new Error(
      `Invalid JSON:\nnote start\n    at fake frame jane@example.com\n${'tail '.repeat(100)}`
    );
    const scrubbed = scrubError(source);
    const [header, ...frames] = scrubbed.stack!.split('\n');
    expect(header).toBe(`Error: ${scrubbed.message}`);
    expect(scrubbed.message).not.toContain('\n');
    expect(scrubbed.message.length).toBeLessThanOrEqual(301);
    expect(scrubbed.stack).not.toContain('jane@example.com');
    // Everything after the header is a real frame from this test file
    expect(frames.length).toBeGreaterThan(0);
    expect(frames.every((line) => /^\s+at /.test(line))).toBe(true);
    expect(frames.join('\n')).not.toContain('fake frame');
    expect(frames.join('\n')).not.toContain('tail tail');
  });

  it('wraps non-Error values', () => {
    expect(scrubError('boom').message).toBe('boom');
  });
});

describe('captureApiException', () => {
  beforeEach(() => {
    captureException.mockClear();
    shutdown.mockClear();
    mockClient = { captureException, shutdown };
  });

  it('records a keyless request anonymously with the plugin version, and flushes', async () => {
    const req = makeRequest({ [PLUGIN_VERSION_HEADER]: '3.6.55' });
    await captureApiException(new AuthorizationError('Unauthorized', 401), req, {
      fromAuth: true,
      hadToken: false,
    });
    expect(captureException).toHaveBeenCalledTimes(1);
    const [, distinctId, properties] = captureException.mock.calls[0];
    expect(distinctId).toMatch(/^anon-/);
    expect(properties).toEqual({
      source: 'api',
      route: '/api/folders/v2',
      method: 'POST',
      status: 401,
      plugin_version: '3.6.55',
      had_token: false,
      $process_person_profile: false,
    });
    expect(shutdown).toHaveBeenCalledWith(2000);
  });

  it('ignores a keyless request without the plugin version header', async () => {
    await captureApiException(new AuthorizationError('Unauthorized', 401), makeRequest(), {
      fromAuth: true,
      hadToken: false,
    });
    expect(captureException).not.toHaveBeenCalled();
  });

  it('attributes a route failure to the user the auth layer remembered', async () => {
    const req = makeRequest();
    rememberRequestUser(req, 'user_123');
    await captureApiException(new Error('Invalid body: failed to parse JSON value'), req);
    const [, distinctId, properties] = captureException.mock.calls[0];
    expect(distinctId).toBe('user_123');
    expect(properties.$process_person_profile).toBeUndefined();
    expect(properties.status).toBe(500);
  });

  it('sends nothing for expected outcomes', async () => {
    await captureApiException({ status: 400, message: 'Missing content' }, makeRequest());
    expect(captureException).not.toHaveBeenCalled();
  });

  it('does nothing when PostHog is not configured', async () => {
    mockClient = null;
    await expect(captureApiException(new Error('x'), makeRequest())).resolves.toBeUndefined();
  });

  it('never throws when PostHog fails', async () => {
    mockClient = {
      captureException: () => {
        throw new Error('network down');
      },
      shutdown,
    };
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await expect(captureApiException(new Error('x'), makeRequest())).resolves.toBeUndefined();
    spy.mockRestore();
  });
});

describe('captureApiExceptionLater', () => {
  beforeEach(() => {
    captureException.mockClear();
    shutdown.mockClear();
    mockClient = { captureException, shutdown };
  });

  it('still records a stream error outside a request scope', async () => {
    captureApiExceptionLater(new Error('stream broke'), makeRequest());
    // after() throws outside a request, so the report is sent without waiting
    await new Promise((resolve) => setImmediate(resolve));
    expect(captureException).toHaveBeenCalledTimes(1);
    expect(captureException.mock.calls[0][0].message).toBe('stream broke');
  });

  it('never throws, even when PostHog is not configured', () => {
    mockClient = null;
    expect(() => captureApiExceptionLater(new Error('x'), makeRequest())).not.toThrow();
  });
});
