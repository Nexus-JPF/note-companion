---
title: 'AI Study and Research Workflow in Obsidian'
headline: 'An AI Study and Research Workflow in Obsidian, From Sources to Review'
slug: 'ai-workflows-for-students-and-researchers'
date: '2026-03-14'
updated: '2026-12-12'
category: 'Guides'
tags: ['ai', 'workflows', 'research', 'students', 'obsidian']
excerpt: 'A five-step AI study workflow in Obsidian for students and researchers: capture sources, write cited notes, review with flashcards, quizzes, mind maps'
image: '/blog/images/ai-workflows-for-students-and-researchers.webp'
faq:
  - question: 'What is an AI study workflow?'
    answer: >-
      It is a repeatable path from source material to things you can remember and cite, with AI doing the clerical steps. You capture lectures, PDFs and articles, AI transcribes, tags and files them, you write the key ideas in your own words with a link to the source, and AI turns those notes into flashcards or quizzes for review.
  - question: 'How do I keep sources attached to AI-generated study material?'
    answer: >-
      Generate study material from a note that already names its source, and keep the link chain intact. In Note Companion, a study note made with Create study note from this note gets a source property that links back to the original note, and the original note gets a link to the study note. Check every AI answer against the source before you rely on it.
  - question: 'Can AI make flashcards from my Obsidian notes?'
    answer: >-
      Yes. With Note Companion, open a note and run Create study note from this note, then choose Flashcards, Quiz or Mind map. It writes a new note linked to the original. Quiz answers stay hidden until you click Show answer. If the note is too short, it tells you there is not enough text instead of padding the result.
  - question: 'Is using AI for study notes allowed at my school?'
    answer: >-
      Rules vary by school and by course, so check your syllabus and your institution's policy. Using AI to transcribe, organize and quiz yourself on material is usually treated differently from submitting AI-written text as your own work. When in doubt, ask your instructor and disclose how you used it.
  - question: 'Does this workflow send my lecture recordings to the cloud?'
    answer: >-
      With Note Companion Cloud, yes. Audio is sent through Note Companion's API and transcribed with OpenAI, and text for tagging, filing and study notes goes through the same API. If you turn on self-hosting, requests go to your own backend and the providers you configure instead. The plugin itself runs on desktop only.
---

Most students and researchers do not lack information. They lack a path from a pile of lectures, PDFs and articles to notes they understand, can cite, and still remember a month later. AI helps with that path, but only with specific steps, and only if every note keeps a link to where it came from.

This guide lays out one AI study and research workflow in Obsidian. It works for coursework, a thesis, or a literature review, and it uses AI for the clerical work: transcribing, tagging, filing and quizzing. The thinking stays with you.

**Short answer:** A practical AI study workflow has five steps. Capture every source into one inbox, let AI transcribe, tag and file it, write the key ideas in your own words with a link back to the source, turn finished notes into flashcards, a quiz or a mind map, and review on a schedule. In Obsidian, Note Companion can handle the capture and study steps: it processes files in `_NoteCompanion/Inbox` and its **Create study note from this note** command makes flashcards, quizzes and Mermaid mind maps that link back to the source note.

## What does an AI study workflow with sources look like?

Each step hands the next one something smaller and more useful:

| Step | You do | AI can do |
| --- | --- | --- |
| 1. Capture | Drop lectures, PDFs, articles and videos in one place | Transcribe audio, extract text from PDFs and images |
| 2. Organize | Approve or correct where things go | Suggest or apply tags, a name and a folder |
| 3. Understand | Write the key ideas in your own words, with the source linked | Answer questions about a note or a folder in chat |
| 4. Study | Decide what is worth remembering | Turn a note into flashcards, a quiz or a mind map |
| 5. Review and write | Test yourself, then draft from your notes | Find notes by tag or folder, set properties |

The rule that keeps this honest: AI output is always one link away from a source you can check.

## Step 1: Capture every source in one inbox

Scattered capture is where most study systems break. Pick one entry point and use it for everything.

In Note Companion, that entry point is the inbox folder, `_NoteCompanion/Inbox` by default (you can change it under the Inbox folder setting). What happens to a file there depends on its type:

- **Audio.** Recordings are transcribed while Automatically transcribe audio files is on, which is the default. To shape lecture recordings, set **Audio default template** to `lecture_notes`, which formats each transcript as a lecture note.
- **PDFs and images.** Text is extracted while Extract text from PDF files and Extract text from images (OCR) are on. Long PDFs are capped by the PDF page limit setting, 10 pages by default, so split a long paper or raise the limit.
- **YouTube.** Paste a video link into Note Companion's chat and ask for a note. You can also drop a note that holds the link into the inbox, but that only works when Inbox auto-formatting is on, and it is off by default. Both are covered in [how to turn YouTube videos into Obsidian notes](/blog/youtube-to-obsidian-notes).
- **Live lectures and meetings.** The Meetings tab records from your computer's microphone, so it hears the room, not the audio playing on your screen. Recordings go to the `Recordings` folder unless you turn on Send recordings to inbox, which sends them through the same transcription and filing steps.

