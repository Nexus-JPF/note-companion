---
title: 'AI Meeting Notes in Obsidian'
headline: 'AI Meeting Notes in Obsidian: From Recording to Action Items'
slug: 'ai-meeting-notes-in-obsidian'
date: '2026-12-19'
category: 'Guides'
tags: ['obsidian', 'meetings', 'transcription', 'ai', 'workflow']
excerpt: 'How to get AI meeting notes in Obsidian: record or drop in audio, transcribe it, and turn it into discussion points, action items and decisions.'
image: '/blog/images/ai-meeting-notes-in-obsidian.webp'
faq:
  - question: 'Can Obsidian record and transcribe meetings on its own?'
    answer: >-
      Obsidian records audio with its built-in Audio recorder core plugin, but it does not transcribe or summarize. For AI meeting notes you need a plugin or an outside tool that turns the recording into text and then into a summary, action items and decisions. Note Companion adds both transcription and an Enhance note step for meetings.
  - question: 'How do I turn a meeting recording into action items in Obsidian?'
    answer: >-
      Transcribe the recording first, then summarize the transcript into action items with an owner and a deadline where one was said. In Note Companion, open the meeting note, pick the recording under Recent Meetings in the Meetings tab, and click Enhance note. It transcribes the recording if needed and writes Discussion Points, Action Items, Decisions and Full Transcript sections into the open note. Check names, owners and dates against the transcript before you share it.
  - question: 'Where do Note Companion meeting recordings go?'
    answer: >-
      Recordings made in the Meetings tab are saved to the Recordings folder by default. If you turn on Send recordings to inbox, they go to the inbox folder instead and are transcribed, tagged and filed there, as long as the inbox, attachment processing (Process attachments through inbox) and audio transcription are on and an inbox folder is set. If one of those is missing, the recording is saved to the Recordings folder instead. You can change both folders in settings.
  - question: 'Does AI meeting transcription in Obsidian stay on my computer?'
    answer: >-
      Not with Note Companion's default cloud setup. Audio goes through Note Companion's API and is transcribed with OpenAI. If recordings must stay off third-party servers, turn on self-hosting so requests go to your own backend and the providers you configure. The plugin runs on desktop only.
  - question: 'Can AI meeting notes tell who said what?'
    answer: >-
      Note Companion's transcription does not label speakers, so a transcript does not say who spoke each line. If you need owners on action items, type names next to key points while the meeting runs, or add them when you review the enhanced note against the transcript.
---

A meeting produces three things worth keeping: what was discussed, what was decided, and who does what next. Most recordings keep none of that in a form you can search. AI meeting notes in Obsidian close that gap by turning the audio into a transcript and the transcript into a short, structured note that lives next to your projects.

This guide walks through the whole path, from capturing the audio to checking the result, and is specific about what the AI does and does not do. If you are moving your meeting notes over from Notion or Roam, the setup side is covered in [Obsidian meeting notes after Notion or Roam](/blog/upgrade-meeting-workflow-obsidian-after-notion-roam).

**Short answer:** To get AI meeting notes in Obsidian, record the meeting or drop an existing audio file into your vault, transcribe it, then turn the transcript into discussion points, action items and decisions. In Note Companion, record in the Meetings tab or drop audio into the inbox folder, then use **Enhance note** in the Meetings tab to write those sections into your meeting note. Keep your own notes during the call, because the transcript does not label speakers, and review every AI summary against the transcript.

## What are AI meeting notes?

AI meeting notes are meeting notes where software does the clerical part: it transcribes the audio, then drafts a summary with the discussion, the decisions and the action items. You still decide what matters, correct mistakes, and follow up.

A useful AI meeting note usually has:

- **Discussion points:** the main topics and ideas, in a few lines each.
- **Decisions:** what was agreed, stated plainly.
- **Action items:** tasks, with an owner and a deadline when one was mentioned.
- **The transcript:** kept with the note so you can check any claim.
- **A link to the audio:** so you can listen again when the text is unclear.

## How do you get meeting audio into Obsidian?

There are three common ways, and they suit different meetings.

| Source | How it gets into Obsidian | Best for |
| --- | --- | --- |
| Record in Obsidian | Note Companion's Meetings tab records from your microphone | In-person meetings, calls on speaker |
| Drop in a file | Save the recording from Zoom, Teams or your phone into the inbox folder | Online calls recorded by the meeting app |
| Import a transcript | Bring in text you already transcribed elsewhere | Old notes, or recordings transcribed by another tool |

Two details matter for Note Companion's recorder. It records from your computer's microphone, so for an online call it hears what comes out of your speakers, not a clean copy of the call audio. And the plugin runs on desktop only, so record on your phone with its own recorder and move the file over later.

Supported audio formats for Note Companion's transcription include mp3, m4a, wav, webm and mp4.

## How does Note Companion transcribe and file meeting audio?

Where the audio lands decides what happens next.

