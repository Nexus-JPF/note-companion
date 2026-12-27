---
title: 'Note Companion vs Copilot for Obsidian'
headline: 'Note Companion vs Copilot for Obsidian: Which Job Each One Does'
slug: 'note-companion-vs-copilot-for-obsidian'
date: '2026-12-26'
category: 'Guides'
tags: ['obsidian', 'ai', 'copilot', 'comparison', 'note-taking']
excerpt: 'Note Companion vs Copilot for Obsidian: Copilot is built for vault chat and agents, Note Companion for filing, tagging, transcription and study notes.'
image: '/blog/images/note-companion-vs-copilot-for-obsidian.webp'
faq:
  - question: 'What is the difference between Note Companion and Copilot for Obsidian?'
    answer: >-
      They are built for different jobs. Copilot for Obsidian describes itself as agents for your Obsidian vault: its Copilot Chat can inspect notes, use tools, create files and continue across several turns. Note Companion is built around keeping a vault organized: its inbox tags, renames and files notes you drop in, it transcribes audio, and it turns notes into study notes. Note Companion also has vault chat, but it is not an agent host like Copilot.
  - question: 'Is Note Companion a Copilot for Obsidian alternative?'
    answer: >-
      Only for some jobs. If you want a plugin that files, tags and renames notes from an inbox, transcribes recordings, or makes flashcards and quizzes from your notes, Note Companion covers that. If you want an agent that works across your vault over several turns, runs saved commands, or answers questions about selected text in the editor with Quick Ask, Copilot is built for that. Some people run both.
  - question: 'Can Note Companion or Copilot run with a local model?'
    answer: >-
      Both can, with setup. Copilot works without a Copilot license when you use your own provider key, your own agent account, or a local model. Note Companion sends text and audio through Note Companion's API by default, and transcription uses OpenAI. If you turn on self-hosting, requests go to your own backend and the providers you configure, and Ollama connects through a base URL.
  - question: 'Do Note Companion and Copilot work on mobile?'
    answer: >-
      The Note Companion plugin is desktop only. In Copilot, agent mode is a desktop feature because its backends run local processes, while Quick Chat, custom Commands and Quick Ask remain available on mobile.
  - question: 'Can I use Note Companion and Copilot together?'
    answer: >-
      Yes. They do different jobs, so they can sit side by side. One setup is to let Note Companion's inbox tag and file new notes and transcribe recordings, and use Copilot when you want to ask questions or run an agent across the vault. Check each plugin's settings to see which provider it sends your notes to.
---

Copilot for Obsidian and Note Companion are both AI plugins for Obsidian, but they start from different problems. Copilot is built around talking to your vault and letting agents work in it. Note Companion is built around getting notes organized: filed, tagged, transcribed and turned into something you can study.

This comparison looks at each plugin by the job it does, where its AI runs, and what it does not do. Copilot details come from its own README on GitHub, checked on December 26, 2026 (latest stable release 4.2.0). Note Companion details come from the plugin source in the Note Companion repository, version 3.6.57. For a wider view of the field, see [the best AI plugins for Obsidian in 2026](/blog/best-ai-plugins-for-obsidian).

**Short answer:** Choose Copilot for Obsidian if your main job is chatting with your vault or running agents that read, use tools and create files across several turns. Choose Note Companion if your main job is keeping notes organized: tagging, renaming and filing notes from an inbox, transcribing audio and meetings, and making flashcards, quizzes or mind maps from your notes. If you need both jobs, you can run both plugins.

## What is Copilot for Obsidian built for?

Copilot describes itself as "agents for your Obsidian vault." Its README says Copilot V4 brings OpenCode, Claude Code and Codex into Obsidian for research, writing and knowledge work.

- **Copilot Chat** is the main experience for multi-step work. It can inspect notes, use tools, create Obsidian files, and continue across several turns with permissions you control.
- **Projects** give ongoing work its own instructions, reusable context and chat history.
- **Commands** save repeatable prompts that you run with `/` in Copilot Chat, or from the editor and Command palette.
- **Quick Ask** asks about a selection without leaving the note, and can replace text, insert the answer or copy it.
- **Quick Chat** handles a short conversation that does not need an agent.

Copilot is strongest when you want one assistant that answers questions across your notes and acts on files.

## What is Note Companion built for?

