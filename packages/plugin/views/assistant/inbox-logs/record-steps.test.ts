import { Action, FileRecord } from "../../../inbox/services/record-manager";
import {
  formatDuration,
  getMediaKind,
  getRecordSteps,
  getStepDoneAt,
} from "./record-steps";

const done = (time: string) => ({
  timestamp: `2026-12-25 ${time}`,
  completed: true,
  skipped: false,
});

/** Logs copied from a real `_NoteCompanion/.records` entry (a lecture note). */
const REAL_LOGS = {
  "Cleaning up file...": done("08:01:39"),
  "Validating document...": done("08:01:33"),
  "Moving attachments...": done("08:01:33"),
  "Creating document container...": done("08:01:33"),
  "Extracting content...": done("08:01:39"),
  "Analyzing document type...": done("08:01:39"),
  "Fetching YouTube transcript...": done("08:01:39"),
  "Formatting content...": done("08:01:46"),
  "Moving to final location...": done("08:01:52"),
  "Renaming file...": done("08:01:58"),
  "Appending content...": done("08:01:58"),
  "Generating tags...": done("08:02:00"),
  "Creating study note...": done("08:02:17"),
  "Processing completed": done("08:02:17"),
};

const record = (overrides: Record<string, unknown> = {}): FileRecord =>
  ({
    id: "a",
    originalName: "lecture_fr_test_10",
    tags: [],
    formatted: true,
    classification: "lecture_notes",
    status: "completed",
    file: null,
    logs: REAL_LOGS,
    ...overrides,
  } as unknown as FileRecord);

describe("getRecordSteps", () => {
  it("finds the time of each step in a real record", () => {
    expect(getStepDoneAt(record(), Action.RENAME)).toBe("2026-12-25 08:01:58");
    expect(getStepDoneAt(record(), Action.MOVING)).toBe("2026-12-25 08:01:52");
    expect(getStepDoneAt(record(), Action.FORMATTING)).toBe("2026-12-25 08:01:46");
  });

  it("lists steps in time order, each with its own duration", () => {
    const steps = getRecordSteps(record());
    const times = steps.map(s => s.timestamp);
    expect(times).toEqual([...times].sort());

    const durations = Object.fromEntries(
      steps.filter(s => s.durationMs).map(s => [s.label, s.durationMs])
    );
    expect(durations).toEqual({
      Extract: 6000,
      Format: 7000,
      Move: 6000,
      Rename: 6000,
      Tags: 2000,
      "Study note": 17000,
    });
  });

  it("shows the YouTube step only for YouTube notes", () => {
    const has = (r: FileRecord) =>
      getRecordSteps(r).some(s => s.action === Action.FETCH_YOUTUBE);
    expect(has(record())).toBe(false);
    expect(has(record({ classification: "youtube_video" }))).toBe(true);
  });

  it("does not report a transcript when fetching it failed", () => {
    const failed = record({
      classification: "youtube_video",
      logs: {
        ...REAL_LOGS,
        "Failed to fetch YouTube transcript": {
          timestamp: "2026-12-25 08:01:39",
          completed: false,
          error: { message: "No captions" },
        },
      },
    });
    expect(getStepDoneAt(failed, Action.FETCH_YOUTUBE)).toBeNull();
  });

  // The failure is logged under its own key, next to a step that never finished
  const failedLogs = {
    "Validating document...": done("07:39:40"),
    "Extracting content...": {
      timestamp: "2026-12-25 07:39:40",
      completed: false,
      skipped: false,
    },
    "Failed to extract content": {
      timestamp: "2026-12-25 07:39:41",
      completed: false,
      error: { message: "Request failed, status 400" },
    },
  };

  it("marks a failed step as failed, not as still running", () => {
    const steps = getRecordSteps(record({ status: "error", logs: failedLogs }));
    expect(steps[steps.length - 1]).toMatchObject({
      label: "Extract",
      status: "error",
      timestamp: "2026-12-25 07:39:41",
    });
  });

  it("drops the old failure once a retry gets past the step", () => {
    const steps = getRecordSteps(
      record({
        logs: { ...failedLogs, "Extracting content...": done("07:45:00") },
      })
    );
    expect(steps[steps.length - 1]).toMatchObject({
      label: "Extract",
      status: "completed",
    });
  });
});

it("reads the media kind from the attachment", () => {
  expect(getMediaKind(record())).toBeNull();
  expect(getMediaKind(record({ attachmentPath: "A/talk.M4A" }))).toBe("audio");
  expect(getMediaKind(record({ attachmentPath: "A/board.png" }))).toBe("image");
  expect(getMediaKind(record({ attachmentPath: "A/paper.pdf" }))).toBeNull();
});

it("formats durations", () => {
  expect(formatDuration(6000)).toBe("6s");
  expect(formatDuration(60000)).toBe("1m");
  expect(formatDuration(65000)).toBe("1m 5s");
});