Example: in a made-up week in October 2026, a student drops two lecture recordings and a 9-page PDF into the inbox and pastes a conference talk link into chat. By the next morning, the recordings and the PDF are text notes she can search, and the talk is a note from chat.

## Step 2: Let AI tag, rename and file, then check it

Once a note is in the inbox, Note Companion tags it, renames it and moves it to a recommended folder, as long as Inbox similar tags, Inbox auto-renaming and Automatically move files to recommended folders are on. All three are on by default. Turn any of them off if you would rather do that step yourself.

For notes outside the inbox, open the note and use the Organizer. It suggests tags and a folder and applies nothing until you click a suggestion. If you want tags in the `tags` property instead of inline, turn on Use similar tags in frontmatter, which is off by default.

Check a sample each week. AI filing is fast, but a wrong folder is easy to miss.

## Step 3: Write the idea in your own words, with the source linked

This is the step AI should not do for you. A transcript or extracted PDF is raw material. The note you will actually use is short, in your words, and points back to its source.

An example lecture note (made up for illustration):

```markdown
---
source: "[[Lecture 05 - Immune memory]]"
course: BIO 210
status: draft
---

Memory B cells let the second response start faster than the first.
The lecturer tied this to why booster doses are spaced out.

Question for review: what limits how long memory lasts?
```

Chat helps you check your understanding. Run **Chat about this note** from the command palette or the file menu, and the note is added to the chat so you can ask what you missed or where your summary disagrees with the transcript. You can also @mention files, folders and tags to ask across a whole reading list. Chat can set or remove a property such as `status: reviewed` without a confirm click, so check the result.

What Note Companion does not do here: it does not suggest links between notes on its own and does not decide which ideas are worth keeping. For a deeper way to grow these notes into lasting ones, see [daily and evergreen notes for a thesis](/blog/mastering-daily-evergreen-notes-obsidian-thesis).

## Step 4: Turn notes into flashcards, a quiz or a mind map

Once a note is solid, make it testable. Open the note and run **Create study note from this note** (it is also in the file menu as **Create study note**), then pick a format:

- **Flashcards:** question and answer cards drawn from the note, saved as collapsed callouts in a normal note. Click a question to see its answer. They are not Anki cards and there is no review schedule.
- **Quiz:** multiple choice questions with four options. The correct answer and explanation stay hidden until you click Show answer, and explanations can link back to the matching section of the source note.
- **Mind map:** a Mermaid mind map of the note's main ideas. If the outline cannot make a clean diagram, you get a nested list instead.

Each study note is saved as its own note, named after the source with the format added, for example `Lecture 05 - Immune memory - Quiz`. It gets a `source` property linking to the original, and the original gets a link line pointing to the study note. That two-way link is what keeps study material tied to where it came from.

The quiz template is told to use only facts stated in the content, and the study templates write in the content's language. They can still get things wrong, so read each card or question before you rely on it. If a note is too short, you get a "Not enough text" notice instead of padded questions.

To automate this for audio that goes through the inbox, set **Study note from recordings** to `flash_cards` (or another study template). After each audio file is transcribed and formatted, Note Companion also creates the study note. Recordings made in the Meetings tab count only when Send recordings to inbox is on. That uses one extra AI call per recording.

## Step 5: Review on a schedule, then write

Study notes only help if you come back to them. Keep the routine small:

- **Weekly:** take each new quiz once and fix any card that was wrong or vague. A structured [weekly review in Obsidian](/blog/from-inbox-chaos-to-vault-clarity-weekly-review-obsidian-rituals) works well here.
- **Before an exam or a draft:** filter by course or project tag, reread your own-words notes, and redo the quizzes you missed.
- **When writing:** draft from your notes, not from AI summaries, and cite the original source each note links to.

For a researcher, the same loop turns into a literature review: capture papers, write one note per claim with its source, and use the quiz on your own notes to check you can explain each paper without rereading it. For the full research cycle, including hypotheses and paper drafting, see [the best AI research workflows in Obsidian](/blog/best-ai-workflows-for-researchers).

## Privacy and academic integrity

Two things to settle before you start:

- **Where your material goes.** With Note Companion Cloud, audio goes through Note Companion's API and is transcribed with OpenAI, and text for tagging, filing and study notes goes through the same API. If your recordings or data are sensitive, turn on self-hosting so requests go to your own backend and providers. A local Ollama model works for text through the backend's OPENAI_API_BASE setting, and lecture audio needs a Whisper-compatible server as well. The plugin runs on desktop only.
- **What you hand in.** Transcribing, organizing and quizzing yourself is study support. Submitting AI-written text as your own work is a different matter. Follow your course and institution rules, and disclose AI use when they ask.

## Start with one course

Do not migrate every class at once. Pick one course or one paper, route its lectures and readings through the inbox for two weeks, and make a quiz from each finished note. If it works, add the next course. [Install Note Companion](https://www.notecompanion.ai) to try it, or compare it with other tools in [the best AI plugins for Obsidian](/blog/best-ai-plugins-for-obsidian).