**Inbox folder.** The default is `_NoteCompanion/Inbox`, and you can change it under the Inbox folder setting. While the inbox and **Automatically transcribe audio files** are on (both on by default), an audio file dropped there is transcribed into a note. The note starts with the audio embedded and a "Transcript for" heading. While Inbox similar tags, Inbox auto-renaming and "Automatically move files to recommended folders" are on (all on by default), the inbox also tags, renames and files the note.

By default the inbox does not reformat the transcript into a summary. That happens only if you turn on **Inbox auto-formatting** (off by default) or choose a template under **Audio default template**. For meetings, the built-in `meeting_note` template pulls out discussion points and action items.

**Meetings tab.** Recordings made there go to the `Recordings` folder by default and appear under Recent Meetings. From there, **Enhance note** transcribes the recording if it has not been transcribed yet and saves the transcript as a text file next to the audio. If you prefer the inbox route, turn on **Send recordings to inbox**. The recording then goes through the inbox steps above, as long as the inbox, attachment processing and audio transcription are on and an inbox folder is set; otherwise it stays in the Recordings folder.

For habits that keep an inbox from piling up, see [how to tame your Obsidian inbox](/blog/tame-obsidian-inbox-across-devices-ai-organization).

## How do you turn a transcript into discussion points, action items and decisions?

You can do it by hand or with Enhance note.

**By hand:** read the transcript once, highlight decisions, and write three short lists: discussion points, decisions, action items. This is slower, but you catch nuance the AI misses.

**With Enhance note:**

1. Open the note you want the meeting summary in. It can be a blank note, or a note where you typed a few lines during the call.
2. Open the Meetings tab and find the recording under Recent Meetings.
3. Click **Enhance note**. If the recording is not transcribed yet, it is transcribed first.
4. The open note is rewritten. It starts with a Recordings section that embeds the audio, then your original notes, then **Discussion Points**, **Action Items**, **Decisions** and **Full Transcript** sections.

Enhance note replaces the content of the open note, so use a note you are happy to have rewritten, and check the result. If you run it again with the same recording on a note that was already enhanced, it asks before replacing the enhanced sections. If you enhance a note with a second recording, the AI is instructed to merge the sections and keep both transcripts, each labeled with its recording file name, so check that nothing from the first recording was dropped.

Your own notes still help. The AI is instructed to keep what you wrote unchanged, ahead of its own sections, so a few typed lines such as "Priya owns the pricing page, due Friday" stay in the note next to the AI sections for you to compare. If you use the inbox route, the `meeting_note` template is told to prioritize the notes written by the participant.

## What should you check before trusting AI meeting notes?

AI summaries can mishear names, attach a task to the wrong person, or turn a suggestion into a decision. Before you send the notes to anyone:

- **Names and owners.** Compare each action item's owner with the transcript. Because the transcript has no speaker labels, owners are the easiest thing to get wrong.
- **Dates.** Check every deadline against what was actually said.
- **Decisions versus ideas.** Make sure a decision was agreed, not just proposed.
- **Sensitive content.** Remove anything that should not be shared before you forward the note.

A made-up example: after a planning call on March 12, 2026, the enhanced note lists "Sam to send the revised budget by March 20." The transcript says "someone should send the revised budget next week." Sam never agreed to it, so the owner and date need fixing before the notes go out.

## Can you ask questions about past meetings?

Yes, once the transcripts are notes in your vault. In Note Companion's vault chat, you can @mention a file, a folder or a tag, so mentioning your meetings folder or a meeting tag lets you ask something like "What did we decide about pricing in the March meetings?" Answers are only as good as the notes behind them, so open the cited note and check.

## Privacy: where does the audio go?

With Note Companion's default cloud setup, audio goes through Note Companion's API and is transcribed with OpenAI, and the text used for summaries and tagging goes through the same API. If your meetings are confidential, turn on self-hosting so requests go to your own backend and the providers you configure instead. Tell participants when you record, and follow your workplace rules and local law on recording calls.

For long recordings and files that are slow to process, see [making large-file transcription reliable](/blog/making-large-file-transcription-reliable-for-end-users). Recorded talks and videos from YouTube follow a different path, covered in [how to turn YouTube videos into Obsidian notes](/blog/youtube-to-obsidian-notes).

## A simple meeting notes routine

- [ ] Before the call, open a note and type the date, the topic and who is attending.
- [ ] During the call, jot names next to decisions and tasks.
- [ ] Record in the Meetings tab, or drop the recording into the inbox.
- [ ] Run Enhance note on your meeting note, or use the `meeting_note` template in the inbox.
- [ ] Check owners, dates and decisions against the transcript.
- [ ] Link the note to the project it belongs to, and review open action items weekly.

Start with one recurring meeting. If the notes save you time there, use the same routine for the rest. [Install Note Companion](https://www.notecompanion.ai) to try it, or compare it with other tools in [the best AI plugins for Obsidian](/blog/best-ai-plugins-for-obsidian).
