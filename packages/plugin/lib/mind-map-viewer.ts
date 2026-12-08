/**
 * Pure parts of the mind map viewer: telling a mind map from any other
 * Mermaid block, and the zoom / pan arithmetic. No Obsidian here, so both are
 * unit-tested.
 */

/**
 * True when Mermaid source is a mind map: its first line is `mindmap`.
 * Blank lines and `%%` comment or init lines before it are skipped. Every
 * other diagram type (flowchart, sequence, another plugin's) is left alone.
 */
export function isMindMapSource(source: string): boolean {
  const first = source.split("\n").find(line => line.trim() && !line.trim().startsWith("%%"));
  return first !== undefined && /^mindmap\s*$/.test(first.trim());
}

const MERMAID_FENCE = /^```mermaid[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/gm;

/** The Mermaid source of the first ```mermaid block in `text` that is a mind map, or null. */
export function findMindMapSource(text: string): string | null {
  for (const match of text.matchAll(MERMAID_FENCE)) {
    if (isMindMapSource(match[1])) return match[1];
  }
  return null;
}

/** Pan and zoom of the drawing: a point p of the drawing is shown at (x, y) + scale * p. */
export interface View {
  scale: number;
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

const FIT_MARGIN = 16;
/** A small map is shown up to this much larger than its natural size, not blown up to fill the window. */
const FIT_MAX_SCALE = 2;
/** Zooming out stops at this share of the fitted size, zooming in at this multiple of it. */
export const MIN_ZOOM_OF_FIT = 0.25;
export const MAX_ZOOM_OF_FIT = 16;

/** The whole drawing centred in the viewport with a small margin. */
export function fitView(content: Size, viewport: Size): View {
  const width = Math.max(1, content.width);
  const height = Math.max(1, content.height);
  const scale = Math.min(
    FIT_MAX_SCALE,
    Math.max(0.01, viewport.width - 2 * FIT_MARGIN) / width,
    Math.max(0.01, viewport.height - 2 * FIT_MARGIN) / height
  );
  return { scale, x: (viewport.width - width * scale) / 2, y: (viewport.height - height * scale) / 2 };
}

/**
 * Zoom by `factor` keeping the drawing point under (px, py), in viewport
 * coordinates, where it is, so the wheel zooms into what the pointer is on.
 */
export function zoomAt(view: View, factor: number, px: number, py: number, minScale: number, maxScale: number): View {
  const scale = Math.min(maxScale, Math.max(minScale, view.scale * factor));
  const k = scale / view.scale;
  return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}

export function panBy(view: View, dx: number, dy: number): View {
  return { ...view, x: view.x + dx, y: view.y + dy };
}
