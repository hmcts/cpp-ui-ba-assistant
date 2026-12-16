import { renderMarkdown } from './govuk-markdown';

describe('renderMarkdown', () => {
  it('starts headings at h3, under the question heading, in GOV.UK typography', () => {
    expect(renderMarkdown('# Impact')).toBe('<h3 class="govuk-heading-s">Impact</h3>\n');
    expect(renderMarkdown('## Risks')).toBe('<h3 class="govuk-heading-s">Risks</h3>\n');
    expect(renderMarkdown('### Layer 1')).toBe('<h4 class="govuk-heading-s">Layer 1</h4>\n');
    expect(renderMarkdown('###### Deep')).toBe('<h6 class="govuk-heading-s">Deep</h6>\n');
  });

  it('styles paragraphs and keeps each line of an acceptance criterion on its own line', () => {
    expect(renderMarkdown('Given a case\nWhen it is listed')).toBe(
      '<p class="govuk-body">Given a case<br>When it is listed</p>\n'
    );
  });

  it('opens cited links in a new tab, and says so', () => {
    const html = renderMarkdown(
      '[Handler.java:42](https://github.com/hmcts/r/blob/abc/H.java#L42 "pinned")'
    );
    expect(html).toContain(
      '<a class="govuk-link" href="https://github.com/hmcts/r/blob/abc/H.java#L42" title="pinned" target="_blank" rel="noopener noreferrer">'
    );
    expect(html).toContain(
      'Handler.java:42<span class="govuk-visually-hidden"> (opens in new tab)</span></a>'
    );
  });

  it('escapes quotes in a link address, so it cannot break out of the attribute', () => {
    expect(renderMarkdown('[x](https://e.org/?q="a")')).toContain(
      'href="https://e.org/?q=&quot;a&quot;"'
    );
  });

  it('styles bulleted and numbered lists', () => {
    expect(renderMarkdown('- one\n- two')).toMatch(/^<ul class="govuk-list govuk-list--bullet">/);
    expect(renderMarkdown('1. one\n2. two')).toMatch(/^<ol class="govuk-list govuk-list--number">/);
    expect(renderMarkdown('3. three\n4. four')).toMatch(
      /^<ol class="govuk-list govuk-list--number" start="3">/
    );
  });

  it('renders a quote as inset text and a rule as a section break', () => {
    expect(renderMarkdown('> Log-only unless enabled.')).toBe(
      '<div class="govuk-inset-text"><p class="govuk-body">Log-only unless enabled.</p>\n</div>\n'
    );
    expect(renderMarkdown('---')).toContain('govuk-section-break--visible');
  });

  it('keeps tables and code as marked writes them, mermaid fences included', () => {
    expect(renderMarkdown('| a |\n|---|\n| 1 |')).toContain('<table>');
    expect(renderMarkdown('```mermaid\ngraph LR; a-->b\n```')).toContain(
      '<pre><code class="language-mermaid">'
    );
  });

  it('renders nothing for no text', () => {
    expect(renderMarkdown('')).toBe('');
  });
});
