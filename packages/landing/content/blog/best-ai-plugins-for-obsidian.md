---
title: 'Best AI Plugins for Obsidian in 2026'
headline: 'Best AI Plugins for Obsidian in 2026, Compared by Job'
slug: 'best-ai-plugins-for-obsidian'
date: '2026-12-12'
category: 'Guides'
tags: ['obsidian', 'ai', 'plugins', 'note-taking', 'comparison']
excerpt: 'The best AI plugins for Obsidian in 2026, grouped by job: vault chat, related notes, prompt templates, local AI, filing, transcription and study notes.'
image: '/blog/images/best-ai-plugins-for-obsidian.webp'
faq:
  - question: 'Does Obsidian have built-in AI?'
    answer: >-
      Not inside the app. Obsidian does not ship a general AI assistant for chatting with or writing across your vault. Its official AI feature is Interpreter in the separate Web Clipper browser extension, which runs a model you configure while you clip a web page. AI inside the vault comes from community plugins.
  - question: 'What is the best AI plugin for Obsidian?'
    answer: >-
      It depends on the job. Copilot for Obsidian is the usual pick for chatting with your vault and running agents. Smart Connections is the usual pick for finding related notes with a local model. Text Generator and Local GPT suit prompt templates and quick actions on selected text. Note Companion suits filing, tagging, transcription and study notes. Many people run two of these side by side.
  - question: 'Which Obsidian AI plugins work without sending notes to the cloud?'
    answer: >-
      Smart Connections builds its index with a local model and needs no API key. Local GPT, Copilot and Text Generator can use a local model, for example through Ollama. Note Companion sends text and audio through its own API by default, and transcription uses OpenAI, but if you self-host the backend you choose the provider, including a local Ollama model through a base URL.
  - question: 'Can I use more than one AI plugin in Obsidian?'
    answer: >-
      Yes. These plugins do different jobs, so they rarely conflict. A common setup is one chat plugin, one related-notes plugin, and one tool for capture and filing. Avoid running two plugins that both build a full embedding index of the same vault, since that doubles the indexing work.
  - question: 'Is Note Companion the same as the Companion plugin?'
    answer: >-
      No. Companion is a separate community plugin focused on autocomplete while you type. Note Companion is an AI assistant for organizing notes: it files and tags notes from an inbox folder, suggests tags and folders, transcribes audio, chats with your vault, and creates study notes. It does not offer inline autocomplete.
---

There are now dozens of AI plugins for Obsidian, and most "best of" lists rank them as if they all did the same thing. They do not. A plugin that chats with your vault is a different tool from one that finds related notes, and both are different from one that files your inbox.

This guide groups the main AI plugins for Obsidian by the job they do, says where each one runs its AI, and is honest about what each one does not do. Every plugin description comes from that plugin's own README or docs, checked on December 12, 2026.

**Short answer:** For chatting with your vault and running agents, start with Copilot for Obsidian. For finding related notes with no API key, use Smart Connections. For reusable prompts, use Text Generator, or Local GPT if you want quick actions on selected text with a local model. For filing, tagging, transcription and study notes, use Note Companion. Pick one plugin per job, and check where each one sends your notes before you install it.

## Does Obsidian have built-in AI?

No, not inside the app. Obsidian's desktop app does not include a general AI assistant for chatting with, summarizing or writing across your vault.

There are two official exceptions worth knowing about:

