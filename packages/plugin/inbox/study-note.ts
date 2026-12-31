import { appendBeforeBackupFooter, extractAudioSource, stripAudioSource } from "../lib/audio-source";
import { resolveAudioDefaultTemplate } from "./audio-template";
import { buildMindMap, mindMapBranchCount } from "../lib/mind-map";
import { citableHeadings, linkQuizSources, stripSourceMarkers, type SourceLinkStats } from "./quiz-source-links";

/**
 * Pure helpers for the "study note from recordings" feature: after a recording
 * is transcribed and formatted, a second note (flashcards, a quiz...) is
 * generated from it and linked both ways.
 */

/** Settings value meaning "don't create a study note". Same convention as the audio default template. */
export const STUDY_NOTE_OFF = "none";

/** Template for the study note, or null when the setting is off/empty or holds a template that cannot run on audio. */
export const resolveStudyTemplate = resolveAudioDefaultTemplate;

/** Below this the note has too little to study from; skip rather than invent cards. */
export const MIN_STUDY_SOURCE_CHARS = 200;
/** A formatted note shorter than this is probably just a stub, so the transcript is used instead. */
const THIN_NOTE_CHARS = 600;


/** Human label for a template: `flash_cards` -> "Flashcards", `practice_quiz` -> "Practice quiz". */
export function studyNoteLabel(template: string): string {
  const name = template.replace(/\.md$/i, "").trim();
  const known = STUDY_FORMAT_SPECS[name.toLowerCase()];
  if (known) return known.label;
  const spaced = name.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : "Study note";
}

/** File basename for the study note: `<lecture> - <label>`, safe to use as a file name and inside [[links]]. */
export function studyNoteBasename(sourceBasename: string, template: string): string {
  const clean = sourceBasename
    .replace(/[\\/:*?"<>|#^[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120)
    .trim();
  return `${clean || "Recording"} - ${studyNoteLabel(template)}`;
}

/**
 * The text the study note is generated from: the formatted note without its
 * audio source. When that is thin (formatting was skipped or produced a stub)
 * the transcript is used. May be empty or short; check with hasEnoughToStudy.
 */
export function buildStudySource(noteContent: string): string {
  const body = stripStudyNoteLinks(stripAudioSource(noteContent));
  if (body.length >= THIN_NOTE_CHARS) return body;
  const transcript = extractAudioSource(noteContent)
    .transcripts.map(({ text }) => text)
    .join("\n\n");
  return transcript.length > body.length ? transcript : body;
}

export const hasEnoughToStudy = (source: string): boolean =>
  source.trim().length >= MIN_STUDY_SOURCE_CHARS;

/** The source is a formatted note that already repeats itself (summary, details, review questions), so one card per this many words. */
const WORDS_PER_CARD = 45;
const MIN_CARDS = 5;
const MAX_CARDS = 30;

/**
 * Upper bound on flashcards for a source. The model does not hold itself to a
 * ratio in the template (it padded a 90 s lecture to 20 cards every run), so
 * the plugin works the number out and states it as a hard limit.
 */
export function maxFlashcards(source: string): number {
  const words = source.split(/\s+/).filter(Boolean).length;
  return Math.min(MAX_CARDS, Math.max(MIN_CARDS, Math.round(words / WORDS_PER_CARD)));
}

/** One quiz question carries four options and an explanation, so roughly half as many as flashcards. */
const WORDS_PER_QUESTION = 90;
const MIN_QUESTIONS = 3;
const MAX_QUESTIONS = 15;

/** Upper bound on quiz questions for a source; see maxFlashcards for why the plugin states it. */
export function maxQuizQuestions(source: string): number {
  const words = source.split(/\s+/).filter(Boolean).length;
  return Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, Math.round(words / WORDS_PER_QUESTION)));
}

const templateKey = (template: string) =>
  (template.split("/").pop() ?? "").replace(/\.md$/i, "").trim().toLowerCase();

/** True for the mind map template (by file name, in any folder). */
export const isMindMapTemplate = (template: string) => templateKey(template) === "mind_map";

/**
 * Template instructions plus, for the flashcards and quiz templates, a hard
 * limit computed from the source. Done here rather than in the template file
 * so vaults that still hold an older copy of the template get it too.
 */
