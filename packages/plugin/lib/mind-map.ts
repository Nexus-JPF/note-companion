/**
 * Mind map study note: the model writes an indented outline, this turns it
 * into a Mermaid `mindmap` block. Mermaid's mindmap syntax breaks on
 * parentheses, brackets, quotes, colons, a second root or odd indentation, and
 * a model gets those wrong now and then, so everything structural is done
 * here: node text is cleaned, there is exactly one root, depth and node count
 * are capped. An outline that cannot make a diagram becomes a plain nested
 * list rather than an error.
 */

/** Levels below the root that are drawn. */
export const MIND_MAP_MAX_DEPTH = 3;
/** Nodes drawn, root included. A bigger map is unreadable. */
export const MIND_MAP_MAX_NODES = 40;
/** Top-level branches a reader can take in. The prompt asks for this; the code checks it. */
export const MIND_MAP_MAX_BRANCHES = 7;
/**
 * A node is a label, not a sentence. The prompt asks for two to six words, and a range a few more;
 * these caps only catch a label that turned into a sentence. Mermaid wraps a long label onto several
 * lines, so a few extra characters cost height, not width.
 */
const MAX_NODE_CHARS = 90;
const MAX_NODE_WORDS = 14;
/**
 * A label whose cut would land inside a range is kept whole up to this length. Cutting there drops
 * the end of the range ("a few hours to a few days instead of several…"), and one end alone reads
 * as a different fact. Past this, the cut moves outside the range instead.
 */
const MAX_RANGE_NODE_CHARS = 140;
/** Words that join the two ends of a range, in French and English. */
const RANGE_CONNECTOR = /\s(?:à|ou|au lieu de|to|or|instead of)\s/gi;
/** Words on each side of a connector taken as the two ends of the range. */
const RANGE_END_WORDS = 3;
/**
 * A number, an amount or a unit of time. A connector joins a range only when each side holds one
 * ("quelques heures à quelques jours", "days instead of weeks"); "à", "to", "ou" and "or" are
 * otherwise everyday words ("present it to T cells"), and a label holding one is cut as usual.
 * Compound numbers ("dix-sept", "quatre-vingts", "twenty-one") match on their first part.
 */
const QUANTITY_WORD = new RegExp(
  "^(\\d.*|" +
    // French
    "deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingts?|trente|" +
    "quarante|cinquante|soixante|septante|huitante|nonante|cents?|mille|milliers?|millions?|milliards?|" +
    "dizaines?|douzaines?|centaines?|quelques|plusieurs|" +
    "secondes?|minutes?|heures?|jours?|semaines?|mois|ans|années?|" +
    // English
    "two|three|four|five|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|" +
    "eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|" +
    "millions?|billions?|dozens?|few|several|many|" +
    "seconds?|hours?|days?|weeks?|months?|years?" +
    ")(-[\\p{L}-]+)?$",
  "iu"
);
/**
 * "un", "une" and "one" are amounts in "un à deux jours" but articles or pronouns in "un antigène
 * grâce à un récepteur", so they count only when the other end of the range holds a plain amount.
 */
const ARTICLE_QUANTITY_WORD = /^(un|une|one)$/i;
/** Root plus at least two branches, or it is a list with a title, not a map. */
const MIN_NODES = 3;

interface OutlineNode {
  text: string;
  depth: number;
}

const BULLET = /^([-*+]|\d+[.)])\s+/;

