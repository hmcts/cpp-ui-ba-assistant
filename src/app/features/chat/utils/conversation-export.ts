import { Exchange } from '../model/chat.model';
import { depthOption } from '../model/depth-options';

const pad = (n: number): string => String(n).padStart(2, '0');

export type ExportFormat = 'pdf' | 'markdown';

/** `ba-assistant-conversation-2026-11-09-1432.md` (or `.pdf`), in the user's local time. */
export const exportFileName = (at: Date, format: ExportFormat): string =>
  `ba-assistant-conversation-${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}-${pad(at.getHours())}${pad(at.getMinutes())}.${format === 'pdf' ? 'pdf' : 'md'}`;

// An answer's own headings go under the export's "### Answer": `#` becomes `####`, and so on
// (at most `######`). Lines inside a code block are left alone.
export const nestHeadings = (markdown: string): string => {
  let fence: string | null = null;
  return markdown
    .split('\n')
    .map((line) => {
      const marker = /^\s*(```|~~~)/.exec(line)?.[1];
      if (marker && (fence === null || fence === marker)) {
        fence = fence === null ? marker : null;
        return line;
      }
      if (fence !== null) return line;
      return line.replace(/^(#{1,6})(?=\s)/, (h) => '#'.repeat(Math.min(6, h.length + 3)));
    })
    .join('\n');
};

const exportedOn = (at: Date): string =>
  `${at.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} at ${pad(at.getHours())}:${pad(at.getMinutes())}`;

// The conversation as Markdown, the format the answers are written in, so their headings,
// tables and links survive. What each answer was asked as and the documents behind it go with
// it: an answer read later, out of the app, needs them to be judged.
export const conversationMarkdown = (
  exchanges: Exchange[],
  personaLabel: (id: string | undefined) => string | undefined,
  at: Date
): string => {
  const parts = exchanges.map((e, i) => {
    const a = e.answer;
    const asked = [
      personaLabel(a.persona) && `Answered as: ${personaLabel(a.persona)}`,
      `Reasoning effort: ${depthOption(a.depth).label}${e.reasked ? ' (re-asked)' : ''}`,
      a.tier && (a.tier === 'kb-only' ? 'Knowledge base only' : 'Checked the code')
    ].filter(Boolean);
    const lines = [
      `## Question ${i + 1}`,
      '',
      e.question,
      '',
      `*${asked.join(' · ')}*`,
      '',
      '### Answer',
      '',
      nestHeadings(a.content.trim()) ||
        (a.streaming ? '*(The answer was still being written.)*' : '*(No answer.)*')
    ];
    if (a.error) lines.push('', `**The answer failed:** ${a.error}`);
    for (const notice of a.notices) lines.push('', `> ${notice}`);
    for (const design of a.artifacts) {
      lines.push(
        '',
        `**Screen design:** ${design.title} (${design.screens} ${design.screens === 1 ? 'screen' : 'screens'}; download its PDF from the conversation)`
      );
    }
    if (a.selected.length)
      lines.push('', `Knowledge base documents used: ${a.selected.join(', ')}`);
    return lines.join('\n');
  });
  return [
    '# Crime AI-Assisted Business Analyst — conversation',
    '',
    `Exported on ${exportedOn(at)}. Answers are written by AI: check the documents and code they cite before you rely on them.`,
    '',
    parts.join('\n\n---\n\n'),
    ''
  ].join('\n');
};
