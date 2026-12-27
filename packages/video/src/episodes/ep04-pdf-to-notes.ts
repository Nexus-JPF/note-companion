import { FOCUS } from '../tokens';
import type { EpisodeProps } from '../types';

/**
 * Episode 4. A PDF report goes into the inbox folder and comes out as a titled,
 * tagged, filed note holding the report's text, with a link back to the PDF.
 *
 * PDFs are VALID_MEDIA_EXTENSIONS (packages/plugin/constants.ts), so the inbox
 * moves them to the attachments folder and builds a markdown note around the
 * extracted text, the same path the ep03 voice memo took. A born-digital PDF
 * extracts client-side with pdf.js, no OCR round trip: Extract took 1s.
 *
 * The prop is docs/ep04-pdf-prop.md: a two-page telemetry readout that
 * answers the blocking question in Projects/Onboarding redesign/Open
 * questions.md ("Does week-one churn correlate with vault size?"). The file
 * name on disk is deliberately ugly (Q1_telemetry_readout_v3_FINAL.pdf) so the
 * rename reads on camera.
 *
 * TIMED AGAINST THE REAL CAPTURE (2026-12-27 take 2, 26.29s, 1536x864). Read off
 * the frames at 0.5s steps:
 *
 *   0.0 -  3.0   the PDF open in the main pane, churn table visible
 *   3.0 -  4.3   dragged from the file tree onto _NoteCompanion/Inbox
 *   ~5.5         the PDF moves to _NoteCompanion/Processed/Attachments
 *   ~6.0         Inbox tab clicked by hand (the panel does not switch on its own)
 *   6   -  7.5   Cleaning up
 *   8   -  9     Classifying
 *   9.5 - 13     Finding destination folder ("Moved to Projects/Onboarding
 *                redesign" shows at ~12, when the row is expanded by hand)
 *  13.5 - 15     Generating title
 *  15.5 - 18     summary card: renamed "Onboarding Redesign Telemetry Readout
 *                Week One Churn by Vault Size", moved to Projects/Onboarding
 *                redesign, tags #onboarding-telemetry, #churn-analysis,
 *                #product-analytics. 10s total.
 *  18            the note opens
 *  19   - 23     scroll: table rows (~19.5), recommendations, PDF link and tag
 *                pills held 20.5 - 22.5
 *  24   - 26.29  back at the top
 *
 * WHAT THIS FOOTAGE DOES AND DOES NOT SHOW.
 *
 *  - The PDF is not embedded. The note links to it on one line at the bottom,
 *    above the tags. No caption says "embedded" or shows the PDF and text side
 *    by side.
 *  - The table comes out as plain lines ("0 (empty) 412 239 58%"), not a
 *    markdown table. Every number survived, so "every page" holds; no caption
 *    claims the formatting.
 *  - The generated title is long and repeats itself ("...Readout Week One Churn
 *    by Vault Size"). No caption quotes it.
 *
 * Take 1 was dropped: a leftover _NoteCompanion/Inbox/lecture_fr_test_10.md sat
 * right where the drop lands, and the Inbox timeline still held the previous
 * run. Both live under _NoteCompanion/, which demo-vault gitignores; see
 * docs/ep04-pdf-prop.md for the full reset.
 */
export const ep04: Omit<EpisodeProps, 'format'> = {
  title: 'Drop the PDF.\nKeep what it says.',
  subtitle: 'Note Companion for Obsidian',

  footage: 'ep04.mp4',
  footageDurationInSeconds: 26.29,

  music: { file: 'music/bed.mp3', volume: 0.12 },

  sfx: [
    { at: -2.0, file: 'sfx/whoosh.mp3', volume: 0.35 }, // title card in
    { at: 4.3, file: 'sfx/click.mp3' },                 // PDF dropped on the Inbox
    { at: 15.5, file: 'sfx/chime.mp3', volume: 0.3 },   // summary card: renamed, moved, tagged
    { at: 18.0, file: 'sfx/pop.mp3', volume: 0.25 },    // the note opens
    { at: 26.45, file: 'sfx/whoosh.mp3', volume: 0.35 }, // end card in
  ],

  lowerThirds: [
    { at: 3.4, duration: 3.0, title: 'Drop it in the Inbox', detail: 'The plugin watches the folder' },
    { at: 6.8, duration: 3.2, title: 'Reading every page', detail: 'Extracting text' },
    { at: 15.7, duration: 2.2, title: 'Titled, tagged, filed', detail: 'No clicks required' },
  ],

  captions: [
    { from: 0.3, to: 2.8, text: 'A PDF in your downloads is a PDF you will never search.' },
    { from: 3.2, to: 6.2, text: 'Drop it into your inbox instead.' },
    { from: 6.6, to: 9.4, text: 'It reads every page.' },
    { from: 9.8, to: 12.4, text: 'Works out what the report is about.' },
    { from: 12.8, to: 15.2, text: 'And where it belongs.' },
    { from: 15.6, to: 17.8, text: 'Renames it. Files it. Adds tags.' },
    { from: 18.3, to: 23.6, text: 'Every page, now text your vault can search.' },
  ],

  /**
   * Vertical cut: editor (the PDF) -> file tree (the drop) -> panel (the
   * pipeline) -> editor (the finished note). The panel shows only the Organizer
   * empty state until the Inbox tab is clicked at ~6.0, so the pan to it lands
   * just before then.
   */
  focus: [
    { at: 0, x: FOCUS.editor },
    { at: 2.6, x: FOCUS.editor },
    { at: 3.3, x: 0.15 },
    { at: 5.0, x: 0.15 },
    { at: 5.9, x: FOCUS.panel },
    { at: 17.4, x: FOCUS.panel },
    { at: 18.3, x: FOCUS.editor },
    { at: 26.29, x: FOCUS.editor },
  ],

  endCard: {
    headline: 'Everything you capture,\nsomewhere you can find it',
    url: 'notecompanion.ai',
  },
};
