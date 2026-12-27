import { isMindMapTemplate, templateKey } from "../inbox/study-note";
import { mindMapBranchCount } from "./mind-map";

/** The lines the model has finished: a line still being streamed may be cut mid-word or mid-marker. */
const finishedLines = (partial: string) => partial.slice(0, partial.lastIndexOf("\n") + 1);

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * What the streamed answer holds so far, for the progress notice: "3 branches"
 * for a mind map, "5 cards" for flashcards, "4 questions" for a quiz. Empty
 * until the first one is complete, and for any other template. Counts only
 * finished lines, so a half-streamed line is never counted.
 */
export function studyNoteProgress(template: string, partial: string, title: string): string {
  const text = finishedLines(partial);
  if (!text) return "";

  if (isMindMapTemplate(template)) {
    const count = mindMapBranchCount(text, title);
    return count > 0 ? plural(count, "branch", "branches") : "";
  }
  const key = templateKey(template);
  if (key === "flash_cards") {
    const count = (text.match(/^> \[!question\]/gm) ?? []).length;
    return count > 0 ? plural(count, "card", "cards") : "";
  }
  if (key === "quiz") {
    const count = (text.match(/^\*\*\d+\./gm) ?? []).length;
    return count > 0 ? plural(count, "question", "questions") : "";
  }
  return "";
}
