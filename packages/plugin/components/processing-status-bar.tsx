import * as React from 'react';
import { App } from "obsidian";
import { Inbox } from '../inbox';
import { FileRecord, Action, RecordManager } from '../inbox/services/record-manager';
import FileOrganizer from '../index';
import { getActionDisplayName } from '../inbox/index';
import { PAUSED_INBOX_MESSAGE, onActivateKey } from '../lib/missing-api-key';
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
  // Inbox files waiting for a license key; null while a key is set
  const [pausedCount, setPausedCount] = React.useState<number | null>(null);

  // Poll inbox status every 500ms
  React.useEffect(() => {
    const interval = window.setInterval(() => {
      const count = plugin.isInboxPaused()
        ? plugin.getWaitingInboxFiles().length
        : null;
      setPausedCount(prev => (prev === count ? prev : count));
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

  if (pausedCount !== null) {
    // Stays visible until a key is added, unlike the toast. It wins over
    // queue progress: files queued before the key went away will not run.
    const openSettings = () =>
      openPluginSettings(plugin.app, plugin.manifest.id);
    return (
      <span
        role="button"
        tabIndex={0}
        aria-label={`${PAUSED_INBOX_MESSAGE} Click to open settings.`}
        onClick={openSettings}
        onKeyDown={onActivateKey(openSettings)}
        className={tw(
          'processing-status-bar mod-clickable cursor-pointer text-[length:--font-ui-smaller] text-[--text-warning]'
        )}
      >
        Note Companion: inbox paused
        {pausedCount > 0 ? ` (${pausedCount} waiting)` : ''}, add license key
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

