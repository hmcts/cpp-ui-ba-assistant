import { Answer, Exchange } from '../model/chat.model';
import { pendingAnswer } from '../utils/apply-stream-event';

export const answerOf = (overrides: Partial<Answer> = {}): Answer => ({
  ...pendingAnswer('standard'),
  streaming: false,
  ...overrides
});

export const exchangeOf = (
  question: string,
  answer: Partial<Answer> = {},
  overrides: Partial<Exchange> = {}
): Exchange => ({ id: 1, question, reasked: false, answer: answerOf(answer), ...overrides });

export const flushAsync = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
