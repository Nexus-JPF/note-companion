# Episode 6: publishing copy

Copy for the YouTube upload, the LinkedIn post and the Loops email, kept next
to the episode for the same reason as `ep02-publishing.md`: copy that only
lives in a chat thread gets lost.

Every claim below is one the footage shows (see the frame log in
`packages/video/src/episodes/ep06-first-minute.ts`):
- The wizard is open by itself on a fresh install.
- **Sign in with browser** opens the website. Already signed in there, it is
  one button (Open Obsidian) and the browser's confirm.
- Back in Obsidian it says "Your account is now connected". No key is copied
  or pasted.
- It lists your own notes, three ticked, and suggests a folder for each.
  Nothing moves until you approve, then each move has an Undo, and notes keep
  their names.
- The sample note goes through the Inbox at the same time.

What the copy does not say, because the footage does not show it or the edit
changed it:
- **The website's sign-in page.** The browser was already signed in. "Works
  with Google and other social logins, and with email" is the plugin's own
  text under the button (on screen at 2.5s), not something the video shows.
- **That the folders are right.** They are the model's picks (interleaving
  went to Research, Marco's follow-up to Meetings), so the copy says
  "suggests".
- **Where the sample note went, or its tags.** Only its row in the Inbox tab
  is shown, renamed and completed.
- **How long it takes.** Two of Obsidian's "Update links" dialogs are cut
  (4.4s). The whole take, dialogs included, was 32 seconds, so "the first
  minute" is fair, but no copy gives a number of seconds.
- **The account.** The email and profile photo on the website are covered in
  the edit.

## YouTube

### Title

> What happens in the first minute after installing Note Companion

Answers the question episodes 1 to 5 leave open, in the words people type
after installing a plugin. It is also the link text the website and the emails
will use.

The first-person alternative, in the shape of the episode 2, 4 and 5 titles:

> I installed an Obsidian plugin and it sorted my notes during setup

### Description

No timestamps. At 32 seconds every section is under YouTube's 10-second
chapter minimum, so they would render as plain links.

```
What happens right after you install Note Companion in Obsidian.

The setup opens by itself. Sign in with the browser: if you're already signed
in on the website, choose Open Obsidian and you're connected, with no license
key to copy.

Then it tries itself on your own notes. It picks a few of them, suggests a
folder for each, and moves nothing until you approve. Each move can be undone,
and your notes keep their names. Meanwhile a sample note goes through the
Inbox, so you can see what it does with new notes from then on.

Note Companion is an AI-powered Obsidian plugin. Your notes stay local
markdown files in your own vault. No voiceover, captions are burned in.

Try it out:
https://www.notecompanion.ai/

The iOS Shortcut for Obsidian:
https://www.icloud.com/shortcuts/06915768862848fb9711f2f19b6405e2

How to set up the iOS shortcut:
https://www.youtube.com/watch?v=zWJgIRlDWkk
```

Tags: `obsidian`, `obsidian plugin`, `obsidian setup`, `note taking`, `pkm`,
`second brain`, `organize notes`, `note companion`, `ai`.

### Thumbnails

Three variants, rendered with `remotion still`. Upload all three to Test &
compare and run **Thumbnail only**, for the reasons in `ep02-publishing.md`.
The shots come from the Obsidian frames only: the browser frames in
`ep06-raw.mp4` still show the account, uncovered.

| Id | Headline | Behind it |
|---|---|---|
| `Ep6ThumbA` | Installed. Now what? | The review screen: each note, Vault root → folder, light |
| `Ep6ThumbB` | Install → Sorted | The list of your own notes, three ticked |
| `Ep6ThumbC` | Sorted before you start. | The review screen, dark |

```bash
npx remotion still Ep6ThumbA out/ep6-thumb-A.png
```

## LinkedIn

```
Every plugin demo skips the part where you've just installed it and don't
know what to do next.

So this one is only that part. Note Companion's setup opens by itself. You
sign in with the browser, and if you're already signed in on the website, it's
one button and you're back in Obsidian, connected. No license key to copy.

Then, instead of a tour, it tries itself on your own notes. It picks a few,
suggests a folder for each, and moves nothing until you say so. Every move can
be undone, and your notes keep their names.

Note Companion is an Obsidian plugin. Everything stays as local markdown in
your own vault.

notecompanion.ai
```

Post the vertical cut (`out/clip6.mp4`) as native video, not a YouTube link.

## Loops email

A draft for the user to build in Loops by hand, like the earlier video
emails. Nothing has been created in Loops.

- **From:** Jp
- **Audience:** subscribed, not canceled, signed up after 2025-01-01.
- **Send:** Tuesday or Wednesday, 12:00 UTC, like the earlier ones.
- **Button:** "Watch the Video", linking to the full `youtube.com/watch?v=...`
  URL of the upload, not a `youtu.be` link (Loops flags those). Fill it in
  once the video is up.

**Subject:** What happens right after you install Note Companion

**Preview text:** Sign in, then it sorts a few of your own notes.

```
Hi {firstName},

A lot of you have asked what actually happens after you install the plugin.
So the new video is just that: the first minute, start to finish.

The setup opens by itself. You sign in with your browser, and if you're
already signed in on the website, one button brings you back to Obsidian,
connected. No license key to copy.

Then it tries itself on your own notes: it picks a few, suggests a folder for
each, and moves nothing until you approve. Each move can be undone, and your
notes keep their names.

[Watch the Video]

If you installed Note Companion a while ago and never finished the setup, you
can run it again any time: open the command palette and choose
"Note Companion: Run setup wizard".

Jp
```

The last paragraph is true to the code (the "Run setup wizard" command clears
the finished flag and opens the wizard), but the video does not show it. Drop
it if the email should claim only what the video shows.

The first line ("a lot of you have asked") is a guess at the tone of the
earlier emails. Keep it only if it's true.
