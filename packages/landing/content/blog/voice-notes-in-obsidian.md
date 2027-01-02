---
title: 'How to Get Voice Notes into Obsidian'
headline: 'How to Get Voice Notes into Obsidian: Record, Transcribe and File Them'
slug: 'voice-notes-in-obsidian'
date: '2027-01-02'
category: 'Guides'
tags: ['obsidian', 'voice-notes', 'transcription', 'ai', 'workflow']
excerpt: 'Turn voice memos and walk-and-talk recordings into Obsidian notes. See how to record, transcribe, summarize and file audio from your phone or computer.'
image: '/blog/images/voice-notes-in-obsidian.webp'
faq:
  - question: 'How do I add voice notes to Obsidian?'
    answer: >-
      Use Obsidian's built-in Voice Capture on a supported phone, or record with another app and transfer the audio into your vault. In Note Companion's inbox, a supported audio file is transcribed into a note while Automatically transcribe audio files is on. The Note Companion plugin itself runs on desktop only.
  - question: 'Does Note Companion summarize voice notes automatically?'
    answer: >-
      Not by default. The inbox saves the transcript with the audio embedded. To turn transcripts into a structured note, choose an Audio default template or turn on Inbox auto-formatting. You can also ask vault chat to summarize the note.
  - question: 'Can I record voice notes on my phone with Note Companion?'
    answer: >-
      No. The Note Companion plugin is desktop only. Record on your phone with its own recorder or with Obsidian, then transfer the audio file into your vault's inbox folder. On desktop, Note Companion processes files added to that folder while the inbox is on, and when Obsidian starts it also processes files already waiting there. If a file remains in the inbox, run Process inbox now.
  - question: 'Are voice notes transcribed on my computer?'
    answer: >-
      Not with Note Companion's default setup. Transcription goes through Note Companion's API and OpenAI unless self-hosting is on. With self-hosting, transcription depends on the provider you configure on your own server.
  - question: 'Is voice note transcription free in Note Companion?'
    answer: >-
      On Note Companion's cloud service, voice memos need the paid plan or its free trial, which include 300 minutes of transcription per month. If you self-host, you supply a transcription provider and pay that provider for any usage.
---

Some ideas arrive while you are walking, commuting or talking something through with a colleague. Recording a short voice memo is easier than typing in those moments, but a folder of recordings is hard to search later. The recording becomes useful once it is text that lives next to the rest of your notes.

This guide covers personal voice notes: quick ideas, thoughts captured on a walk, and spoken brainstorms. It compares ways to capture them and shows how to turn audio files into organized notes with Note Companion.

**Short answer:** To get voice notes into Obsidian, record them with Obsidian's own Voice Capture on a supported phone, or save audio files into your vault and transcribe them there. With Note Companion, drop a recording into the inbox folder (default `_NoteCompanion/Inbox`) and open Obsidian on desktop. With the default settings and a paid plan or trial, the inbox transcribes the audio, and the resulting note can be tagged, renamed and filed.

## Which way of capturing voice notes should you use?

The best method depends on where you record and whether you want to keep the original audio.

| Method | What you get | Good for |
| --- | --- | --- |
| Obsidian Voice Capture | A transcript written as you speak, with the option to save the audio too | Capturing a new thought directly on a phone |
| Phone recorder, then transfer | An existing audio file that you move into your vault later | Walks, Android or iPhone recorder apps, recordings made before you set up a workflow |
| Note Companion Meetings tab | A recording made on your computer | Longer thoughts recorded at your desk |
| Paste a transcript | Plain text in a Markdown note | Audio already transcribed by another tool |

Obsidian's [Quick capture](https://obsidian.md/help/quick-capture) includes Voice Capture. According to Obsidian's changelog, Voice Capture arrived on iOS in version 1.15 and requires iOS 26. On Android, the help page says Quick capture needs Obsidian 1.16 or later, and live transcription requires Android 13 or later. If you only need a quick transcript on your phone, try that first.

