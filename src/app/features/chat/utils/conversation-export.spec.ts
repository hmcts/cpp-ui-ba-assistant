import { exchangeOf } from '../testing/fixtures';
import { conversationMarkdown, exportFileName, nestHeadings } from './conversation-export';

const at = new Date(2026, 10, 9, 14, 5);
const label = (id: string | undefined): string | undefined =>
  id === 'ux-designer' ? 'UX designer' : id;

describe('conversation export', () => {
  it('names the file after the moment it was exported, in local time', () => {
    expect(exportFileName(at, 'markdown')).toBe('ba-assistant-conversation-2026-11-09-1405.md');
    expect(exportFileName(at, 'pdf')).toBe('ba-assistant-conversation-2026-11-09-1405.pdf');
  });

  it('writes each question with what it was asked as, then its Markdown answer', () => {
    const md = conversationMarkdown(
      [
        exchangeOf('What is listing?', {
          content: 'Listing **schedules** hearings.',
          persona: 'business-analyst',
          tier: 'kb-only',
          selected: ['07-context-listing.md']
        }),
        exchangeOf(
          'Design the plea screen',
          {
            content: 'Here is the design.',
            persona: 'ux-designer',
            depth: 'deep',
            tier: 'needs-source',
            notices: ['Reached the 8-iteration tool budget'],
            artifacts: [
              { kind: 'screen-design', id: 'a', title: 'Record a plea', screens: 3, design: {} }
            ]
          },
          { reasked: true }
        )
      ],
      label,
      at
    );
    expect(md).toContain('# Crime AI-Assisted Business Analyst — conversation');
    expect(md).toContain('Exported on 9 November 2026 at 14:05.');
    expect(md).toContain(
      '## Question 1\n\nWhat is listing?\n\n*Answered as: business-analyst · Reasoning effort: Standard · Knowledge base only*\n\n### Answer\n\nListing **schedules** hearings.'
    );
    expect(md).toContain('Knowledge base documents used: 07-context-listing.md');
    expect(md).toContain(
      '*Answered as: UX designer · Reasoning effort: In depth (re-asked) · Checked the code*'
    );
    expect(md).toContain('> Reached the 8-iteration tool budget');
    expect(md).toContain(
      '**Screen design:** Record a plea (3 screens; download its PDF from the conversation)'
    );
    expect(md.split('\n\n---\n\n')).toHaveLength(2);
  });

  it('puts an answer\'s own headings under its "### Answer", leaving code blocks alone', () => {
    expect(
      nestHeadings('# Summary\n## Impact\n#### Deep\n```md\n# not a heading\n```\n### Risks')
    ).toBe('#### Summary\n##### Impact\n###### Deep\n```md\n# not a heading\n```\n###### Risks');
    const md = conversationMarkdown([exchangeOf('Q', { content: '## Impact\n\nText' })], label, at);
    expect(md).toContain('### Answer\n\n##### Impact');
  });

  it('says when an answer failed or was never written', () => {
    const md = conversationMarkdown(
      [exchangeOf('Q', { content: '', error: 'The model service returned a temporary error.' })],
      label,
      at
    );
    expect(md).toContain('*(No answer.)*');
    expect(md).toContain('**The answer failed:** The model service returned a temporary error.');
  });
});
