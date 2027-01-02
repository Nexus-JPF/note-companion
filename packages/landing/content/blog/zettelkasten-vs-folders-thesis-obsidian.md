---
title: 'Zettelkasten vs Folders for a Thesis'
headline: 'Zettelkasten vs Folders in Obsidian: How to Organize Your Thesis'
slug: 'zettelkasten-vs-folders-thesis-obsidian'
date: '2026-10-10'
updated: '2027-01-02'
category: 'Guides'
tags: ['obsidian', 'zettelkasten', 'organization', 'pkm', 'research']
excerpt: 'Zettelkasten or folders for your thesis in Obsidian? Compare both, copy a hybrid folder structure, and see how to turn research notes into chapters.'
image: '/blog/images/zettelkasten-vs-folders-thesis-obsidian.webp'
faq:
  - question: Should I use Zettelkasten or folders for my thesis in Obsidian?
    answer: >-
      Use folders if your chapter outline is settled and you want to file notes by chapter. Use a Zettelkasten if you are still working out your argument from many sources. A hybrid works well for most theses: folders group notes by type, such as sources, ideas and drafts, and links connect ideas across them.
  - question: What folders should I create for a thesis in Obsidian?
    answer: >-
      Start with Sources, Ideas, Drafts, Data and Supervisor notes. Add an Inbox for new material if you need one, and an Archive for notes you no longer use. You can add chapter subfolders inside Drafts later, once your outline stops changing.
  - question: Can I combine Zettelkasten and folders in Obsidian?
    answer: >-
      Yes. Every note in Obsidian is saved in some folder, including notes written in Zettelkasten style. Keep a few broad folders and write short, linked notes inside them. Tags and Maps of Content tie ideas together across folders.
  - question: What is a Map of Content (MOC) in Obsidian?
    answer: >-
      An MOC is an index note that links to other notes on one topic. For a thesis, you can make one MOC per chapter or per theme, and arrange the links in the order you plan to discuss the ideas.
  - question: How do I switch from chapter folders to a hybrid system?
    answer: >-
      Move only the notes that belong to more than one chapter, starting with the chapter you are writing now. Rename and move files inside Obsidian, and check that Automatically update internal links is enabled under Settings, Files and links. Make a backup of the vault before moving many files.
---

A thesis vault fills up with different kinds of material: notes on papers, interview or experiment data, feedback from your supervisor, and drafts that change shape as the argument develops. The way you store it affects how easily you can find a source when you need it and how easily you can rearrange your chapters.

In Obsidian, two common approaches are to organize notes into **folders** or to write linked idea notes in the style of a **Zettelkasten**. Zettelkasten is German for "slip box" and is associated with Niklas Luhmann's system of linked notes.

**Short answer:** Use chapter folders if your thesis outline is already settled. Use a Zettelkasten if you are exploring many sources and your argument is still changing. For most theses, combine them: keep broad folders for sources, ideas, data and drafts, write each important idea in its own note, and use a Map of Content to link those notes into each chapter.

| | Chapter folders | Zettelkasten | Hybrid |
| --- | --- | --- | --- |
| Organization | One folder per chapter or section | Short notes connected by links | A few folders by type of note, plus links |
| Setup effort | Low | Higher at first | Low to moderate |
| Finding notes | Browse by chapter | Search, links, tags and index notes | Browse by type or follow links |
| When the outline changes | Notes may need to move | Move links between index notes | Drafts change; idea notes stay put |
| Best for | Linear projects with a fixed plan | Literature-heavy and exploratory projects | Theses that need both order and flexibility |

## When do folders work best for a thesis?

Folders work best when you know which section each piece of material belongs to. You can open a folder and see everything related to that chapter, which helps when you are preparing one section for your supervisor.

A chapter-based thesis folder structure might look like this:

```text
Thesis/
  01 Introduction/
  02 Literature Review/
  03 Methodology/
  04 Results/
  05 Discussion/
  Data/
  Inbox/
```

Numbered prefixes keep folders in the order you want. The downside appears when the same idea supports several chapters, or when your methodology changes halfway through. You then have to decide where the note lives, copy it, or reorganize folders.

## When does a Zettelkasten work best for a thesis?

A Zettelkasten works best when you need to connect ideas from many sources and do not yet know the final structure. Instead of storing a reading note under one chapter, you write separate notes for the ideas you want to reuse and link them to each other.

A simple Obsidian version has three kinds of notes:

- **Source notes:** what one paper, book or interview says, with the citation and page numbers.
- **Idea notes:** one concept, finding or argument in your own words, linked to the sources behind it.
- **Maps of Content:** index notes that collect and order links for a theme or chapter.

The cost is maintenance. Splitting every reading into small notes takes time, and a large collection of notes is hard to navigate without index notes. You do not need to split every sentence into its own file. See [atomic or whole notes](/blog/atomic-or-whole-notes-perfect-granularity-obsidian) for help deciding how small to go.

For a comparison with a system built around projects and areas of responsibility, read [Zettelkasten vs PARA in Obsidian](/blog/zettelkasten-vs-para-obsidian-workflow).

## How do you set up a hybrid thesis vault?

Create a few folders based on the type of material, and use links to show which chapters each note supports. That way, changing your chapter outline does not require moving all your reading notes.

```text
Thesis/
  Sources/
  Ideas/
  Drafts/
  Data/
  Supervisor notes/
  Archive/
```

