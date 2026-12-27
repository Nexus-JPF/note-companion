import { studyNoteProgress } from "./study-note-progress";
import { mindMapBranchCount } from "./mind-map";

// The start of a real model run on the "How Vaccines Train the Immune System" lecture (see mind-map.test.ts).
const OUTLINE = `- How vaccines train immune system
  - Vaccines harmless preview of a pathogen
  - Innate immune system fast general
    - does not remember past infections
  - Adaptive immune system specific memory
    - taking several days
  - Main vaccine types
    - Live attenuated
      - weakened version of the pathogen
    - Inactivated
      - killed pathogen
`;

/** Every prefix the stream could deliver, in steps of `size` characters, as formatStream accumulates them. */
const streamed = (text: string, size: number) =>
  Array.from({ length: Math.ceil(text.length / size) }, (_, i) => text.slice(0, (i + 1) * size));

describe("studyNoteProgress", () => {
  it("counts mind map branches as they stream in, and only finished lines", () => {
    const counts = streamed(OUTLINE, 7).map(p => studyNoteProgress("mind_map", p, "Vaccines"));

    expect(counts[0]).toBe("");
    expect(counts.at(-1)).toBe("4 branches");
    // A branch is counted once its line is finished, never from half a line.
    expect(studyNoteProgress("mind_map", "- How vaccines\n  - Vacc", "T")).toBe("");
    expect(studyNoteProgress("mind_map", "- How vaccines\n  - Vaccines\n", "T")).toBe("1 branch");
    // Never more than the finished map will have, and it only grows on this outline.
    const numbers = counts.map(c => Number(c.split(" ")[0]) || 0);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(Math.max(...numbers)).toBe(mindMapBranchCount(OUTLINE, "Vaccines"));
  });

  it("matches the mind map template in a folder too", () => {
    expect(studyNoteProgress("Templates/Mind_Map.md", OUTLINE, "Vaccines")).toBe("4 branches");
  });

  it("counts flashcards and quiz questions in the templates' own shapes", () => {
    const cards = "> [!question]- What is an antigen?\n> A part of a pathogen.\n\n> [!question]- Why boosters?\n";
    expect(studyNoteProgress("flash_cards", cards, "T")).toBe("2 cards");
    expect(studyNoteProgress("flash_cards", "> [!question]- What is", "T")).toBe("");

    const quiz = "**1. Which cells make antibodies?**\n\n- A. B cells\n\n**2. What is herd";
    expect(studyNoteProgress("quiz", quiz, "T")).toBe("1 question");
  });

  it("says nothing for other templates or an empty stream", () => {
    expect(studyNoteProgress("meeting_note", "- a\n  - b\n", "T")).toBe("");
    expect(studyNoteProgress("mind_map", "", "T")).toBe("");
  });
});
