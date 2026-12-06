import { readFileSync } from "fs";
import { join } from "path";
import { citableHeadings, linkQuizSources, sourceLinkFor, stripSourceMarkers } from "./quiz-source-links";
import { finishStudyContent, stripStudyNoteLinks } from "./study-note";
import { stripAudioSource } from "../lib/audio-source";

// Real notes from the demo vault, copied under __fixtures__ so the tests do not depend on it.
const fixture = (name: string) => readFileSync(join(__dirname, "__fixtures__", name), "utf8");
const EN_NOTE = fixture("vaccines-en.md");
const FR_NOTE = fixture("vaccins-fr.md");
const EN_QUIZ = fixture("vaccines-en-quiz.md");
const FR_QUIZ = fixture("vaccins-fr-quiz.md");

const studySource = (note: string) => stripStudyNoteLinks(stripAudioSource(note));

/** The real quiz with a marker added to every explanation, the way the template now asks. */
const withMarkers = (quiz: string, headings: string[]) => {
  let i = 0;
  return quiz.replace(/\n\n<\/details>/g, () => `\n\n<!-- source: ${headings[i++ % headings.length]} -->\n\n</details>`);
};

describe("citableHeadings", () => {
  it("keeps only level 3+ headings: concepts and topics, not Summary, Questions to review or Assignments", () => {
    const headings = citableHeadings(studySource(EN_NOTE));
    expect(headings).toContain("Memory cells");
    expect(headings).toContain("Why booster doses exist");
    for (const h of ["Summary", "Key concepts", "Details and examples", "Questions to review", "Assignments", "How Vaccines Train the Immune System"])
      expect(headings).not.toContain(h);
  });

  it("works the same in French, where the section names are translated", () => {
    const headings = citableHeadings(studySource(FR_NOTE));
    expect(headings).toContain("Cellules mémoire");
    for (const h of ["Résumé", "Concepts clés", "Détails et exemples", "Questions à réviser", "Devoirs"])
      expect(headings).not.toContain(h);
  });

  it("keeps characters inside a word, so the link still resolves", () => {
    expect(citableHeadings("### snake_case and a=b\n### _wrapped_ and ==marked== and ~~gone~~ and `code`")).toEqual([
      "snake_case and a=b",
      "wrapped and marked and gone and code",
    ]);
    expect(sourceLinkFor("snake_case", ["snake_case"], "N")).toBe("[[N#snake_case]]");
  });

  it("skips headings nested under Questions to review, in English and French", () => {
    expect(citableHeadings("## Key concepts\n### A\n## Questions to review\n### B\n## Details\n### C")).toEqual(["A", "C"]);
    expect(citableHeadings("## Questions à réviser\n### B\n## Détails\n### C")).toEqual(["C"]);
  });

  it("ignores hashes in code fences, tags, and the transcript fallback", () => {
    expect(citableHeadings("```\n### not a heading\n```\n#tag\n### Real one\n")).toEqual(["Real one"]);
    expect(citableHeadings("Just spoken words with no headings at all.")).toEqual([]);
  });

  it("writes headings the way a link needs them: no wikilink, emphasis or link-breaking characters", () => {
    expect(citableHeadings("### [[Vaccines]]\n### The **T** cells\n### C# and a^b [x] | y\n### [[Real|Alias]]")).toEqual([
      "Vaccines",
      "The T cells",
      "C and a b x y",
      "Alias",
    ]);
  });
});

describe("sourceLinkFor", () => {
  const headings = ["Memory cells", "Cellules mémoire", "Memory cells"];
  it("matches ignoring case, spacing, emphasis and leading hashes", () => {
    expect(sourceLinkFor("  memory   CELLS ", headings, "Lecture")).toBe("[[Lecture#Memory cells]]");
    expect(sourceLinkFor("### **Memory cells**", headings, "Lecture")).toBe("[[Lecture#Memory cells]]");
    expect(sourceLinkFor("cellules mémoire", headings, "Cours")).toBe("[[Cours#Cellules mémoire]]");
  });
  it("matches accents exactly (a different letter is a different heading)", () => {
    expect(sourceLinkFor("Cellules memoire", headings, "Cours")).toBeNull();
  });
  it("returns null for an unknown or empty heading", () => {
    expect(sourceLinkFor("Summary", headings, "L")).toBeNull();
    expect(sourceLinkFor("", headings, "L")).toBeNull();
  });
});

