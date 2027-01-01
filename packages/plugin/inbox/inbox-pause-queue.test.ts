import { TFile } from "obsidian";
import { Inbox } from "./index";
import { InboxPause, type PauseSettings } from "../lib/inbox-pause";
import { ServerResponseError } from "../lib/server-refusal";
import { DEFAULT_SETTINGS } from "../settings";

// ESM-only package jest cannot load; no YouTube note is processed here
jest.mock("youtube-transcript-plus", () => ({ fetchTranscript: jest.fn() }));

/**
 * Runs the real queue and pipeline against a server that refuses the account:
 * the file that met the refusal fails, the rest never start.
 */
const KEY = "nc_live_1234567890";

function makePlugin(fileNames: string[]) {
  const settings = {
    ...DEFAULT_SETTINGS,
    API_KEY: KEY,
    useSimilarTags: false,
    enableFileRenaming: false,
  };
  const files = fileNames.map(name => {
    const file = new (TFile as unknown as new (path: string) => TFile)(
      `${settings.pathToWatch}/${name}.md`,
    );
    Object.assign(file, { name: `${name}.md`, basename: name, stat: {} });
    return file;
  });
  const app = {
    vault: {
      adapter: {
        exists: async () => false,
        read: async () => "[]",
        write: async () => {},
        mkdir: async () => {},
      },
      getAbstractFileByPath: () => null,
      createFolder: async () => {},
      read: async () => "A note that is long enough",
      modify: async () => {},
      create: async () => {},
      on: () => ({}),
    },
    fileManager: {
      renameFile: async (file: TFile, path: string) => {
        file.path = path;
      },
    },
    workspace: { trigger: () => {} },
  };
  const toasts: string[] = [];
  const pause: InboxPause = new InboxPause({
    getSettings: () => settings as PauseSettings,
    saveSettings: async () => {},
    fetchAccountStatus: async () => 403,
    showToast: message => void toasts.push(message),
    resume: () => {},
    now: () => 0,
  });
  const recommendFolders = jest.fn(async () => {
    pause.report("ended_plan", KEY);
    throw new ServerResponseError("Subscription inactive", 403, "ended_plan");
  });
  const plugin = {
    app,
    settings,
    getPauseReason: () => pause.getReason(),
    notifyInboxPaused: () => pause.notify(),
    resumeInbox: () => {},
    shouldCreateMarkdownContainer: () => false,
    getTextFromFile: async () => "A note that is long enough",
    recommendFolders,
  };
  return { plugin, files, toasts, recommendFolders, settings };
}

describe("Inbox queue when the server refuses the account", () => {
  beforeAll(() => {
    (globalThis as { window?: unknown }).window = {
      // The queue's per-file timeouts must not keep the test process alive
      setTimeout: (run: () => void, ms: number) => setTimeout(run, ms).unref(),
      clearTimeout,
      moment: () => ({ format: () => "2026-12-22 12:00:00" }),
    };
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => Inbox.cleanup());

  it("leaves the files that have not started in the inbox", async () => {
    const names = Array.from({ length: 12 }, (_, i) => `note-${i}`);
    const { plugin, files, toasts, recommendFolders, settings } =
      makePlugin(names);
    const inbox = Inbox.initialize(plugin as never);
    inbox.enqueueFiles(files);
    for (let i = 0; i < 200 && inbox.getQueueStats().processing > 0; i++) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const inInbox = files.filter(f => f.path.startsWith(settings.pathToWatch));
    const failed = files.filter(f => f.path.startsWith(settings.errorFilePath));
    // Five run at once, so only those can already be in flight
    expect(recommendFolders.mock.calls.length).toBeLessThanOrEqual(5);
    expect(failed).toHaveLength(recommendFolders.mock.calls.length);
    expect(failed.length).toBeGreaterThan(0);
    expect(inInbox).toHaveLength(files.length - failed.length);
    expect(toasts).toEqual(["Inbox paused: your plan has ended."]);

    // A file that arrives during the pause waits too
    const asked = recommendFolders.mock.calls.length;
    inbox.enqueueFiles([inInbox[0]]);
    expect(inbox.getQueueStats().queued).toBe(0);
    expect(recommendFolders).toHaveBeenCalledTimes(asked);
  });
});