- **Web Clipper Interpreter.** The free Obsidian Web Clipper browser extension has a feature called [Interpreter](https://obsidian.md/help/web-clipper/interpreter). It runs prompts against a web page while you clip it, using a model provider you configure, including a local one.
- **Connectors.** Obsidian's [Connectors](https://obsidian.md/help/connectors) give outside agents such as Claude or ChatGPT access to your vault with skills for Obsidian Markdown, Bases and Canvas.

Everything else you see called "Obsidian AI" is a community plugin.

## How do you choose an AI plugin for Obsidian?

Ask two questions, in this order.

1. **What job do you want done?** Answering questions about your notes, finding connections, generating text from a prompt, or keeping the vault organized are four different jobs.
2. **Where does the AI run?** A plugin either sends text to a cloud provider (with your key or the developer's service), runs a model on your machine, or hands the work to an agent you already use. That choice decides privacy, cost and setup more than any feature list.

For a deeper checklist of what to look for, such as speed, provider choice and privacy, read [what to look for in an AI note-taking plugin](/blog/key-features-to-consider-in-an-ai-note-taking-plugin-for-obsidian).

## The best AI plugins for Obsidian, by job

| Job | Plugin to try first | Where the AI runs |
| --- | --- | --- |
| Chat with your vault, run agents | Copilot for Obsidian | Your own provider key, a local model, an agent login such as Claude Code or Codex, or Copilot-hosted models |
| Find related notes by meaning | Smart Connections | A built-in local embedding model, no API key |
| Reusable prompt templates | Text Generator | The provider you configure: a cloud service with your own key, or a local model through its Ollama provider |
| Quick actions on selected text, locally | Local GPT | A local model through Ollama, or another provider |
| File, tag, transcribe, make study notes | Note Companion | Note Companion's API by default, or your own self-hosted backend |

### Copilot for Obsidian: chat and agents

Copilot describes itself as "agents for your Obsidian vault." Version 4 runs OpenCode, Claude Code or Codex inside Obsidian, so an agent can read notes, use tools and create files across several turns, with permissions you control. It also has Projects (instructions and context for ongoing work), saved Commands, and Quick Ask for questions about selected text.

- **Where it runs:** your own provider key, a local model, an existing Claude Code or Codex login, or Copilot-hosted models with a paid licence.
- **Limits:** the agent mode is desktop only. Hosted models and cloud features need a paid plan. Prompts and included notes go to whichever provider you choose.

Pick it if you want one assistant that can answer questions across the vault and act on files. For a closer look, see [Note Companion vs Copilot for Obsidian](/blog/note-companion-vs-copilot-for-obsidian).

### Smart Connections: related notes

Smart Connections indexes your vault with a local embedding model that ships with the plugin, then shows notes related to the one you are working on. Its Lookup view searches the vault by meaning. It needs no API key and works on mobile.

- **Where it runs:** on your device by default.
- **Limits:** it is a finder, not a writer. It does not draft text or organize files. Some features, such as inline connections while writing, are part of its paid Pro tier.

Pick it if your main problem is rediscovering notes you already wrote.

### Text Generator: prompt templates

Text Generator is a free, open-source plugin built around a template engine. You write a prompt template once, pulling in the current note or the selected text, and run it whenever you need it. It supports providers such as OpenAI, Google and Hugging Face, configured in settings or per note through frontmatter.

- **Where it runs:** the provider you set up. That is usually a cloud service with your own key, but it also has an Ollama provider for a local model.
- **Limits:** there is more setup than a chat panel, and the value comes from templates you maintain.

Pick it if you run the same prompt on many notes, for example a summary or an outline.

### Local GPT: quick local actions

Local GPT puts AI actions on selected text in a context menu and an Action Palette. It needs the separate AI Providers plugin to connect to Ollama or another provider. Its default actions include continuing writing, summarizing, fixing spelling and grammar, and finding action items. It works with Ollama, and with an embedding model it can use linked notes, backlinks and PDFs as context.

- **Where it runs:** a local model through Ollama, or another provider you configure.
- **Limits:** it acts on the text you select or the note you are in. It is not a vault organizer.

Pick it if you want privacy first and mostly work inside one note at a time.

### Note Companion: filing, transcription and study notes

[Note Companion](https://www.notecompanion.ai) is built around keeping a vault organized and turning raw input into usable notes.

- **Inbox processing.** Files you add to the inbox folder (default `_NoteCompanion/Inbox`, changeable under the Inbox folder setting) are tagged, renamed and moved to a suggested folder, as long as Inbox similar tags, Inbox auto-renaming and Automatically move files to recommended folders are on. They are on by default. Audio files there are transcribed while Automatically transcribe audio files is on, which is also the default. Read [how to tame your Obsidian inbox](/blog/tame-obsidian-inbox-across-devices-ai-organization) for a full setup.
- **Organizer.** For the open note, the Organizer suggests tags and a folder. It applies nothing until you click a suggestion. Title suggestions exist but are off by default.
- **Vault chat.** Ask questions about your notes and pull in files, folders or tags with @mentions. Chat can also set or remove a frontmatter property without a confirm click, so check the result.
- **Meetings.** The Meetings tab records audio from your microphone. Pick a recording, open a note, and click **Enhance Note**. It adds Discussion Points, Action Items and Decisions drafted from the transcript, keeps what you wrote, and adds the full transcript. See [Obsidian meeting notes after Notion or Roam](/blog/upgrade-meeting-workflow-obsidian-after-notion-roam).
- **Study notes.** Run **Create study note from this note** to turn a note into flashcards, a quiz or a Mermaid mind map, saved as a new note linked to its source.

Where it runs: Note Companion Cloud (a subscription) sends text and audio through Note Companion's API, and transcription uses OpenAI. If you turn on self-hosting, requests go to your own backend and the providers you configure, including a local Ollama model through a base URL. The steps are in [self-host a local AI assistant for Obsidian](/blog/self-hosting-ai-obsidian-30-minutes).

Limits: the plugin is desktop only. It does not suggest links between notes on its own, does not offer inline AI prompts or autocomplete in the editor, and does not find or merge duplicate notes by itself; in chat you can ask it to join notes you name into one file. Pair it with Smart Connections if you want related-note suggestions.

## Which Obsidian AI plugins can run fully local?

- **Smart Connections:** local by default for its index and related notes.
- **Local GPT:** local when you point it at Ollama.
- **Copilot for Obsidian:** local when you choose a local model instead of a cloud provider or hosted plan.
- **Note Companion:** local if you self-host the backend and point it at a local model. An experimental setting, Show local LLM in chat, can also run chat and tag and folder suggestions on a local Ollama model, but transcription, reading text from images and PDFs, and study notes still use the backend. The default cloud setup is not local.
- **Text Generator:** local when you choose its Ollama provider. With any other provider it sends text to the cloud service you configure.

"Local" also depends on your settings after install. A plugin that supports a local model will still send notes to the cloud if a cloud provider is selected, so check the active provider in each plugin's settings.

## Can you combine AI plugins?

Yes, and most people who use AI in Obsidian do. Because each plugin does a different job, they sit side by side without conflict. Two rules help:

- Keep one plugin as your semantic index. Two plugins that both embed the whole vault do the same work twice.
- Know which plugins can write to your files. Agents and chat tools that edit notes or properties should be checked after they run.

Example setups (illustrations, not recommendations for every vault):

- **Student:** Note Companion to transcribe lectures and make flashcards or a quiz, plus Smart Connections to resurface older notes. See this [AI study and research workflow](/blog/ai-workflows-for-students-and-researchers).
- **Writer:** Copilot for questions across drafts, plus Text Generator for a reusable outline template.
- **Privacy first:** Smart Connections and Local GPT with Ollama, plus Note Companion self-hosted against a local model. Self-hosted transcription needs a Whisper-compatible server, and reading text from images needs a vision-capable model on your backend.

## Pick one job and start there

Do not install five AI plugins at once. Pick the job that costs you the most time this week, install the one plugin built for it, and give it a week on real notes. If that job is a messy inbox, recordings that never become notes, or study material you never review, [try Note Companion](https://www.notecompanion.ai) and drop a few files into `_NoteCompanion/Inbox` to see what it does with them.
