import {
  MISSING_API_KEY_MESSAGE,
  isApiKeyMissing,
  type ApiKeySettings,
} from "./missing-api-key";
import { classifyRefusal } from "./server-refusal";

/** Why the inbox is paused; see "Paused inbox" in GLOSSARY.md. */
export type PauseReason =
  "missing_key" | "rejected_key" | "ended_plan" | "used_up_quota";

/** Reasons only the server can tell us, so they are saved across restarts. */
export type SavedPauseReason = Exclude<PauseReason, "missing_key">;

export type PauseAction = "add_key" | "manage_plan" | "get_tokens";

export type PauseText = {
  /** Banner text, and the toast for all but a missing key. */
  message: string;
  toast: string;
  statusBar: (waiting: number) => string;
  action: { kind: PauseAction; label: string };
  /** A missing key needs no check: the plugin sees for itself when one is added. */
  canCheckAgain: boolean;
};

function waitingSuffix(waiting: number): string {
  return waiting > 0 ? ` (${waiting} waiting)` : "";
}

const REJECTED_KEY_MESSAGE = "Inbox paused: your license key was rejected.";
const ENDED_PLAN_MESSAGE = "Inbox paused: your plan has ended.";
// No reset date: trial tokens never reset, and the refusal does not say which
// kind of account this is
const USED_UP_QUOTA_MESSAGE = "Inbox paused: your AI tokens are used up.";

export const PAUSE_TEXT: Record<PauseReason, PauseText> = {
  missing_key: {
    message: "Inbox paused: add your license key.",
    toast: MISSING_API_KEY_MESSAGE,
    statusBar: waiting =>
      `Note Companion: inbox paused${waitingSuffix(waiting)}, add license key`,
    action: { kind: "add_key", label: "Add key" },
    canCheckAgain: false,
  },
  rejected_key: {
    message: REJECTED_KEY_MESSAGE,
    toast: REJECTED_KEY_MESSAGE,
    statusBar: waiting =>
      `Note Companion: license key rejected${waitingSuffix(waiting)}`,
    action: { kind: "add_key", label: "Add key" },
    canCheckAgain: true,
  },
  ended_plan: {
    message: ENDED_PLAN_MESSAGE,
    toast: ENDED_PLAN_MESSAGE,
    statusBar: waiting => `Note Companion: plan ended${waitingSuffix(waiting)}`,
    action: { kind: "manage_plan", label: "Manage plan" },
    canCheckAgain: true,
  },
  used_up_quota: {
    message: USED_UP_QUOTA_MESSAGE,
    toast: USED_UP_QUOTA_MESSAGE,
    statusBar: waiting =>
      `Note Companion: AI tokens used up${waitingSuffix(waiting)}`,
    action: { kind: "get_tokens", label: "Get more tokens" },
    canCheckAgain: true,
  },
};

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

/** Automatic checks (Obsidian back in focus) run at most this often. */
export const AUTO_CHECK_INTERVAL_MS = 15 * 60_000;

export type PauseSettings = ApiKeySettings & {
  useInbox: boolean;
  inboxPauseReason: SavedPauseReason | null;
};

export type CheckResult =
  /** The account works; waiting files are being processed. */
  | "resumed"
  /** The server still refuses the account, for the same reason or a new one. */
  | "paused"
  /** Network failure or server error: nothing learned, nothing changed. */
  | "unreachable";

export type InboxPauseHost = {
  /** The live settings object; the pause reason is written to it. */
  getSettings(): PauseSettings;
  /** Must call beforeSave() and afterSave() around the write. */
  saveSettings(): Promise<void>;
  /** HTTP status of GET /api/usage with this key; rejects when unreachable. */
  fetchAccountStatus(apiKey: string): Promise<number>;
  showToast(message: string): void;
  /** Processes every file in the inbox folder. */
  resume(): void;
  now(): number;
};

/**
 * Knows whether the inbox is paused and why, and is the only place that starts
 * or ends a pause. The missing key is read straight from the settings; the
 * other reasons are learned from server refusals and saved in the settings.
 */
export class InboxPause {
  private notifier = createPauseNotifier();
  private wasPaused: boolean;
  private knownKey: string;
  private keyChangedWhilePaused = false;
  private lastCheckAt = -Infinity;
  private runningCheck: Promise<CheckResult> | null = null;

