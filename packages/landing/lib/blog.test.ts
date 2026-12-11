import { stripLeadingH1 } from './strip-leading-h1';

describe('stripLeadingH1', () => {
  it('strips an H1 after a leading blank line (gray-matter body)', () => {
    const input = '\n# Post Title\n\nFirst paragraph.\n';
    expect(stripLeadingH1(input)).toBe('First paragraph.\n');
  });

  it('strips an H1 when it is the first line', () => {
    const input = '# Post Title\n\nFirst paragraph.\n';
    expect(stripLeadingH1(input)).toBe('First paragraph.\n');
  });

  it('leaves content unchanged when there is no leading H1', () => {
    const input = '\n## Section\n\nBody.\n';
    expect(stripLeadingH1(input)).toBe(input);
  });

  it('does not strip an H1 that appears later in the body', () => {
    const input = '\nIntro.\n\n# Not the title\n\nMore.\n';
    expect(stripLeadingH1(input)).toBe(input);
  });
});