| Folder | What goes in it | Example |
| --- | --- | --- |
| `Sources` | One note per paper, book or interview | `Lee 2027 evening cycling study.md` |
| `Ideas` | Concepts, findings and your own arguments | `Street lighting and cycling.md` |
| `Drafts` | Chapter drafts and chapter Maps of Content | `Chapter 2 Literature Review.md` |
| `Data` | Descriptions of datasets, code notes and analysis logs | `Survey data description.md` |
| `Supervisor notes` | Meeting notes and feedback | `2027-01-14 supervisor meeting.md` |
| `Archive` | Old drafts and material you decided not to use | `First proposal draft.md` |

Use your Note Companion inbox or a simple `Inbox` folder for quick capture if you want one. If you prefer to write directly into the right folder, skip the extra inbox.

### A made-up example from reading to draft

Imagine a student, Maria, writing a thesis on cycling and street lighting. This example and its sources are fictional.

On January 11, 2027, Maria reads a paper and creates `Thesis/Sources/Lee 2027 evening cycling study.md`:

```markdown
---
tags:
  - thesis/source
---

## Citation

Lee, A. (2027). Evening cycling and perceived safety.

## Main points

- Riders avoided poorly lit routes after dark.
- See page 12 for the interview method.

## Ideas to develop

- [[Street lighting and cycling]]
```

She then writes the idea in her own words in `Thesis/Ideas/Street lighting and cycling.md`:

```markdown
---
tags:
  - thesis/idea
---

Better street lighting may affect which routes people choose,
not only whether they cycle at all.

## Supports or challenges

- [[Lee 2027 evening cycling study]], p. 12
```

Finally, she adds the idea to the Map of Content at the top of her literature review draft:

```markdown
# Chapter 2 Literature Review

## Route choice

- [[Street lighting and cycling]]
- [[Bike lanes and perceived safety]]

## Open questions

- Do riders describe the same concerns in winter?
```

If the lighting discussion later moves to the discussion chapter, Maria adds the link to that chapter's Map of Content. The idea note itself stays in `Ideas`. The properties in these examples are optional [Obsidian properties](https://obsidian.md/help/properties); you can use inline tags instead. See the [Obsidian frontmatter and YAML guide](/blog/consistent-metadata-foundation-yaml-front-matter-obsidian) for more property examples.

## How do you turn thesis notes into chapters?

Start each writing session from the chapter's Map of Content. Put the linked ideas in the order of your argument, open each one, and write the paragraph from the idea note and its source. Check quotations and citations against the original source before including them.

When a chapter outline changes, rearrange the Map of Content first. When you rename or move a file, do it inside Obsidian. Obsidian can automatically update [internal links](https://obsidian.md/help/links) when you rename a file; the setting is **Automatically update internal links** under **Settings**, **Files and links**.

## How often should you review thesis notes?

Review new thesis notes weekly, or before each supervisor meeting if that fits your schedule better. A short review can cover:

- Move or process anything left in your capture folder.
- Check that each source note has enough citation detail to find the original.
- Turn ideas that appear in several sources into their own idea notes.
- Add useful ideas to the Map of Content for the chapter where they fit.
- Record questions for your next supervisor meeting.

For a routine that covers the rest of your vault too, see [the Obsidian weekly review](/blog/from-inbox-chaos-to-vault-clarity-weekly-review-obsidian-rituals).

## What can Note Companion do for a thesis vault?

[Note Companion](https://www.notecompanion.ai) is a desktop-only Obsidian plugin that can help with filing and transcription. You still write the argument and decide which ideas connect.

- **Organizer:** suggests tags and a folder for the open note. It applies nothing until you click. Title suggestions are off by default.
- **Inbox:** tags, renames and files notes dropped into `_NoteCompanion/Inbox` while Inbox similar tags, Inbox auto-renaming and Automatically move files to recommended folders are on. All three are on by default. You can change the folder under **Inbox folder**. The inbox also transcribes audio while **Automatically transcribe audio files** is on, which is the default.
- **Tags:** **Use similar tags in frontmatter** is off by default. Turn it on if you want the plugin to put tags in the tags property.
- **Vault chat:** lets you ask questions about your notes. Use @ to mention files, folders or tags. If you ask chat to set or remove properties, its frontmatter tool makes that change without a confirm click, so check the result.
- **Meetings:** the Meetings tab has recording and **Enhance Note**, which can help with a recorded lecture or a supervisor meeting if everyone involved has agreed to the recording.

Note Companion does not suggest links automatically, so add the links between your source notes, idea notes and chapters yourself. Also compare [tags and Maps of Content](/blog/tagging-vs-maps-of-content-small-habit-shifts-research-obsidian).

Before processing interview recordings or other confidential research data, check your university's and your ethics approval's rules. By default, Note Companion sends more than audio. Recordings go through its API to OpenAI for transcription, and the Organizer, inbox and vault chat send note text through the same API for AI processing. That includes typed interview notes and transcripts. With self-hosting on, these requests go to your own server instead, where the provider you configure handles the processing.

## Thesis organization checklist

- [ ] Choose chapter folders, a Zettelkasten or a hybrid
- [ ] Create a small set of folders and a place for quick capture
- [ ] Pick a naming convention for source notes and idea notes
- [ ] Keep citations with every source note
- [ ] Create a Map of Content for each chapter or main theme
- [ ] Review new notes weekly and back up the vault

Begin with the next paper you read. Write one source note and one idea note, then link the idea to the chapter where you think it belongs. Add folders only when you need them. If you also want help filing new notes, [try Note Companion](https://www.notecompanion.ai).
