import type { EpisodeProps } from '../types';

/** The wizard's column in this take's wider sidebar (see `focus`). */
const PANEL = 0.81;

/**
 * Episode 6. The first minute after installing: sign in with the browser, then
 * onboarding files a few of your own notes on the spot.
 *
 * HOW THE FLOW RUNS (plugin 3.6.63; PRs #624, #654, #646).
 *
 *  - First screen. On a fresh install (no key, wizard never shown or finished,
 *    not self-hosting: shouldAutoOpenOnboarding in onboarding-gate.ts) the
 *    setup wizard opens by itself in the right sidebar once the layout is
 *    ready. "Welcome to Note Companion": one line ("Drop notes in your Inbox
 *    and Note Companion renames, tags and files them for you"), three
 *    bullets, a line about the free account, and **Get started**.
 *  - Account step. "Create your free account", Sign up / Sign in tabs, then
 *    **Sign in with browser** ("Works with Google and other social logins,
 *    and with email") above the email and password form, and "Skip for now".
 *  - The browser (lib/browser-sign-in.ts, web app/connect-plugin). The button
 *    opens app.notecompanion.ai/connect-plugin in the default browser, with a
 *    challenge and a state, never the key. Signed out, the site sends you to
 *    its sign-in page first (every method, Google included) and back. Signed
 *    in, the page is "Connect Obsidian": "Connect the Note Companion plugin
 *    to <EMAIL>. Use a different account" (#654), a big **Open Obsidian**
 *    button, and a Copy code fallback. The email must never be on screen:
 *    see `redact` below.
 *  - Back to Obsidian. Open Obsidian is an obsidian://note-companion-connect
 *    link; the browser asks first ("Open Obsidian?") unless told to always
 *    allow it. The plugin checks the state, trades the code and its verifier
 *    for a license key, checks the key, shows the notice "Your account is now
 *    connected." and the wizard moves on by itself. Meanwhile the plugin
 *    shows "Finish signing in in your browser, then choose Open Obsidian"
 *    and a paste-the-code field.
 *  - Sample note. "Try it on a note": "Organize a sample note" writes
 *    "Sample note - project kickoff" into _NoteCompanion/Inbox, where the
 *    normal inbox pipeline processes it in the background, and the wizard
 *    goes straight on to the next step.
 *  - Your own notes (#646, lib/organize-own-notes.ts). "Now try it on your
 *    own notes": up to 8 notes listed, notes at the vault root first, then
 *    the most recently changed; the first 3 ticked, 5 at most. Leaves out
 *    plugin and ignored folders, daily notes, Excalidraw files and tiny
 *    notes. **Suggest folders** asks for a folder per ticked note ("Finding
 *    folders...", one request each, in parallel). Then "Check before anything
 *    moves": each note with "Vault root -> <folder>" and "(new folder)" where
 *    it would make one, each with a tick to untick. **Move 3 notes** moves
 *    them. That is all it does: no rename, no tags, not through the inbox,
 *    not in the Inbox tab. "3 notes moved", each with **Undo** until you
 *    leave the screen. **Continue**.
 *  - "You're set up": drop notes into _NoteCompanion/Inbox; **Open Inbox**
 *    closes the wizard and opens the Inbox tab, where the sample note is.
 *
 * The props are three notes at the vault root (docs/ep06-first-minute-prop-*.md),
 * so they are the three ticked. Shooting instructions, the sign-out and the
 * restore: docs/ep06-first-minute-prop.md.
 *
 * THE CAPTURE (2027-01-02, one take, 32.07s at 60fps, 1536x864) is kept as
 * public/ep06-raw.mp4. public/ep06.mp4 is that take with two cuts, re-encoded
 * at 30fps (27.50s), made the same way as ep05's:
 *
 *   raw  0.0 - 19.8   -> cut  0.0 - 19.8   (-ss 0    -t 19.8)
 *   raw 22.8 - 25.7   -> cut 19.8 - 22.7   (-ss 22.8 -t 2.9)
 *   raw 27.3 - 32.07  -> cut 22.7 - 27.5   (-ss 27.3 -t 4.77)
 *   then joined with the concat demuxer (-c copy).
 *
 * Both cuts remove Obsidian's own "Update links" dialog ("Do you want to update
 * internal links that link to this file?"), which Obsidian asks because the
 * vault does not update links automatically. The first (raw 19.9 - 22.7, "1
 * link in 1 file") came up after the move, the second (raw 25.8 - 27.2, "2
 * links in 2 files") as the Inbox tab opened. Both were answered "Just once".
 * Each side of a cut shows the same screen.
 *
 * FRAME LOG (cut time, read at 0.5s steps; edges to the frame where it matters):
 *
 *   0.0 -  2.0   Obsidian, Dana K's interview open, the wizard on the right:
 *                "Welcome to Note Companion", three bullets, Get started. The
 *                three props at the root of the file tree. Status bar: "Note
 *                Companion: inbox paused, add license key"
 *   2.3          Get started clicked
 *   2.5 -  3.5   "Create your free account": Sign in with browser, "Works
 *                with Google and other social logins, and with email", the
 *                email form, Skip for now
 *   3.8          Sign in with browser clicked
 *   4.0 -  4.5   Chrome (Guest) in front, page loading, dark
 *   4.6 -  7.1   "Connect Obsidian": "Connect the Note Companion plugin to
 *                <email>. Use a different account", Open Obsidian, Copy code.
 *                The site header shows the account's profile photo once it
 *                loads. Both redacted. Open Obsidian clicked ~7.1
 *   7.2 -  8.4   Chrome's dialog "Open Obsidian? https://app.notecompanion.ai
 *                wants to open this application", Cancel / Open Obsidian. The
 *                page dims behind it, email and photo still there (redacted)
 *   8.43         Obsidian back in front. The wizard shows "Open the browser
 *                page again", "Finish signing in in your browser, then choose
 *                Open Obsidian", the paste-the-code field
 *   9.2          notice "Your account is now connected."; "Try it on a note":
 *                "You're connected. We'll add a short sample note...", the
 *                folders it creates, Organize a sample note
 *  11.2          Organize a sample note clicked
 *  11.5 - 13.5   "Now try it on your own notes": interleaving, welcome email
 *                ideas, marco follow-up (Vault root) ticked; below them,
 *                unticked, the InputKit interview (Recordings), Voice memo,
 *                Untitled, Clipped (Unsorted), Interview themes (Research).
 *                Notice "All required folders have been created successfully!"
 *  13.0 on       status bar: "Processing: Sample note - project kickoff
 *                (Cleaning up file...) 42%", then Classifying, Formatting,
 *                Finding destination folder, Generating title
 *  13.8          Suggest folders clicked; "Finding folders..." 14.0 - 16.5
 *  17.0 - 18.5   "Check before anything moves": interleaving Vault root ->
 *                Research; welcome email ideas -> Projects/Onboarding
 *                redesign; marco follow-up -> Meetings. Move 3 notes
 *  18.7          Move 3 notes clicked; 19.0 "Moving your notes", the root of
 *                the file tree empties
 *  19.5          "3 notes moved": each "Now in ..." with Undo; "Undo works
 *                until you leave this screen." Continue
 *  19.8          CUT 1
 *  19.8 - 20.5   same screen, notice "Updated 1 link in 1 file."
 *  20.6          Continue clicked; 21.0 - 22.6 "You're set up": drop notes
 *                into _NoteCompanion/Inbox, Open Inbox
 *  22.6          Open Inbox clicked
 *  22.7          CUT 2
 *  22.7 - 24.7   Inbox tab, Processing 1: "Sample note - project kickoff ->
 *                Sample note project kickoff"; notice "Updated 2 links in 2
 *                files."
 *  24.9          the row turns green with Undo; 25.4 on "Completed 1"
 *  27.5          end
 *
 * WHAT THIS FOOTAGE DOES AND DOES NOT SHOW.
 *
 *  - The browser was already signed in to Note Companion, so the site's
 *    sign-in page never appears. The caption says so ("Signed in on the
 *    website?"); nothing claims Google sign-in or a new account.
 *  - No account detail is on screen: the email and the profile photo are
 *    covered by `redact` on every frame they are in (4.6 - 8.43), in both
 *    cuts. The URL bar shows the challenge and state, and Chrome's status bar
 *    the obsidian:// link with its code: one-time values, expired, and useless
 *    without the verifier the plugin kept.
 *  - The folders are the model's picks: interleaving went to Research rather
 *    than Reference, Marco's follow-up to Meetings rather than Research. The
 *    captions say a folder is suggested, not that it is the right one.
 *  - Moving is all it does to your notes: no rename, no tags ("Notes keep
 *    their names" on the review screen). The destination folders stay
 *    collapsed, so the notes are seen leaving the root, not arriving.
 *  - Undo is shown, not used.
 *  - The sample note: only its row in the Inbox tab, renamed (the dash
 *    dropped) and completed. Its folder and tags are not shown (the arrow was
 *    not clicked), so no caption says filed or tagged.
 *  - Two "Update links" dialogs are cut (4.4s in all). A new user whose vault
 *    doesn't update links automatically sees them too. No caption gives a
 *    time.
 */
