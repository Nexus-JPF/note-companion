import {
  buildMindMap,
  cleanNodeText,
  limitMindMapBranches,
  MIND_MAP_MAX_BRANCHES,
  MIND_MAP_MAX_DEPTH,
  MIND_MAP_MAX_NODES,
  mindMapBranchCount,
} from "./mind-map";

/** Longest shortened label: the 90-character cap plus the "…". */
const MAX_SHORTENED_CHARS = 91;

/** The diagram as `depth text` lines (root is depth 0), whatever the node syntax. */
function tree(out: string): string[] {
  return out
    .split("\n")
    .filter(l => /^\s+(root\(\(|n\d+\[)"/.test(l))
    .map(l => {
      const depth = (l.match(/^ */)![0].length - 2) / 2;
      return `${depth} ${l.match(/"(.*)"/)![1]}`;
    });
}

describe("cleanNodeText", () => {
  it("removes what breaks Mermaid's mindmap parser", () => {
    expect(cleanNodeText('**Memory (B cells)** [x] "quoted" {a} #tag')).toBe("Memory B cells x quoted a #tag");
    expect(cleanNodeText("Cause: fever; pain")).toBe("Cause - fever, pain");
    expect(cleanNodeText("A <b>bold</b> idea %% comment")).toBe("A bold idea comment");
  });

  it("strips emphasis markers but keeps characters that belong to a term", () => {
    expect(cleanNodeText("**bold** and *italic* and _under_ and __strong__")).toBe("bold and italic and under and strong");
    expect(cleanNodeText("snake_case names and C# and __init__ and a_b")).toBe("snake_case names and C# and init and a_b");
    expect(cleanNodeText("C++ and x ~ y")).toBe("C++ and x ~ y");
  });

  it("keeps the readable part of links, and hyphens and apostrophes", () => {
    expect(cleanNodeText("[[Antibody|Antibodies]] and [site](https://x.y)")).toBe("Antibodies and site");
    expect(cleanNodeText("l'immunité adaptative long-term")).toBe("l'immunité adaptative long-term");
  });

  it("shortens a long label at a word boundary", () => {
    const out = cleanNodeText("antibodies neutralise pathogens circulating throughout bloodstream lymphatic tissues mucosal surfaces everywhere");
    expect(out.length).toBeLessThanOrEqual(MAX_SHORTENED_CHARS);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/ …$/);
  });

  it("limits a label to a few words", () => {
    expect(cleanNodeText("a b c d e f g h i j k l m n o p")).toBe("a b c d e f g h i j k l m n…");
  });

  it("returns empty when nothing readable is left", () => {
    expect(cleanNodeText("()[]:")).toBe("");
  });
});

describe("buildMindMap", () => {
  it("wraps a clean outline in a mindmap block with one root", () => {
    const out = buildMindMap("- Vaccines\n  - Innate\n    - Fever\n  - Adaptive\n    - Memory", "Lecture");
    expect(out.split("\n").slice(0, 3)).toEqual(["```mermaid", "mindmap", '  root(("Vaccines"))']);
    expect(out.endsWith("\n```")).toBe(true);
    expect(tree(out)).toEqual(["0 Vaccines", "1 Innate", "2 Fever", "1 Adaptive", "2 Memory"]);
  });

  it("quotes every node so hyphens and punctuation parse on old Mermaid", () => {
    const out = buildMindMap("- Immune memory\n  - form long-term memory\n  - Vaccine-response sequence", "T");
    expect(out).toContain('n1["form long-term memory"]');
    expect(out).toContain('n2["Vaccine-response sequence"]');
  });

  it("reads 4-space and tab indents the same way", () => {
    const four = buildMindMap("- A\n    - B\n        - C\n    - D", "T");
    const tabs = buildMindMap("- A\n\t- B\n\t\t- C\n\t- D", "T");
    expect(four).toBe(tabs);
    expect(tree(four)).toEqual(["0 A", "1 B", "2 C", "1 D"]);
  });

  it("accepts a root-less outline by using the note title as the root", () => {
    const out = buildMindMap("- Innate\n  - Fever\n- Adaptive\n  - Memory", "Immunity (week 3)");
    expect(tree(out)).toEqual(["0 Immunity week 3", "1 Innate", "2 Fever", "1 Adaptive", "2 Memory"]);
  });

  it("keeps the deepest level of a root-less outline when it adds the title as root", () => {
    const out = buildMindMap("- A\n  - B\n    - C\n- D", "Title");
    expect(tree(out)).toEqual(["0 Title", "1 A", "2 B", "3 C", "1 D"]);
    // An outline that already has a root is still cut at three levels below it.
    expect(tree(buildMindMap("- R\n  - A\n    - B\n      - C\n        - E", "T"))).toEqual(["0 R", "1 A", "2 B", "3 C"]);
  });

  it("never produces two roots", () => {
    const out = buildMindMap("- One\n  - a\n- Two\n  - b\n- Three", "Title");
    expect(out.match(/root\(\(/g)).toHaveLength(1);
    expect(tree(out)[0]).toBe("0 Title");
    expect(tree(out).filter(l => l.startsWith("0 "))).toHaveLength(1);
  });

  it("keeps a heading as the root when the bullets hang below it", () => {
    const out = buildMindMap("# Topic\n- A\n  - a1\n- B", "Title");
    expect(tree(out)).toEqual(["0 Topic", "1 A", "2 a1", "1 B"]);
  });

  it("drops levels deeper than the cap", () => {
    const out = buildMindMap("- R\n  - L1\n    - L2\n      - L3\n        - L4\n          - L5", "T");
    expect(tree(out)).toEqual(["0 R", "1 L1", "2 L2", "3 L3"]);
    expect(MIND_MAP_MAX_DEPTH).toBe(3);
  });

  it("caps the node count and keeps every top-level branch", () => {
    const first = Array.from({ length: 60 }, (_, i) => `    - leaf ${i}`).join("\n");
    const out = tree(buildMindMap(`- R\n  - First\n${first}\n  - Second\n    - last leaf`, "T"));
    expect(out.length).toBeLessThanOrEqual(MIND_MAP_MAX_NODES);
    expect(out).toContain("1 Second");
  });

  it("sanitises every node and survives a messy model answer", () => {
    const messy = [
      "```markdown",
      "- **Immune system (overview)**",
      "",
      "   * Innate: first line",
      "       1. [[Fever]]",
      '   * "Adaptive" - memory',
      "```",
    ].join("\n");
    const out = buildMindMap(messy, "T");
    expect(tree(out)).toEqual([
      "0 Immune system overview",
      "1 Innate - first line",
      "2 Fever",
      "1 Adaptive - memory",
    ]);
  });

  it("drops a node with no readable text together with what hangs below it", () => {
    const out = tree(buildMindMap("- R\n  - ()\n    - hidden\n  - Kept\n  - Also kept", "T"));
    expect(out).toEqual(["0 R", "1 Kept", "1 Also kept"]);
  });

  it("falls back to a nested list when there is too little for a map", () => {
    expect(buildMindMap("- Only\n  - One child", "T")).toBe("- Only\n  - One child");
  });

  it("returns nothing when no line has readable text, so the caller reports an empty note", () => {
    expect(buildMindMap("()", "T")).toBe("");
    expect(buildMindMap("  \n", "T")).toBe("");
  });
});

// Output of a real run (gpt-5.4-nano, template as shipped) on the "How Vaccines Train the Immune System" lecture note.
const REAL_OUTLINE = `- How vaccines train immune system
  - Vaccines harmless preview of a pathogen
  - Innate immune system fast general
    - does not remember past infections
  - Adaptive immune system specific memory
    - taking several days
  - Memory cells survive for years
  - Memory cells respond in hours
  - Antigen specific part of a pathogen
  - Immune response steps
    - Vaccine delivers antigen or instructions
    - Dendritic cells pick up the antigen
    - Helper T cells activate B cells
    - B cells multiply and produce antibodies
    - Some of the cells become memory cells
  - Main vaccine types
    - Live attenuated
      - weakened version of the pathogen
    - Inactivated
      - killed pathogen
    - Subunit
      - piece of the pathogen
    - Messenger RNA
      - genetic instructions so cells make antigen
  - Herd immunity
    - Herd immunity occurs when enough people immune
    - pathogen can no longer spread easily
    - required threshold depends on contagiousness
      - About 95% immune for measles
  - Why boosters exist
    - Antibody levels naturally decline over time
    - Some pathogens change
    - Influenza mutates often
      - flu vaccine updated every year`;

describe("buildMindMap on real model output", () => {
  it("keeps one root, the hyphenated terms and every branch the model wrote", () => {
    const out = buildMindMap(REAL_OUTLINE, "How Vaccines Train the Immune System");
    const nodes = tree(out);
    expect(nodes.filter(l => l.startsWith("0 "))).toEqual(["0 How vaccines train immune system"]);
    expect(nodes.filter(l => l.startsWith("1 ")).length).toBe(REAL_OUTLINE.split("\n").filter(l => /^ {2}- /.test(l)).length);
    expect(nodes.length).toBeLessThanOrEqual(MIND_MAP_MAX_NODES);
    expect(out).toContain('"Main vaccine types"');
  });
});

/** A one-root outline with `n` branches, each with one point. */
const outlineWith = (n: number) =>
  ["- Immune system", ...Array.from({ length: n }, (_, i) => `  - Branch ${i + 1}\n    - Point ${i + 1}`)].join("\n");

describe("mindMapBranchCount", () => {
  it("counts top-level branches under the root", () => {
    expect(mindMapBranchCount(outlineWith(9), "T")).toBe(9);
    expect(mindMapBranchCount(outlineWith(7), "T")).toBe(7);
  });

  it("counts the model's top-level nodes when the title is added as root", () => {
    expect(mindMapBranchCount("- A\n  - a1\n- B\n  - b1", "Lecture")).toBe(2);
  });

  it("is 0 for an outline with no readable text", () => {
    expect(mindMapBranchCount("- ()\n", "T")).toBe(0);
  });
});

describe("limitMindMapBranches", () => {
  const run = (outline: string, regenerate: (m: string) => Promise<string>) => {
    const warnings: string[] = [];
    return limitMindMapBranches({ outline, title: "T", regenerate, onWarn: m => warnings.push(m) }).then(out => ({
      out,
      warnings,
    }));
  };

  it("keeps an outline at the cap without asking again", async () => {
    const regenerate = jest.fn();
    const { out, warnings } = await run(outlineWith(MIND_MAP_MAX_BRANCHES), regenerate);
    expect(out).toBe(outlineWith(7));
    expect(regenerate).not.toHaveBeenCalled();
    expect(warnings).toEqual([]);
  });

  it("regenerates once over the cap, naming the limit, and uses the better outline", async () => {
    const regenerate = jest.fn(async (_message: string) => outlineWith(6));
    const { out, warnings } = await run(outlineWith(9), regenerate);
    expect(regenerate).toHaveBeenCalledTimes(1);
    expect(regenerate.mock.calls[0][0]).toContain("9 main branches");
    expect(regenerate.mock.calls[0][0]).toContain("at most 7");
    expect(out).toBe(outlineWith(6));
    expect(warnings).toEqual([]);
  });

  it("keeps the retry with fewer branches and warns when it is still over", async () => {
    const regenerate = jest.fn(async (_message: string) => outlineWith(8));
    const { out, warnings } = await run(outlineWith(9), regenerate);
    expect(regenerate).toHaveBeenCalledTimes(1);
    expect(out).toBe(outlineWith(8));
    expect(warnings).toHaveLength(1);
  });

  it("keeps the first outline, without merging any branch, when the retry is no better", async () => {
    const first = outlineWith(9);
    const { out, warnings } = await run(first, async () => outlineWith(11));
    expect(out).toBe(first);
    expect(tree(buildMindMap(out, "T")).filter(l => l.startsWith("1 "))).toHaveLength(9);
    expect(warnings).toHaveLength(1);
  });

  it("keeps the first outline when the retry fails or is empty", async () => {
    const first = outlineWith(9);
    expect((await run(first, async () => { throw new Error("network"); })).out).toBe(first);
    expect((await run(first, async () => "")).out).toBe(first);
  });
});

describe("a wide map shaped like the 3.6.53 French lecture", () => {
  // Root, 9 branches, 33 nodes, depth 3, as in the map that was too wide to read. The root and
  // branch names are the real ones; the points under them are written here, not the original text.
  const WIDE = [
    "- Entraînement du système immunitaire",
    "  - Vaccin\n    - Antigène affaibli\n    - Réaction en quelques minutes ou quelques heures",
    "  - Immunité innée\n    - Réponse immédiate\n      - Fièvre\n    - Cellules phagocytaires",
    "  - Immunité adaptative\n    - Réponse en quelques heures à quelques jours\n    - Spécifique à l'antigène",
    "  - Antigène\n    - Reconnu par les anticorps",
    "  - Lymphocytes B\n    - Produisent des anticorps\n    - Plasmocytes",
    "  - Lymphocytes T\n    - T auxiliaires\n    - T cytotoxiques",
    "  - Cellules dendritiques\n    - Présentent l'antigène",
    "  - Cellules mémoire\n    - Réponse plus rapide\n    - Durée de plusieurs années",
    "  - Nouvelle exposition\n    - Réponse secondaire",
  ].join("\n");

  it("is over the branch limit, which is what the retry reacts to", () => {
    expect(mindMapBranchCount(WIDE, "Cours")).toBe(9);
    expect(mindMapBranchCount(WIDE, "Cours")).toBeGreaterThan(MIND_MAP_MAX_BRANCHES);
  });

  it("keeps a range whole through the cleaning of node text", () => {
    const out = buildMindMap(WIDE, "Cours");
    expect(out).toContain('["Réaction en quelques minutes ou quelques heures"]');
    expect(out).toContain('["Réponse en quelques heures à quelques jours"]');
  });
});

describe("labels that hold a range", () => {
  // The map a user got in 3.6.54 from a French lecture: the root, the seven branches and the points
  // under "Cellules mémoire" as they came out of the model. Its last point was drawn as
  // "Quelques heures à quelques jours au lieu de plusieurs…", losing the end of the range.
  const REAL_FR_OUTLINE = [
    "- Système immunitaire et vaccins",
    "  - Vaccin",
    "  - Immunité innée",
    "  - Immunité adaptative",
    "  - Antigène",
    "  - Lymphocytes B",
    "  - Lymphocytes T",
    "  - Cellules mémoire",
    "    - Survivent pendant des années",
    "    - Cellules activées",
    "    - Nouvelle exposition au véritable agent pathogène",
    "    - Quelques heures à quelques jours au lieu de plusieurs semaines",
  ].join("\n");
  const RANGE = "Quelques heures à quelques jours au lieu de plusieurs semaines";

  it("draws every label of the real French map unchanged", () => {
    const labels = REAL_FR_OUTLINE.split("\n").map(l => l.replace(/^\s*- /, ""));
    expect(tree(buildMindMap(REAL_FR_OUTLINE, "Cours")).map(l => l.slice(2))).toEqual(labels);
    expect(cleanNodeText(RANGE)).toBe(RANGE);
  });

  it("keeps a long label whole rather than cut through a range after the plain cap", () => {
    const label = `Réponse immunitaire secondaire des cellules mémoire, ${RANGE.toLowerCase()}`;
    expect(label.length).toBeGreaterThan(90);
    expect(cleanNodeText(label)).toBe(label);
  });

  it("cuts before the range, never inside it, when the label is too long even for a range", () => {
    const label =
      "Mémoire immunitaire durable des lymphocytes B et T, réponse en quelques heures à quelques jours au lieu de plusieurs semaines après la vaccination";
    expect(label.length).toBeGreaterThan(140);
    expect(cleanNodeText(label)).toBe("Mémoire immunitaire durable des lymphocytes B et T, réponse…");
  });

  it("cuts before a chain of ranges, not between its links", () => {
    const label =
      "Les cellules mémoire répondent en quelques heures à quelques jours au lieu de plusieurs semaines lors d'une nouvelle exposition au véritable agent pathogène";
    // Cutting just before "au lieu de" would leave "en quelques heures…", one end of the first range.
    expect(cleanNodeText(label)).toBe("Les cellules mémoire répondent…");
  });

  it("keeps the whole range when the label opens with it and is too long", () => {
    const label = `${RANGE} pour la réponse secondaire des lymphocytes B et T mémoire après la vaccination contre la grippe`;
    expect(label.length).toBeGreaterThan(140);
    const out = cleanNodeText(label);
    expect(out.startsWith(RANGE)).toBe(true);
    expect(out.endsWith("…")).toBe(true);
  });

  it("still shortens a long label with no range at the new cap", () => {
    const label =
      "Les cellules dendritiques capturent l'antigène dans les tissus périphériques et migrent vers les ganglions lymphatiques";
    const out = cleanNodeText(label);
    expect(out).toBe("Les cellules dendritiques capturent l'antigène dans les tissus périphériques et migrent…");
    expect(out.length).toBeLessThanOrEqual(MAX_SHORTENED_CHARS);
  });

  it("cuts a label at the plain cap when à, to, ou or or is an ordinary word, not a range", () => {
    const fr =
      "Les cellules dendritiques capturent l'antigène dans les tissus et le présentent à des lymphocytes T naïfs voisins";
    const en =
      "Dendritic cells capture the antigen in peripheral tissues and then present it to naive T lymphocytes nearby";
    for (const label of [fr, en]) {
      const out = cleanNodeText(label);
      expect(out.endsWith("…")).toBe(true);
      expect(out.length).toBeLessThanOrEqual(MAX_SHORTENED_CHARS);
    }
    expect(cleanNodeText("B or T lymphocytes recognise the antigen through receptors on their surface and multiply quickly")).toMatch(/…$/);
  });

  it("knows spelled-out numbers from eleven to the tens, in French and English", () => {
    // The two labels from the PR 610 review, cut as "...en onze à…" before.
    const fr = "Les lymphocytes mémoire répondent très vite lors d'une nouvelle exposition, en onze à quinze jours après le contact";
    const en = "Memory lymphocytes respond very fast on a new exposure to the real pathogen, in eleven to fifteen days after contact";
    expect(cleanNodeText(fr)).toBe(fr);
    expect(cleanNodeText(en)).toBe(en);
  });

  it("does not take the articles un and une for amounts unless the other end is a plain amount", () => {
    const articles = "Les lymphocytes B de la mémoire reconnaissent un antigène grâce à un récepteur membranaire bien précis";
    expect(cleanNodeText(articles)).toMatch(/…$/);
    const amount = "Après une seconde exposition à l'agent pathogène, les lymphocytes mémoire répondent en un à deux jours seulement";
    expect(cleanNodeText(amount)).toBe(amount);
  });

  it("never goes past the range cap or adds a stray … when a long chain of ranges opens the label", () => {
    const label =
      "Deux à trois jours ou quatre à cinq jours ou six à sept jours ou huit à neuf jours ou dix à onze jours ou douze à treize jours ou quatorze à quinze jours ou seize";
    expect(label.length).toBeGreaterThan(140);
    const out = cleanNodeText(label);
    expect(out.length).toBeLessThanOrEqual(141);
    expect(out.endsWith("…")).toBe(true);
    expect(label.startsWith(out.slice(0, -1))).toBe(true);
  });

  it("keeps English ranges whole where the plain cap would cut them", () => {
    // The 14-word cap falls between "minutes" and "to hours", and between "days" and "instead of weeks".
    const fromTo = "Once memory cells exist in the body the secondary immune response arrives from minutes to hours";
    const insteadOf = "Thanks to memory cells the secondary immune response to the real pathogen takes days instead of weeks";
    expect(fromTo.split(" ").length).toBeGreaterThan(14);
    expect(insteadOf.split(" ").length).toBeGreaterThan(14);
    expect(cleanNodeText(fromTo)).toBe(fromTo);
    expect(cleanNodeText(insteadOf)).toBe(insteadOf);
  });
});
