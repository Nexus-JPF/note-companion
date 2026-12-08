import { buildMindMap } from "./mind-map";
import { findMindMapSource, fitView, isMindMapSource, panBy, zoomAt } from "./mind-map-viewer";

describe("isMindMapSource", () => {
  it("accepts a mind map and skips blank and comment lines before it", () => {
    expect(isMindMapSource('mindmap\n  root(("A"))')).toBe(true);
    expect(isMindMapSource('\n  mindmap  \n  root(("A"))')).toBe(true);
    expect(isMindMapSource('%%{init: {"theme":"dark"}}%%\nmindmap\n  root(("A"))')).toBe(true);
  });

  it("rejects every other diagram type and look-alikes", () => {
    expect(isMindMapSource("flowchart TD\n  A --> B")).toBe(false);
    expect(isMindMapSource("graph LR\n  A --> B")).toBe(false);
    expect(isMindMapSource("sequenceDiagram\n  A->>B: hi")).toBe(false);
    expect(isMindMapSource("mindmaps\n  x")).toBe(false);
    expect(isMindMapSource("flowchart TD\n  A --> mindmap")).toBe(false);
    expect(isMindMapSource("")).toBe(false);
  });
});

describe("findMindMapSource", () => {
  const OUTLINE = "- Immunité\n  - Vaccin\n    - Antigène\n  - Lymphocytes B\n    - Anticorps";

  it("finds the block in a note built like the pipeline's, with its footer and tags after it", () => {
    const block = buildMindMap(OUTLINE, "Cours");
    const note = `---\nsource: "[[Cours]]"\n---\n\n${block}\n\n---\n[[Backup | Link to original file]]\n#immunité\n`;
    const found = findMindMapSource(note);
    expect(found).not.toBeNull();
    expect(found!.startsWith("mindmap\n")).toBe(true);
    expect(found).toContain('root(("Immunité"))');
    expect(found).not.toContain("```");
  });

  it("finds a mind map that comes after another mermaid block", () => {
    const note = "```mermaid\nflowchart TD\n  A --> B\n```\n\ntext\n\n" + buildMindMap(OUTLINE, "T");
    expect(findMindMapSource(note)).toContain("mindmap");
  });

  it("is null for a note whose only mermaid block is another diagram", () => {
    expect(findMindMapSource("```mermaid\nflowchart TD\n  A --> B\n```")).toBeNull();
  });

  it("is null for a note with no mermaid block, and for a plain-list fallback", () => {
    expect(findMindMapSource("# Notes\n\nNothing here")).toBeNull();
    expect(findMindMapSource(buildMindMap("- Only\n  - One", "T"))).toBeNull();
  });

  it("does not take a mindmap that is only shown in a non-mermaid code block", () => {
    expect(findMindMapSource("```text\nmindmap\n  root((A))\n```")).toBeNull();
  });
});

describe("fitView", () => {
  it("centres a wide drawing and scales it to the width", () => {
    const v = fitView({ width: 2000, height: 500 }, { width: 1000, height: 800 });
    expect(v.scale).toBeCloseTo((1000 - 32) / 2000);
    expect(v.x).toBeCloseTo(16);
    expect(v.y).toBeCloseTo((800 - 500 * v.scale) / 2);
  });

  it("does not blow a tiny drawing up to the window", () => {
    expect(fitView({ width: 50, height: 50 }, { width: 1000, height: 800 }).scale).toBe(2);
  });

  it("survives a zero-size viewport", () => {
    const v = fitView({ width: 100, height: 100 }, { width: 0, height: 0 });
    expect(Number.isFinite(v.scale) && Number.isFinite(v.x) && Number.isFinite(v.y)).toBe(true);
  });
});

describe("zoomAt", () => {
  const drawingPointAt = (v: { scale: number; x: number; y: number }, px: number, py: number) => ({
    x: (px - v.x) / v.scale,
    y: (py - v.y) / v.scale,
  });

  it("keeps the point under the pointer fixed", () => {
    const before = { scale: 0.5, x: 40, y: -30 };
    const after = zoomAt(before, 3, 300, 200, 0.1, 10);
    expect(after.scale).toBeCloseTo(1.5);
    const a = drawingPointAt(before, 300, 200);
    const b = drawingPointAt(after, 300, 200);
    expect(b.x).toBeCloseTo(a.x);
    expect(b.y).toBeCloseTo(a.y);
  });

  it("stops at the limits, and still keeps the pointer point fixed there", () => {
    const before = { scale: 4, x: 10, y: 10 };
    const after = zoomAt(before, 100, 50, 50, 0.1, 5);
    expect(after.scale).toBe(5);
    expect(drawingPointAt(after, 50, 50).x).toBeCloseTo(drawingPointAt(before, 50, 50).x);
    expect(zoomAt(before, 0.0001, 0, 0, 1, 5).scale).toBe(1);
  });
});

describe("panBy", () => {
  it("moves the drawing without changing the zoom", () => {
    expect(panBy({ scale: 2, x: 5, y: 5 }, 10, -3)).toEqual({ scale: 2, x: 15, y: 2 });
  });
});