describe("finishStudyContent on the real quizzes", () => {
  const run = (quiz: string, note: string, base: string, headings: string[]) => {
    const marked = withMarkers(quiz, headings);
    const stats = { kept: 0, dropped: 0 };
    const out = finishStudyContent(marked, "quiz", {
      random: () => 0.3,
      quizSource: { source: studySource(note), sourceBasename: base, onLinks: s => Object.assign(stats, s) },
    });
    return { out, stats };
  };

  it("links every explanation to a real heading and keeps all questions (English)", () => {
    const { out, stats } = run(EN_QUIZ, EN_NOTE, "How Vaccines Train the Immune System 1 2", ["Memory cells", "T cells"]);
    const blocks = EN_QUIZ.match(/<details class="quiz-answer"/g)!.length;
    expect(stats).toEqual({ kept: blocks, dropped: 0 });
    expect(out.match(/<details class="quiz-answer"/g)).toHaveLength(blocks);
    expect(out).toContain("🔗 [[How Vaccines Train the Immune System 1 2#Memory cells]]\n\n</details>");
    expect(out).not.toContain("<!--");
  });

  it("works in French, with no English word added", () => {
    const { out, stats } = run(FR_QUIZ, FR_NOTE, "Comment les vaccins entraînent le système immunitaire 1 2 3 4 5 6 7", ["Cellules mémoire"]);
    expect(stats.dropped).toBe(0);
    expect(stats.kept).toBeGreaterThan(0);
    expect(out).toContain("🔗 [[Comment les vaccins entraînent le système immunitaire 1 2 3 4 5 6 7#Cellules mémoire]]");
    expect(out).not.toMatch(/Source ?:/);
  });

  it("drops only the link when the heading is not citable, and keeps the question", () => {
    const { out, stats } = run(EN_QUIZ, EN_NOTE, "L", ["Summary", "Questions to review", "Invented section"]);
    expect(stats.kept).toBe(0);
    expect(stats.dropped).toBeGreaterThan(0);
    expect(out).not.toContain("🔗");
    expect(out).not.toContain("<!--");
    expect(out).not.toMatch(/\n{3,}/);
    expect(out.match(/<details class="quiz-answer"/g)).toHaveLength(EN_QUIZ.match(/<details class="quiz-answer"/g)!.length);
    expect(out).toContain("\n\n</details>");
  });

  it("survives the option shuffle: the marker stays with its own question", () => {
    const quiz = withMarkers(EN_QUIZ, ["Vaccines", "Memory cells", "Herd immunity"]);
    const out = finishStudyContent(quiz, "quiz", {
      quizSource: { source: studySource(EN_NOTE), sourceBasename: "L" },
    });
    const links = [...out.matchAll(/🔗 \[\[L#([^\]]+)\]\]/g)].map(m => m[1]);
    expect(links.slice(0, 3)).toEqual(["Vaccines", "Memory cells", "Herd immunity"]);
  });

  it("removes markers when the model was given the transcript (no headings)", () => {
    const quiz = withMarkers(EN_QUIZ, ["Memory cells"]);
    const out = finishStudyContent(quiz, "quiz", {
      quizSource: { source: "Spoken words only, no headings. ".repeat(20), sourceBasename: "L" },
    });
    expect(out).not.toContain("<!--");
    expect(out).not.toContain("🔗");
  });

  it("reports a linking failure and still returns the questions without markers", () => {
    const onError = jest.fn();
    const out = finishStudyContent(withMarkers(EN_QUIZ, ["Memory cells"]), "quiz", {
      quizSource: {
        source: studySource(EN_NOTE),
        get sourceBasename(): string {
          throw new Error("boom");
        },
        onError,
      } as never,
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(out).not.toContain("<!--");
    expect(out.match(/<details class="quiz-answer"/g)).toHaveLength(EN_QUIZ.match(/<details class="quiz-answer"/g)!.length);
  });

  it("leaves other templates untouched", () => {
    const text = "<!-- source: x -->";
    expect(finishStudyContent(text, "flash_cards")).toBe(text);
  });
});

describe("a marker can never reach the note", () => {
  const headings = ["Memory cells"];
  it.each([
    ["no spaces", "<!--source:Memory cells-->"],
    ["upper case", "<!-- SOURCE: memory cells -->"],
    ["indented", "   <!-- source: Memory cells -->"],
    ["inline after the explanation", "**B.** Because. <!-- source: Memory cells -->"],
    ["unclosed", "<!-- source: Memory cells"],
    ["unknown heading", "<!-- source: Nothing like it -->"],
  ])("%s", (_name, line) => {
    const { content } = linkQuizSources(`**B.** Why.\n\n${line}\n\n</details>`, headings, "L");
    expect(content).not.toContain("<!--");
    expect(content).toContain("**B.**");
    expect(content).toContain("</details>");
  });
  it("stripSourceMarkers removes them all", () => {
    expect(stripSourceMarkers("a\n\n<!-- source: x -->\n\nb")).toBe("a\n\nb");
  });
});
