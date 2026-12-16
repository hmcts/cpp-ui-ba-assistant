import { Answer, Exchange } from '../model/chat.model';
import { pendingAnswer } from './apply-stream-event';
import { conversationHistory } from './conversation-history';

const exchange = (id: number, question: string, answer: Partial<Answer>): Exchange => ({
  id,
  question,
  reasked: false,
  answer: { ...pendingAnswer('standard'), streaming: false, ...answer }
});

describe('conversationHistory', () => {
  it('sends each finished exchange as a user and an assistant message, in order', () => {
    expect(
      conversationHistory([
        exchange(1, 'What is listing?', { content: 'Listing schedules hearings.' }),
        exchange(2, 'And hearing?', { content: 'Hearing runs the sitting.' })
      ])
    ).toEqual([
      { role: 'user', content: 'What is listing?' },
      { role: 'assistant', content: 'Listing schedules hearings.' },
      { role: 'user', content: 'And hearing?' },
      { role: 'assistant', content: 'Hearing runs the sitting.' }
    ]);
  });

  it('leaves out failed, empty and still-streaming exchanges, question and all', () => {
    expect(
      conversationHistory([
        exchange(1, 'Failed', { content: 'Partial', error: 'boom' }),
        exchange(2, 'Empty', { content: '  ' }),
        exchange(3, 'Streaming', { content: 'So far', streaming: true }),
        exchange(4, 'Good', { content: 'Answer' })
      ])
    ).toEqual([
      { role: 'user', content: 'Good' },
      { role: 'assistant', content: 'Answer' }
    ]);
  });

  it('sends a design back with the answer that produced it', () => {
    const artifact = {
      kind: 'screen-design' as const,
      id: 'a1',
      title: 'Record a plea',
      screens: 3,
      design: { title: 'Record a plea' }
    };
    expect(
      conversationHistory([exchange(1, 'Design it', { content: 'Done.', artifacts: [artifact] })])
    ).toEqual([
      { role: 'user', content: 'Design it' },
      { role: 'assistant', content: 'Done.', artifacts: [artifact] }
    ]);
  });

  it('is empty for a new conversation', () => {
    expect(conversationHistory([])).toEqual([]);
  });
});
