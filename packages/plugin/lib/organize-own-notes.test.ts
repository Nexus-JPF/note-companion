import { TFile, type App } from "obsidian";
import {
  accountProblem,
  applyMoves,
  approvedMoves,
  findCandidateNotes,
  pickTargetFolder,
  planMoves,
  undoMove,
  type MovePlan,
  type NotePlan,
  type RecommendFolders,
} from "./organize-own-notes";
import { MissingApiKeyError } from "./missing-api-key";

beforeAll(() => {
  // The plugin runs in Obsidian, where timers live on window
  (global as unknown as { window: unknown }).window = global;
});

const EXCLUDED = ["", "/", "_NoteCompanion", "_NoteCompanion/Inbox", "Private/"];

function note(path: string, mtime = 1, size = 200): TFile {
  const file = new (TFile as unknown as new (p: string) => TFile)(path);
  file.stat = { mtime, ctime: 1, size };
  return file;
}

/** A vault that records every write, so a test can assert there were none. */
function makeVault(contents: Record<string, string>, folders: string[] = []) {
  const files = new Map(Object.keys(contents).map(path => [path, note(path)]));
  const allFolders = new Set(folders);
  const writes: string[] = [];
  const app = {
    vault: {
      read: (file: TFile) => Promise.resolve(contents[file.path] ?? ""),
      getAllFolders: () => [...allFolders].map(path => ({ path })),
      getAbstractFileByPath: (path: string) => files.get(path) ?? null,
      createFolder: (path: string) => {
        writes.push(`mkdir ${path}`);
        allFolders.add(path);
        return Promise.resolve();
      },
      adapter: {
        exists: (path: string) => Promise.resolve(files.has(path) || allFolders.has(path)),
      },
    },
    fileManager: {
      renameFile: jest.fn((file: TFile, to: string) => {
        writes.push(`${file.path} -> ${to}`);
        files.delete(file.path);
        file.path = to;
        files.set(to, file);
        return Promise.resolve();
      }),
    },
  };
  return { app: app as unknown as App, renameFile: app.fileManager.renameFile, files, writes };
}

const suggest =
  (...folders: string[]): RecommendFolders =>
  () =>
    Promise.resolve(folders.map(folder => ({ folder })));

function plan(
  vault: ReturnType<typeof makeVault>,
  recommendFolders: RecommendFolders,
  signal = new AbortController().signal
) {
  return planMoves({
    app: vault.app,
    files: [...vault.files.values()],
    recommendFolders,
    excludedFolders: EXCLUDED,
    signal,
  });
}

const moves = (plans: NotePlan[]) =>
  plans.filter((p): p is MovePlan => p.status === "move");

const LONG = "Notes from the garden: tomatoes, basil and watering times.";

describe("findCandidateNotes", () => {
  const paths = (files: TFile[], excludedPaths?: string[]) =>
    findCandidateNotes(files, { excludedFolders: EXCLUDED, excludedPaths }).map(f => f.path);

  it("puts unfiled root notes first, then the most recent", () => {
    expect(
      paths([note("Work/old.md", 1), note("a.md", 2), note("Work/new.md", 9), note("b.md", 5)])
    ).toEqual(["b.md", "a.md", "Work/new.md", "Work/old.md"]);
  });

  it("leaves out plugin folders and ignored folders, but not lookalikes", () => {
    expect(
      paths([
        note("_NoteCompanion/Templates/quiz.md"),
        note("Private/deep/diary.md"),
        note("Private life/trip.md"),
      ])
    ).toEqual(["Private life/trip.md"]);
  });

  it("leaves out the sample note wherever the inbox filed it", () => {
    expect(paths([note("Projects/Kickoff.md"), note("mine.md")], ["Projects/Kickoff.md"])).toEqual([
      "mine.md",
    ]);
  });

  it("leaves out near-empty notes, daily notes, drawings and other file types", () => {
    expect(
      paths([
        note("empty.md", 1, 0),
        note("Journal/2026-12-26.md"),
        note("sketch.excalidraw.md"),
        note("scan.pdf"),
      ])
    ).toEqual([]);
  });

  it("offers nothing when every folder is ignored", () => {
    expect(findCandidateNotes([note("a.md")], { excludedFolders: ["*"] })).toEqual([]);
  });
});

describe("pickTargetFolder", () => {
  const pick = (folders: string[], existing: string[] = []) =>
    pickTargetFolder(folders.map(folder => ({ folder })), existing, EXCLUDED);

  it("never targets the inbox, an ignored folder, a hidden folder or a path outside the vault", () => {
    expect(
      pick(["_NoteCompanion/Inbox", "_notecompanion/inbox", "private", ".trash", "../Other", "/", ""])
    ).toBeNull();
  });

  it("falls through to the next usable suggestion", () => {
    expect(pick(["_NoteCompanion/Inbox", "/Garden/"])).toEqual({
      folder: "Garden",
      isNewFolder: true,
    });
  });

  it("uses the existing folder's own spelling", () => {
    expect(pick(["garden"], ["Garden"])).toEqual({ folder: "Garden", isNewFolder: false });
  });
});

