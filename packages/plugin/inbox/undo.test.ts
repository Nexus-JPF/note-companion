/**
 * Undo, end to end over a fake vault: the real event handlers, inbox and record
 * store decide whether a note put back in the inbox is processed again.
 */
import { TFile } from "obsidian";
import moment from "moment";
import { registerEventHandlers } from "../handlers/eventHandlers";
import { Inbox } from ".";
import { undoProcessing } from "./undo";
import { FileRecord, RecordManager } from "./services/record-manager";
import { pruneRecords } from "./services/record-pruning";

// Ships as an ES module Jest cannot parse, and undo never fetches a transcript
jest.mock("youtube-transcript-plus", () => ({ fetchTranscript: jest.fn() }));

const RECORD_PATH = "_NoteCompanion/.records";
const INBOX_PATH = "Inbox/lecture.md";

type Handler = (file: TFile, oldPath?: string) => unknown;

function makeWorld(stored: Record<string, string> = {}) {
  const files = new Map<string, TFile>();
  const handlers: Record<string, Handler[]> = {};
  const emit = (event: string, file: TFile, oldPath?: string) =>
    (handlers[event] ?? []).forEach(h => void h(file, oldPath));

  const addFile = (path: string, mtime = 1) => {
    const file = new (TFile as unknown as new (p: string) => TFile)(path);
    file.stat = { mtime, ctime: 1, size: 1 };
    files.set(path, file);
    return file;
  };
  const app = {
    vault: {
      on: (event: string, handler: Handler) =>
        (handlers[event] ??= []).push(handler),
      getAbstractFileByPath: (path: string) => files.get(path) ?? null,
      read: () => Promise.resolve("text"),
      modify: () => Promise.resolve(),
      adapter: {
        exists: (p: string) => Promise.resolve(p in stored),
        read: (p: string) => Promise.resolve(stored[p]),
        write: (p: string, c: string) => {
          stored[p] = c;
          return Promise.resolve();
        },
        mkdir: () => Promise.resolve(),
      },
      create: (p: string, c: string) => {
        stored[p] = c;
        return Promise.resolve();
      },
    },
    fileManager: {
      renameFile: jest.fn((file: TFile, path: string) => {
        const oldPath = file.path;
        files.delete(oldPath);
        file.path = path;
        files.set(path, file);
        emit("rename", file, oldPath);
        return Promise.resolve();
      }),
    },
  };
  const plugin = {
    app,
    settings: {
      useInbox: true,
      pathToWatch: "Inbox",
      inboxNotificationLevel: "error",
    },
    registerEvent: () => undefined,
    isApiKeyMissing: () => false,
    shouldCreateMarkdownContainer: () => false,
  };

  (RecordManager as unknown as { instance?: unknown }).instance = undefined;
  (Inbox as unknown as { instance?: unknown }).instance = undefined;
  const records = RecordManager.getInstance(app as never);
  const inbox = Inbox.initialize(plugin as never);
  const add = jest.fn();
  (inbox as unknown as { queue: unknown }).queue = { add };
  registerEventHandlers(plugin as never);

  return { app, files, stored, emit, addFile, records, inbox, queued: add };
}

type World = ReturnType<typeof makeWorld>;

/** A note the inbox finished and moved to Research. */
function processedNote(world: World): FileRecord {
  const { records, addFile } = world;
  records.startTracking("run1", "lecture");
  records.setStatus("run1", "completed");
  records.setNewPath("run1", "Research");
  records.setNewName("run1", "Vaccines");
  records.setFile("run1", addFile("Research/Vaccines.md"));
  return records.getRecord("run1");
}

const undo = (world: World, record: FileRecord) =>
  undoProcessing({
    app: world.app as never,
    recordManager: world.records,
    record,
    pathToWatch: "Inbox",
  });

/** Past the watcher's 1s delay and the record store's 1s debounced save. */
const settle = () => jest.advanceTimersByTimeAsync(2500);

beforeAll(() => {
  jest.useFakeTimers();
  (global as unknown as { window: unknown }).window = Object.assign(global, {
    moment,
  });
});

afterAll(() => {
  jest.useRealTimers();
});

