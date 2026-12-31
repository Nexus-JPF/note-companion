# Episode 4: the PDF report

The prop for `packages/video/src/episodes/ep04-pdf-to-notes.ts`. Print
`ep04-pdf-prop.html` to PDF, and that file is what goes into the inbox on
camera.

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu \
  --no-pdf-header-footer --print-to-pdf=Q1_telemetry_readout_v3_FINAL.pdf docs/ep04-pdf-prop.html
```

The PDF is not committed: it is generated from the HTML.

## Why this document

It answers a question the demo vault already asks. `Projects/Onboarding
redesign/Open questions.md` opens with the blocking question "Does week-one
churn correlate with vault size?", and says Jo is scoping opt-in reporting to
find out. This is Jo's readout. So the note has one obvious home, and the
folder suggestion should come back at high confidence. Generic PDFs that don't
belong to the vault get the low-confidence guesses that ep02's first takes
got.

## Why it is shaped like that

- **Born-digital, not scanned.** pdf.js pulls the text out on the client, so
  Extract is quick and exact. A scanned PDF goes through OCR on the server,
  which makes it a different and slower demo (that one is ep02).
- **Two pages.** Enough to show it reads more than the first page. Short
  enough that the take stays around 30 seconds.
- **A table.** Readable when the note is scrolled on camera, and it shows the
  numbers survived extraction. Check them against the HTML after the take.
- **An ugly file name.** `Q1_telemetry_readout_v3_FINAL.pdf` makes the rename
  visible. A clean name would hide one of the three things the episode shows.

## Shooting it

Same setup as every episode (see `demo-vault.md`): `git checkout demo-vault/`,
`set-window.sh`, a 1536x864 capture area. Copy the PDF into the vault root
before you start recording, so Obsidian can open it in the main pane. On
camera, drag it from the file tree onto `_NoteCompanion/Inbox`. It is
untracked, so `git checkout demo-vault/` will not remove it after a take that
fails before the move: delete it by hand.

Empty `_NoteCompanion/Inbox/` by hand too. `_NoteCompanion/` is gitignored, so
neither `git checkout` nor `git clean -f` touches it, and a leftover test file
there sits right where the drop lands (the first take had
`lecture_fr_test_10` in it).

The Inbox timeline is read from `_NoteCompanion/.records`, which survives
both resets for the same reason. To start a take with an empty timeline, quit
Obsidian (it rewrites the file from memory), move `.records` aside, then
reopen. Also delete `_NoteCompanion/Processed/Attachments/Q1_telemetry_readout_v3_FINAL.pdf`
from the previous take.

Start on the Organizer tab. The panel does not switch to Inbox on its own:
click Inbox right after the drop, then expand the file's row so the timeline
shows the steps as they run.

Drop the capture in `packages/video/public/ep04.mp4`, set `footage` and
`footageDurationInSeconds`, and retime every cue against the frames.
