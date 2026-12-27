---
title: 'What to Look For in an Obsidian AI Plugin'
headline: 'What to Look For in an Obsidian AI Plugin: A Criteria Checklist'
slug: 'key-features-to-consider-in-an-ai-note-taking-plugin-for-obsidian'
date: '2026-03-07'
updated: '2026-12-26'
category: 'Guides'
tags: ['obsidian', 'ai', 'note-taking', 'knowledge-management', 'productivity']
excerpt: 'A checklist for choosing an Obsidian AI plugin: the job you need, where the AI runs, how much control you keep, and what it changes without asking.'
image: '/blog/images/key-features-to-consider-in-an-ai-note-taking-plugin-for-obsidian.webp'
faq:
  - question: 'What should I look for in an Obsidian AI plugin?'
    answer: >-
      Start with the job you want done: chatting with your vault, finding related notes, generating text, or keeping notes organized. Then check where the AI runs (a cloud provider, a local model, or your own backend), how much control you keep over what it changes, whether it works on your devices, and whether it fits the tags, folders and templates you already use.
  - question: 'Does Obsidian have built-in AI?'
    answer: >-
      Not inside the app. Obsidian does not ship a general AI assistant for chatting with or writing across your vault. AI inside the vault comes from community plugins, so the choice is which plugin fits the job you need.
  - question: 'How do I know if an Obsidian AI plugin keeps my notes private?'
    answer: >-
      Find out where your notes are sent. A plugin may send text or audio to a cloud provider, run a model on your computer, or send requests to a backend you host yourself. Read the plugin's privacy details, and check the active provider in its settings, because a plugin that supports local models can still use a cloud provider if one is selected.
  - question: 'Should an AI plugin change my notes automatically?'
    answer: >-
      It depends on the job. Automatic changes suit an inbox, where you drop files and review the results later. For notes you are working on, suggestions that wait for your click are safer. Either way, check what the plugin writes, such as tags, file names, folders or properties, and whether it asks before writing.
  - question: 'Can one Obsidian AI plugin do everything?'
    answer: >-
      Usually not, and it does not need to. Plugins tend to be strong at one job, such as vault chat, related notes, prompt templates, or filing and transcription. Many people run two plugins side by side, one per job.
---

There is no single best AI plugin for Obsidian, because AI plugins do different jobs. One chats with your vault, another finds related notes, and another files and tags what you capture. The useful question is not "which plugin is best" but "what should I look for, given the job I need done?"

This guide is a criteria checklist. It covers the job, where the AI runs, how much control you keep, and how the plugin fits your vault. If you already know your criteria and want named plugins compared by job, see [the best AI plugins for Obsidian in 2026](/blog/best-ai-plugins-for-obsidian). For a closer look at two of them, read [Note Companion vs Copilot for Obsidian](/blog/note-companion-vs-copilot-for-obsidian).

**Short answer:** To choose an Obsidian AI plugin, first name the job you want done: vault chat, related notes, writing help, or organizing and transcribing notes. Then check where the AI runs, how much control you keep over changes to your notes, whether it works on the devices you use, and whether it fits your existing tags, folders and templates. Try it on a few real notes before you rely on it.

## Step 1: What job do you want the AI to do?

Write down the task that costs you the most time. Most AI plugin needs fall into one of these jobs:

| Job | What you want | What to check |
| --- | --- | --- |
| Chat with your vault | Ask questions and get answers from your notes | How you point it at specific notes, folders or tags |
| Find related notes | Rediscover notes you already wrote | Whether it runs locally and how it builds its index |
| Write or rewrite text | Drafts, summaries, rewrites | Whether it works inline in the editor or in a chat panel |
| Organize notes | Tags, file names, folders | Whether it suggests changes or applies them on its own |
| Transcribe audio | Recordings, lectures, meetings become notes | Which formats it accepts and where audio is processed |

If you are unsure whether you want AI in a chat panel or inline in the note, read [inline AI vs chat panel in Obsidian](/blog/boost-obsidian-productivity-inline-vs-chat-panel).

