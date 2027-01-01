import { withUtm } from "./utm";

describe("withUtm", () => {
  it("tags links to the web app", () => {
    const url = new URL(
      withUtm("https://app.notecompanion.ai/onboarding", "upgrade", "settings-usage")
    );
    expect(url.origin + url.pathname).toBe("https://app.notecompanion.ai/onboarding");
    expect(url.searchParams.get("utm_source")).toBe("obsidian");
    expect(url.searchParams.get("utm_medium")).toBe("in-app");
    expect(url.searchParams.get("utm_campaign")).toBe("upgrade");
    expect(url.searchParams.get("utm_content")).toBe("settings-usage");
  });

  it("tags the bare marketing domain and leaves out an empty placement", () => {
    const url = new URL(withUtm("https://notecompanion.ai", "catalyst-upgrade"));
    expect(url.searchParams.get("utm_campaign")).toBe("catalyst-upgrade");
    expect(url.searchParams.has("utm_content")).toBe(false);
  });

  it("keeps existing query parameters and tags", () => {
    const url = new URL(
      withUtm("https://app.notecompanion.ai/dashboard?tab=keys&utm_campaign=x", "dashboard")
    );
    expect(url.searchParams.get("tab")).toBe("keys");
    expect(url.searchParams.get("utm_campaign")).toBe("x");
    expect(url.searchParams.get("utm_source")).toBe("obsidian");
  });

  it("leaves self-hosted and look-alike hosts alone", () => {
    for (const raw of [
      "http://localhost:3010/onboarding",
      "https://my-server.example.com/dashboard",
      "https://app.notecompanion.ai.evil.example/dashboard",
      "https://evilnotecompanion.ai/",
    ]) {
      expect(withUtm(raw, "upgrade")).toBe(raw);
    }
  });

  it("returns unparseable input unchanged", () => {
    expect(withUtm("not a url", "upgrade")).toBe("not a url");
  });
});
