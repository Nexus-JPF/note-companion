import * as React from "react";
import { KeyRound } from "lucide-react";
import FileOrganizer from "../../../index";
import {
  PAUSED_INBOX_MESSAGE,
  onActivateKey,
} from "../../../lib/missing-api-key";
import { openPluginSettings } from "../../../lib/open-plugin-settings";
import { tw } from "../../../lib/utils";
import { StyledContainer } from "../../../components/ui/utils";

/** Waiting rows shown before the list collapses into "and N more". */
const MAX_WAITING_ROWS = 20;

type WaitingFile = { path: string; name: string };

function sameFiles(a: WaitingFile[], b: WaitingFile[]): boolean {
  return a.length === b.length && a.every((f, i) => f.path === b[i].path);
}

/**
 * Stays at the top of the Inbox tab while the inbox waits for a license key,
 * so a missed toast does not leave files sitting in the inbox with no
 * explanation. Each waiting file gets its own row, since the queue never
 * sees them.
 */
export const MissingKeyBanner: React.FC<{ plugin: FileOrganizer }> = ({
  plugin,
}) => {
  const read = React.useCallback(
    () => ({
      paused: plugin.isInboxPaused(),
      waiting: plugin
        .getWaitingInboxFiles()
        .map(f => ({ path: f.path, name: f.name })),
    }),
    [plugin],
  );
  const [state, setState] = React.useState(read);

  React.useEffect(() => {
    const update = () => {
      const next = read();
      setState(prev =>
        prev.paused === next.paused && sameFiles(prev.waiting, next.waiting)
          ? prev
          : next,
      );
    };
    const intervalId = window.setInterval(update, 1000);
    return () => window.clearInterval(intervalId);
  }, [read]);

  if (!state.paused) return null;

  const shown = state.waiting.slice(0, MAX_WAITING_ROWS);
  const hidden = state.waiting.length - shown.length;

  return (
    <StyledContainer>
      <div
        role="status"
        className={tw("border-b border-[--background-modifier-border]")}
      >
        <div
          className={tw(
            "flex items-center gap-2 px-2 py-1.5 text-[length:--font-ui-small]",
          )}
        >
          <KeyRound
            className={tw(
              "w-[--icon-size] h-[--icon-size] text-[--text-warning] shrink-0",
            )}
            aria-hidden="true"
          />
          <span className={tw("flex-1 text-[--text-normal]")}>
            {PAUSED_INBOX_MESSAGE}
          </span>
          <button
            className={tw("mod-cta text-[length:--font-ui-smaller]")}
            onClick={() => openPluginSettings(plugin.app, plugin.manifest.id)}
          >
            Add key
          </button>
        </div>
        {shown.length > 0 && (
          <ul className={tw("list-none m-0 p-0")}>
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