/** Node text that Mermaid's mindmap parser accepts. Empty when nothing is left. */
export function cleanNodeText(raw: string): string {
  let text = raw
    .replace(/\[\[([^\]]*)\]\]/g, (_m, inner: string) => inner.split("|").pop() ?? "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>/g, " ")
    // Emphasis markers only (Mermaid draws `_x_` and `**x**` as formatting); a `_`, `*`, `~` or `#`
    // inside a term, as in snake_case or C#, is part of the term and parses fine in a quoted node.
    .replace(/\*\*|__|~~|`/g, "")
    .replace(/(^|[\s(])([*_])(\S(?:[^*_]*\S)?)\2(?=[\s).,;:!?]|$)/g, "$1$3")
    .replace(/%%/g, "")
    .replace(/:/g, " - ")
    .replace(/;/g, ",")
    .replace(/["()[\]{}<>\\|]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[-–—\s]+|[-–—\s]+$/g, "")
    .trim();
  return shortenLabel(text);
}

/** Character positions in a label, end excluded. */
interface Span {
  start: number;
  end: number;
}

/** How strongly words read as an amount: 2 for a plain amount, 1 for "un"/"une"/"one" alone, 0 for none. */
function quantityLevel(words: string[]): number {
  const bare = words.map(w => w.replace(/^[^\p{L}\d]+|[^\p{L}\d%]+$/gu, ""));
  if (bare.some(w => QUANTITY_WORD.test(w))) return 2;
  return bare.some(w => ARTICLE_QUANTITY_WORD.test(w)) ? 1 : 0;
}

/**
 * The range around a connector, RANGE_END_WORDS words on each side of it, or null when one side
 * holds no quantity and the connector is an ordinary word.
 */
function rangeAround(text: string, at: number, length: number): Span | null {
  const before = text.slice(0, at).split(" ");
  const after = text.slice(at + length).split(" ");
  const left = quantityLevel(before.slice(-RANGE_END_WORDS));
  const right = quantityLevel(after.slice(0, RANGE_END_WORDS));
  if (Math.min(left, right) < 1 || Math.max(left, right) < 2) return null;
  return {
    start: before.slice(0, -RANGE_END_WORDS).join(" ").length,
    end: text.length - after.slice(RANGE_END_WORDS).join(" ").length,
  };
}

/**
 * A cut position that splits no range. Ranges can chain ("a few hours to a few days instead of
 * several weeks"), so the cut walks back to the start of the first one; when that chain opens the
 * label, it walks forward to the end of the last one instead.
 */
function cutOutsideRanges(text: string, cut: number, rangeSplitAt: (at: number) => Span | undefined): number {
  let back = cut;
  for (let r = rangeSplitAt(back); r; r = rangeSplitAt(back)) back = r.start;
  if (back > 0) return back;
  let forward = cut;
  for (let r = rangeSplitAt(forward); r; r = rangeSplitAt(forward)) forward = r.end;
  // A chain of ranges longer than the range cap cannot be kept whole: cut it at that cap.
  if (forward > MAX_RANGE_NODE_CHARS) return text.slice(0, MAX_RANGE_NODE_CHARS).lastIndexOf(" ");
  return forward;
}

/**
 * The label within the word and character caps, ending in "…" when cut. A cut never drops the far
 * end of a range: such a label is kept whole up to MAX_RANGE_NODE_CHARS, and past that it is cut
 * outside the range, so what is left still states complete facts.
 */
function shortenLabel(text: string): string {
  const words = text.split(" ");
  let cut = text.length;
  if (words.length > MAX_NODE_WORDS) cut = words.slice(0, MAX_NODE_WORDS).join(" ").length;
  if (cut > MAX_NODE_CHARS) {
    const lastSpace = text.slice(0, MAX_NODE_CHARS).lastIndexOf(" ");
    cut = Math.max(lastSpace, MAX_NODE_CHARS / 2);
  }
  if (cut >= text.length) return text;

  const ranges = [...text.matchAll(RANGE_CONNECTOR)]
    .map(m => rangeAround(text, m.index ?? 0, m[0].length))
    .filter((r): r is Span => r !== null);
  const rangeSplitAt = (at: number) => ranges.find(r => r.start < at && at < r.end);
  if (rangeSplitAt(cut)) {
    if (text.length <= MAX_RANGE_NODE_CHARS) return text;
    cut = cutOutsideRanges(text, cut, rangeSplitAt);
  }
  // Nothing is dropped when the cut reaches the end, so there is nothing to mark with "…".
  return cut >= text.length ? text : `${text.slice(0, cut).trim()}…`;
}

/** Outline lines to nodes. Depth comes from relative indentation, so 2, 4 or tab indents all work. */
function parseOutline(raw: string): OutlineNode[] {
  const nodes: OutlineNode[] = [];
  const stack: number[] = [];
  // Subtree of a node whose text came out empty is dropped with it.
  let skipBelow: number | null = null;

  for (const line of raw.replace(/\r/g, "").split("\n")) {
    if (!line.trim() || /^\s*(```|---\s*$)/.test(line)) continue;
    const indent = (line.match(/^[ \t]*/)?.[0] ?? "").replace(/\t/g, "    ").length;
    const heading = /^\s*#{1,6}\s+/.test(line);
    const body = line.trim().replace(/^#{1,6}\s+/, "").replace(BULLET, "");

    // A stray heading is a title: depth 0, and the bullets after it hang below it.
    while (stack.length && (heading || stack[stack.length - 1] >= indent)) stack.pop();
    const depth = stack.length;
    stack.push(heading ? -1 : indent);

    if (skipBelow !== null) {
      if (depth > skipBelow) continue;
      skipBelow = null;
    }
    const text = cleanNodeText(body);
    if (!text) {
      skipBelow = depth;
      continue;
    }
    nodes.push({ text, depth });
  }
  return nodes;
}

/**
 * One root at depth 0 and every other node below it. A single top-level node is
 * the root; several get `fallbackRoot` (the note's title) as their root, so a
 * missing or doubled root never reaches Mermaid.
 */
