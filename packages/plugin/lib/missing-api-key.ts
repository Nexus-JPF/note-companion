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

/** "1 file is" or "3 files are", for sentences about waiting or running files. */
export function filesAre(count: number): string {
  return count === 1 ? "1 file is" : `${count} files are`;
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