export function withStudyLimits(instructions: string, template: string, source: string): string {
  const limit = STUDY_FORMAT_SPECS[templateKey(template)]?.limit?.(source);
  return limit ? `${instructions}\n\n${limit}` : instructions;
}

const LETTERS = ["A", "B", "C", "D"] as const;

/**
 * The opening of a quiz answer block: the collapsed callout the template asks
 * for, or the `<details>` block earlier templates wrote (kept so a vault that
 * still holds an older or edited quiz template is shuffled and linked too).
 */
const ANSWER_OPEN = String.raw`\n\n(?:> \[!\w+\][+-]?[^\n]*\n> |<details[^\n]*>\n<summary>[^\n]*<\/summary>\n\n)`;

/**
 * One quiz question as the quiz template writes it: heading, four options
 * A to D, then the answer block whose first line starts with the correct
 * letter. Anything that does not match this shape exactly is left alone.
 */
const QUIZ_QUESTION = new RegExp(
  String.raw`(^\*\*\d+\.[^\n]*\*\*\n\n)((?:- [A-D]\. [^\n]*\n){3}- [A-D]\. [^\n]*)(${ANSWER_OPEN})\*\*([A-D])\.`,
  "gm"
);

/** A callout left unfolded (`+` or no sign) would show every answer, so the plugin writes the quiz callout as `question`, folded. */
const FOLDED_QUESTION_CALLOUT = "[!question]-";

/**
 * A blank line after every answer callout. Without one the next question
 * heading is a lazy continuation of the quote, and Obsidian would fold the
 * whole next question into the previous answer.
 */
export const endAnswerCallouts = (content: string): string =>
  content.replace(/^(>[^\n]*)\n(?=\*\*\d+\.)/gm, "$1\n\n");

const shuffled = <T>(items: T[], random: () => number): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * Reorders the options of every quiz question so the correct answer is spread
 * evenly over A to D. The model puts the right answer on B or C almost every
 * time and ignores being told not to, so the plugin does it: it relabels the
 * options and the letter that opens the explanation. Questions that do not
 * match the template's shape are untouched, so the worst case is the model's
 * own order.
 */
export function shuffleQuizOptions(content: string, random: () => number = Math.random): string {
  const count = [...content.matchAll(QUIZ_QUESTION)].length;
  if (count === 0) return content;

  // One target slot per question: whole rounds of A-D in a random order each, so the
  // spread is even and no letter is favoured when the count is not a multiple of four.
  const targets: number[] = [];
  while (targets.length < count) targets.push(...shuffled([0, 1, 2, 3], random));
  targets.length = count;
  let question = 0;

  return content.replace(QUIZ_QUESTION, (_whole, heading: string, options: string, details: string, correct: string) => {
    const texts = options.split("\n").map(line => line.replace(/^- [A-D]\. /, ""));
    const letters = options.split("\n").map(line => line[2]);
    if (letters.join("") !== "ABCD") return _whole;

    const correctText = texts[LETTERS.indexOf(correct as (typeof LETTERS)[number])];
    const wrong = shuffled(texts.filter((_, i) => LETTERS[i] !== correct), random);
    const slot = targets[question++];
    const reordered = [...wrong.slice(0, slot), correctText, ...wrong.slice(slot)];

    const rebuilt = reordered.map((text, i) => `- ${LETTERS[i]}. ${text}`).join("\n");
    const opening = details.replace(/\[!\w+\][+-]?/, FOLDED_QUESTION_CALLOUT);
    return `${heading}${rebuilt}${opening}**${LETTERS[slot]}.`;
  });
}

/**
 * Quiz questions the shuffle could not read (their shape differs from the
 * template's), which therefore keep the model's own option order. Zero for
 * content that is not a quiz. Logged so a change in the model's output shows up.
 */
export function countSkippedQuizQuestions(content: string): number {
  // A quiz callout's body opens with the correct letter; a flashcard callout's does not, and is no quiz question.
  const blocks = (content.match(/<details class="quiz-answer"|^> \[!\w+\][+-]?[^\n]*\n> \*\*[A-D]\./gm) ?? []).length;
  return Math.max(0, blocks - [...content.matchAll(QUIZ_QUESTION)].length);
}

