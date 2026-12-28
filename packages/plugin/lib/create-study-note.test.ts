jest.mock("obsidian", () => ({
  normalizePath: (p: string) => p.replace(/\/+/g, "/").replace(/^\//, ""),
  TFile: class {},
}));
jest.mock("../inbox/services/youtube-service", () => ({
  measureFormatContentTokens: jest.fn(async (text: string) => Math.ceil(text.length / 4)),
}));
jest.mock("../services/logger", () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }));

import { createStudyNote, findExistingStudyNote } from "./create-study-note";
import * as studyNote from "../inbox/study-note";

const NOTES = `# Vaccines\n\n${"Vaccines train the adaptive immune system. ".repeat(20)}`;
const LECTURE = `![[lecture.m4a]]\n\n${NOTES}\n\n---\n[[Backup | Link to original file]]\n#vaccines\n#immunology`;
const CARDS = '---\ntotal: 2\n---\n\n<details class="flashcard"><summary>Q</summary>A</details>';

function setup(opts: { content?: string; existing?: string[]; instructions?: string; generated?: string } = {}) {
  const files = new Map<string, string>([["Lectures/Immunity.md", opts.content ?? LECTURE]]);
  for (const path of opts.existing ?? []) files.set(path, "x");
  const source = { path: "Lectures/Immunity.md", basename: "Immunity", parent: { path: "Lectures" } };
  const formatStream = jest.fn(async () => opts.generated ?? CARDS);
  const plugin = {
    settings: { maxFormattingTokens: 100000, API_KEY: "k" },
    app: {
      vault: {
        read: async (f: { path: string }) => files.get(f.path),
        create: async (path: string, data: string) => {
          files.set(path, data);
          return { path, basename: path.split("/").pop()!.replace(/\.md$/, "") };
        },
        modify: async (f: { path: string }, data: string) => {
          files.set(f.path, data);
        },
        process: async (f: { path: string }, fn: (d: string) => string) => {
          files.set(f.path, fn(files.get(f.path)!));
        },
        adapter: { exists: async (p: string) => files.has(p) },
      },
      metadataCache: {
        getFirstLinkpathDest: (target: string) => {
          const path = [...files.keys()].find(k => k.replace(/^.*\//, "").replace(/\.md$/, "") === target);
          return path ? { path, basename: target } : null;
        },
      },
    },
    getTemplateInstructions: jest.fn(async () => opts.instructions ?? "make cards"),
    getServerUrl: () => "https://server",
    formatStream,
    cleanupTagsInContent: (c: string) => c,
  };
  return { plugin: plugin as never, files, source: source as never, formatStream };
}

describe("createStudyNote", () => {
  it("reports the streamed answer's progress, and a failing progress update does not fail the note", async () => {
    const { plugin, source, formatStream } = setup();
    formatStream.mockImplementation((async (...args: unknown[]) => {
      const update = args[4] as (partial: string) => void;
      update("> [!question]- What is an antigen?\n");
      update("> [!question]- What is an antigen?\n> A part\n");
      update("> [!question]- What is an antigen?\n> A part\n> [!question]- Why boosters?\n");
      return CARDS;
    }) as never);
    const details: string[] = [];
    const created = await createStudyNote(plugin, source, "flash_cards", {
      onProgress: detail => {
        details.push(detail);
        if (detail === "2 cards") throw new Error("notice gone");
      },
    });

    // Only when the count changes.
    expect(details).toEqual(["1 card", "2 cards"]);
    expect(created).not.toBeNull();
  });

  it("still creates the note when counting the progress throws", async () => {
    const { plugin, source, formatStream } = setup();
    formatStream.mockImplementation((async (...args: unknown[]) => {
      (args[4] as (partial: string) => void)("> [!question]- What is an antigen?\n");
      return CARDS;
    }) as never);
    const count = jest.spyOn(studyNote, "studyNoteProgress").mockImplementation(() => {
      throw new Error("unexpected outline");
    });
    try {
      const created = await createStudyNote(plugin, source, "flash_cards", { onProgress: jest.fn() });
      expect(created).not.toBeNull();
    } finally {
      count.mockRestore();
    }
  });

  it("sends the hard card limit to the model for flashcards only", async () => {
    const flash = setup();
    await createStudyNote(flash.plugin, flash.source, "flash_cards");
    const sentInstructions = (flash.formatStream.mock.calls[0] as unknown[])[1] as string;
    expect(sentInstructions).toMatch(/^make cards/);
    expect(sentInstructions).toMatch(/at most \d+ cards/);
    // Study notes ask the server for the reasoning model.
    expect((flash.formatStream.mock.calls[0] as unknown[])[5]).toEqual({ purpose: "study-note" });

    const quiz = setup();
    await createStudyNote(quiz.plugin, quiz.source, "practice_quiz");
    expect((quiz.formatStream.mock.calls[0] as unknown[])[1]).toBe("make cards");
  });

  it("creates the note next to the lecture, links both ways and sends only the study text", async () => {
    const { plugin, files, source, formatStream } = setup();
    const created = await createStudyNote(plugin, source, "flash_cards");

    expect(created?.path).toBe("Lectures/Immunity - Flashcards.md");
    const note = files.get("Lectures/Immunity - Flashcards.md")!;
    expect(note).toContain('source: "[[Immunity]]"');
    expect(note).toContain("flashcard");
    expect(note).not.toContain("lecture.m4a");

    const sent = (formatStream.mock.calls[0] as unknown[])[0] as string;
    expect(sent).toContain("adaptive immune system");
    expect(sent).not.toContain("lecture.m4a");
    expect(sent).not.toContain("Link to original file");

    const lecture = files.get("Lectures/Immunity.md")!;
    expect(lecture).toContain("**Flashcards:** [[Immunity - Flashcards]]");
    expect(lecture.indexOf("[[Immunity - Flashcards]]")).toBeLessThan(lecture.indexOf("Link to original file"));
  });

  it("does not overwrite an existing note", async () => {
    const { plugin, files, source } = setup({ existing: ["Lectures/Immunity - Flashcards.md"] });
    const created = await createStudyNote(plugin, source, "flash_cards");
    expect(created?.path).toBe("Lectures/Immunity - Flashcards 2.md");
    expect(files.get("Lectures/Immunity - Flashcards.md")).toBe("x");
  });

  it("skips quietly when there is too little to study from", async () => {
    const { plugin, files, source, formatStream } = setup({ content: "![[lecture.m4a]]\n\nshort" });
    expect(await createStudyNote(plugin, source, "flash_cards")).toBeNull();
    expect(formatStream).not.toHaveBeenCalled();
    expect(files.size).toBe(1);
  });

  it("fails with a readable message when the template is missing", async () => {
    const { plugin, source, files } = setup({ instructions: "" });
    await expect(createStudyNote(plugin, source, "flash_cards")).rejects.toThrow(/template "flash_cards" was not found/);
    expect(files.size).toBe(1);
  });

  it("fails and leaves the lecture untouched when the AI returns nothing", async () => {
    const { plugin, source, files } = setup({ generated: "  " });
    await expect(createStudyNote(plugin, source, "flash_cards")).rejects.toThrow(/empty note/);
    expect(files.get("Lectures/Immunity.md")).toBe(LECTURE);
  });

  it("refuses content over the formatting token limit", async () => {
    const { plugin, source } = setup();
    (plugin as { settings: { maxFormattingTokens: number } }).settings.maxFormattingTokens = 10;
    await expect(createStudyNote(plugin, source, "flash_cards")).rejects.toThrow(/too large/);
  });
  it("regenerates in place: same file, no new note, lecture link unchanged", async () => {
    const { plugin, files, source } = setup();
    const first = await createStudyNote(plugin, source, "flash_cards");
    const lectureAfterFirst = files.get("Lectures/Immunity.md");

    const fresh = '---\ntotal: 1\n---\n\n<details class="flashcard"><summary>New</summary>B</details>';
    (plugin as unknown as { formatStream: jest.Mock }).formatStream.mockResolvedValueOnce(fresh);
    const again = await createStudyNote(plugin, source, "flash_cards", { replace: first! });

    expect(again?.path).toBe(first!.path);
    expect([...files.keys()].filter(k => k.includes("Flashcards"))).toHaveLength(1);
    expect(files.get(first!.path)).toContain("New");
    expect(files.get(first!.path)).toContain('source: "[[Immunity]]"');
    expect(files.get("Lectures/Immunity.md")).toBe(lectureAfterFirst);
  });
});

describe("createStudyNote link line", () => {
  it("replaces a stale link line instead of adding a second one", async () => {
    const stale = LECTURE.replace(NOTES, `${NOTES}\n\n**Flashcards:** [[Old name]]`);
    const { plugin, source, files } = setup({ content: stale });
    await createStudyNote(plugin, source, "flash_cards");

    const lecture = files.get("Lectures/Immunity.md")!;
    expect(lecture.match(/\*\*Flashcards:\*\*/g)).toHaveLength(1);
    expect(lecture).toContain("**Flashcards:** [[Immunity - Flashcards]]");
    expect(lecture).not.toContain("Old name");
  });
});

describe("createStudyNote quiz", () => {
  const QUIZ = `---
total: 1
---

**1. Quelle branche les vaccins entraînent-ils ?**

- A. L’immunité innée
- B. L’immunité adaptative
- C. L’immunité générale
- D. L’immunité sans mémoire

> [!question]- Show answer
> **B.** L’immunité adaptative.
`;

  it("reorders the options but keeps the right answer, and links it as a quiz", async () => {
    const { plugin, source, files } = setup({ generated: QUIZ });
    const created = await createStudyNote(plugin, source, "quiz");

    expect(created?.path).toBe("Lectures/Immunity - Quiz.md");
    const note = files.get(created!.path)!;
    const letter = note.match(/\*\*([A-D])\.\*\* L’immunité adaptative\./)![1];
    expect(note).toContain(`- ${letter}. L’immunité adaptative\n`);
    expect(note.match(/^- [A-D]\. /gm)).toHaveLength(4);
    expect(files.get("Lectures/Immunity.md")).toContain("**Quiz:** [[Immunity - Quiz]]");
  });

  it("leaves flashcards output exactly as generated", async () => {
    const { plugin, source, files } = setup();
    const created = await createStudyNote(plugin, source, "flash_cards");
    expect(files.get(created!.path)).toContain('<details class="flashcard"><summary>Q</summary>A</details>');
  });
});

describe("createStudyNote mind map", () => {
  const OUTLINE = "- Vaccines (overview)\n  - Innate: first line\n    - Fever\n  - Adaptive\n    - Memory cells";

  it("writes a mermaid mindmap, links it and puts the lecture in the source property", async () => {
    const { plugin, source, files } = setup({ generated: OUTLINE });
    const created = await createStudyNote(plugin, source, "mind_map");

    expect(created?.path).toBe("Lectures/Immunity - Mind map.md");
    const note = files.get(created!.path)!;
    expect(note).toContain('source: "[[Immunity]]"');
    expect(note).toContain(
      '```mermaid\nmindmap\n  root(("Vaccines overview"))\n    n1["Innate - first line"]\n      n2["Fever"]\n    n3["Adaptive"]\n      n4["Memory cells"]\n```'
    );
    expect(note).not.toContain("![[");
    expect(files.get("Lectures/Immunity.md")).toContain("**Mind map:** [[Immunity - Mind map]]");
  });

  it("asks again with the branch limit named when the outline has too many branches", async () => {
    const wide = ["- Immune system", ...Array.from({ length: 9 }, (_, i) => `  - Branch ${i + 1}\n    - Point ${i + 1}`)].join("\n");
    const { plugin, source, files, formatStream } = setup({ generated: wide });
    formatStream.mockResolvedValueOnce(wide).mockResolvedValueOnce(OUTLINE);
    const created = await createStudyNote(plugin, source, "mind_map");

    expect(formatStream).toHaveBeenCalledTimes(2);
    expect((formatStream.mock.calls[1] as unknown[])[1] as string).toContain("at most 7 main branches");
    expect((formatStream.mock.calls[0] as unknown[])[1] as string).not.toContain("previous outline");
    expect(files.get(created!.path)).toContain('n3["Adaptive"]');
  });

  it("keeps the wide outline when the retry fails", async () => {
    const wide = ["- Immune system", ...Array.from({ length: 9 }, (_, i) => `  - Branch ${i + 1}\n    - Point ${i + 1}`)].join("\n");
    const { plugin, source, files, formatStream } = setup({ generated: wide });
    formatStream.mockResolvedValueOnce(wide).mockRejectedValueOnce(new Error("server down"));
    const created = await createStudyNote(plugin, source, "mind_map");
    expect(files.get(created!.path)).toContain('["Branch 9"]');
  });

  it("falls back to a nested list instead of failing on a thin outline", async () => {
    const { plugin, source, files } = setup({ generated: "- Only\n  - One" });
    const created = await createStudyNote(plugin, source, "mind_map");
    expect(files.get(created!.path)).toContain("- Only\n  - One");
    expect(files.get(created!.path)).not.toContain("mermaid");
  });
});

describe("createStudyNote failures leave notes untouched", () => {
  it("creates no file when generation rejects", async () => {
    const { plugin, source, files, formatStream } = setup();
    formatStream.mockRejectedValueOnce(new Error("server down"));
    await expect(createStudyNote(plugin, source, "flash_cards")).rejects.toThrow("server down");
    expect(files.size).toBe(1);
  });

  it("keeps the old study note when a regenerate fails", async () => {
    const { plugin, source, files, formatStream } = setup();
    const first = await createStudyNote(plugin, source, "flash_cards");
    const before = files.get(first!.path);
    formatStream.mockRejectedValueOnce(new Error("server down"));
    await expect(createStudyNote(plugin, source, "flash_cards", { replace: first! })).rejects.toThrow("server down");
    expect(files.get(first!.path)).toBe(before);
  });
});

describe("findExistingStudyNote", () => {
  it("finds the study note the lecture links to", async () => {
    const { plugin, source } = setup();
    const created = await createStudyNote(plugin, source, "flash_cards");
    expect((await findExistingStudyNote(plugin, source, "flash_cards"))?.path).toBe(created!.path);
  });

  it("is null when the linked file was not generated from this note", async () => {
    const { plugin, source, files } = setup();
    await createStudyNote(plugin, source, "flash_cards");
    files.set("Lectures/Immunity - Flashcards.md", "Hand-written, no source property");
    expect(await findExistingStudyNote(plugin, source, "flash_cards")).toBeNull();

    files.set("Lectures/Immunity - Flashcards.md", '---\nsource: "[[Another lecture]]"\n---\n\nx');
    expect(await findExistingStudyNote(plugin, source, "flash_cards")).toBeNull();
  });

  it("is null for a lecture with no link, another format, or a link to a deleted file", async () => {
    const { plugin, source, files } = setup();
    expect(await findExistingStudyNote(plugin, source, "flash_cards")).toBeNull();

    await createStudyNote(plugin, source, "flash_cards");
    expect(await findExistingStudyNote(plugin, source, "quiz")).toBeNull();

    files.delete("Lectures/Immunity - Flashcards.md");
    expect(await findExistingStudyNote(plugin, source, "flash_cards")).toBeNull();
  });
});
