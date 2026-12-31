import { Action, FileRecord } from "../../../inbox/services/record-manager";
import { isYoutubeTemplate } from "../../../inbox/services/youtube-context";
import { VALID_AUDIO_EXTENSIONS, VALID_IMAGE_EXTENSIONS } from "../../../constants";

export type StepStatus = "processing" | "completed" | "error" | "skipped";

export interface RecordStep {
  action: Action;
  label: string;
  status: StepStatus;
  /** When the step finished or failed, or when it started if still running. */
  timestamp: string;
  /** Time since the previous step finished. */
  durationMs?: number;
}

/**
 * The steps in the order `processInboxFile` runs them. Logs are keyed by the
 * Action's text ("Renaming file..."), and a failure is logged under its own
 * ERROR_ key while the step itself stays marked as started.
 */
const STEPS: Array<{ action: Action; label: string; errorAction?: Action }> = [
  { action: Action.VALIDATE, label: "Validate", errorAction: Action.ERROR_VALIDATE },
  { action: Action.MOVING_ATTACHMENT, label: "Attachments", errorAction: Action.ERROR_MOVING_ATTACHMENT },
  { action: Action.CONTAINER, label: "Container", errorAction: Action.ERROR_CONTAINER },
  { action: Action.EXTRACT, label: "Extract", errorAction: Action.ERROR_EXTRACT },
  { action: Action.CLEANUP, label: "Cleanup", errorAction: Action.ERROR_CLEANUP },
  { action: Action.CLASSIFY, label: "Classify", errorAction: Action.ERROR_CLASSIFY },
  { action: Action.FETCH_YOUTUBE, label: "YouTube", errorAction: Action.ERROR_FETCH_YOUTUBE },
  { action: Action.FORMATTING, label: "Format", errorAction: Action.ERROR_FORMATTING },
  { action: Action.MOVING, label: "Move", errorAction: Action.ERROR_MOVING },
  { action: Action.RENAME, label: "Rename", errorAction: Action.ERROR_RENAME },
  { action: Action.APPEND, label: "Append", errorAction: Action.ERROR_APPEND },
  { action: Action.TAGGING, label: "Tags", errorAction: Action.ERROR_TAGGING },
  { action: Action.STUDY_NOTE, label: "Study note", errorAction: Action.ERROR_STUDY_NOTE },
  { action: Action.COMPLETED, label: "Complete", errorAction: Action.ERROR_COMPLETE },
];

const toMs = (timestamp: string) => new Date(timestamp).getTime();

/** The YouTube step is logged as done for every file, YouTube or not. */
const isYoutubeRecord = (record: FileRecord) =>
  !!record.classification && isYoutubeTemplate(record.classification);

export function getRecordSteps(record: FileRecord): RecordStep[] {
  const steps: RecordStep[] = [];

  for (const { action, label, errorAction } of STEPS) {
    if (action === Action.FETCH_YOUTUBE && !isYoutubeRecord(record)) continue;

    const log = record.logs[action];
    const errorLog = errorAction && record.logs[errorAction];
    // A retry logs over the step but leaves the old failure behind
    const failed =
      !!log?.error ||
      (!!errorLog && (!log?.completed || action === Action.FETCH_YOUTUBE));
    const entry = failed && errorLog ? errorLog : log;
    if (!entry) continue;

    const status: StepStatus = failed
      ? "error"
      : entry.skipped
      ? "skipped"
      : entry.completed
      ? "completed"
      : "processing";

    const previous = steps[steps.length - 1];
    const elapsed = previous
      ? toMs(entry.timestamp) - toMs(previous.timestamp)
      : 0;

    steps.push({
      action,
      label,
      status,
      timestamp: entry.timestamp,
      durationMs:
        elapsed > 0 && (status === "completed" || status === "error")
          ? elapsed
          : undefined,
    });
  }

  return steps;
}

/** When a step finished, or null if it did not. */
export function getStepDoneAt(
  record: FileRecord,
  action: Action
): string | null {
  const step = getRecordSteps(record).find(s => s.action === action);
  return step?.status === "completed" ? step.timestamp : null;
}

/** What kind of media the record came from; its name carries no extension. */
export function getMediaKind(record: FileRecord): "audio" | "image" | null {
  const extension = record.attachmentPath?.split(".").pop()?.toLowerCase();
  if (!extension) return null;
  if (VALID_AUDIO_EXTENSIONS.includes(extension)) return "audio";
  if (VALID_IMAGE_EXTENSIONS.includes(extension)) return "image";
  return null;
}

export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const rest = seconds % 60;
  return `${Math.floor(seconds / 60)}m${rest ? ` ${rest}s` : ""}`;
}