function withSingleRoot(nodes: OutlineNode[], fallbackRoot: string): { nodes: OutlineNode[]; addedRoot: boolean } {
  if (nodes.filter(n => n.depth === 0).length === 1) return { nodes, addedRoot: false };
  const root = cleanNodeText(fallbackRoot) || "Mind map";
  return { nodes: [{ text: root, depth: 0 }, ...nodes.map(n => ({ ...n, depth: n.depth + 1 }))], addedRoot: true };
}

/** Nodes within the depth and count caps. Breadth first, so no top-level branch is lost to a long earlier one. */
function capNodes(nodes: OutlineNode[], maxDepth: number): OutlineNode[] {
  const shallow = nodes.map((n, index) => ({ ...n, index })).filter(n => n.depth <= maxDepth);
  const keep = new Set(
    [...shallow]
      .sort((a, b) => a.depth - b.depth || a.index - b.index)
      .slice(0, MIND_MAP_MAX_NODES)
      .map(n => n.index)
  );
  return shallow.filter(n => keep.has(n.index));
}

const nestedList = (nodes: OutlineNode[]) =>
  nodes.map(n => `${"  ".repeat(n.depth)}- ${n.text}`).join("\n");

/**
 * Every node is written as `id["text"]`: plain node text fails to parse on
 * Mermaid 10.2 (the oldest Obsidian with mindmap) as soon as it holds a
 * hyphen, as "long-term" does, while quoted text takes any of it.
 */
function mermaidBlock(nodes: OutlineNode[]): string {
  const [root, ...rest] = nodes;
  const lines = rest.map((n, i) => `${"  ".repeat(n.depth + 1)}n${i + 1}["${n.text}"]`);
  return ["```mermaid", "mindmap", `  root(("${root.text}"))`, ...lines, "```"].join("\n");
}

/**
 * The finished note body for a mind map outline written by the model: a
 * ```mermaid mindmap block, or a nested bullet list when the outline is too
 * thin to draw. Empty when no outline line has any readable text, so the caller
 * reports an empty note rather than saving unreadable text as a mind map.
 */
export function buildMindMap(outline: string, fallbackRoot: string): string {
  const parsed = parseOutline(outline);
  if (parsed.length === 0) return "";

  // A title root added here sits one level above what the model wrote, so allow one more level
  // rather than cut off the deepest level of an outline that was within the limit.
  const { nodes: rooted, addedRoot } = withSingleRoot(parsed, fallbackRoot);
  const nodes = capNodes(rooted, MIND_MAP_MAX_DEPTH + (addedRoot ? 1 : 0));
  return nodes.length >= MIN_NODES ? mermaidBlock(nodes) : nestedList(nodes);
}

/** Top-level branches that would be drawn for this outline. */
export function mindMapBranchCount(outline: string, fallbackRoot: string): number {
  const parsed = parseOutline(outline);
  if (parsed.length === 0) return 0;
  const { nodes: rooted, addedRoot } = withSingleRoot(parsed, fallbackRoot);
  return capNodes(rooted, MIND_MAP_MAX_DEPTH + (addedRoot ? 1 : 0)).filter(n => n.depth === 1).length;
}

/** Added to the template when the outline came back with too many branches. */
export function mindMapBranchLimitMessage(count: number): string {
  return `Your previous outline had ${count} main branches. The limit is ${MIND_MAP_MAX_BRANCHES}: write the outline again with at most ${MIND_MAP_MAX_BRANCHES} main branches, merging small topics under the branch they belong to. Keep every other rule.`;
}

/**
 * Holds the outline to MIND_MAP_MAX_BRANCHES. Over the limit, the model is
 * asked once more with the limit named. If that is still over, the answer with
 * fewer branches is kept as it is and a warning is logged: moving a branch
 * under its neighbour in code would state a grouping the content never made,
 * and a wide map is still true, and the viewer can zoom and pan it. Never
 * throws; a failed retry keeps the first outline.
 */
export async function limitMindMapBranches(params: {
  outline: string;
  title: string;
  regenerate: (message: string) => Promise<string>;
  onWarn?: (message: string, detail?: unknown) => void;
}): Promise<string> {
  const { outline, title, regenerate, onWarn } = params;
  const count = mindMapBranchCount(outline, title);
  if (count <= MIND_MAP_MAX_BRANCHES) return outline;

  try {
    const retry = await regenerate(mindMapBranchLimitMessage(count));
    const retryCount = mindMapBranchCount(retry, title);
    if (retryCount > 0 && retryCount < count) {
      if (retryCount > MIND_MAP_MAX_BRANCHES) {
        onWarn?.("Mind map still has too many branches after a retry; kept as is", { count: retryCount });
      }
      return retry;
    }
  } catch (error) {
    onWarn?.("Mind map branch retry failed; kept the first outline", error);
  }
  onWarn?.("Mind map has too many branches; kept as is", { count });
  return outline;
}