describe("planMoves", () => {
  it("shows the destination and writes nothing", async () => {
    const vault = makeVault({ "a.md": LONG }, ["Garden"]);
    const { plans, problem } = await plan(vault, suggest("Garden", "Home"));
    expect(plans).toMatchObject([
      { status: "move", from: "a.md", to: "Garden/a.md", isNewFolder: false },
    ]);
    expect(problem).toBeNull();
    expect(vault.writes).toEqual([]);
  });

  it("proposes no move when the note should stay", async () => {
    const vault = makeVault({ "Garden/a.md": LONG }, ["Garden"]);
    const { plans } = await plan(vault, suggest("Garden"));
    expect(plans).toMatchObject([{ status: "stay", message: "Already in the right folder" }]);
  });

  it("proposes no move onto a note with the same name", async () => {
    const vault = makeVault({ "a.md": LONG, "Garden/a.md": LONG }, ["Garden"]);
    const { plans } = await plan(vault, suggest("Garden"));
    expect(moves(plans)).toEqual([]);
  });

  it("does not spend a request on a note with only frontmatter", async () => {
    const vault = makeVault({ "a.md": "---\ntags: [garden, home]\n---\n" });
    const ask = jest.fn(suggest("Garden"));
    const { plans } = await plan(vault, ask);
    expect(plans).toMatchObject([{ status: "stay", message: "Too short to sort" }]);
    expect(ask).not.toHaveBeenCalled();
  });

  it("keeps the notes that worked when another request fails", async () => {
    const vault = makeVault({ "a.md": LONG, "b.md": LONG });
    const { plans, problem } = await plan(vault, (_content, path) =>
      path === "a.md" ? Promise.reject(new Error("500")) : Promise.resolve([{ folder: "Garden" }])
    );
    expect(plans.map(p => p.status)).toEqual(["failed", "move"]);
    expect(problem).toBeNull();
  });

  it("reports a used-up quota", async () => {
    const vault = makeVault({ "a.md": LONG });
    const { plans, problem } = await plan(vault, () =>
      Promise.reject(Object.assign(new Error("Request failed, status 429"), { status: 429 }))
    );
    expect(plans[0].status).toBe("failed");
    expect(problem).toBe("used_up_quota");
  });

  it("gives up on a server that never answers", async () => {
    jest.useFakeTimers();
    try {
      const vault = makeVault({ "a.md": LONG });
      const pending = plan(
        vault,
        (_content, _path, { signal }) =>
          new Promise((_resolve, reject) =>
            signal.addEventListener("abort", () => reject(new Error("aborted")))
          )
      );
      await jest.advanceTimersByTimeAsync(31_000);
      expect((await pending).plans[0].status).toBe("failed");
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("accountProblem", () => {
  it.each([
    [429, "used_up_quota"],
    [401, "rejected_key"],
    [403, "ended_plan"],
    [500, null],
  ])("maps status %s to %s", (status, expected) => {
    expect(accountProblem(Object.assign(new Error("x"), { status }))).toBe(expected);
  });

  it("tells a missing key from a rejected one", () => {
    expect(accountProblem(new MissingApiKeyError())).toBe("missing_key");
  });
});

describe("approvedMoves", () => {
  it("keeps a declined note declined after asking again", async () => {
    const vault = makeVault({ "a.md": LONG, "b.md": LONG });
    const declined = new Set([vault.files.get("a.md")]);
    const failing: RecommendFolders = (_content, path) =>
      path === "b.md" ? Promise.reject(new Error("500")) : Promise.resolve([{ folder: "Garden" }]);

    const first = await plan(vault, failing);
    expect(approvedMoves(first.plans, declined)).toEqual([]);

    const retried = await plan(vault, suggest("Garden"));
    expect(approvedMoves(retried.plans, declined).map(p => p.from)).toEqual(["b.md"]);
  });
});

describe("applyMoves", () => {
  it("moves only the approved notes, to the folder that was shown", async () => {
    const vault = makeVault({ "a.md": LONG, "b.md": LONG });
    const { plans } = await plan(vault, suggest("Garden"));
    const results = await applyMoves(
      vault.app,
      moves(plans).filter(p => p.from === "a.md")
    );
    expect(results).toMatchObject([{ status: "moved", from: "a.md", to: "Garden/a.md" }]);
    expect(vault.writes).toEqual(["mkdir Garden", "a.md -> Garden/a.md"]);
    expect([...vault.files.keys()].sort()).toEqual(["Garden/a.md", "b.md"]);
  });

  it("does not rename a note to dodge a name that is now taken", async () => {
    const vault = makeVault({ "Work/todo.md": LONG, "Home/todo.md": LONG }, ["Work", "Home"]);
    const { plans } = await plan(vault, suggest("Lists"));
    const results = await applyMoves(vault.app, moves(plans));
    expect(results.map(r => r.status)).toEqual(["moved", "failed"]);
    expect(vault.files.has("Home/todo.md")).toBe(true);
  });

  it("leaves a note alone if the user moved it after the preview", async () => {
    const vault = makeVault({ "a.md": LONG });
    const { plans } = await plan(vault, suggest("Garden"));
    await vault.app.fileManager.renameFile(vault.files.get("a.md"), "Elsewhere/a.md");
    const results = await applyMoves(vault.app, moves(plans));
    expect(results[0].status).toBe("failed");
    expect(vault.files.has("Elsewhere/a.md")).toBe(true);
  });

  it("carries on after one move fails", async () => {
    const vault = makeVault({ "a.md": LONG, "b.md": LONG });
    const { plans } = await plan(vault, suggest("Garden"));
    vault.renameFile.mockRejectedValueOnce(new Error("disk"));
    const results = await applyMoves(vault.app, moves(plans));
    expect(results).toMatchObject([{ status: "failed", message: "disk" }, { status: "moved" }]);
  });
});

describe("undoMove", () => {
  it("puts the note back in its original folder, not in the inbox", async () => {
    const vault = makeVault({ "Work/a.md": LONG }, ["Work"]);
    const { plans } = await plan(vault, suggest("Garden"));
    const [result] = await applyMoves(vault.app, moves(plans));
    if (result.status !== "moved") throw new Error("expected a move");
    await undoMove(vault.app, result);
    expect([...vault.files.keys()]).toEqual(["Work/a.md"]);
  });
});
