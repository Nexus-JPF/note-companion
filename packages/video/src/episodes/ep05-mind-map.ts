import { FOCUS } from '../tokens';
import type { EpisodeProps } from '../types';

/**
 * Episode 5. A page of lecture notes becomes a mind map: a second note holding
 * a Mermaid mindmap, which opens larger in a window you can zoom and pan.
 *
 * HOW THE FEATURE RUNS (plugin PRs #598 and #602). Two ways in:
 *
 *  - "Create study note from this note" (command palette, or "Create study
 *    note" in a file's right-click menu) on any markdown note with at least
 *    200 characters. A picker offers Flashcards, Quiz and Mind map. This is the
 *    one the episode shows: it works on a note already in the vault.
 *  - The inbox, for recordings only: Settings > "Study note from recordings"
 *    set to mind_map (off by default) adds a mind map after a transcribed audio
 *    file is formatted. A PDF or a markdown note in the inbox never gets one
 *    (getStudyTemplate in packages/plugin/inbox/index.ts).
 *
 * Either way createStudyNote (packages/plugin/lib/create-study-note.ts) sends
 * the note to the model with the mind_map template, gets an indented outline
 * back, retries once if it has more than 7 main branches, and buildMindMap
 * (lib/mind-map.ts) turns it into a ```mermaid mindmap block: one root, at most
 * 3 levels below it and 40 nodes. The result is a new note next to the source,
 * named "<source> - Mind map", with `source: "[[<source>]]"` in its
 * frontmatter, and the source note gets a "**Mind map:** [[...]]" line. The
 * command does not open the new note; a notice says "Created ...".
 *
 * In reading view a hover shows a maximize icon ("Open larger") at the block's
 * top right. It opens a modal at 90vw x 85vh: scroll or pinch to zoom, drag to
 * pan, double-click to fit, plus zoom buttons in a toolbar.
 *
 * The prop is docs/ep05-mind-map-prop-lecture.md, copied into
 * demo-vault/Reference/ for the take: lecture notes on forgetting, six
 * sections, sitting next to the Spaced repetition primer it links to. Shooting
 * instructions and the full reset: docs/ep05-mind-map-prop.md.
 *
 * THE CAPTURE (2026-12-27, one take, 62.26s at 60fps, 1536x864) is kept as
 * public/ep05-raw.mp4. public/ep05.mp4 is that take with two cuts, re-encoded at
 * 30fps (35.47s). These are the first cuts in the series; ep01-04 are single
 * continuous takes. Made with the bundled ffmpeg, which has no trim filter:
 *
 *   raw  0.0 - 16.0   -> cut  0.00 - 16.00   (-ss 0  -t 16)
 *   raw 27.0 - 30.3   -> cut 16.00 - 19.27   (-ss 27 -t 3.3)
 *   raw 44.0 - 60.2   -> cut 19.27 - 35.47   (-ss 44 -t 16.2)
 *   then joined with the concat demuxer (-c copy).
 *
 * Cut 1 drops 11s of the 17s generation wait. Both sides show the lecture
 * scrolled to the bottom with the same "Creating mind map..." notice, so it
 * barely shows. Cut 2 drops a blank new tab, the note opening in editing view
 * with its raw Mermaid source on screen (raw 31 and 36-39), and 13s of the
 * cursor wandering over the note.
 *
 * FRAME LOG (cut time, read at 0.5s steps):
 *
 *   0.0 -  0.5   Lecture 4 - Why we forget, reading view, top
 *   1.0 -  2.5   scroll down through the sections
 *   3.0 -  4.0   back at the top
 *   4.5          command palette opens
 *   5.0 -  7.5   "study" typed: one match, "Note Companion: Create study
 *                note from this note"
 *   8.0 - 10.0   picker: Flashcards, Quiz, Mind map. Mind map clicked ~10.3
 *  10.5          notice "Creating mind map for Lecture 4 - Why we forget..."
 *  12   - 16     lecture scrolled to the bottom while it waits
 *  16.0          CUT
 *  16.5          notice "Created Lecture 4 - Why we forget - Mind map"; a line
 *                "Mind map: Lecture 4 - Why we forget - Mind map" (a link) is
 *                now at the bottom of the lecture; the new note shows in the
 *                file tree under Reference
 *  19.0          hover preview of the link: the map, drawn
 *  19.27         CUT
 *  19.5 - 23.5   the mind map note: properties with source: Lecture 4 - Why
 *                we forget, the map drawn inline (top of it: Why we forget >
 *                Encoding > Attention is the gate...)
 *  24   - 27     cursor to the maximize icon at the map's top right
 *  27.5 - 29.5   the large view: the whole map, 6 coloured branches around
 *                "Why we forget"
 *  30   - 31     zoomed in on the centre
 *  31.5 - 33     panned up to Forgetting curve and Retrieval failure, back down
 *  33.5 - 35.47  panned to Interference, Consolidation, What actually works
 *
 * WHAT THIS FOOTAGE DOES AND DOES NOT SHOW.
 *
 *  - The map's labels are all lecture phrases (checked against the generated
 *    note: 6 branches, 40 nodes, the range "a few hours to a few days" whole);
 *    the publishing copy says so, no caption does (the slot it had now carries
 *    the "linked back" line). 40 is the node cap, which
 *    is why the last three branches have points but no details. No caption
 *    mentions the cap or the 7-branch limit.
 *  - It is linked both ways on screen: the "Mind map:" line in the lecture
 *    (16.5) and the source property in the map note (19.5). The caption
 *    says it over the map note, where the property sits clear above it.
 *  - The wait is shortened. On screen it lasts 6s; the real call took about
 *    17s. No caption says how long it takes.
 *  - The map note is shown in live preview, not reading view; the maximize
 *    icon is there anyway. Double-click to fit is not shown, and the take
 *    ends zoomed in, before the modal closes (raw 60.5).
 *  - Inline the map is drawn as a narrow vertical tree, of which only the
 *    top fits; only the large view shows it whole.
 */
