import {
  addNoteToChatContext,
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

  it("does not make the note the current file afterwards (chat opens after the note is added)", () => {
    addNoteToChatContext(note);
    useContextItems.getState().setCurrentFile(currentFileItem(note.path));
    expect(useContextItems.getState().currentFile).toBeNull();
  });

  it("keeps a different current note next to the chosen one", () => {
    useContextItems.getState().setCurrentFile(currentFileItem("Other.md"));
    addNoteToChatContext(note);
    const state = useContextItems.getState();
    expect(state.currentFile?.path).toBe("Other.md");
    expect(state.files[note.path]).toBeDefined();
  });
});
