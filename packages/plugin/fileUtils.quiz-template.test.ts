jest.mock("obsidian", () => ({
  App: class {},
  TFolder: class {},
  TFile: class {},
  normalizePath: (p: string) => p,
  parseYaml: () => ({}),
}));
jest.mock("./services/logger", () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }));

import { checkAndCreateTemplates, DEFAULT_TEMPLATE_NAMES } from "./fileUtils";

function fakeApp(existing: string[] = []) {
  const files = new Map<string, string>(existing.map(p => [p, "user copy"]));
  const app = {
    vault: {
      adapter: { exists: async (p: string) => files.has(p) },
      create: async (p: string, data: string) => void files.set(p, data),
    },
  };
  return { app: app as never, files };
}

const settings = { templatePaths: "Templates" } as never;

describe("bundled quiz template", () => {
  it("is listed as a default template and created when missing", async () => {
    expect(DEFAULT_TEMPLATE_NAMES).toContain("quiz.md");
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    expect(files.has("Templates/quiz.md")).toBe(true);
  });

  it("never overwrites a quiz template the user already has", async () => {
    const { app, files } = fakeApp(["Templates/quiz.md"]);
    await checkAndCreateTemplates(app, settings);
    expect(files.get("Templates/quiz.md")).toBe("user copy");
  });

  it("uses the click-to-reveal layout the quiz note relies on", async () => {
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    const template = files.get("Templates/quiz.md")!;

    // A folded callout, not <details>: <details> with blank lines in it renders empty in reading mode
    // and leaves the answer visible below it, and its wikilinks are not clickable in live preview.
    expect(template).toContain("> [!question]- Show answer");
    expect(template).not.toMatch(/<details|<summary/);
    expect(template).toContain("- A. ");
    expect(template).toContain("- D. ");
    expect(template).toContain("Never refer to another option by its letter");
    // The quiz follows the language of the content, so the template must not lean on any one language:
    // a French example once turned the quiz of an English lecture into French.
    expect(template).not.toMatch(/[àâäçéèêëîïôöûùüÿœ]/i);
    expect(template).not.toMatch(/Afficher|Réponse|français|French/i);
    expect(template).toContain("Never switch language between the content and the quiz");
    // The label follows the content's language; the example output keeps English.
    expect(template).toContain('> [!question]- {{"Show answer" in the language of the content}}');
    expect(template).toContain('Keep the "-" after "[!question]"');
  });
});

describe("quiz source marker", () => {
  it("asks for the marker the plugin turns into a link, and shows it in every example question", async () => {
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    const template = files.get("Templates/quiz.md")!;

    // The layout: the marker is the last line of the answer callout, after one empty ">" line.
    expect(template).toContain("\n>\n> <!-- source: {{heading}} -->\n");
    // The rule the plugin's validation relies on.
    expect(template).toContain('never translate the word "source"');
    expect(template).toContain("letter for letter");
    expect(template).toContain("level 3 or deeper");
    expect(template).toContain("Never use the title, Summary, Questions to review, Open questions or Assignments");
    expect(template).toContain("leave the line out of that question");
    // Every example question shows the marker with a real heading, in the exact form the plugin reads.
    const answers = template.split(/^> \[!question\]- /m).slice(1);
    const examples = answers.slice(1);
    expect(examples.length).toBeGreaterThan(0);
    for (const block of examples) {
      expect(block).toMatch(/\n>\n> <!-- source: [^{}\n]+ -->\n/);
    }
  });
});

describe("quiz wrong options", () => {
  it("keeps the wrong-option rules added after live runs", async () => {
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    const template = files.get("Templates/quiz.md")!;

    // Live runs: an invented term made by joining two real ones, "destroy every pathogen immediately", and options that were just a ladder of time units.
    expect(template).toContain("Never make up a term that is not in the content");
    expect(template).toContain("never join two terms from the content into a new one");
    // Naming the bad example in the template seems to prime the model: "memory pathogens" came back in 2 of 3 runs after the template quoted it. Describe the rule, never quote the example.
    expect(template.toLowerCase()).not.toContain("memory pathogen");
    expect(template).toContain("must answer the question as asked");
    expect(template).toContain('"every", "immediately"');
    expect(template).toContain("ladder of one unit");
  });
});

describe("bundled lecture_notes template", () => {
  it("keeps the rules added after live runs", async () => {
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    const template = files.get("Templates/lecture_notes.md")!;

    expect(template).toContain("## Assignments");
    expect(template).toContain("never put [[links]] in any heading");
    expect(template).toContain("Put in the note only what the speaker said");
    expect(template).toContain("why it matters only if the speaker said why");
    expect(template).toContain("only for terms the speaker defined");
    expect(template).toContain("only with the rows and values the speaker actually stated");
  });
});

describe("bundled flash_cards template", () => {
  it("uses folded callouts, one per card, with the question as the title", async () => {
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    const template = files.get("Templates/flash_cards.md")!;

    expect(template).not.toMatch(/<details|<summary|flashcard-answer/);
    const cards = template.match(/^> \[!question\]- .+$/gm) ?? [];
    expect(cards).toHaveLength(3);
    expect(template).toContain('Keep the "-" after "[!question]"');
    // A multi-paragraph answer keeps its ">" on the empty lines and list items.
    expect(template).toContain("> Photosynthesis occurs in two stages:\n>\n> 1. ");
  });

  it("names the content's language instead of only forbidding English", async () => {
    const { app, files } = fakeApp();
    await checkAndCreateTemplates(app, settings);
    const template = files.get("Templates/flash_cards.md")!;

    // Live runs: with "Do not translate them into English" an English lecture came back as Spanish flashcards in 3 of 4 runs
    // (and in 3 of 3 before that), while the same sentence worded like the quiz template's gave English in 4 of 4.
    expect(template).not.toContain("Do not translate them into English");
    expect(template).toContain("in the same language as the content");
    expect(template).toContain("if the content is in English, write everything in English");
    expect(template).toContain("Never switch language between the content and the cards");
  });
});
