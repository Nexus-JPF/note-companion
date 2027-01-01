import { MISSING_API_KEY_MESSAGE, isMissingApiKeyError } from "./missing-api-key";
import type { PauseReason } from "./inbox-pause";

/**
 * Which server answers count as "this account cannot be used". Most routes
 * check the key, the plan and the token quota, so all three apply. The
 * transcribe route checks only the key: its 403 is a bad file key and its 429
 * is the separate allowance of audio minutes, which text files don't need and
 * Check again can't see. Pausing on those would hold files that can be
 * processed, then resume and pause again without end.
 */
export type RefusalScope = "account" | "key-only";

/**
 * Tells the account problems apart by HTTP status alone. Returns null for
 * everything that is not one, including server errors and network failures,
 * which must never pause the inbox (docs/adr/0002).
 */
export function classifyRefusal(
  status: number,
  apiKey: string,
  scope: RefusalScope = "account",
): PauseReason | null {
  if (status === 401) return apiKey.trim() ? "rejected_key" : "missing_key";
  if (scope === "key-only") return null;
  if (status === 403) return "ended_plan";
  if (status === 429) return "used_up_quota";
  return null;
}

/**
 * Shown next to a failed file or suggestion. The server's own words for these
 * ("Subscription inactive", "Unauthorized") are not written for users.
 */
export const REFUSAL_MESSAGE: Record<PauseReason, string> = {
  missing_key: MISSING_API_KEY_MESSAGE,
  rejected_key: "Your license key was rejected.",
  ended_plan: "Your plan has ended.",
  used_up_quota: "Your AI tokens are used up.",
};

/** A non-2xx answer from the Note Companion server. */
export class ServerResponseError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Set when the server refused the account itself, not this one request. */
    readonly refusal: PauseReason | null = null,
  ) {
    super(message);
    this.name = "ServerResponseError";
  }
}

/**
 * True when no request can succeed until the user fixes the account. Code that
 * normally carries on after a failed request must rethrow these.
 */
export function isAccountError(error: unknown): boolean {
  return (
    isMissingApiKeyError(error) ||
    (error instanceof ServerResponseError && error.refusal !== null)
  );
}
