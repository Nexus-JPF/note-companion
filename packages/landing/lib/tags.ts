/** Makes "Voice Notes", "voice-notes" and "voice_notes" count as the same tag. */
export function normalizeTag(tag: string): string {
  return tag.toLowerCase().replace(/[\s_-]+/g, '');
}
