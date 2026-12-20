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

/**
 * Decides when to show the one toast for a paused inbox: once when the inbox
 * pauses, and again only if the reason changes. The banner and status bar
 * carry the message after that. Call clear() when the inbox resumes, so the
 * next pause gets its own toast.
 */
export function createPauseNotifier() {
  let notifiedReason: string | null = null;
  return {
    shouldNotify(reason: string): boolean {
      if (notifiedReason === reason) return false;
      notifiedReason = reason;
      return true;
    },
    clear(): void {
      notifiedReason = null;
    },
  };
}

/** Text for the lasting "inbox paused" banner and status bar item. */
export function describePausedInbox(waitingFiles: number): string {
  if (waitingFiles <= 0) {
    return "Inbox paused: add your license key to process new files.";
  }
  const files = waitingFiles === 1 ? "1 file is" : `${waitingFiles} files are`;
  return `Inbox paused: ${files} waiting for your license key.`;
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
