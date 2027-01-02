# Episode 6: the first minute after installing

Shooting instructions for `packages/video/src/episodes/ep06-first-minute.ts`.
The take starts the way a new install starts: the plugin signed out, the setup
wizard open by itself. It signs in through the browser, lets the wizard file
three notes, and ends in the Inbox tab.

The props are three short notes that go at the vault root:

| Prop file | Copy it to the vault as |
|---|---|
| `ep06-first-minute-prop-marco-follow-up.md` | `marco follow-up.md` |
| `ep06-first-minute-prop-welcome-email-ideas.md` | `welcome email ideas.md` |
| `ep06-first-minute-prop-interleaving.md` | `interleaving.md` |

Like the ep04 PDF and the ep05 lecture, they are props, not part of the vault,
so they are not committed under `demo-vault/`.

## What really happens (plugin 3.6.63)

Read from the code of #624, #654 and #646. The captions may only claim this.

1. **The wizard opens by itself.** On a fresh install (no key, wizard never
   shown or finished) it opens in the right sidebar as soon as the vault has
   loaded: "Welcome to Note Companion", three bullets, **Get started**.
2. **Account step.** "Create your free account", with **Sign in with browser**
   above the email form ("Works with Google and other social logins, and with
   email").
3. **The browser.** The button opens `app.notecompanion.ai/connect-plugin` in
   the default browser. If the browser is already signed in to Note Companion,
   the page is **Connect Obsidian** at once: "Connect the Note Companion plugin
   to *your email*. Use a different account", a big **Open Obsidian** button
   and a Copy code fallback. If not, the site's sign-in page comes first.
4. **Back to Obsidian.** Open Obsidian is an `obsidian://` link, so the browser
   asks "Open Obsidian?" first, unless it was told to always allow it. The
   plugin trades the code for a license key, shows "Your account is now
   connected." and the wizard moves on by itself.
5. **Sample note.** "Try it on a note" → **Organize a sample note** puts
   "Sample note - project kickoff" in `_NoteCompanion/Inbox`, where the normal
   inbox processes it in the background. The wizard moves on at once.
6. **Your own notes.** "Now try it on your own notes" lists up to 8 notes,
   notes at the vault root first, then the most recently changed. The first 3
   are ticked. **Suggest folders** asks for a folder for each ticked note, one
   request each, all at once ("Finding folders..."). "Check before anything
   moves" shows each note as `Vault root → Folder`, with "(new folder)" if it
   would make one. **Move 3 notes** moves them, and that is all: no rename, no
   tags, not through the inbox. "3 notes moved", each with **Undo** until you
   leave the screen.
7. **Done.** "You're set up": drop notes into `_NoteCompanion/Inbox`.
   **Open Inbox** closes the wizard and opens the Inbox tab, where the sample
   note is.

Expect about 45 seconds, most of it the folder suggestions (a few seconds)
and waiting for the sample note to finish in the Inbox (10 to 20 seconds).

## Why these notes

- **They are the three the wizard ticks.** Root notes come first, and the demo
  vault has none of its own, so these three are the ticked ones without
  clicking anything. Nothing else in the vault has to be touched.
- **The root is where a new vault's notes are.** On screen, three loose notes
  leave the root of the file tree.
- **Each has an obvious home already in the vault**: Marco's follow-up belongs
  with his interview in `Research`, the email ideas with
  `Projects/Onboarding redesign`, interleaving next to the spaced repetition
  primer in `Reference`. Whatever the AI picks is what goes in the video.
- **Lowercase, casual names**, because the wizard keeps names. A note called
  `Untitled` would be filed as `Untitled`, which is true but looks like a bug.

## The browser, and keeping the account off screen

The "Connect Obsidian" page prints the account's email address. It must not be
in the published video, and the Chrome window must not show anything else
personal.

**Use a Chrome window with nothing of yours in it.** The 2027-01-02 take used
Chrome's **Guest** profile (profile picture → Guest): links from Obsidian did
open in it, and its toolbar just says "Guest". It forgets the sign-in when
closed, so keep it open across takes. A separate profile named "Demo" works
the same way and stays signed in. Either way:

- Sign in to `app.notecompanion.ai` in it yourself, before the take, with the
  account the take should use (yours, or the shared test account: ask a
  maintainer, and don't write its address anywhere). Claude does not type
  credentials.
- No bookmarks bar (Cmd+Shift+B), one tab, no extensions pinned, no Google
  account synced to the profile (so the avatar is a plain letter).
- Leave that profile's window as the last Chrome window you used, so the
  plugin's link opens there, and put it over the same area as Obsidian with
  `set-window.sh 1536 864 "Google Chrome"`. One CleanShot area then records
  both windows, and the take is one continuous capture.
- Right before recording, reload `app.notecompanion.ai` in that profile and
  check you are still signed in. If the sign-in page appears during the take,
  stop: typing the email on camera would put it in the footage.

**The email is then hidden in the edit**, with a `redact` box in the episode
file: a plain box in the page's background colour over the email, for exactly
the frames it is on screen, in both cuts. It is measured on the capture, not
guessed. Don't hover over or select the email line, and don't click "Use a
different account" during the take.

The "Open Obsidian?" dialog stays in. It is what a new user sees the first
time, and it shows nothing personal. If your default browser is not Chrome,
the same plan works with its own profile and window.

If recording the browser cleanly turns out not to be possible, the fallback is
a cut: from the click on **Sign in with browser** straight to "Your account is
now connected.", with the caption over the jump saying the browser opens and
you sign in there. The take is still recorded whole; the cut happens in the
edit.

## Reset before every take

Obsidian opens the main checkout's vault,
`~/Developer/GitHub/note-companion/demo-vault`, not a worktree copy. All of
this happens there, with **Obsidian fully quit (Cmd+Q)**.

1. `git checkout demo-vault/` and `git clean -f demo-vault/` (preview with
   `-n` first). That also removes the ep05 lecture and its study notes, the
   sample note from earlier runs in `Projects/Onboarding redesign/`, and the
   props and moved notes of a previous ep06 take.
2. `_NoteCompanion/Inbox/` must be empty. `_NoteCompanion/` is gitignored, so
   git leaves it alone.
3. Set the Inbox history aside: it is on screen at the end. The first time,
   move it to `.records.ep06-bak` (not `.records.bak`, which already holds
   ep04/ep05's). Before a retake, delete the `.records` the previous take
   wrote, and only that one.
4. Copy the three props to the vault root.
5. **Sign the plugin out** with `scripts/demo-recording/signed-out.sh
   sign-out`. It first copies the plugin settings
   (`.obsidian/plugins/fileorganizer2000/data.json`, which holds the license
   key) to `data.json.signed-in-backup` next to it, then clears the key and the
   onboarding flags (`API_KEY`, `isLicenseValid`, `hasRunOnboarding`,
   `hasShownOnboarding`, `isOwnNotesStepPending`). Nothing else changes. It
   refuses to run if Obsidian is open, or if a backup already exists, so the
   signed-in copy can never be overwritten. `signed-out.sh status` says which
   state you are in without printing the key.
6. Open the demo vault in Obsidian, and only that vault (the browser's link
   goes to the open vault). The wizard opens by itself on the right.
7. Pin both windows: `set-window.sh`, then `set-window.sh 1536 864 "Google
   Chrome"`, then click back into Obsidian so it is in front.

**Before a retake**, quit Obsidian and run `signed-out.sh restore` first, then
the whole reset again. The wizard only opens by itself once per sign-out.

## First frame

- The wizard's "Welcome to Note Companion" screen in the right sidebar.
- File tree on the left with every folder collapsed, so the three props sit
  at the root where they are easy to see leave.
- Whatever note `workspace.json` opens in the main pane. It plays no part.
- Chrome, signed in, behind Obsidian at the same position and size.
- CleanShot area 1536x864 over (80,80).

## The take

1. Start recording. Hold 2 seconds on the welcome screen.
2. Click **Get started**. Hold 1 second on the account step.
3. Click **Sign in with browser**. Chrome comes to the front with "Connect
   Obsidian". Hold 2 seconds. Keep the pointer away from the email line.
4. Click **Open Obsidian**, then **Open Obsidian** in the browser's dialog.
5. Obsidian comes back: "Your account is now connected." and "Try it on a
   note". Hold 1.5 seconds, then click **Organize a sample note**.
6. The list of your notes, three ticked. Hold 2 seconds, then click **Suggest
   folders**. Hands off while it says "Finding folders...".
7. "Check before anything moves". Hold 3 seconds so each suggestion can be
   read, then click **Move 3 notes**.
8. "3 notes moved". Hold 3 seconds: the notes are gone from the root of the
   file tree. Don't click Undo.
9. Click **Continue**. Hold 2 seconds on "You're set up", then click **Open
   Inbox**.
10. In the Inbox tab, wait until the sample note shows as done, click its
    arrow to show where it went, and hold 3 seconds. Stop recording.

After the take, before keeping it: check each note went somewhere that makes
sense (the captions say the folders are suggested per note, not that they are
right), and that no frame shows the email anywhere else, such as a browser
tab title or an autocomplete. Then send the capture path.

## Restore after the last take

Quit Obsidian fully (Cmd+Q) first.

1. `signed-out.sh restore` puts the backed-up settings back, key included. The
   take's sign-in made a new license key on the account; the old one is not
   revoked by that, so the restored key still works.
2. `git checkout demo-vault/` and `git clean -f demo-vault/` remove the props,
   the moved notes and the processed sample note.
3. Put the Inbox history back: delete the take's `.records`, then move
   `.records.ep06-bak` back to `.records`.
4. Open Obsidian and check the plugin shows your account in its settings.

Close the Guest window (it forgets the sign-in). A Demo profile, if you made
one, can stay for the next browser episode or be deleted from Chrome's profile
menu.

## What came up during the take

Obsidian asked "Update links?" twice: once after the three notes moved, once
as the Inbox tab opened. That is Obsidian's own dialog, asked because the demo
vault has "Automatically update internal links" off. Both were cut in the edit
(see the episode file). To avoid them on a retake, turn that setting on in
Settings → Files and links for the take, then turn it off again.

## Commands

From any folder, one at a time. **Quit Obsidian first.** The props and the
script are read from the worktree this episode is built in; once the branch is
merged, use the same paths in the main checkout.

Reset the vault:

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

Set the Inbox history aside (first take only):

```bash
mv ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/.records ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/.records.ep06-bak
```

Before a retake instead (the take's history, not the backup):

```bash
rm ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/.records
```

Copy the props:

```bash
cp ~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/docs/ep06-first-minute-prop-marco-follow-up.md "$HOME/Developer/GitHub/note-companion/demo-vault/marco follow-up.md"
```

```bash
cp ~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/docs/ep06-first-minute-prop-welcome-email-ideas.md "$HOME/Developer/GitHub/note-companion/demo-vault/welcome email ideas.md"
```

```bash
cp ~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/docs/ep06-first-minute-prop-interleaving.md "$HOME/Developer/GitHub/note-companion/demo-vault/interleaving.md"
```

Sign the plugin out (backs up the key first):

```bash
~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/scripts/demo-recording/signed-out.sh sign-out
```

Then open Obsidian and Chrome (a Guest window, or the Demo profile), and:

```bash
~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/scripts/demo-recording/set-window.sh
```

```bash
~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/scripts/demo-recording/set-window.sh 1536 864 "Google Chrome"
```

Restore, after the last take, with Obsidian quit:

```bash
~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/scripts/demo-recording/signed-out.sh restore
```

```bash
~/Developer/GitHub/note-companion/.claude/worktrees/get-started-button-behavior-861cca/scripts/demo-recording/signed-out.sh status
```

Then reset the vault with the three git commands above, and put the history
back:

```bash
rm ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/.records
```

```bash
mv ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/.records.ep06-bak ~/Developer/GitHub/note-companion/demo-vault/_NoteCompanion/.records
```
