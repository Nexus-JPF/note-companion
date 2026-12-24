import { randomBytes } from 'crypto';
import {
  CODE_TTL_MS,
  challengeForVerifier,
  isValidChallenge,
  isValidState,
  openConnectCode,
  pluginCallbackUrl,
  sealConnectCode,
} from './plugin-connect';

const verifier = randomBytes(32).toString('base64url');
const challenge = challengeForVerifier(verifier);

describe('plugin connect codes', () => {
  const env = process.env;
  beforeEach(() => {
    process.env = { ...env, CLERK_SECRET_KEY: 'sk_test_one', PLUGIN_CONNECT_SECRET: '' };
  });
  afterAll(() => {
    process.env = env;
  });

  it('opens a fresh code with the matching verifier', () => {
    const code = sealConnectCode('user_1', challenge);
    expect(openConnectCode(code, verifier)).toEqual({ ok: true, userId: 'user_1' });
  });

  it('does not put the user id in the code in readable form', () => {
    const code = sealConnectCode('user_visible_id', challenge);
    expect(Buffer.from(code, 'base64url').toString('latin1')).not.toContain('user_visible_id');
  });

  it('rejects a stolen code without the verifier', () => {
    const code = sealConnectCode('user_1', challenge);
    const other = randomBytes(32).toString('base64url');
    expect(openConnectCode(code, other)).toEqual({ ok: false, reason: 'verifier_mismatch' });
  });

  it('rejects an expired code', () => {
    const code = sealConnectCode('user_1', challenge, 1_000);
    expect(openConnectCode(code, verifier, 1_000 + CODE_TTL_MS + 1)).toEqual({
      ok: false,
      reason: 'expired',
    });
  });

  it('rejects a tampered or forged code', () => {
    const code = sealConnectCode('user_1', challenge);
    const raw = Buffer.from(code, 'base64url');
    raw[raw.length - 1] ^= 1;
    expect(openConnectCode(raw.toString('base64url'), verifier).ok).toBe(false);
    expect(openConnectCode('not-a-code', verifier)).toEqual({ ok: false, reason: 'malformed' });
  });

  it('rejects a code sealed under another secret', () => {
    const code = sealConnectCode('user_1', challenge);
    process.env.CLERK_SECRET_KEY = 'sk_test_two';
    expect(openConnectCode(code, verifier)).toEqual({ ok: false, reason: 'malformed' });
  });

  it('validates challenge and state shapes', () => {
    expect(isValidChallenge(challenge)).toBe(true);
    expect(isValidChallenge('short')).toBe(false);
    expect(isValidChallenge('a'.repeat(43) + '<')).toBe(false);
    expect(isValidState(randomBytes(16).toString('base64url'))).toBe(true);
    expect(isValidState(undefined)).toBe(false);
  });

  it('links back to the plugin with only the code and state', () => {
    const url = new URL(pluginCallbackUrl('abc', 'xyz'));
    expect(url.protocol).toBe('obsidian:');
    expect(url.host).toBe('note-companion-connect');
    expect(Object.fromEntries(url.searchParams)).toEqual({ code: 'abc', state: 'xyz' });
  });
});
