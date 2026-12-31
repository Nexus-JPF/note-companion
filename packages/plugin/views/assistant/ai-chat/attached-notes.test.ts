import { App, TFile } from "obsidian";
import {
  addFileReference,
  addNoteToChatContext,
  refreshNotesInContext,
  renameNoteInContext,
  useContextItems,
} from "./use-context-items";

const openNote = (path: string, content = "text") => ({
  id: path,
  type: "file" as const,
  path,
  title: path.replace(/^.*\/|\.md$/g, ""),
  content,
  reference: "Current File",
  createdAt: 0,
});
const store = () => useContextItems.getState();

function vaultWith(notes: Record<string, string>) {
  return {
    vault: {
      getAbstractFileByPath: (path: string) =>
        path in notes ? new (TFile as unknown as new (p: string) => TFile)(path) : null,
      cachedRead: async (file: TFile) => notes[file.path],
    },
  } as unknown as App;
}

beforeEach(() => {
  store().clearAll();
  useContextItems.setState({ isLightweightMode: false });
});

describe("keeping the open note out of a chat", () => {
  it("attaches the open note again after a new chat resets the context", () => {
    store().setCurrentFile(openNote("A.md"));
    store().clearAll();
    store().setCurrentFile(openNote("A.md"));
    expect(store().currentFile?.path).toBe("A.md");
  });

  it("stays out after Clear context, whichever note is opened, until the next chat", () => {
    store().setCurrentFile(openNote("A.md"));
    store().clearByUser();
    store().setCurrentFile(openNote("A.md"));
    store().setCurrentFile(openNote("B.md"));
    expect(store().currentFile).toBeNull();

    store().clearAll();
    store().setCurrentFile(openNote("B.md"));
    expect(store().currentFile?.path).toBe("B.md");
  });

  it("does not re-attach a note whose chip was removed, but follows another one", () => {
    store().setCurrentFile(openNote("A.md"));
    store().dismissCurrentFile();
    store().setCurrentFile(openNote("A.md"));
    expect(store().currentFile).toBeNull();
    store().setCurrentFile(openNote("B.md"));
    expect(store().currentFile?.path).toBe("B.md");
  });
});

describe("renameNoteInContext", () => {
  it("follows a rename of the open note", () => {
    store().setCurrentFile(openNote("Projects/Call.md"));
    renameNoteInContext("Projects/Call.md", { path: "Projects/Hold.md", basename: "Hold" });
    expect(store().currentFile).toMatchObject({
      id: "Projects/Hold.md",
      path: "Projects/Hold.md",
      title: "Hold",
      reference: "Current File",
    });
  });

  it("follows a rename of an added note, which can still be removed", () => {
    addNoteToChatContext({ path: "A.md", title: "A", content: "a" });
    renameNoteInContext("A.md", { path: "B.md", basename: "B" });
    expect(Object.keys(store().files)).toEqual(["B.md"]);
    // still known as an added note, so it is not sent twice
    store().setCurrentFile(openNote("B.md"));
    expect(store().currentFile).toBeNull();
    store().removeByReference("File: B.md");
    expect(Object.keys(store().files)).toEqual([]);
  });

  it("keeps a removed note out after it is renamed", () => {
    store().setCurrentFile(openNote("A.md"));
    store().dismissCurrentFile();
    renameNoteInContext("A.md", { path: "B.md", basename: "B" });
    store().setCurrentFile(openNote("B.md"));
    expect(store().currentFile).toBeNull();
  });

  it("ignores notes that are not attached", () => {
    store().setCurrentFile(openNote("A.md"));
    const before = store();
    renameNoteInContext("X.md", { path: "Y.md", basename: "Y" });
    expect(store()).toBe(before);
  });
});

describe("refreshNotesInContext", () => {
  it("picks up edits to the open note and to added notes", async () => {
    store().setCurrentFile(openNote("A.md", "old a"));
    addNoteToChatContext({ path: "B.md", title: "B", content: "old b" });
    await refreshNotesInContext(vaultWith({ "A.md": "new a", "B.md": "new b" }));
    expect(store().currentFile?.content).toBe("new a");
    expect(store().files["B.md"].content).toBe("new b");
  });

  it("does not touch the store when nothing changed", async () => {
    store().setCurrentFile(openNote("A.md", "same"));
    const before = store();
    await refreshNotesInContext(vaultWith({ "A.md": "same" }));
    expect(store()).toBe(before);
  });

  it("keeps the text of a note that no longer exists", async () => {
    store().setCurrentFile(openNote("Gone.md", "kept"));
    await refreshNotesInContext(vaultWith({}));
    expect(store().currentFile?.content).toBe("kept");
  });

  it("leaves search previews as previews", async () => {
    addFileReference({ path: "A.md", title: "A", contentPreview: "preview" });
    await refreshNotesInContext(vaultWith({ "A.md": "the whole note" }));
    expect(store().files["A.md"].content).toBe("preview");
  });
});
