import { loadMermaid, MarkdownView, Modal, Notice, setIcon, type App, type Plugin } from "obsidian";
import { logger } from "../services/logger";
import {
  findMindMapSource,
  fitView,
  isMindMapSource,
  MAX_ZOOM_OF_FIT,
  MIN_ZOOM_OF_FIT,
  panBy,
  zoomAt,
  type View,
} from "./mind-map-viewer";

const BUTTON_ZOOM = 1.25;

/** The diagram's own size, from its viewBox, in the units Mermaid drew it in. */
function naturalSize(svg: SVGSVGElement): { width: number; height: number } | null {
  const box = svg.viewBox.baseVal;
  if (box && box.width > 0 && box.height > 0) return { width: box.width, height: box.height };
  const width = parseFloat(svg.getAttribute("width") ?? "");
  const height = parseFloat(svg.getAttribute("height") ?? "");
  return width > 0 && height > 0 ? { width, height } : null;
}

/**
 * The mind map redrawn in a large window you can zoom with the wheel or a
 * pinch, and pan by dragging. It is drawn by Obsidian's own Mermaid, so the
 * version and theme match the note, and only moved with a CSS transform, so
 * the text stays sharp at any zoom.
 */
class MindMapModal extends Modal {
  private view: View = { scale: 1, x: 0, y: 0 };
  private fitted: View = { scale: 1, x: 0, y: 0 };
  private natural = { width: 0, height: 0 };
  /** True until the user zooms or pans, so a window resize keeps the whole map in view. */
  private following = true;
  private viewport!: HTMLElement;
  private stage!: HTMLElement;
  private resizeObserver?: ResizeObserver;
  private closed = false;

  constructor(app: App, private readonly source: string, private readonly title: string) {
    super(app);
  }

  onOpen(): void {
    void this.start();
  }

  private async start(): Promise<void> {
    this.modalEl.addClass("nc-mindmap-modal");
    this.setTitle(this.title);
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("nc-mindmap-content");

    const toolbar = contentEl.createDiv({ cls: "nc-mindmap-toolbar" });
    this.toolbarButton(toolbar, "zoom-in", "Zoom in", () => this.zoomFromCentre(BUTTON_ZOOM));
    this.toolbarButton(toolbar, "zoom-out", "Zoom out", () => this.zoomFromCentre(1 / BUTTON_ZOOM));
    this.toolbarButton(toolbar, "maximize", "Fit to window", () => this.fit());
    toolbar.createSpan({ cls: "nc-mindmap-hint", text: "Scroll or pinch to zoom, drag to pan, double-click to fit" });

    this.viewport = contentEl.createDiv({ cls: "nc-mindmap-viewport" });
    this.stage = this.viewport.createDiv({ cls: "nc-mindmap-stage" });

    try {
      await this.draw();
    } catch (error) {
      if (this.closed) return;
      logger.error("Could not draw the mind map larger", error);
      new Notice("Could not draw the mind map");
      this.close();
      return;
    }
    if (this.closed) return;
    this.bindInteractions();
    this.fit();
    this.resizeObserver = new ResizeObserver(() => {
      if (this.following) this.fit();
    });
    this.resizeObserver.observe(this.viewport);
  }

  onClose(): void {
    this.closed = true;
    this.resizeObserver?.disconnect();
    this.contentEl.empty();
  }

