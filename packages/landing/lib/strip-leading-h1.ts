/** Strip the leading markdown H1 — the page template renders a single H1 from frontmatter. */
export function stripLeadingH1(content: string): string {
  return content.replace(/^\s*#\s+.+\n+/, '');
}