export const ep05: Omit<EpisodeProps, 'format'> = {
  title: 'The whole lecture,\nat a glance.',
  subtitle: 'Note Companion for Obsidian',

  footage: 'ep05.mp4',
  footageDurationInSeconds: 35.47,

  music: { file: 'music/bed.mp3', volume: 0.12 },

  sfx: [
    { at: -2.0, file: 'sfx/whoosh.mp3', volume: 0.35 }, // title card in
    { at: 10.3, file: 'sfx/click.mp3' },                // Mind map picked
    { at: 16.5, file: 'sfx/chime.mp3', volume: 0.3 },   // "Created ... - Mind map"
    { at: 19.15, file: 'sfx/whoosh.mp3', volume: 0.18 }, // cut 2: the jump to the map note
    { at: 27.5, file: 'sfx/pop.mp3', volume: 0.25 },    // the large view opens
    { at: 35.62, file: 'sfx/whoosh.mp3', volume: 0.35 }, // end card in
  ],

  lowerThirds: [
    { at: 4.7, duration: 3.0, title: 'Create study note', detail: 'From the command palette' },
    { at: 10.7, duration: 3.4, title: 'Building the map', detail: 'Main ideas, grouped' },
    { at: 24.2, duration: 3.0, title: 'Open larger', detail: 'Scroll to zoom, drag to pan' },
  ],

  captions: [
    { from: 0.3, to: 4.2, text: 'Pages of notes. Where is the big picture?' },
    { from: 4.6, to: 7.6, text: 'Ask for a mind map.' },
    { from: 7.9, to: 10.2, text: 'Flashcards, a quiz, or a map.' },
    { from: 10.6, to: 13.2, text: 'It reads the note.' },
    { from: 13.5, to: 16.0, text: 'And sorts the main ideas into branches.' },
    // Nothing from 16.4 to 19.2: a caption there sits right on the "Mind map:"
    // link line at the bottom of the lecture, the thing it would describe.
    { from: 19.6, to: 23.6, text: 'A new note, linked back to the lecture.' },
    { from: 24.0, to: 27.2, text: 'Open it larger.' },
    { from: 27.6, to: 29.8, text: 'The whole lecture, on one screen.' },
    { from: 30.1, to: 35.2, text: 'Zoom in. Drag to look around.' },
  ],

  /**
   * Vertical cut: editor (the lecture) -> centre (palette, picker) -> right
   * (the "Creating" notice) -> editor (the scroll, the "Mind map:" line) ->
   * a little right of editor (the map and its maximize icon, at ~0.6) ->
   * centre (the large view).
   */
  focus: [
    { at: 0, x: FOCUS.editor },
    { at: 4.2, x: FOCUS.editor },
    { at: 4.7, x: 0.42 },
    { at: 10.2, x: 0.42 },
    { at: 10.8, x: FOCUS.panel },
    { at: 12.4, x: FOCUS.panel },
    { at: 13.0, x: FOCUS.editor },
    { at: 19.25, x: FOCUS.editor },
    { at: 23.6, x: FOCUS.editor },
    { at: 24.4, x: 0.47 },
    { at: 27.2, x: 0.47 },
    { at: 27.6, x: 0.5 },
    { at: 35.47, x: 0.5 },
  ],

  endCard: {
    headline: 'Everything you capture,\nsomewhere you can find it',
    url: 'notecompanion.ai',
  },
};
