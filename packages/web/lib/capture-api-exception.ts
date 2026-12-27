import { randomUUID } from 'crypto';
import { after } from 'next/server';
import PostHogClient from '@/lib/posthog';

/**
 * Server-side error tracking for API routes (PostHog `$exception` events).
 *
 * The Obsidian plugin may not send telemetry itself (Obsidian's developer
 * policies forbid client-side telemetry), so plugin failures are recorded
 * here, when its requests reach the server.
 *
 * Only failures worth fixing are sent. Expected outcomes (an invalid key, an
 * inactive subscription, a used-up token allowance, a bad request) are not.
 * No request bodies are sent: messages are cut short and emails removed, so
 * note content quoted in an error does not leave the server.
 */

/** Header the plugin sends with its version, e.g. "3.6.55". */
export const PLUGIN_VERSION_HEADER = 'x-note-companion-version';

const MAX_MESSAGE_LENGTH = 300;
// Cap the flush so a slow or unreachable PostHog cannot hold up error responses
const FLUSH_TIMEOUT_MS = 2000;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

type RequestLike = {
  method: string;
  url: string;
  headers: { get(name: string): string | null };
};

// handleAuthorizationV2 records who sent a request, so route error handlers
// can attribute an exception without passing the user id around.
const requestUsers = new WeakMap<object, string>();

export function rememberRequestUser(req: object, userId: string): void {
  requestUsers.set(req, userId);
}

export function getErrorStatus(error: unknown): number | undefined {
  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === 'number' ? status : undefined;
  }
  return undefined;
}

function isAuthorizationError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AuthorizationError';
}

/**
 * OpenAI SDK errors carry the provider's HTTP status (401 revoked key, 429 out
 * of credit). That is our failure, not a 4xx the route chose. Detected by the
 * request id field the SDK always sets, so tests can mock `openai`.
 */
function isProviderError(error: unknown): boolean {
  return (
    error instanceof Error && ('request_id' in error || 'requestID' in error)
  );
}

type CaptureOptions = {
  userId?: string;
  /** Whether the request carried a key. Set by the authorization layer. */
  hadToken?: boolean;
  /**
   * True only in handleAuthorizationV2, which owns authorization errors.
   * Routes re-throw those errors to their own handler; skipping them there
   * keeps each failure from being recorded twice.
   */
  fromAuth?: boolean;
  /**
   * Whether the request came from the plugin (it sends the version header).
   * A keyless request is a bug only then; from a browser, bot or scanner it
   * is ordinary traffic.
   */
  fromPlugin?: boolean;
};

/**
 * Decides whether an error is a bug to track.
 * - Authorization errors (authorization layer only): a plugin request with no
 *   key at all, which is a client bug since a signed-out plugin should not call
 *   the API, or an internal failure.
 * - Provider (OpenAI SDK) errors: always, whatever their status.
 * - Other errors: anything except a 4xx the route chose on purpose.
 */
export function shouldCaptureApiError(
  error: unknown,
  options: CaptureOptions = {}
): boolean {
  const status = getErrorStatus(error);
  if (isAuthorizationError(error)) {
    if (!options.fromAuth) return false;
    if (status !== undefined && status >= 500) return true;
    return (
      status === 401 && options.hadToken === false && options.fromPlugin === true
    );
  }
  if (isProviderError(error)) return true;
  if (status !== undefined && status >= 400 && status < 500) return false;
  return true;
}

/** Copies an error with a short message and emails removed, keeping its stack. */
export function scrubError(error: unknown): Error {
  const source =
    error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
  // One line, so the message cannot pose as stack frames
  let message = source.message
    .replace(EMAIL_PATTERN, '[email]')
    .replace(/\s*\n\s*/g, ' ');
  if (message.length > MAX_MESSAGE_LENGTH) {
    message = `${message.slice(0, MAX_MESSAGE_LENGTH)}…`;
  }
  const scrubbed = new Error(message);
  scrubbed.name = source.name;
  if (source.stack) {
    // The stack starts with the whole message, which can span several lines:
    // keep only the call frames and put the scrubbed message in front of them
    const header = `${source.name}: ${source.message}`;
    let frames: string[];
    if (source.stack.startsWith(header)) {
      // V8 layout: "<name>: <message>\n<frames>". Cut the exact message off,
      // so a message line that looks like a frame cannot slip through
      frames = source.stack.slice(header.length).split('\n').filter(Boolean);
    } else {
      const lines = source.stack.split('\n');
      const firstFrame = lines.findIndex((line) => /^\s+at /.test(line));
      frames = firstFrame === -1 ? [] : lines.slice(firstFrame);
    }
    scrubbed.stack = [`${source.name}: ${message}`, ...frames].join('\n');
  }
  return scrubbed;
}

function routeOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

/**
 * Records an API failure in PostHog error tracking if it is worth fixing.
 * Never throws. Awaits the flush (at most FLUSH_TIMEOUT_MS), because
 * serverless functions can freeze right after responding.
 */
export async function captureApiException(
  error: unknown,
  req: RequestLike,
  options: CaptureOptions = {}
): Promise<void> {
  try {
    const pluginVersion = req.headers.get(PLUGIN_VERSION_HEADER);
    const fromPlugin = options.fromPlugin ?? pluginVersion !== null;
    if (!shouldCaptureApiError(error, { ...options, fromPlugin })) return;
    const client = PostHogClient();
    if (!client) return;

    const userId = options.userId ?? requestUsers.get(req);
    const properties: Record<string, string | number | boolean | null> = {
      source: 'api',
      route: routeOf(req.url),
      method: req.method,
      status: getErrorStatus(error) ?? 500,
      plugin_version: pluginVersion,
    };
    if (options.hadToken !== undefined) properties.had_token = options.hadToken;
    if (!userId) properties.$process_person_profile = false;

    client.captureException(
      scrubError(error),
      userId ?? `anon-${randomUUID()}`,
      properties
    );
    await client.shutdown(FLUSH_TIMEOUT_MS);
  } catch (captureError) {
    console.error('Failed to capture API exception', captureError);
  }
}

/**
 * For errors raised after a streamed response has started: the onError
 * callbacks of streamText and createUIMessageStream cannot await, so the
 * report is deferred with Next's after(), which keeps the function alive
 * until it is sent.
 */
export function captureApiExceptionLater(
  error: unknown,
  req: RequestLike,
  options: CaptureOptions = {}
): void {
  try {
    after(() => captureApiException(error, req, options));
  } catch {
    // Outside a request scope (tests, scripts): send without waiting
    void captureApiException(error, req, options);
  }
}
