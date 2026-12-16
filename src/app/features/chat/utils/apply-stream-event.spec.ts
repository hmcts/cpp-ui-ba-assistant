import { StreamEvent } from '../../../shared/model/api.model';
import { Answer } from '../model/chat.model';
import { applyStreamEvent, pendingAnswer, settleAnswer } from './apply-stream-event';

const play = (events: StreamEvent[], start: Answer = pendingAnswer('standard')): Answer =>
  events.reduce(applyStreamEvent, start);

describe('applyStreamEvent', () => {
  it('starts an answer empty, streaming, at the depth asked', () => {
    expect(pendingAnswer('quick')).toEqual({
      content: '',
      thinking: '',
      selected: [],
      routerReasoning: '',
      depth: 'quick',
      tools: [],
      artifacts: [],
      notices: [],
      streaming: true
    });
  });

  it('keeps each screen design the answer produces, in order', () => {
    const design = (id: string) => ({
      kind: 'screen-design' as const,
      id,
      title: `Design ${id}`,
      screens: 2,
      design: { title: `Design ${id}` }
    });
    const answer = play([
      { type: 'artifact', artifact: design('a') },
      { type: 'delta', text: 'Here it is.' },
      { type: 'artifact', artifact: design('b') }
    ]);
    expect(answer.artifacts.map((a) => a.id)).toEqual(['a', 'b']);
    expect(answer.content).toBe('Here it is.');
  });

  it('records what the router chose from meta, keeping the asked depth when the server omits it', () => {
    const answer = play([
      {
        type: 'meta',
        selected: ['07-listing.md'],
        routerReasoning: 'listing',
        tier: 'kb-only',
        persona: 'developer'
      }
    ]);
    expect(answer).toMatchObject({
      selected: ['07-listing.md'],
      routerReasoning: 'listing',
      tier: 'kb-only',
      persona: 'developer',
      depth: 'standard'
    });
    expect(
      play([
        { type: 'meta', selected: [], routerReasoning: '', tier: 'needs-source', depth: 'deep' }
      ]).depth
    ).toBe('deep');
  });

  it('appends answer text and reasoning as they stream', () => {
    const answer = play([
      { type: 'thinking', text: 'Checking ' },
      { type: 'delta', text: 'The hearing ' },
      { type: 'thinking', text: 'the KB.' },
      { type: 'delta', text: 'is resulted.' }
    ]);
    expect(answer.content).toBe('The hearing is resulted.');
    expect(answer.thinking).toBe('Checking the KB.');
  });

  it('marks a running lookup done in place, and lists a new one after it', () => {
    const read = { repo: 'cpp-context-hearing', path: 'pom.xml' };
    const answer = play([
      { type: 'tool', name: 'read_source_file', input: read, status: 'running' },
      { type: 'tool', name: 'search_source', input: { repo: 'r', query: 'q' }, status: 'running' },
      { type: 'tool', name: 'read_source_file', input: read, status: 'done' },
      { type: 'tool', name: 'search_source', input: { repo: 'r', query: 'q' }, status: 'error' }
    ]);
    expect(answer.tools).toEqual([
      { label: 'read cpp-context-hearing/pom.xml', status: 'done' },
      { label: 'search "q" in r', status: 'error' }
    ]);
  });

  it('lists a finished lookup that never reported running', () => {
    const answer = play([{ type: 'tool', name: 'load_skill', input: {}, status: 'done' }]);
    expect(answer.tools).toEqual([{ label: 'load_skill', status: 'done' }]);
  });

  it('moves working notes written before a tool call out of the answer, into the reasoning', () => {
    const answer = play([
      { type: 'thinking', text: 'Plan.' },
      { type: 'delta', text: 'Intro. ' },
      { type: 'delta', text: "I'll verify the listener." },
      { type: 'interim', discardText: "I'll verify the listener.".length },
      { type: 'delta', text: 'Confirmed.' }
    ]);
    expect(answer.content).toBe('Intro. Confirmed.');
    expect(answer.thinking).toBe("Plan.\n\nI'll verify the listener.");
  });

  it('starts the reasoning with the working notes when there was none', () => {
    const answer = play([
      { type: 'delta', text: 'Checking…' },
      { type: 'interim', discardText: 99 }
    ]);
    expect(answer.content).toBe('');
    expect(answer.thinking).toBe('Checking…');
  });

  it('rewinds exactly what a failed turn streamed when the server retries it', () => {
    const answer = play([
      { type: 'delta', text: 'Kept. ' },
      { type: 'thinking', text: 'kept ' },
      { type: 'delta', text: 'Lost half' },
      { type: 'thinking', text: 'lost' },
      { type: 'retry', message: 'connection dropped', discardText: 9, discardThinking: 4 },
      { type: 'delta', text: 'Re-run.' }
    ]);
    expect(answer.content).toBe('Kept. Re-run.');
    expect(answer.thinking).toBe('kept ');
  });

  it('keeps notices out of the answer text, so a later retry still cuts the right characters', () => {
    const answer = play([
      { type: 'delta', text: 'Kept. ' },
      { type: 'notice', message: '2 docs were held back for space.' },
      { type: 'delta', text: 'Lost' },
      { type: 'retry', message: 'm', discardText: 4, discardThinking: 0 }
    ]);
    expect(answer.content).toBe('Kept. ');
    expect(answer.notices).toEqual(['2 docs were held back for space.']);
  });

  it('finishes with usage', () => {
    const answer = play([
      { type: 'delta', text: 'Answer.' },
      { type: 'done', usage: { input_tokens: 100, output_tokens: 8000 } }
    ]);
    expect(answer).toMatchObject({
      usage: { input_tokens: 100, output_tokens: 8000 },
      streaming: false
    });
  });

  it('ends with the badge of what the answer did, replacing the planned tier', () => {
    const meta = { type: 'meta' as const, selected: [], routerReasoning: 'r', tier: 'needs-source' as const };
    expect(play([meta, { type: 'done', tier: 'kb-only' }]).tier).toBe('kb-only');
    // A server that does not send it leaves the planned tier.
    expect(play([meta, { type: 'done' }]).tier).toBe('needs-source');
  });

  it("shows a cut-off answer once: through the server's notice, not a second warning", () => {
    const notice = 'The answer reached the output-token limit and was cut off.';
    const answer = play([
      { type: 'delta', text: 'Long answer…' },
      { type: 'notice', message: notice },
      { type: 'done', usage: { output_tokens: 8000 }, truncated: true }
    ]);
    expect(answer.notices).toEqual([notice]);
    expect(answer).not.toHaveProperty('truncated');
  });

  it('records an error apart from the answer text and stops streaming', () => {
    const answer = play([
      { type: 'delta', text: 'Partial' },
      { type: 'error', message: 'The model is unavailable.' }
    ]);
    expect(answer).toMatchObject({
      content: 'Partial',
      error: 'The model is unavailable.',
      streaming: false
    });
  });

  it('does not change the answer it is given', () => {
    const before = pendingAnswer('standard');
    applyStreamEvent(before, { type: 'delta', text: 'x' });
    expect(before.content).toBe('');
  });
});

describe('settleAnswer', () => {
  it('stops an answer whose stream ended without a done event', () => {
    expect(settleAnswer(pendingAnswer('standard')).streaming).toBe(false);
  });

  it('returns a finished answer as it is', () => {
    const done = { ...pendingAnswer('standard'), streaming: false };
    expect(settleAnswer(done)).toBe(done);
  });
});
