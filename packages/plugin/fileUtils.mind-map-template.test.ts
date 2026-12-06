jest.mock("obsidian", () => ({
  App: class {},
  TFolder: class {},
  TFile: class {},
  normalizePath: (p: string) => p,
  parseYaml: () => ({}),
}));
jest.mock("./services/logger", () => ({ logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }));

import { DEFAULT_TEMPLATES } from "./fileUtils";

const text = () => DEFAULT_TEMPLATES.find(t => t.name === "mind_map.md")!.content();

describe("bundled mind map template", () => {
  it("is a default template", () => {
    expect(DEFAULT_TEMPLATES.map(t => t.name)).toContain("mind_map.md");
  });

  it("asks for an indented outline with one root and leaves structure to the plugin", () => {
    expect(text()).toContain("exactly one root");
    expect(text()).toContain("indented");
  });

  it("does not trip the server's flashcard detection", () => {
    expect(text().toLowerCase()).not.toContain("flashcard");
    expect(text()).not.toContain("flash_cards");
  });

  it("describes the no-invented-terms rule without quoting an example of one", () => {
    expect(text()).toContain("Never join two terms");
    expect(text()).not.toMatch(/e\.g\.|for example|such as/i);
  });
});