## Step 2: Where does the AI run?

A plugin either sends your text to a cloud provider, runs a model on your computer, or sends requests to a backend you host. That choice affects privacy, cost and setup.

- **Cloud provider:** usually the easiest setup and often strong models, but your notes leave your computer.
- **Local model:** keeps processing on your machine, but needs a capable computer and some setup.
- **Self-hosted backend:** you run the backend and choose the providers, which takes more setup.

Ask three questions:

1. Does the plugin say where text and audio are sent?
2. Can you choose the provider, including a local one?
3. Which provider is active by default?

For a deeper comparison of the tradeoffs, see [choosing between cloud and self-hosted AI for your vault](/blog/choosing-between-cloud-and-self-hosted-ai-for-your-vault) and [why supporting multiple AI providers matters](/blog/why-supporting-multiple-ai-providers-matters-for-obsidian-users).

## Step 3: How much control do you keep?

AI should assist, not surprise you. Check what the plugin changes in your vault and whether it asks first.

- **Suggestions versus automatic changes.** Suggestions that wait for your click are safer for notes you are working on. Automatic changes can be fine for an inbox you review later.
- **What it writes.** Tags, file names, folders, properties and note content are different kinds of changes. Know which ones the plugin can make.
- **Undo and review.** Can you see what changed and fix it easily?

Here is how Note Companion handles this, as one example. The Organizer suggests tags and a folder for the open note and applies nothing until you click. Title suggestions are off by default. The inbox, by contrast, tags, renames and files notes dropped into it while Inbox similar tags, Inbox auto-renaming and Automatically move files to recommended folders are on, and they are on by default. Vault chat runs some actions without a confirm click, such as creating notes, adding text or tags, changing properties and renaming a single note, so check the result. Moving, deleting and rewriting text wait for your click. "Use similar tags in frontmatter" is off by default; when it is on, tags go to the `tags` property.

If tagging is your main concern, [AI tagging in Obsidian: when it helps and when it clutters](/blog/balancing-ai-tagging-obsidian-clarifies-versus-clutters) goes deeper.

## Step 4: Does it fit your vault and devices?

- **Your structure.** Does it work with the tags, folders and templates you already use, or does it push you into its own system?
- **Your devices.** Some plugins are desktop only. The Note Companion plugin, for example, is desktop only. If you capture notes on your phone, check how they reach your desktop vault.
- **Your file types.** If you work with recordings, PDFs or web clippings, check which of those the plugin handles.

## Step 5: What does it not do?

Every plugin has limits, and knowing them prevents disappointment. Read the plugin's own docs and look for what it leaves out. For example, Note Companion does not suggest links between notes on its own, does not offer inline AI prompts in the editor, and does not merge duplicate notes by itself. If related-note discovery matters to you, you may want a plugin built for that job alongside it.

## A checklist for choosing an Obsidian AI plugin

- [ ] I named the main job I want done.
- [ ] I know where the plugin sends my text and audio.
- [ ] I know which provider is active by default, and whether I can change it.
- [ ] I know what the plugin changes in my vault, and whether it asks first.
- [ ] I checked whether it works on the devices I use.
- [ ] I checked that it fits my tags, folders and templates.
- [ ] I tried it on a few real notes and reviewed the results.

## Common pitfalls to avoid

### Choosing by feature count

A long feature list does not help if the plugin is weak at the one job you need. Match the plugin to the job first.

### Ignoring where data goes

Some AI tools send notes to outside servers. If your notes contain sensitive information, check how data is handled and whether a local or self-hosted option exists.

### Letting AI organize without review

Automatic tagging, renaming and filing save time, but AI can guess wrong. Review the results, especially at first, and adjust the settings if the suggestions do not match how you think.

## Try it on real notes

Pick the job that costs you the most time, choose one plugin built for it, and test it on a handful of real notes for a week. If that job is a messy inbox, recordings that never become notes, or notes you want tagged and filed, [try Note Companion](https://www.notecompanion.ai).
