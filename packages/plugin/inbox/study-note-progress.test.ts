import { readFileSync } from "fs";
import { join } from "path";
import { studyNoteProgress } from "./study-note";
import { mindMapBranchCount } from "../lib/mind-map";

// A real quiz run on the English vaccines lecture (see quiz-source-links.test.ts).
const EN_QUIZ = readFileSync(join(__dirname, "__fixtures__", "vaccines-en-quiz.md"), "utf8");

// The example output in the flashcards template (fileUtils.ts), which is the shape the model is asked for.
const CARDS = `> [!question]- What is the primary function of mitochondria?
> Mitochondria are organelles that produce ATP (adenosine triphosphate) through cellular respiration.

> [!question]- Which base does RNA use in place of thymine?
> **Uracil**. DNA contains thymine, while RNA contains uracil.
`;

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
    expect(studyNoteProgress("flash_cards", CARDS, "T")).toBe("2 cards");
    expect(studyNoteProgress("flash_cards", "> [!question]- What is", "T")).toBe("");

    const quizCounts = streamed(EN_QUIZ, 11).map(p => studyNoteProgress("quiz", p, "T"));
    expect(quizCounts.at(-1)).toBe("8 questions");
    expect(quizCounts).toContain("1 question");
    // A question counts once its answer has begun, not from the heading alone.
    const firstAnswer = EN_QUIZ.indexOf("> **A.**");
    expect(studyNoteProgress("quiz", EN_QUIZ.slice(0, firstAnswer), "T")).toBe("");
  });

  it("says nothing for other templates or an empty stream", () => {
    expect(studyNoteProgress("meeting_note", "- a\n  - b\n", "T")).toBe("");
    expect(studyNoteProgress("mind_map", "", "T")).toBe("");
  });
});
