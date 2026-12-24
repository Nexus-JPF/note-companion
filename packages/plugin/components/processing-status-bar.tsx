import * as React from 'react';
import { App } from "obsidian";
import { Inbox } from '../inbox';
import { FileRecord, Action, RecordManager } from '../inbox/services/record-manager';
import FileOrganizer from '../index';
import { getActionDisplayName } from '../inbox/index';
import { onActivateKey } from '../lib/missing-api-key';
import { PAUSE_TEXT, type PauseReason } from '../lib/inbox-pause';
import { tw } from '../lib/utils';
import { openPluginSettings } from '../lib/open-plugin-settings';

function calculateProgress(record: FileRecord): number {
  // Define total pipeline steps (excluding optional ones)
  const totalSteps = [
    Action.CLEANUP,
    Action.VALIDATE,
    Action.CONTAINER,
    Action.MOVING_ATTACHMENT,
    Action.EXTRACT,
    Action.CLASSIFY,
    Action.MOVING,
    Action.RENAME,
    Action.FORMATTING,
    Action.APPEND,
    Action.TAGGING,
    Action.COMPLETED,
  ].length;

  // Count completed steps (excluding skipped)
  const completedSteps = Object.values(record.logs).filter(
    (log) => log.completed && !log.skipped
  ).length;

  return Math.round((completedSteps / totalSteps) * 100);
}

function getCurrentAction(record: FileRecord, app: App): string {
  try {
    const recordManager = RecordManager.getInstance(app);
    const lastStep = recordManager.getLastStep(record.id);
    if (!lastStep) return '';

    return getActionDisplayName(lastStep);
  } catch {
    return '';
  }
}

export function ProcessingStatusBar({ plugin }: { plugin: FileOrganizer }) {
  const [status, setStatus] = React.useState<{
    currentFile?: string;
    currentAction?: string;
    queuePosition?: number;
    totalInQueue?: number;
    progress?: number;
  } | null>(null);
  // Why the inbox is paused and how many files wait; null while it runs
  const [paused, setPaused] = React.useState<{
    reason: PauseReason;
    waiting: number;
  } | null>(null);

  // Poll inbox status every 500ms
  React.useEffect(() => {
    const interval = window.setInterval(() => {
      const reason = plugin.isInboxPaused() ? plugin.getPauseReason() : null;
      const waiting = reason ? plugin.getWaitingInboxFiles().length : 0;
      setPaused(prev => {
        if (!reason) return null;
        return prev?.reason === reason && prev.waiting === waiting
          ? prev
          : { reason, waiting };
      });
      try {
        const inbox = Inbox.getInstance();
        const queueStats = inbox.getQueueStats();

        // Find currently processing file
        const allRecords = inbox.getAllFiles();
        const processing = allRecords.find((r) => r.status === 'processing');
        const queued = allRecords.filter((r) => r.status === 'queued');
        const processingList = allRecords.filter(
          (r) => r.status === 'processing'
        );

        if (processing || queueStats.queued > 0) {
          const totalInQueue = queueStats.queued + queueStats.processing;
          let queuePosition: number | undefined;

          if (processing) {
            // Calculate position: queued files + position in processing list
            const processingIndex = processingList.findIndex(
              (r) => r.id === processing.id
            );
            queuePosition = queued.length + processingIndex + 1;
          } else if (queued.length > 0) {
            // If no processing but queued, show first in queue
            queuePosition = 1;
          }

          // Calculate progress based on completed steps
          let progress = 0;
          let currentAction: string | undefined;
          if (processing) {
            progress = calculateProgress(processing);
            currentAction = getCurrentAction(processing, plugin.app);
          }

          setStatus({
            currentFile: processing?.originalName,
            currentAction,
            queuePosition,
            totalInQueue,
            progress,
          });
        } else {
          setStatus(null);
        }
      } catch {
        // Silently handle errors (Inbox might not be initialized)
        setStatus(null);
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [plugin]);

  if (paused) {
    // Stays visible until the pause ends, unlike the toast. It wins over
    // queue progress: files queued before the pause will not run.
    const text = PAUSE_TEXT[paused.reason];
    // A key is fixed in settings; the other fixes are buttons in the Inbox tab
    const inSettings = text.action.kind === 'add_key';
    const openFix = () => {
      if (inSettings) {
        openPluginSettings(plugin.app, plugin.manifest.id);
        return;
      }
      void plugin
        .ensureAssistantView()
        .then(view => view?.activateTab('inbox'));
    };
    return (
      <span
        role="button"
        tabIndex={0}
        aria-label={`${text.message} Click to open ${inSettings ? 'settings' : 'the inbox'}.`}
        onClick={openFix}
        onKeyDown={onActivateKey(openFix)}
        className={tw(
          'processing-status-bar mod-clickable cursor-pointer text-[length:--font-ui-smaller] text-[--text-warning]'
        )}
      >
        {text.statusBar(paused.waiting)}
      </span>
    );
  }

  if (!status) return null;

  return (
    <div
      className="processing-status-bar"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: 'var(--font-ui-smaller)',
        color: 'var(--text-muted)',
      }}
    >
      {status.currentFile && (
        <span>
          Processing: {status.currentFile}
          {status.currentAction && ` (${status.currentAction})`}
          {status.progress !== undefined && status.progress > 0 && (
            <span> {status.progress}%</span>
          )}
        </span>
      )}
      {status.queuePosition &&
        status.totalInQueue !== undefined &&
        status.totalInQueue > 1 && (
          <span>Queue: {status.queuePosition}/{status.totalInQueue}</span>
        )}
    </div>
  );
}

