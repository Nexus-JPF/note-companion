import * as React from "react";
import { Menu } from "obsidian";
import { CreditCard, Gauge, KeyRound, type LucideIcon } from "lucide-react";
import FileOrganizer from "../../../index";
import { onActivateKey } from "../../../lib/missing-api-key";
import {
  PAUSE_TEXT,
  type CheckResult,
  type PauseAction,
  type PauseReason,
} from "../../../lib/inbox-pause";
import { openPluginSettings } from "../../../lib/open-plugin-settings";
import { TOP_UP_OPTIONS, startTopUp } from "../../settings/top-up";
import { tw } from "../../../lib/utils";
import { StyledContainer } from "../../../components/ui/utils";

/** Waiting rows shown before the list collapses into "and N more". */
const MAX_WAITING_ROWS = 20;

const ACTION_ICONS: Record<PauseAction, LucideIcon> = {
  add_key: KeyRound,
  manage_plan: CreditCard,
  get_tokens: Gauge,
};

/** Said under the message after a check that did not resume the inbox. */
const CHECK_RESULT_TEXT: Record<Exclude<CheckResult, "resumed">, string> = {
  paused: "Checked just now: the inbox is still paused.",
  unreachable: "Could not reach the server. Try again in a moment.",
};

function runPauseAction(
  plugin: FileOrganizer,
  kind: PauseAction,
  event: React.MouseEvent,
): void {
  switch (kind) {
    case "add_key":
      openPluginSettings(plugin.app, plugin.manifest.id);
      return;
    case "manage_plan":
      plugin.openBillingPage();
      return;
    case "get_tokens": {
      const menu = new Menu();
      menu.addItem(item =>
        item
          .setTitle("Upgrade plan")
          .onClick(() => plugin.openUpgradePlanModal("inbox-paused")),
      );
      for (const option of TOP_UP_OPTIONS) {
        // Audio minutes are a separate allowance and would not end the pause
        if (option.kind === "minutes") continue;
        menu.addItem(item =>
          item
            .setTitle(option.label)
            .onClick(() => void startTopUp(plugin, option.kind)),
        );
      }
      menu.showAtMouseEvent(event.nativeEvent);
    }
  }
}

type WaitingFile = { path: string; name: string };

function sameFiles(a: WaitingFile[], b: WaitingFile[]): boolean {
  return a.length === b.length && a.every((f, i) => f.path === b[i].path);
}

/**
 * Stays at the top of the Inbox tab while the inbox is paused, so a missed
 * toast does not leave files sitting in the inbox with no explanation. Says
 * why and offers the fix. Each waiting file gets its own row, since the queue
 * never sees them.
 */
export const PausedInboxBanner: React.FC<{ plugin: FileOrganizer }> = ({
  plugin,
}) => {
  const read = React.useCallback(
    () => ({
      reason: plugin.isInboxPaused() ? plugin.getPauseReason() : null,
      waiting: plugin
        .getWaitingInboxFiles()
        .map(f => ({ path: f.path, name: f.name })),
    }),
    [plugin],
  );
  const [state, setState] = React.useState<{
    reason: PauseReason | null;
    waiting: WaitingFile[];
  }>(read);
  const [checking, setChecking] = React.useState(false);
  const [checkResult, setCheckResult] = React.useState<CheckResult | null>(
    null,
  );

  React.useEffect(() => {
    const update = () => {
      const next = read();
      setState(prev =>
        prev.reason === next.reason && sameFiles(prev.waiting, next.waiting)
          ? prev
          : next,
      );
    };
    const intervalId = window.setInterval(update, 1000);
    return () => window.clearInterval(intervalId);
  }, [read]);

  // The result of a check is about one reason; a new one starts clean
  React.useEffect(() => setCheckResult(null), [state.reason]);

  const checkAgain = async () => {
    setChecking(true);
    setCheckResult(null);
    try {
      const result = await plugin.checkInboxAgain();
      setState(read());
      setCheckResult(result);
    } finally {
      setChecking(false);
    }
  };

  if (!state.reason) return null;

  const text = PAUSE_TEXT[state.reason];
  const Icon = ACTION_ICONS[text.action.kind];

  const shown = state.waiting.slice(0, MAX_WAITING_ROWS);
  const hidden = state.waiting.length - shown.length;

  return (
    // h-auto: the default full height pushed the file list out of the tab
    <StyledContainer className={tw("h-auto shrink-0")}>
      <div
        role="status"
        className={tw("border-b border-[--background-modifier-border]")}
      >
        <div
          className={tw(
            "flex flex-wrap items-center gap-2 px-2 py-1.5 text-[length:--font-ui-small]",
          )}
        >
          <Icon
            className={tw(
              "w-[--icon-size] h-[--icon-size] text-[--text-warning] shrink-0",
            )}
            aria-hidden="true"
          />
          <span className={tw("flex-1 text-[--text-normal]")}>
            {text.message}
          </span>
          <button
            className={tw("mod-cta text-[length:--font-ui-smaller]")}
            onClick={event => runPauseAction(plugin, text.action.kind, event)}
          >
            {text.action.label}
          </button>
          {text.canCheckAgain && (
            <button
              className={tw("text-[length:--font-ui-smaller]")}
              disabled={checking}
              onClick={() => void checkAgain()}
            >
              {checking ? "Checking..." : "Check again"}
            </button>
          )}
        </div>
        {checkResult && checkResult !== "resumed" && (
          <div
            className={tw(
              "px-2 pb-1.5 text-[length:--font-ui-smaller] text-[--text-muted]",
            )}
          >
            {CHECK_RESULT_TEXT[checkResult]}
          </div>
        )}
        {shown.length > 0 && (
          <ul className={tw("list-none m-0 p-0 max-h-56 overflow-y-auto")}>
            {shown.map(file => {
              const openFile = () => {
                void plugin.app.workspace.openLinkText(file.path, "", false);
              };
              return (
                <li
                  key={file.path}
                  role="button"
                  tabIndex={0}
                  onKeyDown={onActivateKey(openFile)}
                  className={tw(
                    "flex items-center gap-2 px-2 h-7 text-[length:--font-ui-smaller] hover:bg-[--background-modifier-hover] cursor-pointer",
                  )}
                  title={file.path}
                  onClick={openFile}
                >
                  <span className={tw("flex-1 truncate text-[--text-normal]")}>
                    {file.name}
                  </span>
                  <span
                    className={tw(
                      "px-1.5 rounded-[--radius-s] bg-[--tag-background] text-[--tag-color]",
                    )}
                  >
                    Waiting
                  </span>
                </li>
              );
            })}
            {hidden > 0 && (
              <li
                className={tw(
                  "px-2 h-7 flex items-center text-[length:--font-ui-smaller] text-[--text-muted]",
                )}
              >
                and {hidden} more
              </li>
            )}
          </ul>
        )}
      </div>
    </StyledContainer>
  );
};