[Note Companion](https://www.notecompanion.ai) is built around turning raw input into organized notes and keeping the vault tidy.

- **Inbox.** Files you add to the inbox folder (default `_NoteCompanion/Inbox`, changeable under the Inbox folder setting) are tagged, renamed and moved to a recommended folder, as long as Inbox similar tags, Inbox auto-renaming and Automatically move files to recommended folders are on. All three are on by default. Audio files dropped there are transcribed while Automatically transcribe audio files is on, which is also the default. See [how to tame your Obsidian inbox](/blog/tame-obsidian-inbox-across-devices-ai-organization).
- **Organizer.** For the open note, the Organizer suggests tags and a folder. It applies nothing until you click a suggestion. Title suggestions exist but are off by default.
- **Vault chat.** Ask questions about your notes, and pull in files, folders or tags with @mentions. Chat can also act on files when you ask, such as creating, editing, moving, renaming or merging notes.
- **Meetings.** The Meetings tab records audio and has **Enhance Note**, which turns a recording into discussion points, action items and decisions in your meeting note. See [AI meeting notes in Obsidian](/blog/ai-meeting-notes-in-obsidian).
- **Study notes.** Run **Create study note from this note** to turn a note into flashcards, a quiz or a mind map, saved as a new note linked to its source.

Note Companion is strongest when the problem is a messy inbox, recordings that never become notes, or study material you never review.

## How do Note Companion and Copilot compare by job?

| Job | Copilot for Obsidian | Note Companion |
| --- | --- | --- |
| Chat with your vault | Copilot Chat with agents, plus Quick Chat for short questions | Vault chat, with @mentions for files, folders and tags |
| Multi-step agent work across files | Yes, through OpenCode, Claude Code or Codex | Not an agent host, but chat can take some actions on files |
| AI on selected text in the editor | Quick Ask | No inline editor AI prompts |
| Tag, rename and file notes from an inbox | Not its main job | Yes, through the inbox, with the default settings on |
| Suggest tags and a folder for the open note | Not its main job | Yes, the Organizer suggests and waits for your click |
| Transcribe audio and meeting recordings | Not its main job | Yes, inbox audio transcription and the Meetings tab |
| Flashcards, quizzes, mind maps | Not its main job | Yes, study notes |
| Mobile | Agent is desktop only; Quick Chat, Commands and Quick Ask work on mobile | Plugin is desktop only |

"Not its main job" means the feature is not part of how the plugin describes itself. It does not mean the plugin can never be made to do it with prompts or other tools.

## Where does each plugin run its AI?

Where your notes are processed matters as much as features.

**Copilot.** You can use Copilot-hosted models with a Copilot license, bring your own key from a cloud, local or OpenAI-compatible provider, use a local model, or connect an existing Claude Code or Codex login. The README says the plugin is open source and works without a Copilot license when you use your own agent account, provider key or local model. Your chosen route decides where prompts and included context are processed.

**Note Companion.** With the default cloud setup, text and audio go through Note Companion's API, and transcription uses OpenAI. If you turn on Enable self-hosting, requests go to your own backend and the providers you configure instead. Ollama connects through a base URL. The steps are in [how to self-host a local AI assistant for Obsidian](/blog/self-hosting-ai-obsidian-30-minutes). An experimental setting, Show local LLM in chat, adds a model picker in chat. After you choose an Ollama model there, chat, template matching, and the tag and folder suggestions in both the Organizer and the inbox run on that local model. Chat on a local model answers questions but cannot take actions on files. Everything else that uses AI still goes through the backend, including inbox renaming (on by default), title suggestions, transcription, text extraction from images, AI formatting, Enhance Note and study notes.

Neither plugin keeps everything on your computer just because it is installed. Check the active provider in each plugin's settings before you send sensitive notes.

## What does each plugin change in your vault?

Knowing what a plugin writes, and whether it asks first, helps you trust it.

- **Note Companion Organizer:** suggests tags and a folder for the open note and changes nothing until you click.
- **Note Companion inbox:** tags, renames and moves notes that land in the inbox folder while the related settings are on. That is automatic by design, so review the inbox results at first.
- **Note Companion vault chat:** some actions run without a confirm click: creating notes, adding text, tags or links, extracting a selection to a new note, setting or removing properties, renaming a single note, and merging notes into a new one when the originals are kept. Check the result after asking for one of these. Moving or deleting notes, renaming several at once, merges that delete the originals or overwrite a note, and rewriting text wait for your click.
- **Copilot:** Copilot Chat works with permissions you control, according to its README. Quick Ask can replace selected text or insert an answer when you choose to.

A made-up example: you drop a voice memo called `recording 2026-03-12.m4a` into the Note Companion inbox. With the defaults on, it is transcribed, and the transcript note can be tagged, renamed to something like `March 12 planning call` and moved to a folder. Open the result and fix the name or folder if the AI guessed wrong.

## Which one should you choose?

- **You mostly ask questions about your notes, or want an agent to do multi-step work:** start with Copilot.
- **You mostly want notes filed, tagged and transcribed without doing it by hand:** start with Note Companion.
- **You record meetings or lectures:** Note Companion has the Meetings tab, Enhance Note and inbox audio transcription.
- **You study from your notes:** Note Companion can make flashcards, quizzes and mind maps.
- **You want AI actions on selected text inside the editor:** Copilot has Quick Ask. Note Companion has no inline editor AI prompts.
- **You work on mobile:** the Note Companion plugin is desktop only. Copilot's Quick Chat, Commands and Quick Ask work on mobile, but its agent is desktop only.

For a checklist of criteria that applies to any plugin, read [what to look for in an Obsidian AI plugin](/blog/key-features-to-consider-in-an-ai-note-taking-plugin-for-obsidian).

## Can you use both together?

Yes. Because they focus on different jobs, they can work side by side. One way to split the work: let Note Companion's inbox handle incoming notes and recordings, and use Copilot when you want to ask questions or run an agent across what is already in the vault. Keep an eye on which provider each plugin uses, so you know where your notes go.

If your biggest time sink is a messy inbox or recordings that never become notes, [try Note Companion](https://www.notecompanion.ai) and drop a few files into `_NoteCompanion/Inbox` to see what it does with them.