describe("undo", () => {
  it("puts the note back in the inbox without processing it again", async () => {
    const world = makeWorld();
    const record = processedNote(world);
    await undo(world, record);
    await settle();

    expect(world.files.has(INBOX_PATH)).toBe(true);
    expect(world.queued).not.toHaveBeenCalled();
    expect(record.undone).toBe(true);
    // No longer counted as completed
    expect(
      world.records.getActiveRecords().filter(r => !r.undone)
    ).toHaveLength(0);
  });

  it("still processes other files that arrive in the inbox", async () => {
    const world = makeWorld();
    await undo(world, processedNote(world));
    world.emit("create", world.addFile("Inbox/other.md"));
    await settle();
    expect(world.queued).toHaveBeenCalledTimes(1);
  });

  it("holds the note across a restart, then finds it again", async () => {
    const world = makeWorld();
    await undo(world, processedNote(world));
    await settle();

    const restarted = makeWorld(world.stored);
    await restarted.records.loaded;
    const note = restarted.addFile(INBOX_PATH);
    // The startup scan offers every file in the inbox folder
    restarted.inbox.enqueueFiles([note]);
    expect(restarted.queued).not.toHaveBeenCalled();
    expect(restarted.records.getAllRecords()[0].file).toBe(note);
  });

  it("processes the note once the user asks for it", async () => {
    const world = makeWorld();
    const record = processedNote(world);
    await undo(world, record);
    await settle();

    world.inbox.enqueueFile(world.files.get(INBOX_PATH));
    expect(world.queued).toHaveBeenCalledTimes(1);
    expect(record.undonePath).toBeUndefined();
  });

  it("ends the hold when the note is deleted, so a new file with its name works", async () => {
    const world = makeWorld();
    await undo(world, processedNote(world));
    await settle();

    world.emit("delete", world.files.get(INBOX_PATH));
    world.emit("create", world.addFile(INBOX_PATH, 2));
    await settle();
    expect(world.queued).toHaveBeenCalledTimes(1);
  });

  it("changes nothing when a file is already at the inbox path", async () => {
    const world = makeWorld();
    const record = processedNote(world);
    world.addFile(INBOX_PATH);
    await expect(undo(world, record)).rejects.toThrow("already exists");
    expect(record.undone).toBeFalsy();
    expect(world.files.has("Research/Vaccines.md")).toBe(true);
  });

  it("does not leave a hold behind when the move fails", async () => {
    const world = makeWorld();
    const record = processedNote(world);
    world.app.fileManager.renameFile.mockRejectedValueOnce(new Error("disk"));
    await expect(undo(world, record)).rejects.toThrow("disk");
    expect(record.undone).toBe(false);
    expect(world.records.isHeldAfterUndo(INBOX_PATH)).toBe(false);
  });

  it("is offered only on the newest run when two notes shared a name", async () => {
    const run = (id: string, time: string) => ({
      id,
      originalName: id,
      newName: "Vaccines",
      newPath: "Research",
      status: "completed",
      tags: [],
      logs: { "Processing completed": { timestamp: `2026-12-25 ${time}` } },
    });
    const now = new Date("2026-12-25T09:00:00");
    jest.setSystemTime(now);
    const world = makeWorld({
      [RECORD_PATH]: JSON.stringify({
        old: run("old", "08:02:17"),
        latest: run("latest", "08:22:06"),
      }),
    });
    await world.records.loaded;
    // Both records resolve to the one note at Research/Vaccines.md
    const note = world.addFile("Research/Vaccines.md");
    const [old, latest] = world.records.getAllRecords();
    expect([old.file, latest.file]).toEqual([note, note]);
    expect(world.records.canUndo(old)).toBe(false);
    expect(world.records.canUndo(latest)).toBe(true);

    // Undoing the newest must not hand the note to the older run
    await undo(world, latest);
    expect(world.records.canUndo(old)).toBe(false);
    expect(world.records.canUndo(latest)).toBe(false);
  });

  it("keeps an old record while it still holds a note", () => {
    const old = (id: string, undonePath?: string) =>
      ({
        id,
        status: "completed",
        undonePath,
        logs: { x: { timestamp: "2020-01-01 00:00:00" } },
      } as unknown as FileRecord);
    const { records } = pruneRecords(
      new Map([
        ["held", old("held", INBOX_PATH)],
        ["free", old("free")],
      ])
    );
    expect([...records.keys()]).toEqual(["held"]);
  });
});
