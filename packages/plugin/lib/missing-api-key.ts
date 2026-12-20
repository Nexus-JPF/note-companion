/**
 * The cloud server rejects every AI request without a license key, so the
 * plugin must not send one. Self-hosted servers can run without user
 * management, so a blank key is allowed there.
 */
export type ApiKeySettings = {
  API_KEY: string;
  enableSelfHosting: boolean;
};

export const MISSING_API_KEY_MESSAGE =
  "Note Companion: sign in or add your license key in Settings → Note Companion. Inbox files will wait until then.";

export class MissingApiKeyError extends Error {
  constructor() {
    super(MISSING_API_KEY_MESSAGE);
    this.name = "MissingApiKeyError";
  }
}

export function isApiKeyMissing(settings: ApiKeySettings): boolean {
  if (settings.enableSelfHosting) return false;
  return !settings.API_KEY || settings.API_KEY.trim().length === 0;
}

export function isMissingApiKeyError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  // Some steps rethrow as a plain Error with the same message
  return (
    error.name === "MissingApiKeyError" ||
    error.message.includes(MISSING_API_KEY_MESSAGE)
  );
}

/** Why the inbox is paused; see "Paused inbox" in GLOSSARY.md. */
export type PauseReason =
  | "missing_key"
  | "rejected_key"
  | "ended_plan"
  | "used_up_quota";

/**
 * Decides when to show the one toast for a paused inbox: once when the inbox
 * pauses, and again only if the reason changes. The banner and status bar
 * carry the message after that. Call clear() when the inbox resumes, so the
 * next pause gets its own toast.
 */
export function createPauseNotifier() {
  let notifiedReason: PauseReason | null = null;
  return {
    shouldNotify(reason: PauseReason): boolean {
      if (notifiedReason === reason) return false;
      notifiedReason = reason;
      return true;
    },
    clear(): void {
      notifiedReason = null;
    },
  };
}

/** Banner and status bar text while the inbox waits for a license key. */
export const PAUSED_INBOX_MESSAGE = "Inbox paused: add your license key.";

/** "1 file is" or "3 files are", for sentences about waiting or running files. */
export function filesAre(count: number): string {
  return count === 1 ? "1 file is" : `${count} files are`;
}

/**
 * Tracks whether the key was missing at the last save, so held inbox files
 * are released exactly once when a key appears, whichever screen saved it.
 */
export function createKeyTransitionTracker(initiallyMissing: boolean) {
  let wasMissing = initiallyMissing;
  return {
    /** Returns true when the key has just gone from missing to present. */
    update(nowMissing: boolean): boolean {
      const appeared = wasMissing && !nowMissing;
      wasMissing = nowMissing;
      return appeared;
    },
  };
}

/**
 * Key handler for a clickable element that is not a button: Enter or Space
 * runs the same action as a click, so keyboard users can reach it.
 */
export function onActivateKey(action: () => void) {
  return (event: { key: string; preventDefault(): void }) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  };
}
