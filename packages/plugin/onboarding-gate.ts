import { isApiKeyMissing } from "./lib/missing-api-key";
import type { FileOrganizerSettings } from "./settings";

/**
 * The wizard opens by itself only for a brand-new install: no license key,
 * not self-hosting, and it has never been shown or completed.
 */
export function shouldAutoOpenOnboarding(
  settings: Pick<
    FileOrganizerSettings,
    "hasRunOnboarding" | "hasShownOnboarding" | "API_KEY" | "enableSelfHosting"
  >
): boolean {
  return !(
    settings.hasRunOnboarding ||
    settings.hasShownOnboarding ||
    settings.API_KEY ||
    settings.enableSelfHosting
  );
}

/**
 * Closing the wizard on the "your own notes" step does not lose it: the next
 * time the wizard opens, it returns there. Without a key the step cannot ask
 * for folders, so the wizard starts from the beginning instead.
 */
export function shouldResumeOwnNotes(
  settings: Pick<
    FileOrganizerSettings,
    "isOwnNotesStepPending" | "API_KEY" | "enableSelfHosting"
  >
): boolean {
  return settings.isOwnNotesStepPending && !isApiKeyMissing(settings);
}
