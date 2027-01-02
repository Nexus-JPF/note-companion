# Episode 5: the lecture notes

The prop for `packages/video/src/episodes/ep05-mind-map.ts`.
`ep05-mind-map-prop-lecture.md` is the note that becomes the mind map on
camera. Copy it into the vault as `Reference/Lecture 4 - Why we forget.md`
before each take. Like the ep04 PDF, it is a prop, not part of the vault, so it
is not committed under `demo-vault/`.

## How the feature is triggered

Two ways, and the episode uses the first:

1. **"Create study note from this note"** in the command palette (also
   "Create study note" in a file's right-click menu). Works on any markdown
   note with at least 200 characters. A picker offers Flashcards, Quiz and
   Mind map.
2. **The inbox, for recordings only.** Settings > "Study note from recordings"
   (off by default) set to `mind_map` adds a mind map after an audio file is
   transcribed and formatted. A PDF or markdown note in the inbox never gets
   one.

The command path is the better demo. It works on a note that is already in
the vault, it skips the transcription wait, and it needs no audio prop. No
setting has to change for it.

## Why this note

- **It belongs here.** The vault already has `Reference/Spaced repetition
  primer.md`, and this note links to it. Lecture notes are the kind of note
  study notes were built for (the feature was tuned on a real lecture).
- **Six sections, six obvious branches.** Encoding, consolidation, the
  forgetting curve, retrieval failure, interference, what works. That is under
  the 7-branch cap, so the model should not need its retry.
- **Big enough to need "Open larger".** About 450 words gives a map of roughly
  25 to 35 nodes. Drawn inline at the width of the note pane, the labels are
  small, which is what makes zooming in the modal worth showing.
- **It has ranges** ("a few hours to a few days", "one day to a few weeks").
  PR #602 keeps a range whole in a label. Check after the take that they
  survived. No caption claims it.

## Reset before every take

Obsidian opens the main checkout's vault,
`~/Developer/GitHub/note-companion/demo-vault`, not a worktree copy. All of
this happens there.

1. Quit Obsidian fully (Cmd+Q).
2. `git checkout demo-vault/` puts back every tracked file. That includes the
   lecture's source line if a previous take ran, and also reverts Obsidian's
   own edits to `.obsidian/workspace.json` and `appearance.json`, as it did
   for ep04.
3. `git clean -n demo-vault/`, then `git clean -f demo-vault/`, removes the
   previous take's lecture copy and its `... - Mind map` note. It also removes
   the ep04 output still sitting in `Projects/Onboarding redesign/`.
   `_NoteCompanion/` is gitignored, so neither command touches it.
4. Make sure `_NoteCompanion/Inbox/` is empty. Anything left there gets
   processed when Obsidian opens, and its notices would land in the shot.
   The Inbox timeline (`.records`) does not matter this time: the Inbox tab is
   never on screen.
5. Copy the prop into `Reference/`.
6. Open Obsidian, run `scripts/demo-recording/set-window.sh`, and set up the
   first frame (below).

The exact commands are at the end of this file.

## First frame

- `Reference/Lecture 4 - Why we forget` open in the main pane, in **reading
  view** (Cmd+E), scrolled to the top. Reading view matters: the "Open larger"
  button is only drawn there, and a note opened in the same tab keeps the tab's
  view.
- `Reference` expanded in the file tree, so the new note appears where the
  viewer can see it.
- Note Companion sidebar on the right as in every episode. It plays no part.
- CleanShot area 1536x864 over the window at (80,80).

## The take

1. Start recording. Hold 2 seconds on the lecture, then scroll down slowly
   for about 2 seconds, enough to show it runs past the screen.
2. Cmd+P, type `study note`, press Enter on "Note Companion: Create study note
   from this note".
3. In the picker, click **Mind map**.
4. Hands off. A notice, "Creating mind map for Lecture 4 - Why we forget…",
   stays up while the map is generated. Expect 10 to 20 seconds.
5. When "Created Lecture 4 - Why we forget - Mind map" appears, click that note
   in the file tree.
6. Hold 2 seconds on the map as drawn in the note, with `source` in its
   properties.
7. Hover over the map. Click the maximize icon at its top right ("Open
   larger").
8. Hold 1.5 seconds on the whole map. Scroll to zoom in on one branch (about
   3 seconds), drag to pan to the next branch (about 3 seconds), then
   double-click to fit. Hold 2 seconds. Stop recording with the modal open.

If the note opens in editing view at step 5, press Cmd+E and carry on; the
cut can start the hold after the switch.

**What happened in the take that was used (2026-12-27).** The map was opened
by clicking the new "Mind map:" link at the bottom of the lecture, not the file
tree. That opened a new tab in editing view, so the raw Mermaid source was on
screen for a few seconds, and the large view was opened about 20 seconds
later. Both were cut out (see the frame log in the episode file). The maximize
icon does show in live preview too. For a continuous take: open the map, press
Cmd+E at once, and go straight to the icon.

After the take, before keeping it: open the generated note and check the map
against the lecture. Six or seven branches, every label something the lecture
says, both ranges kept whole. A map that invents a term or a grouping is a
re-shoot, since the captions say it sorts the note's own ideas.

Drop the capture in `packages/video/public/ep05.mp4`, set `footage` and
`footageDurationInSeconds`, and retime every cue against the frames.

## Commands

From any folder. Quit Obsidian first.

```bash
git -C ~/Developer/GitHub/note-companion checkout demo-vault/
```

```bash
git -C ~/Developer/GitHub/note-companion clean -n demo-vault/
```

```bash
git -C ~/Developer/GitHub/note-companion clean -f demo-vault/
```

```bash
ls -A ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/Inbox/
```

```bash
cp ~/Developer/GitHub/note-companion/.claude/worktrees/demo-vault-classification-error-147382/docs/ep05-mind-map-prop-lecture.md "$HOME/Developer/GitHub/note-companion/demo-vault/Reference/Lecture 4 - Why we forget.md"
```

Then open Obsidian, and:

```bash
~/Developer/GitHub/note-companion/scripts/demo-recording/set-window.sh
```

The `cp` reads from the worktree this episode is built in. Once the branch is
merged, the source is `docs/ep05-mind-map-prop-lecture.md` in the main
checkout.
