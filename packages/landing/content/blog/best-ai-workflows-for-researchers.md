---
title: 'AI Research Workflow in Obsidian (2026)'
headline: 'An AI Research Workflow in Obsidian, From Papers to Draft'
slug: 'best-ai-workflows-for-researchers'
date: '2025-12-12'
updated: '2026-12-19'
category: 'Guides'
tags: ['research', 'ai', 'obsidian', 'workflow', 'productivity']
excerpt: 'An AI research workflow in Obsidian: capture papers and interviews, file them, question your notes with vault chat, and draft with sources attached.'
image: '/blog/images/best-ai-workflows-for-researchers.webp'
faq:
  - question: 'What is an AI research workflow?'
    answer: >-
      It is a repeatable path from research material to writing, where AI handles clerical steps such as transcribing interviews, extracting text from PDFs, tagging and filing notes. The researcher still reads the sources, writes notes in their own words, checks every AI output against the source, and decides what goes into the paper.
  - question: 'Can AI organize research notes in Obsidian?'
    answer: >-
      Partly. In Note Companion, files dropped into the inbox folder are tagged, renamed and filed into folders while Inbox similar tags, Inbox auto-renaming and "Automatically move files to recommended folders" are on, which is the default. For a note you already have open, the Organizer suggests tags and a folder and applies nothing until you click. AI does not decide how your research should be structured, so keep a simple folder and tag scheme of your own.
  - question: 'How do I keep sources attached to AI-assisted research notes?'
    answer: >-
      Write one note per source or per claim, record the citation and page number in the note or in its properties, and link each claim to that note. When you ask vault chat a question, @mention the folder or tag you want it to use, then open the notes it draws on and check the wording against the original paper.
  - question: 'Can I use AI to draft a paper from my Obsidian notes?'
    answer: >-
      You can ask vault chat to draft a section from notes you @mention, but treat the result as a rough outline. Check every claim and citation against the source note and the paper, rewrite it in your own voice, and follow your institution's or publisher's rules on disclosing AI use.
  - question: 'Does an AI research workflow send my data to the cloud?'
    answer: >-
      With Note Companion's default cloud setup, yes. Audio goes through Note Companion's API and is transcribed with OpenAI, and text for tagging, filing and chat goes through the same API. If your interviews or data are confidential, turn on self-hosting so requests go to your own backend and the providers you configure. The plugin runs on desktop only.
---

Researchers rarely lack material. Papers, PDFs, interview recordings, field notes and half-written drafts pile up faster than anyone can read them. An AI research workflow helps with the clerical parts of that pile, such as transcribing, extracting text, tagging and filing, so more of your time goes to reading, thinking and writing.

This guide describes one AI research workflow in Obsidian, from capture to draft. It says where AI helps, where it gets things wrong, and how to keep every claim tied to its source. If your work is mostly coursework or exam preparation, the study side is covered in [AI study and research workflow in Obsidian](/blog/ai-workflows-for-students-and-researchers).

**Short answer:** A practical AI research workflow has five stages. Capture papers, recordings and notes into one inbox, let AI transcribe, extract text, tag and file them, write one note per source or claim with its citation, use vault chat to question a folder or tag of notes, and draft from those notes while checking every citation. In Obsidian, Note Companion can handle the inbox, transcription and vault chat steps, and you stay responsible for reading, interpreting and citing.

## What does an AI research workflow look like?

Each stage hands the next one smaller, better labeled material:

| Stage | You do | AI can do |
| --- | --- | --- |
| 1. Capture | Save papers, recordings and notes to one place | Nothing yet |
| 2. Process | Check the output | Transcribe audio, extract PDF text, tag, rename and file |
| 3. Read and note | Read sources, write claims in your own words with citations | Format a paper into a structured note from a template |
| 4. Question | Ask focused questions, judge the answers | Search and summarize the notes you point it to |
| 5. Draft | Write, cite and revise | Draft a rough section from notes you choose |

The rule that keeps this honest: every AI output is one click away from a source you can check.

## Stage 1 and 2: Capture everything into one inbox

Pick one entry point and send all research material there.

In Note Companion, that entry point is the inbox folder, `_NoteCompanion/Inbox` by default. You can change it under the Inbox folder setting. What happens to a file depends on its type:

- **PDFs.** Text is extracted while Extract text from PDF files is on. Long PDFs are capped by the PDF page limit setting, 10 pages by default, so split a long paper or raise the limit.
- **Audio.** Interviews, talks and voice memos are transcribed while Automatically transcribe audio files is on, which is the default.
- **Images.** Text is extracted while Extract text from images (OCR) is on, which helps with scans and photos of handwritten notes.
- **Markdown notes.** Notes you drop in are processed like any other inbox file.

