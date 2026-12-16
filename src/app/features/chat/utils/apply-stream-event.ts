import { AnswerDepth, StreamEvent, ToolEvent } from '../../../shared/model/api.model';
import { Answer, ToolCall } from '../model/chat.model';
import { toolLabel } from './tool-label';

export const pendingAnswer = (depth: AnswerDepth): Answer => ({
  content: '',
  thinking: '',
  selected: [],
  routerReasoning: '',
  depth,
  tools: [],
  artifacts: [],
  notices: [],
  streaming: true
});

const dropLast = (text: string, n: number): string => text.slice(0, Math.max(0, text.length - n));

// A finishing call updates the latest running call with the same label.
const withTool = (tools: ToolCall[], event: ToolEvent): ToolCall[] => {
  const label = toolLabel(event.name, event.input);
  if (event.status !== 'running') {
    for (let i = tools.length - 1; i >= 0; i--) {
      if (tools[i].label === label && tools[i].status === 'running') {
        return tools.map((t, j) => (j === i ? { label, status: event.status } : t));
      }
    }
  }
  return [...tools, { label, status: event.status }];
};

// Notices and errors are kept out of `content`: `retry` and `interim` count characters the server
// streamed, and text the UI added in between would make them cut the wrong part.
export const applyStreamEvent = (answer: Answer, event: StreamEvent): Answer => {
  switch (event.type) {
    case 'meta':
      return {
        ...answer,
        selected: event.selected,
        routerReasoning: event.routerReasoning,
        tier: event.tier,
        persona: event.persona ?? answer.persona,
        depth: event.depth ?? answer.depth
      };
    case 'thinking':
      return { ...answer, thinking: answer.thinking + event.text };
    case 'delta':
      return { ...answer, content: answer.content + event.text };
    case 'tool':
      return { ...answer, tools: withTool(answer.tools, event) };
    case 'notice':
      return { ...answer, notices: [...answer.notices, event.message] };
    case 'interim': {
      const content = dropLast(answer.content, event.discardText);
      const notes = answer.content.slice(content.length).trim();
      const thinking = notes
        ? answer.thinking
          ? `${answer.thinking}\n\n${notes}`
          : notes
        : answer.thinking;
      return { ...answer, content, thinking };
    }
    case 'retry':
      return {
        ...answer,
        content: dropLast(answer.content, event.discardText),
        thinking: dropLast(answer.thinking, event.discardThinking)
      };
    case 'done':
      // `truncated` needs nothing here: the server also sends a notice. The badge becomes what the answer
      // actually did (read the source or not); the `meta` tier was only the plan.
      return { ...answer, usage: event.usage, tier: event.tier ?? answer.tier, streaming: false };
    case 'error':
      return { ...answer, error: event.message, streaming: false };
    case 'artifact':
      return { ...answer, artifacts: [...answer.artifacts, event.artifact] };
  }
};

export const settleAnswer = (answer: Answer): Answer =>
  answer.streaming ? { ...answer, streaming: false } : answer;
