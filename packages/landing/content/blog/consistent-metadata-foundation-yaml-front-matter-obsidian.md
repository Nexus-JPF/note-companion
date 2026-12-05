---
title: 'Obsidian Frontmatter: YAML Properties Guide'
headline: 'Obsidian Frontmatter and Properties: How YAML Metadata Works'
slug: 'consistent-metadata-foundation-yaml-front-matter-obsidian'
date: '2026-10-31'
updated: '2026-12-05'
category: 'Guides'
tags: ['obsidian', 'properties', 'yaml-front-matter', 'metadata', 'templates']
excerpt: 'What Obsidian frontmatter is, how properties map to YAML, every property type with examples, and how to add, search and query metadata in your vault.'
image: '/blog/images/consistent-metadata-foundation-yaml-front-matter-obsidian.webp'
faq:
  - question: 'What is the difference between frontmatter and properties in Obsidian?'
    answer: >-
      There is no difference in the data. Frontmatter is the YAML block between two lines of three hyphens at the top of a note. Properties is the name Obsidian gives that block and the editable panel it shows above the note. Change a value in either place and the same field in the file changes.
  - question: 'Why is my frontmatter not showing as properties?'
    answer: >-
      The opening three hyphens must be on the very first line of the note, with nothing above them. If they come after a heading or a blank line, Obsidian draws a horizontal rule instead. Also check Settings, Editor, Properties in document: Hidden hides the panel and Source shows raw YAML.
  - question: 'How do I put an internal link in an Obsidian property?'
    answer: >-
      Wrap the link in quotes, for example related: "[[Project Alpha]]". In a list property, quote each item on its own line. Obsidian adds the quotes for you when you type a link into the properties panel, but templates and scripts must include them.
  - question: 'Does Obsidian support nested properties?'
    answer: >-
      Not in the properties panel. Obsidian's help says nested properties are not supported in the panel and recommends source mode to view them. If you want a field to show up and be editable in the panel, keep it flat, for example project_status instead of project: status.
  - question: 'Can Note Companion add tags to frontmatter instead of the end of the note?'
    answer: >-
      Yes. In Note Companion's settings, open Organization Preferences and turn on Use similar tags in frontmatter. Tags you accept in the Organizer, and tags added to notes processed from the inbox folder (default `_NoteCompanion/Inbox`, which you can change under the Inbox folder setting), then go into the tags property. The setting is off by default, so tags are appended inline until you turn it on.
---

Frontmatter is the small block of structured data at the top of an Obsidian note. It holds things like tags, a status, a date or a link to a project. Obsidian calls these fields properties and shows them in a panel above the note.

Once you understand how that block works, you can filter notes in search, build tables with Bases or Dataview, and stop guessing which notes are drafts. This guide covers what frontmatter is, how to add it, every property type, the YAML rules that trip people up, and how to keep it consistent as your vault grows.

**Short answer:** Obsidian frontmatter is a YAML block between two `---` lines on the very first lines of a note. Obsidian shows that block as properties: name and value pairs typed as text, list, number, checkbox, date, date and time, or tags. Add one with `Cmd/Ctrl+;` or the **Add file property** command, search it with `[property:value]`, and rename a property across the vault from the **All properties** view.

## What is frontmatter in Obsidian?

