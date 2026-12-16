import { Marked, Renderer, RendererObject, Tokens } from 'marked';

// The answer sits under the question's <h2>, so its own headings start at <h3>.
const answerHeadingLevel = (depth: number): number => Math.min(6, Math.max(3, depth + 1));

const escapeAttribute = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const withClass = (html: string, tag: string, className: string): string =>
  html.replace(new RegExp(`^<${tag}(?=[\\s>])`), `<${tag} class="${className}"`);

// GOV.UK classes that PDK's global styles define, as cpp-ui-ai-intelligence renders its answers.
// PDK ships no govuk-table styles without pdk-table, so tables keep marked's markup (answer-body).
const govukRenderer: RendererObject = {
  heading({ tokens, depth }: Tokens.Heading): string {
    const level = answerHeadingLevel(depth);
    return `<h${level} class="govuk-heading-s">${this.parser.parseInline(tokens)}</h${level}>\n`;
  },
  paragraph({ tokens }: Tokens.Paragraph): string {
    return `<p class="govuk-body">${this.parser.parseInline(tokens)}</p>\n`;
  },
  // A new tab: following a link in this one would lose the conversation, which lives only in the
  // page. GOV.UK asks for the new tab to be announced to screen readers.
  link({ href, title, tokens }: Tokens.Link): string {
    const titleAttr = title ? ` title="${escapeAttribute(title)}"` : '';
    return (
      `<a class="govuk-link" href="${escapeAttribute(href)}"${titleAttr} target="_blank" rel="noopener noreferrer">` +
      `${this.parser.parseInline(tokens)}<span class="govuk-visually-hidden"> (opens in new tab)</span></a>`
    );
  },
  list(token: Tokens.List): string {
    const html = Renderer.prototype.list.call(this, token);
    return withClass(
      html,
      token.ordered ? 'ol' : 'ul',
      token.ordered ? 'govuk-list govuk-list--number' : 'govuk-list govuk-list--bullet'
    );
  },
  blockquote({ tokens }: Tokens.Blockquote): string {
    return `<div class="govuk-inset-text">${this.parser.parse(tokens)}</div>\n`;
  },
  hr(): string {
    return '<hr class="govuk-section-break govuk-section-break--m govuk-section-break--visible">\n';
  }
};

// `breaks: true` keeps each Given/When/Then clause of an acceptance criterion on its own line.
const markdown = new Marked({ gfm: true, breaks: true, async: false }).use({
  renderer: govukRenderer
});

export const renderMarkdown = (source: string): string =>
  source ? (markdown.parse(source) as string) : '';
