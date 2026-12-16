import { ChatMessage } from '../../../shared/model/api.model';
import { Exchange } from '../model/chat.model';

const isUsable = (exchange: Exchange): boolean =>
  !exchange.answer.streaming && !exchange.answer.error && exchange.answer.content.trim() !== '';

// A failed or empty exchange is left out, question and all: the model rejects an empty assistant
// turn, and half an answer followed by an error is not something to build on. Designs go back
// with their answer: the server gives the newest one to the model so it can be revised.
export const conversationHistory = (exchanges: Exchange[]): ChatMessage[] =>
  exchanges
    .filter(isUsable)
    .flatMap((e) => [
      { role: 'user' as const, content: e.question },
      e.answer.artifacts.length
        ? { role: 'assistant' as const, content: e.answer.content, artifacts: e.answer.artifacts }
        : { role: 'assistant' as const, content: e.answer.content }
    ]);
