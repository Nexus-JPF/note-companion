# Episode 5: publishing copy

Copy for the YouTube upload and the LinkedIn post, kept next to the episode
for the same reason as `ep02-publishing.md`: copy that only lives in a chat
thread gets lost.

Every claim below is one the footage shows (see the frame log in
`packages/video/src/episodes/ep05-mind-map.ts`): the command and its picker
(Flashcards, Quiz, Mind map), a new note named after the lecture, the link
both ways (a "Mind map:" line in the lecture, a `source` property in the map),
labels taken from the lecture, and the large view zoomed and panned.

What the copy does not say, because the footage does not show it or the edit
changed it:
- **How long it takes.** The wait is cut from about 17s to 6s on screen.
- **The inbox.** The inbox only makes mind maps for audio recordings, and
  this episode shows the command on a typed note.
- **The limits** (7 branches, 40 nodes) and that ranges are kept whole. All
  true, none of them visible.

## YouTube

### Title

> I turned my lecture notes into a mind map in Obsidian

Same first-person shape as the episode 2 and 4 titles. "Lecture notes" is what
students search for, and the video is exactly that.

The search-phrased alternative, if wanted later:

> Obsidian mind map from any note: automatic, zoomable, linked

### Description

No timestamps. At 41 seconds every section is under YouTube's 10-second
chapter minimum, so they would render as plain links.

```
A page of lecture notes goes in, a mind map comes out. Pick "Create study
note" from the command palette, choose Mind map, and Note Companion writes a
new note next to the lecture: the main ideas as branches, built from the
lecture's own words, linked back to the note it came from.

Open it larger to see the whole map on one screen, then scroll to zoom and
drag to move around.

The same command also makes flashcards and quizzes.

Note Companion is an AI-powered Obsidian plugin. Your notes stay local
markdown files in your own vault, and the map is a standard Mermaid diagram
inside one. No voiceover, captions are burned in.

Try it out:
https://www.notecompanion.ai/

The iOS Shortcut for Obsidian:
https://www.icloud.com/shortcuts/06915768862848fb9711f2f19b6405e2

How to set up the iOS shortcut:
https://www.youtube.com/watch?v=zWJgIRlDWkk
```

"The same command also makes flashcards and quizzes" is on screen: the picker
lists them at 8-10s. "A standard Mermaid diagram" is what the note holds (a
` ```mermaid ` block); the footage shows it drawn, not the source.

Tags: `obsidian`, `obsidian plugin`, `mind map`, `mind mapping`,
`study notes`, `note taking`, `pkm`, `second brain`, `mermaid`, `ai`.

### Thumbnails

Three variants, rendered with `remotion still`. Upload all three to Test &
compare and run **Thumbnail only**, for the reasons in `ep02-publishing.md`.

| Id | Headline | Behind it |
|---|---|---|
| `Ep5ThumbA` | Any note. One map. | The large view zoomed in, light |
| `Ep5ThumbB` | Notes → Mind map | The whole map in the large view |
| `Ep5ThumbC` | See the whole lecture. | The zoomed-in map, dark |

```bash
npx remotion still Ep5ThumbA out/ep5-thumb-A.png
```

## LinkedIn

```
Lecture notes are written in order. Understanding isn't.

By the end of a lecture I have a page of bullets in the order they were said,
and no picture of how they fit together. Drawing a mind map by hand would
help, but nobody has time for that after every class.

So now I run one command on the note and pick Mind map. Note Companion writes
a second note next to the lecture: the main ideas as branches, built from the
lecture's own words, linked back to the original. Open it larger and the whole
lecture is on one screen. Scroll to zoom into a branch, drag to move around.

The same command makes flashcards and quizzes from any note too.

Note Companion is an Obsidian plugin. Everything stays as local markdown in
your own vault, and the map is a plain Mermaid diagram inside a note.

notecompanion.ai
```

Post the vertical cut (`out/clip5.mp4`) as native video, not a YouTube link.
