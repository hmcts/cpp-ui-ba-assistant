import { parseStreamEvent, readSseFrames } from './sse-frames';

const frame = (event: object): string => `data: ${JSON.stringify(event)}\n\n`;

describe('readSseFrames', () => {
  it('parses every complete frame and keeps nothing back', () => {
    const { events, rest } = readSseFrames(
      frame({ type: 'delta', text: 'Hello' }) + frame({ type: 'delta', text: ' world' })
    );
    expect(events).toEqual([
      { type: 'delta', text: 'Hello' },
      { type: 'delta', text: ' world' }
    ]);
    expect(rest).toBe('');
  });

  it('keeps back a frame split across network chunks until it is complete', () => {
    const whole = frame({ type: 'thinking', text: 'checking the hearing context' });
    const first = readSseFrames(whole.slice(0, 20));
    expect(first.events).toEqual([]);

    const second = readSseFrames(first.rest + whole.slice(20));
    expect(second.events).toEqual([{ type: 'thinking', text: 'checking the hearing context' }]);
    expect(second.rest).toBe('');
  });

  it('skips the heartbeat comment and empty data frames', () => {
    const { events } = readSseFrames(
      `: ping\n\ndata:\n\n${frame({ type: 'notice', message: 'n' })}`
    );
    expect(events).toEqual([{ type: 'notice', message: 'n' }]);
  });

  it('accepts CRLF line endings', () => {
    const { events } = readSseFrames('data: {"type":"delta","text":"x"}\r\n\r\n');
    expect(events).toEqual([{ type: 'delta', text: 'x' }]);
  });

  it('skips malformed JSON and unknown event types without losing later frames', () => {
    const { events } = readSseFrames(
      'data: {not json\n\n' + frame({ type: 'telemetry' }) + frame({ type: 'delta', text: 'ok' })
    );
    expect(events).toEqual([{ type: 'delta', text: 'ok' }]);
  });
});

describe('parseStreamEvent', () => {
  it('reads a meta event with its persona and depth', () => {
    expect(
      parseStreamEvent(
        JSON.stringify({
          type: 'meta',
          selected: ['05-results.md'],
          routerReasoning: 'results question',
          tier: 'needs-source',
          persona: 'developer',
          depth: 'deep'
        })
      )
    ).toEqual({
      type: 'meta',
      selected: ['05-results.md'],
      routerReasoning: 'results question',
      tier: 'needs-source',
      persona: 'developer',
      depth: 'deep'
    });
  });

  it('gives an older meta event neutral defaults', () => {
    expect(parseStreamEvent('{"type":"meta"}')).toEqual({
      type: 'meta',
      selected: [],
      routerReasoning: '',
      tier: 'kb-only',
      persona: undefined,
      depth: undefined
    });
  });

  it('reads a tool event and rejects one with an unknown status', () => {
    expect(
      parseStreamEvent(
        '{"type":"tool","name":"read_source_file","input":{"repo":"r"},"status":"done"}'
      )
    ).toEqual({ type: 'tool', name: 'read_source_file', input: { repo: 'r' }, status: 'done' });
    expect(parseStreamEvent('{"type":"tool","name":"x","status":"queued"}')).toBeNull();
  });

  it('reads done with its usage and the truncated flag', () => {
    expect(
      parseStreamEvent('{"type":"done","usage":{"input_tokens":10},"truncated":true}')
    ).toEqual({
      type: 'done',
      usage: { input_tokens: 10 },
      truncated: true
    });
    expect(parseStreamEvent('{"type":"done"}')).toEqual({
      type: 'done',
      usage: undefined,
      truncated: false
    });
  });

  it('reads what the answer actually used from done, and ignores an unknown value', () => {
    expect(parseStreamEvent('{"type":"done","tier":"needs-source"}')).toMatchObject({ tier: 'needs-source' });
    expect(parseStreamEvent('{"type":"done","tier":"other"}')).not.toHaveProperty('tier');
  });

  it('reads a screen-design artifact, and rejects one without an id or a design', () => {
    const artifact = {
      kind: 'screen-design',
      id: 'a1',
      title: 'Record an interpreter',
      screens: 3,
      design: { title: 'Record an interpreter', screens: [] }
    };
    expect(parseStreamEvent(JSON.stringify({ type: 'artifact', artifact }))).toEqual({
      type: 'artifact',
      artifact
    });
    expect(
      parseStreamEvent(JSON.stringify({ type: 'artifact', artifact: { ...artifact, id: '' } }))
    ).toBeNull();
    expect(
      parseStreamEvent(JSON.stringify({ type: 'artifact', artifact: { ...artifact, design: [] } }))
    ).toBeNull();
    expect(parseStreamEvent('{"type":"artifact"}')).toBeNull();
  });

  it('defaults the characters to discard on retry and interim to zero', () => {
    expect(parseStreamEvent('{"type":"retry","message":"dropped"}')).toEqual({
      type: 'retry',
      message: 'dropped',
      discardText: 0,
      discardThinking: 0
    });
    expect(parseStreamEvent('{"type":"interim","discardText":-4}')).toEqual({
      type: 'interim',
      discardText: 0
    });
  });

  it('reads error and notice messages', () => {
    expect(parseStreamEvent('{"type":"error","message":"boom"}')).toEqual({
      type: 'error',
      message: 'boom'
    });
    expect(parseStreamEvent('{"type":"notice","message":"held back"}')).toEqual({
      type: 'notice',
      message: 'held back'
    });
  });

  it('returns null for anything that is not an event object', () => {
    expect(parseStreamEvent('[]')).toBeNull();
    expect(parseStreamEvent('null')).toBeNull();
    expect(parseStreamEvent('"delta"')).toBeNull();
  });
});
