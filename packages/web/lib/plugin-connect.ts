import 'server-only';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from 'crypto';

/**
 * "Sign in with browser" for the Obsidian plugin, PKCE-style.
 *
 * 1. The plugin keeps a random `verifier` and opens /connect-plugin with
 *    `challenge = base64url(sha256(verifier))` and a random `state`.
 * 2. The signed-in page seals { userId, challenge, expiry } into a one-time
 *    `code` and links back to obsidian://note-companion-connect?code&state.
 * 3. The plugin checks `state`, then posts { code, verifier } to
 *    /api/plugin-connect/token, which opens the code, checks the verifier
 *    against the challenge and only then issues a license key.
 *
 * The code is sealed with AES-256-GCM, so it is opaque and cannot be forged,
 * and nothing has to be stored between requests (serverless instances share
 * no memory). The license key never appears in a URL. A stolen code is useless
 * without the verifier, which never leaves the plugin; a code injected by
 * another site fails the plugin's state check and the challenge check.
 *
 * The sealing key is derived from CLERK_SECRET_KEY (or PLUGIN_CONNECT_SECRET
 * when set), so deploying this needs no new secret. Rotating either secret only
 * invalidates codes still in flight (they live 5 minutes).
 */

export const CODE_TTL_MS = 5 * 60 * 1000;
const VERSION = 1;
const IV_BYTES = 12;
const TAG_BYTES = 16;

// base64url of 32+ random bytes, as the plugin generates them
const CHALLENGE_PATTERN = /^[A-Za-z0-9_-]{43,128}$/;
const STATE_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

export function isValidChallenge(value: unknown): value is string {
  return typeof value === 'string' && CHALLENGE_PATTERN.test(value);
}

export function isValidState(value: unknown): value is string {
  return typeof value === 'string' && STATE_PATTERN.test(value);
}

export function challengeForVerifier(verifier: string): string {
  return createHash('sha256').update(verifier).digest('base64url');
}

// Node's Buffer is not assignable to Uint8Array under the @types/node this
// repo pins with TypeScript 5.8, so bytes are copied into plain Uint8Arrays.
const bytes = (data: ArrayBuffer | ArrayLike<number>): Uint8Array => new Uint8Array(data);

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function sealingKey(): Uint8Array {
  const secret = process.env.PLUGIN_CONNECT_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret) {
    throw new Error('Plugin connect is not configured: no secret available');
  }
  return bytes(hkdfSync('sha256', secret, 'note-companion', 'plugin-connect-code-v1', 32));
}

type CodePayload = { v: number; uid: string; ch: string; exp: number };

export function sealConnectCode(
  userId: string,
  challenge: string,
  now: number = Date.now()
): string {
  const payload: CodePayload = { v: VERSION, uid: userId, ch: challenge, exp: now + CODE_TTL_MS };
  const iv = bytes(randomBytes(IV_BYTES));
  const cipher = createCipheriv('aes-256-gcm', sealingKey(), iv);
  const body = concat([bytes(cipher.update(JSON.stringify(payload), 'utf8')), bytes(cipher.final())]);
  const sealed = concat([iv, bytes(cipher.getAuthTag()), body]);
  return Buffer.from(sealed.buffer, sealed.byteOffset, sealed.byteLength).toString('base64url');
}

export type OpenCodeResult =
  | { ok: true; userId: string }
  | { ok: false; reason: 'malformed' | 'expired' | 'verifier_mismatch' };

export function openConnectCode(
  code: string,
  verifier: string,
  now: number = Date.now()
): OpenCodeResult {
  let payload: CodePayload;
  try {
    const raw = bytes(Buffer.from(code, 'base64url'));
    if (raw.length <= IV_BYTES + TAG_BYTES) return { ok: false, reason: 'malformed' };
    const decipher = createDecipheriv('aes-256-gcm', sealingKey(), raw.subarray(0, IV_BYTES));
    decipher.setAuthTag(raw.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
    const text = new TextDecoder().decode(
      concat([bytes(decipher.update(raw.subarray(IV_BYTES + TAG_BYTES))), bytes(decipher.final())])
    );
    payload = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'malformed' };
  }

  if (payload?.v !== VERSION || typeof payload.uid !== 'string' || typeof payload.ch !== 'string') {
    return { ok: false, reason: 'malformed' };
  }
  if (typeof payload.exp !== 'number' || now > payload.exp) {
    return { ok: false, reason: 'expired' };
  }

  const expected = new TextEncoder().encode(payload.ch);
  const actual = new TextEncoder().encode(challengeForVerifier(verifier));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false, reason: 'verifier_mismatch' };
  }
  return { ok: true, userId: payload.uid };
}

/** The obsidian:// link the page hands back to the plugin. */
export function pluginCallbackUrl(code: string, state: string): string {
  const params = new URLSearchParams({ code, state });
  return `obsidian://note-companion-connect?${params.toString()}`;
}
