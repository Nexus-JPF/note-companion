import type { BlogPostMetadata } from '@/types/blog';
import { normalizeTag } from './tags';

export interface BlogCta {
  /** One sentence shown partway through the post, followed by a link. */
  inline: string;
  /** Heading and body of the block at the end of the post. */
  title: string;
  body: string;
  /** Link text and small print. */
  action: string;
  note: string;
}

// A free account includes AI tokens but no transcription minutes, so nothing
// shown with FREE_ACCOUNT may promise transcription.
const FREE_ACCOUNT = {
  action: 'Create a free account',
  note: 'Includes free AI usage, no card needed. Runs in Obsidian on desktop.',
};
const TRIAL = {
  action: 'Start a 7-day free trial',
  note: 'Transcription is part of the subscription, and starting the trial needs a card. Runs in Obsidian on desktop.',
};

const CTAS = {
  organize: {
    inline:
      'Note Companion can tag, rename and file the notes you drop into its inbox folder.',
    title: 'Spend less time filing notes',
    body: 'Note Companion is an AI plugin for Obsidian that tags, renames and files notes from an inbox folder, using the folders you already have.',
    ...FREE_ACCOUNT,
  },
  properties: {
    inline:
      'Note Companion suggests tags for your notes and, if you turn it on, writes them to the tags property.',
    title: 'Let AI fill in your tags property',
    body: 'Note Companion suggests tags from what a note says. Turn on the frontmatter option for tags in its settings, and the tags you accept go straight into your properties.',
    ...FREE_ACCOUNT,
  },
  audio: {
    inline:
      'Note Companion transcribes recordings you drop into its inbox folder and saves the text as a note.',
    title: 'Turn your next recording into a note',
    body: 'Drop an audio file into the inbox folder and Note Companion transcribes it, then tags and files the note in your vault.',
    ...TRIAL,
  },
  youtube: {
    inline:
      'Note Companion can turn a captioned YouTube video into a structured Obsidian note.',
    title: 'Turn your next video into a note',
    body: 'Paste a YouTube link into Note Companion’s chat and ask for a note. It fetches the captions and writes the note in your vault.',
    ...FREE_ACCOUNT,
  },
  research: {
    inline:
      'Note Companion can file your notes and turn finished ones into flashcards or a quiz.',
    title: 'Try it with one course or one paper',
    body: 'Note Companion tags and files your notes, then turns finished ones into flashcards, a quiz or a mind map.',
    ...FREE_ACCOUNT,
  },
  selfHosting: {
    inline:
      'Rather not run a server? Note Companion Cloud works without one and sends requests through our API.',
    title: 'Want to skip the server setup?',
    body: 'Note Companion Cloud tags and files notes without a backend to maintain. It sends note text through our API, so stay self-hosted if your notes have to remain on your own server.',
    ...FREE_ACCOUNT,
  },
} satisfies Record<string, BlogCta>;

export type BlogCtaTopic = keyof typeof CTAS;

// First match wins, so the more specific topics come first.
const TOPIC_TAGS: [BlogCtaTopic, string[]][] = [
  ['youtube', ['youtube']],
  ['selfHosting', ['self-hosting', 'self-hosted']],
  ['audio', ['transcription', 'meetings', 'voice-notes']],
  ['properties', ['properties', 'yaml-front-matter']],
  ['research', ['research', 'students', 'thesis']],
];

export function getCtaTopic(
  post: Pick<BlogPostMetadata, 'tags'>
): BlogCtaTopic {
  const tags = new Set((post.tags ?? []).map(normalizeTag));
  const match = TOPIC_TAGS.find(([, topicTags]) =>
    topicTags.some((tag) => tags.has(normalizeTag(tag)))
  );
  return match ? match[0] : 'organize';
}

export function getBlogCta(post: Pick<BlogPostMetadata, 'tags'>): BlogCta {
  return CTAS[getCtaTopic(post)];
}

const INLINE_CTA_POSITION = 0.35;

/**
 * Splits rendered post HTML just before the first section heading that comes
 * after about a third of the text, so the inline CTA never interrupts a
 * section. Returns null when no heading falls between there and the last one.
 */
export function splitForInlineCta(html: string): [string, string] | null {
  const headings = Array.from(html.matchAll(/^<h2>/gm), (m) => m.index ?? 0);
  const at = headings
    .slice(0, -1)
    .find((index) => index >= html.length * INLINE_CTA_POSITION);
  return at ? [html.slice(0, at), html.slice(at)] : null;
}