/** Where a quiz explanation may link back to: the text the model was given and the note it came from. */
export interface QuizSourceContext {
  source: string;
  sourceBasename: string;
  onLinks?: (stats: SourceLinkStats) => void;
  /** Called when linking threw and the markers were stripped instead. */
  onError?: (error: unknown) => void;
}

/**
 * Turns the model's source markers into links. A failure while linking drops
 * the markers and keeps the questions. No context means no headings, so every
 * marker is simply removed.
 */
function linkQuizContent(shuffled: string, quizSource?: QuizSourceContext): string {
  try {
    const headings = quizSource ? citableHeadings(quizSource.source) : [];
    const { content, stats } = linkQuizSources(shuffled, headings, quizSource?.sourceBasename ?? "");
    quizSource?.onLinks?.(stats);
    return content;
  } catch (error) {
    quizSource?.onError?.(error);
    return stripSourceMarkers(shuffled);
  }
}

/**
 * Template-specific tidy-up of generated study content: the quiz gets its
 * options spread over A to D and its source markers turned into links, the
 * mind map outline becomes a diagram (`title` is its root when the outline has
 * no single root of its own).
 */
export function finishStudyContent(
  content: string,
  template: string,
  options: { random?: () => number; title?: string; quizSource?: QuizSourceContext } = {}
): string {
  const finish = STUDY_FORMAT_SPECS[templateKey(template)]?.finish;
  return finish
    ? finish(content, {
        random: options.random ?? Math.random,
        title: options.title ?? "",
        quizSource: options.quizSource,
      })
    : content;
}

/** The lines the model has finished: a line still being streamed may be cut mid-word or mid-marker. */
const finishedLines = (partial: string) => partial.slice(0, partial.lastIndexOf("\n") + 1);

/**
 * What the streamed answer holds so far, for the progress notice: "3 branches"
 * for a mind map, "5 cards" for flashcards, "4 questions" for a quiz. Empty
 * until the first one is complete, and for a format with no count. Counts only
 * finished lines, so a half-streamed line is never counted.
 */
export function studyNoteProgress(template: string, partial: string, title: string): string {
  const progress = STUDY_FORMAT_SPECS[templateKey(template)]?.progress;
  const text = finishedLines(partial);
  if (!progress || !text) return "";
  const count = progress.count(text, title);
  if (count <= 0) return "";
  return `${count} ${count === 1 ? progress.one : progress.many}`;
}

/** A flashcard as the flashcards template writes it: a callout whose title is the question. */
const FLASHCARD = /^> \[!question\]/gm;

/**
 * What each built-in study format is: its label and, where it has one, a
 * limit stated to the model, what the progress notice counts while it streams
 * and a tidy-up of the output. The one place a new format is added; the label,
 * the on-demand format list and the "stands alone in a new file" rule all
 * derive from it.
 */
const STUDY_FORMAT_SPECS: Record<
  string,
  {
    label: string;
    limit?: (source: string) => string;
    progress?: { count: (text: string, title: string) => number; one: string; many: string };
    finish?: (
      content: string,
      ctx: { random: () => number; title: string; quizSource?: QuizSourceContext }
    ) => string;
  }
> = {
  flash_cards: {
    label: "Flashcards",
    progress: { count: text => (text.match(FLASHCARD) ?? []).length, one: "card", many: "cards" },
    limit: source =>
      `HARD LIMIT for this content: write at most ${maxFlashcards(
        source
      )} cards, and fewer if the content has fewer distinct facts. Before you finish, drop any card that repeats a fact another card already tests, then set total to the number of cards you wrote.`,
  },
  quiz: {
    label: "Quiz",
    // A question counts once its answer has begun, in the same shape the shuffle reads.
    progress: { count: text => [...text.matchAll(QUIZ_QUESTION)].length, one: "question", many: "questions" },
    limit: source =>
      `HARD LIMIT for this content: write at most ${maxQuizQuestions(
        source
      )} questions, and fewer if the content has fewer distinct facts. Before you finish, drop any question that tests a fact another question already tests, then set total to the number of questions you wrote.`,
    finish: (content, { random, quizSource }) =>
      linkQuizContent(shuffleQuizOptions(endAnswerCallouts(content), random), quizSource),
  },
  // Depth and node count are enforced by buildMindMap, so nothing is stated to the model.
  mind_map: {
    label: "Mind map",
    progress: { count: mindMapBranchCount, one: "branch", many: "branches" },
    finish: (content, { title }) => buildMindMap(content, title),
  },
};

