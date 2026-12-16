// A copy of the backend's HTTP/SSE contract (cpp-context-ai-assisted-business-analyst:
// src/domain/model/conversation.ts, src/domain/ports/use-cases.ts, src/api/controllers/chat-request.ts,
// src/api/controllers/design.controller.ts, src/api/controllers/export.controller.ts).
// Change it only together with the backend.

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
  /** The designs this answer produced, sent back so a later question can revise them. */
  artifacts?: DesignArtifact[];
}

/** A screen design an answer produced (the UX designer persona). POST /api/designs/pdf prints it. */
export interface DesignArtifact {
  kind: 'screen-design';
  id: string;
  title: string;
  screens: number;
  design: Record<string, unknown>;
}

export type AnswerDepth = 'quick' | 'standard' | 'deep';

export const ANSWER_DEPTHS: readonly AnswerDepth[] = ['quick', 'standard', 'deep'];

export type AnswerTier = 'kb-only' | 'needs-source';

export interface ChatRequest {
  messages: ChatMessage[];
  persona?: string;
  depth: AnswerDepth;
}

export interface KbDocMeta {
  file: string;
  title: string;
  summary: string;
}

export interface KnowledgeCatalog {
  docs: KbDocMeta[];
}

export interface ServerConfig {
  answerModel: string;
  kbOnlyModel: string;
  routerModel: string;
  maxTokens: number;
  maxToolIters: number;
}

export interface PersonaOption {
  id: string;
  label: string;
  description: string;
}

export interface AppConfig {
  defaults: ServerConfig;
  provider: string;
  personas: PersonaOption[];
  defaultPersona: string;
}

export type TokenUsage = Record<string, number | null>;

export type ToolStatus = 'running' | 'done' | 'error';

export interface MetaEvent {
  type: 'meta';
  selected: string[];
  routerReasoning: string;
  tier: AnswerTier;
  // Optional: the SSE parser treats each event as untrusted and keeps the asked value when one is missing.
  persona?: string;
  depth?: AnswerDepth;
}

export interface ThinkingEvent {
  type: 'thinking';
  text: string;
}

export interface DeltaEvent {
  type: 'delta';
  text: string;
}

export interface ToolEvent {
  type: 'tool';
  name: string;
  input: unknown;
  status: ToolStatus;
}

export interface DoneEvent {
  type: 'done';
  usage?: TokenUsage;
  /** The last turn hit the output-token limit. The server also sends a notice saying so. */
  truncated?: boolean;
  /** What the answer actually used — `needs-source` once it read the source or git, else `kb-only`. Replaces the planned tier from `meta`. */
  tier?: AnswerTier;
}

export interface NoticeEvent {
  type: 'notice';
  message: string;
}

export interface ErrorEvent {
  type: 'error';
  message: string;
}

/** A model turn failed mid-stream and is re-run: drop exactly the characters it had streamed. */
export interface RetryEvent {
  type: 'retry';
  message: string;
  discardText: number;
  discardThinking: number;
}

/** The last `discardText` characters of answer text were working notes before a tool call. */
export interface InterimEvent {
  type: 'interim';
  discardText: number;
}

export interface ArtifactEvent {
  type: 'artifact';
  artifact: DesignArtifact;
}

export type StreamEvent =
  | MetaEvent
  | ThinkingEvent
  | DeltaEvent
  | ToolEvent
  | DoneEvent
  | NoticeEvent
  | ErrorEvent
  | RetryEvent
  | InterimEvent
  | ArtifactEvent;
