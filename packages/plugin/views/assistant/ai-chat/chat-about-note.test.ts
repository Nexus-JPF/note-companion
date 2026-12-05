import {
  addNoteToChatContext,
  consumePendingChatNotes,
  requestNoteInChat,
  setChatSessionReady,
  useContextItems,
} from "./use-context-items";

const note = { path: "Lectures/Vaccines.md", title: "Vaccines", content: "A vaccine gives a preview." };

function currentFileItem(path: string) {
  return {
    id: path,
    type: "file" as const,
    path,
    title: path,
    content: "text",
    reference: "Current File",
    createdAt: 0,
  };
}

describe("chat about this note", () => {
  beforeEach(() => {
    useContextItems.getState().clearAll();
    useContextItems.setState({ includeCurrentFile: true });
  });

  it("puts the note text in the chat context", () => {
    addNoteToChatContext(note);
    const file = useContextItems.getState().files[note.path];
    expect(file.content).toBe(note.content);
    expect(file.title).toBe("Vaccines");
  });

  it("does not send the note twice when it is already the current file", () => {
    useContextItems.getState().setCurrentFile(currentFileItem(note.path));
    addNoteToChatContext(note);
    const state = useContextItems.getState();
    expect(state.currentFile).toBeNull();
    expect(Object.keys(state.files)).toEqual([note.path]);
  });

  it("only the chosen note is blocked as current file; other added files are not", () => {
    addNoteToChatContext(note);
    useContextItems.getState().addFile({ ...currentFileItem("Dragged.md"), reference: "File: Dragged.md" });

    useContextItems.getState().setCurrentFile(currentFileItem("Dragged.md"));
    expect(useContextItems.getState().currentFile?.path).toBe("Dragged.md");

    useContextItems.getState().setCurrentFile(currentFileItem(note.path));
    expect(useContextItems.getState().currentFile).toBeNull();
  });

  it("does not make the note the current file afterwards (chat opens after the note is added)", () => {
    addNoteToChatContext(note);
    useContextItems.getState().setCurrentFile(currentFileItem(note.path));
    expect(useContextItems.getState().currentFile).toBeNull();
  });

  it("lets the note be the current file again after its chip is removed", () => {
    addNoteToChatContext(note);
    useContextItems.getState().removeByReference(`File: ${note.path}`);
    useContextItems.getState().setCurrentFile(currentFileItem(note.path));
    expect(useContextItems.getState().currentFile?.path).toBe(note.path);
  });

  it("keeps a different current note next to the chosen one", () => {
    useContextItems.getState().setCurrentFile(currentFileItem("Other.md"));
    addNoteToChatContext(note);
    const state = useContextItems.getState();
    expect(state.currentFile?.path).toBe("Other.md");
    expect(state.files[note.path]).toBeDefined();
  });
});

describe("chat about this note before the chat has loaded", () => {
  beforeEach(() => {
    setChatSessionReady(false);
    useContextItems.getState().clearAll();
  });

  it("queues the note, survives the chat's clearAll, then is added", () => {
    expect(requestNoteInChat(note)).toBe("queued");
    useContextItems.getState().clearAll(); // what the chat does when it loads a session
    expect(useContextItems.getState().files[note.path]).toBeUndefined();
    setChatSessionReady(true);
    consumePendingChatNotes();
    expect(useContextItems.getState().files[note.path].content).toBe(note.content);
  });

  it("queues a note once, keeping the latest text", () => {
    requestNoteInChat(note);
    requestNoteInChat({ ...note, content: "newer" });
    setChatSessionReady(true);
    consumePendingChatNotes();
    expect(useContextItems.getState().files[note.path].content).toBe("newer");
  });

  it("adds right away when a chat is already loaded", () => {
    setChatSessionReady(true);
    expect(requestNoteInChat(note)).toBe("added");
    expect(useContextItems.getState().files[note.path]).toBeDefined();
  });

  it("drops queued notes when the chat goes away", () => {
    requestNoteInChat(note);
    setChatSessionReady(false);
    setChatSessionReady(true);
    consumePendingChatNotes();
    expect(useContextItems.getState().files[note.path]).toBeUndefined();
  });
});