  constructor(private host: InboxPauseHost) {
    // Startup scans the inbox itself, so only a later change resumes it
    this.wasPaused = this.getReason() !== null;
    this.knownKey = this.currentKey();
  }

  /**
   * Why inbox files cannot be processed, or null. A missing key counts even
   * with the inbox off, because files can still be queued by hand.
   */
  getReason(): PauseReason | null {
    const settings = this.host.getSettings();
    if (isApiKeyMissing(settings)) return "missing_key";
    if (!this.canSaveReason()) return null;
    const saved = settings.inboxPauseReason;
    // The settings file can be edited or come from another version
    return Object.keys(PAUSE_TEXT).includes(saved ?? "") ? saved : null;
  }

  /** Shows the toast for the current reason, once per reason and pause. */
  notify(): void {
    const reason = this.getReason();
    if (reason && this.notifier.shouldNotify(reason)) {
      this.host.showToast(PAUSE_TEXT[reason].toast);
    }
  }

  /**
   * Call when the server refused a request because of the account. `apiKey` is
   * the key that request carried: a late answer about a key the user has
   * since replaced says nothing about the new one.
   */
  report(reason: PauseReason, apiKey: string): void {
    if (reason === "missing_key" || !this.canSaveReason()) return;
    if (apiKey.trim() !== this.currentKey()) return;
    if (this.setReason(reason)) void this.host.saveSettings();
  }

  /** Call right before the settings are written. */
  beforeSave(): void {
    const settings = this.host.getSettings();
    // The saved reason belongs to the key and the inbox it was learned with
    if (!this.canSaveReason()) settings.inboxPauseReason = null;
    const key = this.currentKey();
    if (key !== this.knownKey) {
      this.knownKey = key;
      if (settings.inboxPauseReason) this.keyChangedWhilePaused = true;
    }
  }

  /** Call right after: resumes the inbox if this save ended the pause. */
  afterSave(): void {
    const paused = this.getReason() !== null;
    const ended = this.wasPaused && !paused;
    this.wasPaused = paused;
    if (ended) {
      this.notifier.clear();
      this.host.resume();
    }
    if (this.keyChangedWhilePaused) {
      this.keyChangedWhilePaused = false;
      if (paused) void this.checkAgain();
    }
  }

  /** True when only the server can say whether the pause is over. */
  needsCheck(): boolean {
    const reason = this.getReason();
    return reason !== null && PAUSE_TEXT[reason].canCheckAgain;
  }

  /** Asks the server whether the account works again. Never throws. */
  checkAgain(): Promise<CheckResult> {
    if (this.runningCheck === null) {
      this.runningCheck = this.runCheck().finally(() => {
        this.runningCheck = null;
      });
    }
    return this.runningCheck;
  }

  /** Check again, unless one ran in the last 15 minutes. For focus events. */
  autoCheck(): void {
    if (!this.needsCheck()) return;
    if (this.host.now() - this.lastCheckAt < AUTO_CHECK_INTERVAL_MS) return;
    void this.checkAgain();
  }

  private async runCheck(): Promise<CheckResult> {
    this.lastCheckAt = this.host.now();
    while (this.needsCheck()) {
      const key = this.currentKey();
      let status: number;
      try {
        status = await this.host.fetchAccountStatus(key);
      } catch {
        status = 0;
      }
      // The key was replaced while we waited: ask again with the new one
      if (key !== this.currentKey()) continue;

      if (status >= 200 && status < 300) {
        this.host.getSettings().inboxPauseReason = null;
        await this.host.saveSettings();
        return "resumed";
      }
      const reason = classifyRefusal(status, key);
      if (!reason || reason === "missing_key") return "unreachable";
      if (this.setReason(reason)) await this.host.saveSettings();
      if (key === this.currentKey()) return "paused";
    }
    return this.getReason() === null ? "resumed" : "paused";
  }

  /** Returns true when the reason changed and the settings need saving. */
  private setReason(reason: SavedPauseReason): boolean {
    const settings = this.host.getSettings();
    const changed = settings.inboxPauseReason !== reason;
    settings.inboxPauseReason = reason;
    this.wasPaused = this.getReason() !== null;
    this.notify();
    return changed;
  }

  private canSaveReason(): boolean {
    const settings = this.host.getSettings();
    return (
      settings.useInbox &&
      !settings.enableSelfHosting &&
      !isApiKeyMissing(settings)
    );
  }

  private currentKey(): string {
    return (this.host.getSettings().API_KEY ?? "").trim();
  }
}
