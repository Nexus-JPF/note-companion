/**
 * Source links for quiz explanations.
 *
 * The quiz template asks the model to name, per question, the heading of the
 * source note the fact came from, as a machine marker on its own line:
 * `<!-- source: Memory cells -->`. The model only names a section; this code
 * checks the name against the real headings of the text the model was given
 * and writes the link itself. A name that does not match is dropped, and the
 * question stays: a link problem never costs a question.
 */

/**
 * A marker line as the template asks for it, inside the answer callout
 * (`> <!-- source: Memory cells -->`) or bare, as the `<details>` quiz wrote
 * it. Matched leniently on spacing and case. Group 1 is the empty `>` line
 * above it, if any, group 2 the `>` prefix, group 3 the heading it names.
 */
const MARKER_LINE = /(^[ \t]*>[ \t]*\n)?^([ \t]*(?:>[ \t]*)*)<!--[ \t]*source[ \t]*:([^\n]*?)-->[ \t]*(?:\n|$)/gim;
/** Anything that still looks like a marker after the pass above (inline or unclosed; never reaches past the end of its own line). */
const STRAY_MARKER = /<!--[ \t]*source\b[^\n]*?(?:-->|$)/gim;

/** What the marker line's prefix is replaced by: the callout's `> ` when it had one, nothing otherwise. */
const quotePrefix = (prefix: string): string => (prefix.includes(">") ? "> " : "");

/** Icon before the link. No word, so a quiz in any language reads the same. */
export const SOURCE_LINK_ICON = "🔗";

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/;

/** Characters Obsidian drops or breaks inside a heading link. */
const LINK_BREAKERS = /[#^[\]|]/g;

/**
 * A heading's text as plain words, as it goes after `#` in a link: wikilinks,
 * markdown links and emphasis marks removed, and the characters Obsidian
 * breaks on replaced by a space. Underscores, tildes and equals signs inside
 * a word are kept (`snake_case`), since only the wrapping marks are emphasis.
 */
function plainHeading(raw: string): string {
  return raw
    .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`]+|~{2,}|={2,}/g, "")
    .replace(/(?<![\p{L}\p{N}])_+|_+(?![\p{L}\p{N}])/gu, "")
    .replace(LINK_BREAKERS, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const fold = (text: string): string => text.normalize("NFC").toLocaleLowerCase();

/** What two headings are compared on: plain words, NFC, case-folded. */
const comparable = (raw: string): string => fold(plainHeading(raw));

/**
 * Level 2 sections of the lecture template that repeat or follow the content,
 * so citing under them is circular or pointless. The template translates its
 * section names into the language of the note; English and French are listed
 * (French is the documented example). In another language the level rule below
 * still excludes the sections themselves, and the template never writes
 * level 3 headings under them.
 */
const NON_SOURCE_SECTIONS = new Set([
  "summary",
  "questions to review",
  "open questions",
  "assignments",
  "résumé",
  "questions à réviser",
  "questions ouvertes",
  "devoirs",
]);

/**
 * Headings a question may cite, in document order, as the text to put after
 * `#` in a link. Only level 3 and deeper, which is where the template puts the
 * concept and topic headings (the title and the section headings are level 1
 * or 2), and never under a section in NON_SOURCE_SECTIONS.
 */
export function citableHeadings(source: string): string[] {
  const out: string[] = [];
  let inFence = false;
  let excluded = false;
  for (const line of source.split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(HEADING);
    if (!match) continue;
    const text = plainHeading(match[2]);
    if (match[1].length <= 2) {
      excluded = match[1].length === 2 && NON_SOURCE_SECTIONS.has(fold(text));
      continue;
    }
    if (text && !excluded) out.push(text);
  }
  return out;
}

/** The link for a heading the model named, or null when it matches no citable heading. Duplicates resolve to the first. */
export function sourceLinkFor(named: string, headings: string[], sourceBasename: string): string | null {
  const wanted = comparable(named.replace(/^#+\s*/, ""));
  if (!wanted) return null;
  const heading = headings.find(h => comparable(h) === wanted);
  return heading ? `[[${sourceBasename}#${heading}]]` : null;
}

/** Collapses blank-line runs and drops empty `>` lines left at the end of a callout where a marker was removed. */
const collapseBlankLines = (text: string): string =>
  text.replace(/(?:\n>[ \t]*)+(?=\n\n|\n?$)/g, "").replace(/\n{3,}/g, "\n\n");

/** The content without any source marker. */
export function stripSourceMarkers(content: string): string {
  return collapseBlankLines(content.replace(MARKER_LINE, "").replace(STRAY_MARKER, ""));
}

/** Counts of what happened to the markers, to log how well the model follows the rule. */
export interface SourceLinkStats {
  kept: number;
  dropped: number;
}

/**
 * Replaces every marker line with `🔗 [[Source#Heading]]` when its heading is
 * real, and removes it otherwise. Any marker left in odd shape is stripped, so
 * no raw marker can reach the note. Never throws away anything but markers.
 */
export function linkQuizSources(
  content: string,
  headings: string[],
  sourceBasename: string
): { content: string; stats: SourceLinkStats } {
  const stats: SourceLinkStats = { kept: 0, dropped: 0 };
  const linked = content.replace(MARKER_LINE, (_line, gap: string | undefined, prefix: string, named: string) => {
    const link = sourceLinkFor(named, headings, sourceBasename);
    if (!link) {
      // The empty `>` line that separated the marker from the explanation goes with it.
      stats.dropped++;
      return "";
    }
    stats.kept++;
    return `${gap ?? ""}${quotePrefix(prefix)}${SOURCE_LINK_ICON} ${link}\n`;
  });
  const out = linked.replace(STRAY_MARKER, () => {
    stats.dropped++;
    return "";
  });
  return { content: collapseBlankLines(out), stats };
}