Frontmatter is metadata stored in [YAML](https://yaml.org/) at the top of a Markdown file. It is fenced by a line of three hyphens above and below:

```yaml
---
type: meeting-note
status: draft
created: 2026-12-05
tags:
  - project-alpha
  - client
---
```

Each line is a property name, a colon, a space, and a value. The note's text starts after the closing `---`. Because it is plain text in your file, the metadata travels with the note into any other Markdown tool.

## Are properties and frontmatter the same thing?

Yes. Properties are Obsidian's interface for frontmatter. When you edit a property in the panel, Obsidian rewrites the YAML in the file. When you edit the YAML in source mode, the panel updates. Obsidian's [Properties help page](https://obsidian.md/help/properties) lists "frontmatter" and "YAML front matter" as aliases for the same feature.

You will also see the word "metadata". It means the same data: fields about a note, rather than the note's content.

## How do you add frontmatter to a note?

Obsidian gives you four ways to add a property:

1. Press `Cmd+;` on Mac or `Ctrl+;` on Windows and Linux.
2. Open the command palette and run **Add file property**.
3. Choose **Add file property** from the note's More options menu (the three dots, or right-click the tab).
4. Type `---` at the very beginning of the file.

The fourth method is where most people get stuck. The three hyphens must be on line 1, with no heading or blank line above them. If they are anywhere else, Obsidian treats them as a horizontal rule, not as frontmatter.

After you add a property, a row appears with two inputs: the name and the value.

## What property types does Obsidian support?

Every property has a type, which controls what values it accepts and how Obsidian displays it. Click the icon next to a property name to change its type. A type applies to that property name across the whole vault, so `due` cannot be a date in one note and text in another.

| Type | What it stores | Example |
| --- | --- | --- |
| Text | One line of text, a URL or a quoted link | `source: "[[Interview notes]]"` |
| List | Several values, one per line | `people:` then `- Maya` and `- Sam` |
| Number | A literal integer or decimal | `rating: 4.5` |
| Checkbox | `true` or `false` | `reviewed: true` |
| Date | A date as YYYY-MM-DD | `created: 2026-12-05` |
| Date & time | A date and a time | `start: 2026-12-05T10:30:00` |
| Tags | Reserved for the `tags` property | `tags:` then `- research` |

Two details from the docs are worth knowing. Text properties do not render Markdown, and a hashtag typed into a text property does not create a tag. With the Daily notes plugin on, a date property also works as a link to that day's daily note.

## What are the default properties?

Obsidian reserves three property names:

- `tags` groups notes by topic and feeds the tag pane and tag search.
- `aliases` gives a note other names, so links and search can find it by those names.
- `cssclasses` applies CSS snippets to one note.

The singular forms `tag`, `alias` and `cssclass` were deprecated in Obsidian 1.4, and support for them as default properties was dropped in Obsidian 1.9. If older notes still use them, Obsidian's Format converter can update the vault in one pass.

Obsidian Publish adds a few more names, such as `publish`, `permalink`, `description`, `image` and `cover`. You only need those if you publish your vault.

## Which YAML rules trip people up?

Most broken frontmatter comes from a handful of mistakes:

- **Links need quotes.** Write `project: "[[Project Alpha]]"`, not `project: [[Project Alpha]]`. The same goes for each link in a list. The panel adds quotes for you, but templates and scripts do not.
- **One name per note.** Each property name can appear only once. You cannot have two `tags` lines; put every tag in one list.
- **A space after the colon.** `status:draft` is not the same as `status: draft`. Always use a colon followed by a space.
- **Lists use a hyphen and a space.** Each list item goes on its own line, indented under the name and starting with `- `.
- **No nesting in the panel.** Obsidian's help lists nested properties as not supported in the panel and suggests source mode to view them. Keep fields flat.
- **No Markdown in values.** Properties are meant for short, atomic values. Bold, headings or multi-paragraph text belong in the note body.

Obsidian also reads frontmatter written as JSON, then saves it as YAML. YAML is the format the docs recommend.

## How do you search and query properties?

You can use properties in three places without writing code:

- **Core search.** `[status]` finds notes that have a `status` property. `[status:draft]` finds notes where it equals `draft`. `[status:draft OR review]` matches either value, and `[status:null]` finds notes where the property exists but is empty. You can bookmark a search to reuse it.
- **All properties view.** The Properties view core plugin lists every property in your vault with its type. Sort by name or by how often each one is used, click a property to open search with it filled in, or right-click to rename it across the vault.
- **Bases.** The core Bases plugin builds tables and card views from properties, and you can filter, sort and edit values from the view.

If you use the Dataview community plugin, frontmatter fields are available by name in queries. For example, this lists drafts tagged `research`, newest first:

```dataview
TABLE status, created
WHERE status = "draft" AND contains(file.tags, "#research")
SORT created DESC
```

## A starter schema you can copy

The most common problem is not syntax. It is drift: `project` in some notes and `category` in others, `Draft` here and `draft` there, so queries quietly miss notes. Pick a small set of names once and put them in a template.

This example starts with five fields:

| Property | Type | Example value | Answers the question |
| --- | --- | --- | --- |
| `type` | Text | `meeting-note` | What kind of note is this? |
| `status` | Text | `draft` | Where is it in my workflow? |
| `created` | Date | `2026-12-05` | When did I write it? |
| `project` | Text (link) | `"[[Project Alpha]]"` | What does it belong to? |
| `tags` | Tags | `client` | What topics does it cover? |

Save it as a template with the core Templates plugin. The `{{date}}` variable fills in today's date in `YYYY-MM-DD` format when you insert the template:

```yaml
---
type: 
status: draft
created: {{date}}
project: 
tags: []
---
```

When you insert a template into a note that already has properties, Obsidian merges the two sets. Keep the template short. A good rule from forum discussions is to add a property only when a search, base or query will actually read it. For more on lean templates, see [why flexible templates beat rigid ones](/blog/rethinking-templates-flexible-monday-workflow-obsidian), and for deciding between a property, a tag and a link, see [tags vs Maps of Content](/blog/tagging-vs-maps-of-content-small-habit-shifts-research-obsidian).

## How do you keep frontmatter consistent?

A few habits keep a vault's metadata clean:

- **Rename, do not retype.** When two names mean the same thing, right-click one in the All properties view and rename it to the other.
- **Review the All properties list.** Sorting by frequency shows one-off names that are probably typos.
- **Use a linter for bulk fixes.** Obsidian does not bulk-edit properties beyond renaming, and its help points to scripts, editors and community plugins for that. The [Linter](https://github.com/platers/obsidian-linter) community plugin has rules such as **Insert YAML attributes** to add required keys and **Move tags to YAML** to pull inline tags into frontmatter.
- **Pick a display mode.** Under **Settings → Editor → Properties in document**, choose Visible (the default), Hidden, or Source to see raw YAML.

If you have a large backlog of notes with no metadata at all, process it in batches rather than all at once. [This backlog guide](/blog/taming-backlog-strategies-process-unorganized-notes) walks through a pace that works.

## Where Note Companion fits

[Note Companion](https://www.notecompanion.ai) is an AI plugin for Obsidian desktop. It does not design your schema, but it can take some of the typing off your hands:

- **Tags in frontmatter.** By default, Note Companion appends tags inline at the end of a note. Open its settings, go to **Organization Preferences** and turn on **Use similar tags in frontmatter** to send them to the `tags` property instead.
- **Organizer suggestions.** Open a note and the Organizer suggests tags and a destination folder. It applies nothing until you click a suggestion.
- **Inbox processing.** Notes you add to the inbox folder (default `_NoteCompanion/Inbox`) are tagged, renamed and filed automatically, as long as Inbox similar tags, Inbox auto-renaming, and Automatically move files to recommended folders stay on (they are on by default). Audio files dropped there are transcribed through Note Companion's API, which uses OpenAI by default. If you turn on Enable self-hosting, transcription goes to your own backend and the provider API keys you configure. Try a small batch first and check the results.
- **Property edits from chat.** In Note Companion's chat, @mention a note and ask it to set or remove a property, such as `status: review`. Chat writes the change to the note's frontmatter directly, so check the result. @mentions cover files, folders and tags.

What it does not do: it will not invent a schema for you, or merge duplicate properties. If you ask chat to set a field such as `project`, it writes the value the model returns, so check the result. For when automated tagging helps and when it adds clutter, read [AI tagging in Obsidian](/blog/balancing-ai-tagging-obsidian-clarifies-versus-clutters).

## Moving from Notion?

Use Obsidian's Importer plugin rather than a plain Markdown export. Its Notion account method connects to your workspace and converts databases into Bases, and both of its import methods show a preview of the properties it will create before the import starts. Expect to rename some fields afterwards so they match your schema.

## Start with five fields

Frontmatter is the base layer for everything else you do with structure in Obsidian, from a reading list to a full [second brain](/blog/how-to-automate-your-second-brain). Write down five property names, put them in a template, and run one search or base this week to prove they work.

If you have a pile of notes that still need tags, install [Note Companion](https://www.notecompanion.ai), turn on Use similar tags in frontmatter, and let the Organizer suggest tags and folders you approve one note at a time.
