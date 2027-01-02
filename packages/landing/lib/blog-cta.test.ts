import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { getBlogCta, getCtaTopic, splitForInlineCta } from './blog-cta';

const postsDirectory = path.join(__dirname, '../content/blog');
const posts = fs
  .readdirSync(postsDirectory)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const { data } = matter(
      fs.readFileSync(path.join(postsDirectory, file), 'utf8')
    );
    return { slug: data.slug as string, tags: data.tags as string[] };
  });

describe('getCtaTopic', () => {
  it.each([
    ['consistent-metadata-foundation-yaml-front-matter-obsidian', 'properties'],
    ['self-hosting-ai-obsidian-30-minutes', 'selfHosting'],
    ['ai-meeting-notes-in-obsidian', 'audio'],
    ['youtube-to-obsidian-notes', 'youtube'],
    ['ai-workflows-for-students-and-researchers', 'research'],
    ['how-to-automate-your-second-brain', 'organize'],
    // About keeping notes on your own device, not about running a server
    ['why-your-second-brain-should-be-local-first', 'organize'],
  ])('%s gets the %s message', (slug, topic) => {
    const post = posts.find((p) => p.slug === slug);
    expect(post && getCtaTopic(post)).toBe(topic);
  });

  it('matches tags however they are written', () => {
    for (const tag of ['voice-notes', 'Voice Notes', 'voice_notes']) {
      expect(getCtaTopic({ tags: [tag] })).toBe('audio');
    }
  });

  it('falls back to the general message when nothing matches', () => {
    expect(getCtaTopic({ tags: [] })).toBe('organize');
  });
});

describe('getBlogCta', () => {
  it('never promises transcription with a free account', () => {
    for (const post of posts) {
      const { inline, title, body, action } = getBlogCta(post);
      if (/transcri|recording/i.test(`${inline} ${title} ${body}`)) {
        expect(action).toMatch(/trial/i);
      }
    }
  });
});

describe('splitForInlineCta', () => {
  const section = (name: string) => `<h2>${name}</h2>\n<p>${'x'.repeat(100)}</p>\n`;

  it('splits before the first heading past a third of the post', () => {
    const html = ['A', 'B', 'C', 'D', 'E'].map(section).join('');
    const [before, after] = splitForInlineCta(html) ?? [];
    expect(after?.startsWith('<h2>C</h2>')).toBe(true);
    expect(`${before}${after}`).toBe(html);
  });

  it('returns null for a post without enough sections', () => {
    expect(splitForInlineCta('<p>Short post.</p>')).toBeNull();
    expect(splitForInlineCta('<p>Intro</p>\n<h2>Only</h2>')).toBeNull();
  });
});