While Inbox similar tags, Inbox auto-renaming and "Automatically move files to recommended folders" are on (all on by default), the inbox tags, renames and files each note. Similar tags reuse tags already in your vault instead of inventing near-duplicates. Tags are added inline by default. If you turn on **Use similar tags in frontmatter** (off by default), they go to the `tags` property instead.

If you want each paper turned into a structured note, turn on **Inbox auto-formatting** (off by default). Note Companion then picks a template, and the built-in `research_paper` template lays out the title, authors, research question, arguments, methodology and findings. Formatting replaces the note's content, and a backup is saved when Create backup before formatting is on. Check the extracted details against the paper, because AI can misread authors, years or figures.

For capture habits around clippings and highlights, see [mastering web article and PDF highlight capture](/blog/master-web-article-pdf-capture-obsidian).

## Stage 3: Write one note per source or claim

This is the stage AI should not do for you. A literature note is useful because you decided what mattered and wrote it in your own words.

A simple pattern:

- **One note per paper** with the full citation, the research question, the method, the key findings and your own assessment.
- **One note per claim** when a single finding matters to your argument, linked to the paper note and with the page number.
- **Consistent properties** such as `authors`, `year` and `status`, so you can filter and sort later. See [the Obsidian frontmatter guide](/blog/consistent-metadata-foundation-yaml-front-matter-obsidian).

For a note you wrote yourself, open it and use the Organizer tab. It suggests tags and a folder for the open note, and applies nothing until you click.

A made-up example: in a literature review started in February 2026, a researcher keeps `Smith 2024 - Sleep and memory.md` with the citation in its properties, and a claim note `Sleep loss impairs recall.md` that links to it with the page number. When the claim shows up in a draft, the source is two clicks away.

## Stage 4: Question your notes with vault chat

Once notes are written, vault chat helps you find and compare what you already have. In Note Companion, you can @mention a file, a folder or a tag to tell chat which notes to use.

Questions that work well:

- "Across @Literature, which papers used a longitudinal design?"
- "What limitations do the papers tagged #qualitative mention?"
- "Which of my notes on @Interviews mention cost as a barrier?"

Questions that do not: anything that asks chat to judge the quality of a study for you, or to find papers you have not added. Chat only knows the notes it can see, and it can misread or oversimplify them. Open the notes behind an answer before you rely on it.

Vault chat also has a frontmatter tool that sets or removes properties without asking for a confirm click. If you ask it to update properties across notes, check the result afterwards.

## Stage 5: Draft from your notes, then check every citation

When you draft, work from your notes rather than from memory or from an AI summary.

1. Gather the claim notes for one section, for example with a tag or a folder.
2. Outline the section yourself, in the order you want to argue it.
3. If it helps, ask vault chat to draft a rough paragraph from the notes you @mention.
4. Rewrite the paragraph in your own words, and check every claim and citation against the source note and the paper.
5. Record how you used AI if your institution or publisher asks.

AI drafts tend to smooth over disagreement between sources and to attach citations loosely. Treat a draft as a starting outline, not as text to submit.

## What AI will not do in a research workflow

Being clear about limits saves time:

- It will not read or understand a paper for you. Summaries skip nuance and can invent details.
- It will not link related notes on its own. You can ask vault chat to add a link between two notes you name, but deciding which notes belong together is up to you.
- It will not spot duplicate notes for you. If you find two notes on the same source, you can ask vault chat to merge them, then check the merged note.
- It will not keep citations accurate on its own. Always check them against the source.
- It does not run on mobile. The Note Companion plugin is desktop only.

For a wider view of which tools do which job, see [the best AI plugins for Obsidian](/blog/best-ai-plugins-for-obsidian).

## Privacy and confidential research data

Interview recordings, unpublished data and participant information often come with consent terms or ethics approval. With Note Companion Cloud, audio goes through Note Companion's API and is transcribed with OpenAI, and text for tagging, filing and chat goes through the same API. If your data must stay off third-party servers, turn on self-hosting so requests go to your own backend and the providers you configure, which can include a local Ollama model through a base URL. Check your ethics approval before sending participant data anywhere. Setup is covered in [self-hosting AI for Obsidian](/blog/self-hosting-ai-obsidian-30-minutes).

## Start with one project

Pick one paper or one folder of interviews, run it through the inbox, write your own notes, and try a few vault chat questions. If it saves time without costing accuracy, extend it to the next project. [Install Note Companion](https://www.notecompanion.ai) to try it.
