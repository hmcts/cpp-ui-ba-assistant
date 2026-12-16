import {
  ANSWER_DEPTHS,
  AnswerDepth,
  DesignArtifact,
  StreamEvent,
  ToolStatus
} from '../../shared/model/api.model';

interface SseFrames {
  events: StreamEvent[];
  /** After the last complete frame: a frame can span network chunks. */
  rest: string;
}

type Json = Record<string, unknown>;

const TOOL_STATUSES: readonly ToolStatus[] = ['running', 'done', 'error'];

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
const depth = (value: unknown): AnswerDepth | undefined => ANSWER_DEPTHS.find((d) => d === value);

const isRecord = (value: unknown): value is Json =>
  !!value && typeof value === 'object' && !Array.isArray(value);

// A design is kept only when it is whole: the UI sends it back to be printed and revised.
const designArtifact = (value: unknown): DesignArtifact | null => {
  if (!isRecord(value) || value['kind'] !== 'screen-design' || !isRecord(value['design']))
    return null;
  const id = text(value['id']);
  return id
    ? {
        kind: 'screen-design',
        id,
        title: text(value['title']),
        screens: count(value['screens']),
        design: value['design']
      }
    : null;
};

// Missing fields get a neutral value (empty text, zero characters to discard), so the rest of the
// app never has to guard them. Anything not a known event is null.
export const parseStreamEvent = (payload: string): StreamEvent | null => {
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const e = raw as Json;
  switch (e['type']) {
    case 'meta':
      return {
        type: 'meta',
        selected: Array.isArray(e['selected'])
          ? e['selected'].filter((f) => typeof f === 'string')
          : [],
        routerReasoning: text(e['routerReasoning']),
        tier: e['tier'] === 'needs-source' ? 'needs-source' : 'kb-only',
        persona: typeof e['persona'] === 'string' ? e['persona'] : undefined,
        depth: depth(e['depth'])
      };
    case 'thinking':
      return { type: 'thinking', text: text(e['text']) };
    case 'delta':
      return { type: 'delta', text: text(e['text']) };
    case 'tool': {
      const status = TOOL_STATUSES.find((s) => s === e['status']);
      return status ? { type: 'tool', name: text(e['name']), input: e['input'], status } : null;
    }
    case 'done':
      return {
        type: 'done',
        usage:
          e['usage'] && typeof e['usage'] === 'object'
            ? (e['usage'] as Record<string, number | null>)
            : undefined,
        truncated: e['truncated'] === true,
        ...(e['tier'] === 'needs-source' || e['tier'] === 'kb-only' ? { tier: e['tier'] } : {})
      };
    case 'notice':
      return { type: 'notice', message: text(e['message']) };
    case 'error':
      return { type: 'error', message: text(e['message']) };
    case 'retry':
      return {
        type: 'retry',
        message: text(e['message']),
        discardText: count(e['discardText']),
        discardThinking: count(e['discardThinking'])
      };
    case 'interim':
      return { type: 'interim', discardText: count(e['discardText']) };
    case 'artifact': {
      const artifact = designArtifact(e['artifact']);
      return artifact ? { type: 'artifact', artifact } : null;
    }
    default:
      return null;
  }
};

// Comment frames (`: ping`, the server's heartbeat) carry no data and are skipped.
export const readSseFrames = (received: string): SseFrames => {
  const normalised = received.replace(/\r\n/g, '\n');
  const frames = normalised.split('\n\n');
  const rest = frames.pop() ?? '';
  const events: StreamEvent[] = [];
  for (const frame of frames) {
    const data = frame
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('\n');
    if (!data) continue;
    const event = parseStreamEvent(data);
    if (event) events.push(event);
  }
  return { events, rest };
};
