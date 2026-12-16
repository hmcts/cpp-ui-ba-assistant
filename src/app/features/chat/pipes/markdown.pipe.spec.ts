import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  const pipe = new MarkdownPipe();

  it('renders GitHub-flavoured Markdown, tables included', () => {
    const html = pipe.transform('**Risk**\n\n| a | b |\n|---|---|\n| 1 | 2 |');
    expect(html).toContain('<strong>Risk</strong>');
    expect(html).toContain('<table>');
  });

  it('keeps each line of an acceptance criterion on its own line', () => {
    expect(pipe.transform('Given a case\nWhen it is listed\nThen …')).toContain(
      'Given a case<br>When'
    );
  });

  it('renders nothing for no text', () => {
    expect(pipe.transform('')).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
