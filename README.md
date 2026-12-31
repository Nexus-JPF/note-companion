# Note Companion

**Turn handwritten notes, PDFs and voice memos into clean, searchable notes in Obsidian.** Drop a file in your inbox folder. Note Companion reads it, names it, tags it and files it in the right folder.

**Free to start, no card needed.** Voice memos need the paid plan or its 7-day free trial. Works in Obsidian on Windows, macOS and Linux.

![A photo of a handwritten page dropped into the inbox, then read, titled, tagged and filed as a note](docs/screenshots/handwriting-demo.gif)

_A photo of a handwritten page becomes a titled, tagged note. Processing is sped up._

## Get your first note organized

1. **Install the plugin.** In Obsidian, open **Settings → Community plugins → Browse**, search for **Note Companion**, then click **Install** and **Enable**. You can also [open it from the plugin directory](https://obsidian.md/plugins?id=fileorganizer2000).
2. **Create your free account.** A setup panel opens in the right sidebar. Click **Get started**, then **Sign in with browser** to use Google or your email. When the page says **Connect Obsidian**, click **Open Obsidian**. You can also sign up with an email and password right in the panel.
3. **Watch it work.** Click **Organize a sample note**, then **Open Inbox** to follow each step.
4. **Try one of your own.** Drop a photo of a handwritten page, a PDF or a rough note into the `_NoteCompanion/Inbox` folder in your vault.

Your note is moved to the folder that fits best. If you don't like the result, click **Undo** in the Inbox tab.

Closed the setup panel? Open the command palette and run **Note Companion: Run setup wizard**.

### See it in under a minute

- [A page of messy handwriting becomes a note](https://www.youtube.com/watch?v=xVw4k8-PZ7I) (35 seconds)
- [A PDF is made searchable, renamed and filed](https://www.youtube.com/watch?v=PEg5WYDnj_0) (31 seconds)
- [A rambling voice memo becomes a note](https://www.youtube.com/watch?v=-dbwVf75OM0) (37 seconds)

## What you can do

- **Empty your inbox automatically.** New files in the inbox folder are read, renamed, tagged and moved. Turn on **Inbox auto-formatting** in settings to have them rewritten with a template too.
- **Digitize paper and scans.** Pull the text out of photos, whiteboards and PDFs. The original file stays in your vault, linked from the note.
- **Transcribe voice memos and meetings.** Record in the **Meetings** tab or drop in an audio file, then turn the transcript into discussion points and action items. _Needs the paid plan or its free trial._
- **Save YouTube videos as notes.** Paste a link in the chat with what you want, such as `summarize https://www.youtube.com/watch?v=...`.
- **Chat with your notes.** Type `@` to add files, folders or tags to the conversation.
- **Make study notes.** Create flashcards, a quiz or a mind map from any note.

![Note Companion cleaning up a note with a template, then suggesting tags and folders for it](docs/screenshots/organizer-demo.gif)

_The Organizer tab: clean up a note with a template, then pick from the suggested tags and folders._

![A YouTube link in a note turned into a structured summary](docs/screenshots/youtube-demo.gif)

_A YouTube link becomes a summary with topics and tags._

![Asking questions about the open note in the chat tab](docs/screenshots/chat-demo.gif)

_Ask questions about the note you have open._

**Supported files:** Markdown and text (`md`, `txt`), PDF, images (`png`, `jpg`, `jpeg`, `gif`, `webp`), and audio or video (`mp3`, `m4a`, `wav`, `mp4`, `mpeg`, `mpga`, `webm`). On the cloud service, recordings can be up to 250 MB and 3 hours long.

## What is free and what is paid

| | Free account | Subscription | Self-hosted |
|---|---|---|---|
| **Price** | $0, no card | $15 a month or $119 a year | Free, you pay your own AI provider |
| **AI usage** | 100,000 tokens to try it (about 20 notes) | 5 million tokens a month (about 1,000 notes) | No Note Companion quota |
| **Voice memos and meetings** | Not included | 300 minutes a month | Yes, with a transcription provider |
| **Setup** | Sign up in the plugin | Upgrade from the plugin | Run your own server |

The subscription starts with a **7-day free trial** and has a 30-day money-back guarantee. Students and educators can ask for a $9 monthly rate. See [pricing](https://www.notecompanion.ai/?utm_source=github&utm_medium=readme&utm_campaign=upgrade&utm_content=pricing-table#pricing).

## Your notes and your privacy

- **Your notes stay in your vault** as normal Markdown files. They still work if you uninstall the plugin.
- **AI features send content to a server.** This includes the text or file being processed, the notes you use in chat and, for suggestions, your folder and tag names. On the cloud service, it goes to our servers and to OpenAI.
- **Some of this is automatic.** New files in the inbox folder are processed as they arrive, and the Organizer tab sends the open note to get suggestions. To stop inbox processing, turn off **Use inbox** in settings.
- **The plugin has no analytics or tracking.** Our servers record usage and errors, as described in [Disclosures](#disclosures).
- **Want full control?** [Self-host the server](#self-hosting) and choose the AI provider yourself.

Read the full [privacy policy](https://www.notecompanion.ai/privacy?utm_source=github&utm_medium=readme&utm_campaign=privacy&utm_content=privacy-section).

## Help and feedback

- **A file is stuck or failed?** Open the **Inbox** tab to see which step failed and why.
- **Obsidian didn't open after you signed in?** On the **Connect Obsidian** page, click **Copy code**, then paste it into the plugin. If that fails, choose **Sign in → use a license key** in the setup panel and paste the key from your [dashboard](https://app.notecompanion.ai/dashboard?utm_source=github&utm_medium=readme&utm_campaign=license-key&utm_content=help).
- **Voice memo not transcribed?** Audio needs the paid plan or its trial.
- **YouTube import failed?** Check that the video is public.
- **Nothing on your phone?** The plugin only runs on desktop. A separate mobile app is in this repository, but its development is paused.

Still stuck? [Open an issue](https://github.com/Nexus-JPF/note-companion/issues), ask on [Discord](https://discord.com/invite/udQnCRFyus) or in the [Obsidian forum thread](https://forum.obsidian.md/t/note-companion-ai-transcription-youtube-capture-and-smart-workflows-for-obsidian/108895), or read the [guides](https://www.notecompanion.ai/blog?utm_source=github&utm_medium=readme&utm_campaign=guides&utm_content=help-section).

## Self-hosting

You can run the server yourself with your own AI provider key. No Note Companion account or license key is needed.

1. Download [docker-compose.yml](docker-compose.yml) and put your `OPENAI_API_KEY` in it.
2. Run `docker compose up -d`.
3. In Obsidian, open **Settings → Note Companion → Advanced**, turn on **Enable self-hosting** and set the server URL to `http://localhost:3000`.

Provider keys always go in the server's settings, never in the plugin. The server also supports Anthropic, Google, Groq, Mistral, DeepSeek and OpenAI-compatible endpoints such as Ollama. Some features, such as reading images and transcribing audio, depend on the provider you choose.

See **[SELF-HOSTING.md](SELF-HOSTING.md)** for building from source, local models, security and troubleshooting.

## Contributing

Note Companion is open source. Start with **[CONTRIBUTING.md](CONTRIBUTING.md)**.

## Disclosures

**Account and payment.** The cloud service needs an account. A free account includes limited AI usage, and the full plan is a paid subscription. Self-hosting needs neither.

**Network use.** The plugin connects to:

- **The Note Companion server**, or your own server if you self-host, for all AI features, sign-in and usage. The server passes content to the AI provider.
- **Cloudflare R2**, for audio files of 4 MB or more on the cloud service. They are uploaded there before transcription.
- **YouTube**, to fetch transcripts and video details when you use a YouTube link.
- **Ollama on your computer**, only if you turn on the experimental local model option.

**Server-side error tracking.** The plugin itself collects no telemetry. When a request to the Note Companion cloud server fails, the server may record the failure in PostHog error tracking so we can fix it. A report contains the API route, the HTTP status, a shortened error message with email addresses removed, the plugin version (sent as the `X-Note-Companion-Version` header) and your account ID if you are signed in. Request bodies and files are never sent. The error message is cut to 300 characters, and when an AI step fails it can quote the start of the content that failed, so a report may include a short excerpt of a note. Self-hosted servers send nothing unless you configure PostHog yourself.

**Server-side usage analytics.** The cloud server also records account events, such as signing in or starting a trial, linked to an account ID. They never include the contents of your notes.

## License

[MIT](LICENSE). Note Companion was previously called File Organizer 2000.

[![olud.ai](https://olud.ai/badge.php?tool=nexus-jpf-note-companion)](https://olud.ai/project/nexus-jpf-note-companion.html)