Other community plugins take different approaches. For example, [Voice Append](https://github.com/wko/obsidian-voice-notes) records a thought, transcribes it and appends the result to the active note, on iPhone or desktop. That suits people who collect everything in one running note. Note Companion is a fit when you want each recording to become its own note and be filed into a folder.

## What does Obsidian store if you only embed the audio?

An embedded audio file lets you play the recording inside a note, but embedding alone does not give you a searchable transcript. If you add an audio file to your vault, a Markdown note can embed it like this made-up example:

```md
![[2027-01-08 walk.m4a]]
```

That is enough if you rarely need to find anything inside the recording. If you want to search by topic later, add a transcript or a few written lines to the same note.

## How do you record a voice note that is easy to use later?

Say the context at the start. In a made-up example, a recording that begins with "Idea for the garden, January 8, 2027" makes more sense weeks later than one that starts mid-sentence.

- **Name the topic first.** Say which project, person or idea the recording is about.
- **Use full dates.** For example, "Friday, January 15, 2027" is clearer than "next Friday" when you read the note later.
- **Say unusual names slowly.** Still check every name against the audio afterwards.
- **Record one main topic at a time when you can.** A single-topic memo is easier to file.
- **Ask before recording other people.** Get permission from anyone whose voice will be in the recording.

If you are recording with someone else while walking, a made-up opening such as "Walking with Sam to discuss the spring workshop" tells you who was there and what the conversation was about.

## How do you move phone recordings into Obsidian?

Transfer the file to your computer, or sync it into your vault, and put it in one consistent folder. Use the sync method you already use for your vault, or copy the file over.

The Note Companion plugin is desktop only, so this transfer step is needed for anything recorded on a phone.

For Note Companion, the destination is the inbox folder. By default that is `_NoteCompanion/Inbox`, and you can change it under the **Inbox folder** setting. Supported audio and video formats are mp3, m4a, wav, mp4, mpeg, mpga and webm. If your recorder saves another format, export or convert the file first.

On the cloud service, recordings can be up to 250 MB and 3 hours long. Length is estimated from file size, so a high-bitrate file can be refused sooner: above roughly 128 MB for m4a, 107 MB for webm, and 180 MB for mp3 or mp4. If a file is too large, compress it or split it before adding it.

## What does Note Companion do with a voice note in the inbox?

The inbox transcribes the audio into a Markdown note while **Automatically transcribe audio files** and **Process attachments through inbox** are on. Both are on by default, as is **Use inbox**. If you turn off Use inbox, files are processed only when you run "Process inbox now".

The new note starts with the audio embedded, followed by a "Transcript for" section. The inbox also tags, renames and files the note while **Inbox similar tags**, **Inbox auto-renaming** and **Automatically move files to recommended folders** are on, which they are by default. Each of these can be turned off separately.

Renaming is guided by an instruction you can edit. The default instruction says to keep a human readable name, and otherwise create a concise, descriptive name based on the content. Open the result and check the name, tags and folder, because the AI can still guess wrong. If you don't like the result, you can click **Undo** in the Inbox tab when it is shown for that note. Undo moves the note back to the inbox under its original name, but it does not restore the note's content, so check the transcript before processing it again.

By default, Note Companion adds its tags to the body of the note. **Use similar tags in frontmatter** is off by default; when you turn it on, tags go to the tags property. For more on keeping tags consistent, see [AI tagging in Obsidian](/blog/balancing-ai-tagging-obsidian-clarifies-versus-clutters).

### A made-up example

Suppose you record a memo during a walk on January 8, 2027, and your phone names it `New Recording 14.m4a`. You say:

> Idea for the community garden. Ask the volunteers whether Saturday mornings or Sunday afternoons work better for planting. Send the poll by January 12, 2027.

After you copy the file to the inbox, the transcript note might be filed under a folder such as `Projects` with tags like `#garden` and `#volunteers`. The folder, tags and file name depend on your vault and the AI's output, so treat these as examples only.

## How do you turn a voice transcript into a summary?

Keep the transcript and add a short summary above it. You can write that summary yourself, or let AI draft it.

**By hand.** Read the transcript and add two or three lines at the top: the main idea, anything you need to do, and any question still open. For the made-up garden example, that could be:

> Ask volunteers about Saturday or Sunday planting. Send the poll by January 12, 2027.

**With the inbox.** Note Companion does not rewrite transcripts into summaries by default. Choose a template under **Audio default template** to format every transcribed audio file with that template. Alternatively, turn on **Inbox auto-formatting**, which is off by default, to let the inbox choose a template. Formatting rewrites the note, and Note Companion restores the audio embed and the transcript if the rewritten version drops them.

**With the Meetings tab.** The Meetings tab has recording and **Enhance Note**. A recording made there goes to the `Recordings` folder by default. Enhance Note combines the recording with the open note and drafts discussion points, action items and decisions. It rewrites the open note, so use a blank note for a new voice memo and check the result. If you want Meetings recordings to go through the inbox instead, turn on **Send recordings to inbox**. The details are in [AI meeting notes in Obsidian](/blog/ai-meeting-notes-in-obsidian).

**With vault chat.** Ask a question such as "What are the main points and to-dos in this recording?" Use @ to mention the file, or a folder or tag that contains several voice notes. Vault chat @mentions cover files, folders and tags only.

## How do you find and reuse voice notes later?

Give voice notes the same review you give typed notes. Once a week, open the week's transcripts and decide what each one needs:

1. **Correct mistakes.** Check names, numbers and dates against the audio.
2. **Move tasks.** Copy any action into the place where you track tasks.
3. **Add links.** Link the voice note to a project or idea note with `[[wikilinks]]`. Note Companion does not suggest links automatically.
4. **Adjust tags or folder.** Open the note and use the Organizer. It suggests tags and a folder for the open note and applies nothing until you click.
5. **Leave the rest.** Not every passing thought needs a separate project or tag.

If you are building this into a broader inbox routine, see [the Obsidian weekly review](/blog/from-inbox-chaos-to-vault-clarity-weekly-review-obsidian-rituals) and [how to tame your Obsidian inbox](/blog/tame-obsidian-inbox-across-devices-ai-organization).

## Where are voice recordings sent for transcription?

By default, Note Companion transcription goes through Note Companion's API and OpenAI. If you turn on self-hosting, requests go to your own server instead, and transcription depends on the provider configured there. See [how to self-host a local AI assistant for Obsidian](/blog/self-hosting-ai-obsidian-30-minutes).

Connecting Ollama for local text features does not by itself make transcription local. Check which transcription provider your setup uses before you record private conversations.

## What if a voice note is not transcribed?

Start with the **Inbox** tab, which shows which step failed and why. Then check these points:

- You added the file to the folder set under **Inbox folder**.
- **Use inbox**, **Process attachments through inbox** and **Automatically transcribe audio files** are on.
- The file format is supported.
- On the cloud service, your account has the paid plan or an active free trial. Audio transcription is not included in the free account.
- You have transcription minutes left. The paid plan and trial include 300 minutes per month.
- Obsidian is open on your desktop computer.

What to do next depends on where the file is now:

- **Still in the inbox:** run **Process inbox now** from the command palette. This command only checks the inbox folder.
- **In `_NoteCompanion/Errors`:** a step such as transcription failed, and the recording was moved there. Fix the cause shown in the Inbox tab, then click **Retry** next to the file.
- **In `_NoteCompanion/Bypassed`:** the file was skipped. If its format is not supported, convert it and add the new file to the inbox. For any other reason, fix the cause shown in the Inbox tab and click **Retry**.

These are the default folders.

Start with one short memo that contains nothing sensitive. Listen to it, read the transcript, and see where the note ends up. Once that works the way you want, use the same folder for the rest of your recordings. [Try Note Companion](https://www.notecompanion.ai) if you want your desktop vault to turn those recordings into notes.