  private toolbarButton(parent: HTMLElement, icon: string, label: string, onClick: () => void): void {
    const button = parent.createDiv({
      cls: "clickable-icon",
      attr: { role: "button", tabindex: "0", "aria-label": label },
    });
    setIcon(button, icon);
    button.addEventListener("click", onClick);
    button.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    });
  }

  private async draw(): Promise<void> {
    const mermaid = (await loadMermaid()) as {
      render(id: string, text: string): Promise<{ svg: string }>;
    };
    const id = `nc-mindmap-${Date.now().toString(36)}`;
    let markup: string;
    try {
      ({ svg: markup } = await mermaid.render(id, this.source));
    } finally {
      // A failed render leaves its error drawing behind in the page.
      activeDocument.getElementById(`d${id}`)?.remove();
    }
    // Parsed as HTML, not XML: Mermaid's labels are HTML inside the SVG, which XML parsing rejects.
    const svg = new DOMParser().parseFromString(markup, "text/html").querySelector("svg");
    const size = svg ? naturalSize(svg) : null;
    if (!svg || !size) throw new Error("Mermaid returned no drawing");

    svg.setAttribute("width", String(size.width));
    svg.setAttribute("height", String(size.height));
    this.natural = size;
    this.stage.style.width = `${size.width}px`;
    this.stage.style.height = `${size.height}px`;
    this.stage.appendChild(this.stage.ownerDocument.importNode(svg, true));
  }

  private apply(): void {
    const { x, y, scale } = this.view;
    this.stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }

  private fit(): void {
    this.fitted = fitView(this.natural, { width: this.viewport.clientWidth, height: this.viewport.clientHeight });
    this.view = this.fitted;
    this.following = true;
    this.apply();
  }

  private zoomBy(factor: number, px: number, py: number): void {
    this.view = zoomAt(
      this.view,
      factor,
      px,
      py,
      this.fitted.scale * MIN_ZOOM_OF_FIT,
      Math.max(this.fitted.scale * MAX_ZOOM_OF_FIT, 4)
    );
    this.following = false;
    this.apply();
  }

  private zoomFromCentre(factor: number): void {
    this.zoomBy(factor, this.viewport.clientWidth / 2, this.viewport.clientHeight / 2);
  }

  private bindInteractions(): void {
    const { viewport } = this;

    viewport.addEventListener(
      "wheel",
      event => {
        event.preventDefault();
        const rect = viewport.getBoundingClientRect();
        // Line-based wheels report lines, not pixels. A trackpad pinch arrives as ctrl + wheel with small deltas.
        const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
        this.zoomBy(Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0015)), event.clientX - rect.left, event.clientY - rect.top);
      },
      { passive: false }
    );

    // One finger or the mouse pans; two fingers pinch (zoom around their midpoint) and pan together.
    const pointers = new Map<number, { x: number; y: number }>();
    const gesture = () => {
      const [a, b] = [...pointers.values()];
      return b
        ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) }
        : { x: a.x, y: a.y, gap: 0 };
    };
    viewport.addEventListener("pointerdown", event => {
      if (event.button !== 0 || pointers.size >= 2) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      viewport.setPointerCapture(event.pointerId);
      viewport.addClass("is-dragging");
    });
    viewport.addEventListener("pointermove", event => {
      if (!pointers.has(event.pointerId)) return;
      const before = gesture();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const after = gesture();
      const rect = viewport.getBoundingClientRect();
      this.view = panBy(this.view, after.x - before.x, after.y - before.y);
      if (before.gap > 0 && after.gap > 0) this.zoomBy(after.gap / before.gap, after.x - rect.left, after.y - rect.top);
      this.following = false;
      this.apply();
    });
    const endDrag = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size === 0) viewport.removeClass("is-dragging");
    };
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
    viewport.addEventListener("dblclick", () => this.fit());
  }
}

/** Opens the viewer for a mind map's Mermaid source. */
export function openMindMapViewer(app: App, source: string, title: string): void {
  new MindMapModal(app, source, title).open();
}

/**
 * "Open larger" for mind maps: a button on every rendered mind map block in
 * reading mode, and a command for the note you are in. Only blocks whose
 * Mermaid source starts with `mindmap` get the button.
 */
export function registerMindMapViewer(plugin: Plugin): void {
  plugin.registerMarkdownPostProcessor((el, ctx) => {
    if (el.querySelector(".nc-mindmap-expand")) return;

    // The block's own source: from its lines in the note (works whether or not Mermaid has drawn it yet),
    // else from the code block Mermaid has not replaced yet.
    const section = ctx.getSectionInfo(el);
    let source = section
      ? findMindMapSource(section.text.split("\n").slice(section.lineStart, section.lineEnd + 1).join("\n"))
      : null;
    if (!source) {
      const code = el.querySelector("pre > code.language-mermaid")?.textContent;
      if (code && isMindMapSource(code)) source = code;
    }
    if (!source) return;

    const mindMap = source;
    const title = ctx.sourcePath.split("/").pop()?.replace(/\.md$/i, "") ?? "Mind map";
    const open = () => openMindMapViewer(plugin.app, mindMap, title);

    el.addClass("nc-mindmap-host");
    const button = el.createDiv({
      cls: "clickable-icon nc-mindmap-expand",
      attr: { role: "button", tabindex: "0", "aria-label": "Open larger" },
    });
    setIcon(button, "maximize-2");
    button.addEventListener("click", open);
    button.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });

  plugin.addCommand({
    id: "open-mind-map-larger",
    name: "Open mind map larger",
    checkCallback: checking => {
      const view = plugin.app.workspace.getActiveViewOfType(MarkdownView);
      const source = view ? findMindMapSource(view.getViewData()) : null;
      if (!view || !source) return false;
      if (!checking) openMindMapViewer(plugin.app, source, view.file?.basename ?? "Mind map");
      return true;
    },
  });
}
