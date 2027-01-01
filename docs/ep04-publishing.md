# Episode 4: publishing copy

Copy for the YouTube upload and the LinkedIn post, kept next to the episode
for the same reason as `ep02-publishing.md`: copy that only lives in a chat
thread gets lost.

Every claim below is one the footage shows (see the frame log in
`packages/video/src/episodes/ep04-pdf-to-notes.ts`): the drop, about ten
seconds of processing, the rename away from `Q1_telemetry_readout_v3_FINAL`,
the move to `Projects/Onboarding redesign`, the tags, and the link back to the
PDF at the bottom of the note. Two things it does not show, so the copy does
not say them: the PDF is linked, not embedded, and the table comes out as
plain lines rather than a formatted table.

## YouTube

### Title

> I dropped a messy PDF into Obsidian and it filed itself

Same narrative, first-person shape as the episode 2 title. "Filed itself" is
the claim the video proves: renamed, tagged and moved with no clicks.

The search-phrased alternative, if wanted later:

> PDFs into Obsidian: searchable, renamed and filed automatically

### Description

No timestamps. At 32 seconds every section is under YouTube's 10-second
chapter minimum, so they would render as plain links, and nobody needs to
navigate half a minute.

```
A PDF report goes into the Note Companion inbox. About ten seconds later it
is a note in the vault: every page extracted as text, a real title instead of
"Q1_telemetry_readout_v3_FINAL", tags added, and filed in the project it
belongs to, with a link back to the original PDF.

No folder picked, no tags typed. The report in this video went straight into
the project it was about.

Note Companion is an AI-powered Obsidian plugin. Your notes stay local
markdown files in your own vault. No voiceover, captions are burned in.

Try it out:
https://www.notecompanion.ai/

The iOS Shortcut for Obsidian:
https://www.icloud.com/shortcuts/06915768862848fb9711f2f19b6405e2

How to set up the iOS shortcut:
https://www.youtube.com/watch?v=zWJgIRlDWkk
```

Tags: `obsidian`, `obsidian plugin`, `pdf to markdown`, `note taking`, `pkm`,
`second brain`, `pdf`, `markdown`, `ai`.

### Thumbnails

Three variants, rendered with `remotion still`. Upload all three to Test &
compare and run **Thumbnail only**, for the reasons in `ep02-publishing.md`.

| Id | Headline | Behind it |
|---|---|---|
| `Ep4ThumbA` | Any PDF. Searchable. | The report's churn table, light |
| `Ep4ThumbB` | PDF → Obsidian | The summary card: renamed, moved, tagged |
| `Ep4ThumbC` | Stop losing your PDFs. | The churn table, dark |

```bash
npx remotion still Ep4ThumbA out/ep4-thumb-A.png
```

## LinkedIn

```
Every report I download ends up in the same place: a Downloads folder full of
files called things like Q1_telemetry_readout_v3_FINAL.pdf.

I meant to read it. I meant to file it. In practice it sits there, and when I
need that one number three weeks later, I can't find it, because a PDF in a
folder is not something my notes can search.

So now I drop it in the Note Companion inbox instead. About ten seconds later
it's a note in my vault: every page extracted as text, a real title instead of
"v3_FINAL", tags added, and filed in the project it belongs to, with a link
back to the original PDF.

The report in the clip went straight into the project folder for the work it
was about. Nobody told it where to go.

Note Companion is an Obsidian plugin. Everything stays as local markdown in
your own vault.

notecompanion.ai
```

Post the vertical cut (`out/clip4.mp4`) as native video, not a YouTube link.