export const ep06: Omit<EpisodeProps, 'format'> = {
  title: 'The first minute\nafter installing.',
  subtitle: 'Note Companion for Obsidian',

  footage: 'ep06.mp4',
  footageDurationInSeconds: 27.5,

  music: { file: 'music/bed.mp3', volume: 0.12 },

  sfx: [
    { at: -2.0, file: 'sfx/whoosh.mp3', volume: 0.35 }, // title card in
    { at: 2.3, file: 'sfx/click.mp3' },                 // Get started
    { at: 3.8, file: 'sfx/click.mp3' },                 // Sign in with browser
    { at: 9.2, file: 'sfx/chime.mp3', volume: 0.3 },    // "Your account is now connected."
    { at: 13.8, file: 'sfx/click.mp3' },                // Suggest folders
    { at: 19.5, file: 'sfx/pop.mp3', volume: 0.25 },    // "3 notes moved"
    { at: 27.65, file: 'sfx/whoosh.mp3', volume: 0.35 }, // end card in
  ],

  lowerThirds: [
    { at: 2.6, duration: 2.8, title: 'Sign in with browser', detail: 'Google, social logins or email' },
    { at: 11.7, duration: 3.0, title: 'Your own notes', detail: 'A folder suggested for each' },
  ],

  captions: [
    { from: 0.3, to: 2.2, text: 'Just installed. What happens now?' },
    { from: 2.5, to: 4.4, text: 'Sign in with the browser.' },
    { from: 4.7, to: 7.1, text: 'Signed in on the website? Open Obsidian.' },
    { from: 7.4, to: 9.0, text: 'Confirm, and you are back.' },
    { from: 9.3, to: 11.1, text: 'Connected. No key to copy.' },
    { from: 11.5, to: 13.7, text: 'Then it picks a few of your own notes.' },
    { from: 14.0, to: 16.8, text: 'And suggests a folder for each.' },
    { from: 17.1, to: 18.7, text: 'Nothing moves until you approve.' },
    { from: 19.1, to: 20.9, text: 'Moved. Each one can be undone.' },
    { from: 21.1, to: 22.6, text: 'That is the setup.' },
    { from: 22.9, to: 25.2, text: 'The sample note went through the Inbox too.' },
    { from: 25.5, to: 27.3, text: 'From now on, drop notes in the Inbox.' },
  ],

  /**
   * The account's email and profile photo on "Connect Obsidian", measured on
   * the capture (frames 138 - 252 at 30fps). While Chrome's dialog is up the
   * page is dimmed to rgb(101,101,101), and the dialog's shadow falls across
   * the email line, hence the gradient. Remotion draws footage frame n at
   * composition frame n + 1 (after the title card), one later than ffmpeg
   * reads it, so each edge sits half a frame after the frame where the page
   * changes. Checked on every edge frame in the render.
   */
  redact: [
    // email, page as loaded (white)
    { from: 4.617, to: 7.217, x: 558 / 1536, y: 304 / 864, width: 239 / 1536, height: 24 / 864, fill: '#ffffff' },
    // email, dimmed behind the dialog, under its shadow
    { from: 7.217, to: 8.45, x: 558 / 1536, y: 307 / 864, width: 239 / 1536, height: 21 / 864, fill: 'linear-gradient(to bottom, rgb(85,85,85), rgb(101,101,101) 80%)' },
    // profile photo
    { from: 4.617, to: 7.217, x: 1298 / 1536, y: 112 / 864, width: 36 / 1536, height: 36 / 864, fill: '#ffffff' },
    { from: 7.217, to: 8.45, x: 1298 / 1536, y: 112 / 864, width: 36 / 1536, height: 36 / 864, fill: 'rgb(101,101,101)' },
  ],

  /**
   * Vertical cut: the wizard lives in the right sidebar. In this take the
   * sidebar is wider than the one FOCUS.panel was measured on (its content
   * runs ~1000-1522 of 1536), so 0.81 (showing 1001-1487) keeps the
   * checkboxes and clips only the ends of the longest rows. The browser page
   * and Chrome's dialog are centred columns (562-978 and 482-1058, so 0.5).
   */
  focus: [
    { at: 0, x: PANEL },
    { at: 3.9, x: PANEL },
    { at: 4.5, x: 0.5 },
    { at: 8.43, x: 0.5 },
    { at: 8.9, x: PANEL },
    { at: 27.5, x: PANEL },
  ],

  endCard: {
    headline: 'Everything you capture,\nsomewhere you can find it',
    url: 'notecompanion.ai',
  },
};
