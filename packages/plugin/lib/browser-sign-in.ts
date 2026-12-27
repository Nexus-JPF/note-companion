/**
 * Plugin side of "Sign in with browser" (server side: packages/web/lib/plugin-connect.ts).
 *
 * start() keeps a random verifier and state in memory and returns the page to
 * open, which carries only sha256(verifier) and the state. The page sends the
 * user back to obsidian://note-companion-connect?code&state; the plugin checks
 * the state, then trades the code and the verifier for a license key. The
 * verifier never leaves this object until that exchange, so a code read from a
 * URL or injected by another site is useless.
 */

import { obsidianFetch } from "./obsidian-fetch";

export const BROWSER_SIGN_IN_ACTION = "note-companion-connect";
/** How long the plugin waits for the browser; the server's code lives 5 minutes. */
export const PENDING_TTL_MS = 15 * 60 * 1000;

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach(b => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomToken(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

export async function challengeForVerifier(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

type Pending = { verifier: string; state: string; startedAt: number };

export class BrowserSignIn {
  private pending: Pending | null = null;

  constructor(private now: () => number = () => Date.now()) {}

  /** Starts a new attempt (replacing any earlier one) and returns the page to open. */
  async start(serverUrl: string): Promise<string> {
    const verifier = randomToken(32);
    const state = randomToken(16);
    this.pending = { verifier, state, startedAt: this.now() };
    const params = new URLSearchParams({
      challenge: await challengeForVerifier(verifier),
      state,
    });
    return `${serverUrl.replace(/\/+$/, "")}/connect-plugin?${params.toString()}`;
  }

  isWaiting(): boolean {
    return this.current() !== null;
  }

  /**
   * The verifier for a code that came back, or null when nothing is waiting or
   * the state does not match. Pass state null for a code the user pasted from
   * the page themselves: no other site can put it there.
   */
  verifierFor(state: string | null): string | null {
    const pending = this.current();
    if (!pending) return null;
    if (state !== null && state !== pending.state) return null;
    return pending.verifier;
  }

  /** Ends the attempt, so the code cannot be replayed into this plugin. */
  finish(): void {
    this.pending = null;
  }

  private current(): Pending | null {
    if (this.pending && this.now() - this.pending.startedAt > PENDING_TTL_MS) {
      this.pending = null;
    }
    return this.pending;
  }
}

export type ExchangeResult =
  | { ok: true; licenseKey: string }
  | { ok: false; error: string };

type PostJson = (url: string, body: unknown) => Promise<{ status: number; json: () => Promise<unknown> }>;

// `throw: false` matters: without it Obsidian throws on a refused code, and the
// user is told to check their connection instead of the server's message.
const postToServer: PostJson = (url, body) =>
  obsidianFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    throw: false,
  });

export async function exchangeCode(
  serverUrl: string,
  code: string,
  verifier: string,
  postJson: PostJson = postToServer
): Promise<ExchangeResult> {
  const response = await postJson(
    `${serverUrl.replace(/\/+$/, "")}/api/plugin-connect/token`,
    { code: code.trim(), verifier }
  );
  let data: { success?: boolean; licenseKey?: unknown; error?: unknown } = {};
  try {
    const parsed = await response.json();
    if (parsed && typeof parsed === "object") data = parsed;
  } catch {
    // fall through to the generic error
  }
  if (data.success && typeof data.licenseKey === "string") {
    return { ok: true, licenseKey: data.licenseKey };
  }
  return {
    ok: false,
    error: typeof data.error === "string" ? data.error : `Sign-in failed (HTTP ${response.status})`,
  };
}