const FRONTMATTER_BLOCK = /^---\n([\s\S]*?)\n---(\n|$)/;

/** Adds `source: "[[lecture]]"` to the frontmatter (creating it if needed); keeps an existing `source`. */
export function withSourceProperty(content: string, sourceBasename: string): string {
  const line = `source: "[[${sourceBasename}]]"`;
  const match = content.match(FRONTMATTER_BLOCK);
  if (!match) return `---\n${line}\n---\n\n${content.replace(/^\n+/, "")}`;
  if (/^source\s*:/m.test(match[1])) return content;
  return content.replace(FRONTMATTER_BLOCK, `---\n${match[1]}\n${line}\n---${match[2]}`);
}

/** Line added to the lecture note pointing at the study note. */
export function studyNoteLink(template: string, studyBasename: string): string {
  return `**${studyNoteLabel(template)}:** [[${studyBasename}]]`;
}

/** Basename in a `source: "[[lecture]]"` frontmatter property: the note this one was generated from. */
export function studyNoteSource(noteContent: string): string | null {
  const block = noteContent.match(FRONTMATTER_BLOCK)?.[1];
  const match = block?.match(/^source\s*:\s*["']?\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]["']?\s*$/m);
  return match ? match[1].trim() : null;
}

/** Formats the on-demand command offers. The label comes from the template name. */
export const STUDY_FORMATS: ReadonlyArray<{ template: string; label: string }> = Object.entries(
  STUDY_FORMAT_SPECS
).map(([template, { label }]) => ({ template, label }));

const escapeForRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The `**Label:** [[target]]` part of a link line for one label, capturing the target without alias or heading. */
const linkLinePattern = (label: string, flags: string) =>
  new RegExp(`^\\*\\*${escapeForRegExp(label)}:\\*\\* \\[\\[([^\\]|#]+)(?:[#|][^\\]]*)?\\]\\]`, flags);

/**
 * Basename the lecture note links to for this format (from its
 * `**Label:** [[...]]` line, without any alias or heading), or null when it has no such line.
 * The link may be stale: check the file still exists before treating it as present.
 */
export function findStudyNoteLinkTarget(noteContent: string, template: string): string | null {
  const match = noteContent.match(linkLinePattern(studyNoteLabel(template), "m"));
  return match ? match[1].trim() : null;
}

/**
 * The note with its link line for this format pointing at the study note: an
 * existing line (even a stale one) is replaced in place, otherwise a line is
 * added above the backup footer. Never leaves two lines for one format.
 */
export function withStudyNoteLink(noteContent: string, template: string, studyBasename: string): string {
  if (findStudyNoteLinkTarget(noteContent, template) === studyBasename) return noteContent;
  const link = studyNoteLink(template, studyBasename);
  const existing = linkLinePattern(studyNoteLabel(template), "m");
  return existing.test(noteContent)
    ? noteContent.replace(existing, link)
    : appendBeforeBackupFooter(noteContent, link);
}

/** The text with every study-note link line removed: it is navigation, not content to study. */
export function stripStudyNoteLinks(text: string): string {
  return STUDY_FORMATS.reduce(
    (out, { label }) =>
      out.replace(new RegExp(`^\\*\\*${escapeForRegExp(label)}:\\*\\* \\[\\[[^\\n]*$\\n?`, "gm"), ""),
    text
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** True when `noteContent` links to the study note `basename` for any format. */
export function linksToStudyNote(noteContent: string, studyBasename: string): boolean {
  return STUDY_FORMATS.some(({ template }) => findStudyNoteLinkTarget(noteContent, template) === studyBasename);
}

/**
 * Templates whose output stands alone. When the manual "new file" format
 * creates one, the source audio and transcript must not be copied into it.
 */
export function keepsAudioSourceInNewFile(templateName: string): boolean {
  return !(templateKey(templateName) in STUDY_FORMAT_SPECS);
}
