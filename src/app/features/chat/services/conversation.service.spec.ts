import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { BaApiService } from '../../../core/services/ba-api.service';
import { ChatRequest, StreamEvent } from '../../../shared/model/api.model';
import { ConversationService } from './conversation.service';

describe('ConversationService', () => {
  let streams: Subject<StreamEvent>[];
  let requests: ChatRequest[];
  let service: ConversationService;

  const current = (): Subject<StreamEvent> => streams[streams.length - 1];

  const answer = (text: string): void => {
    current().next({ type: 'delta', text });
    current().next({ type: 'done', usage: { output_tokens: 1 } });
    current().complete();
  };

  beforeEach(() => {
    streams = [];
    requests = [];
    const api: Partial<BaApiService> = {
      chat: (request: ChatRequest) => {
        requests.push(request);
        const stream = new Subject<StreamEvent>();
        streams.push(stream);
        return stream.asObservable();
      }
    };
    TestBed.configureTestingModule({ providers: [{ provide: BaApiService, useValue: api }] });
    service = TestBed.inject(ConversationService);
  });

  it('starts empty and idle', () => {
    expect(service.isEmpty()).toBe(true);
    expect(service.busy()).toBe(false);
  });

  it('asks the question with the persona and depth, and is busy until the answer ends', () => {
    service.ask('  What is listing?  ', { persona: 'developer', depth: 'quick' });

    expect(requests).toEqual([
      {
        messages: [{ role: 'user', content: 'What is listing?' }],
        persona: 'developer',
        depth: 'quick'
      }
    ]);
    expect(service.busy()).toBe(true);
    expect(service.exchanges()[0]).toMatchObject({
      question: 'What is listing?',
      reasked: false,
      answer: { depth: 'quick', persona: 'developer', streaming: true }
    });

    answer('Listing schedules hearings.');

    expect(service.busy()).toBe(false);
    expect(service.exchanges()[0].answer.content).toBe('Listing schedules hearings.');
  });

  it('ignores a blank question, and a new one while an answer is streaming', () => {
    service.ask('   ', { depth: 'standard' });
    expect(requests).toHaveLength(0);

    service.ask('First', { depth: 'standard' });
    service.ask('Second', { depth: 'standard' });
    expect(requests).toHaveLength(1);
  });

  it('sends the conversation so far with a follow-up question', () => {
    service.ask('What is listing?', { depth: 'standard' });
    answer('It schedules hearings.');
    service.ask('And hearing?', { depth: 'standard' });

    expect(requests[1].messages).toEqual([
      { role: 'user', content: 'What is listing?' },
      { role: 'assistant', content: 'It schedules hearings.' },
      { role: 'user', content: 'And hearing?' }
    ]);
  });

  it('re-asks a question in depth with only the conversation before it', () => {
    service.ask('Q1', { depth: 'standard' });
    answer('A1');
    service.ask('Q2', { depth: 'quick' });
    answer('A2');
    const second = service.exchanges()[1];

    service.reaskInDepth(second.id, 'developer');

    expect(requests[2]).toEqual({
      messages: [
        { role: 'user', content: 'Q1' },
        { role: 'assistant', content: 'A1' },
        { role: 'user', content: 'Q2' }
      ],
      persona: 'developer',
      depth: 'deep'
    });
    expect(service.exchanges()).toHaveLength(3);
    expect(service.exchanges()[2]).toMatchObject({
      question: 'Q2',
      reasked: true,
      answer: { depth: 'deep' }
    });
  });

  it('does not re-ask while busy, or an exchange that is gone', () => {
    service.ask('Q1', { depth: 'standard' });
    service.reaskInDepth(service.exchanges()[0].id, undefined);
    service.reaskInDepth(999, undefined);
    expect(requests).toHaveLength(1);
  });

  it('shows a network failure on the answer and becomes idle', () => {
    service.ask('Q', { depth: 'standard' });
    current().error(new TypeError('Failed to fetch'));

    expect(service.exchanges()[0].answer).toMatchObject({
      error: 'Failed to fetch',
      streaming: false
    });
    expect(service.busy()).toBe(false);
  });

  it('settles an answer whose stream ended without a done event', () => {
    service.ask('Q', { depth: 'standard' });
    current().next({ type: 'delta', text: 'Part' });
    current().complete();

    expect(service.exchanges()[0].answer).toMatchObject({ content: 'Part', streaming: false });
  });

  it('starts a new session: stops the streaming answer and clears the conversation', () => {
    service.ask('Q', { depth: 'standard' });
    const stream = current();

    service.newSession();

    expect(stream.observed).toBe(false);
    expect(service.isEmpty()).toBe(true);
    expect(service.busy()).toBe(false);
  });
});
