import {
  AnswerDepth,
  AnswerTier,
  DesignArtifact,
  TokenUsage,
  ToolStatus
} from '../../../shared/model/api.model';

export interface ToolCall {
  label: string;
  status: ToolStatus;
}

export interface Answer {
  /** Markdown. Working notes the model wrote before a tool call are moved to `thinking`. */
  content: string;
  thinking: string;
  selected: string[];
  routerReasoning: string;
  tier?: AnswerTier;
  persona?: string;
  /** As asked, until the server's `meta` event says otherwise. */
  depth: AnswerDepth;
  tools: ToolCall[];
  /** Screen designs the answer produced, in order. */
  artifacts: DesignArtifact[];
  notices: string[];
  usage?: TokenUsage;
  error?: string;
  streaming: boolean;
}

export interface Exchange {
  id: number;
  question: string;
  reasked: boolean;
  answer: Answer;
}

export interface AskOptions {
  /** Unset: the server answers as its default persona. */
  persona?: string;
  depth: AnswerDepth;
}

/** A design's PDF as the UI holds it: printed on demand, once per design. */
export interface DesignPdf {
  status: 'loading' | 'ready' | 'error';
  /** The PDF's bytes, for the in-page viewer (pdf.js). */
  data?: Uint8Array;
  /** An object URL of the PDF, for the download link. */
  href?: string;
  error?: string;
}
