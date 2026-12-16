import { AnswerDepth } from '../../../shared/model/api.model';

interface DepthOption {
  value: AnswerDepth;
  label: string;
  hint: string;
}

export const DEPTH_OPTIONS: readonly DepthOption[] = [
  {
    value: 'quick',
    label: 'Quick',
    hint: 'Knowledge base only: fastest and cheapest, but it may lag the code.'
  },
  {
    value: 'standard',
    label: 'Standard',
    hint: 'Decided per question: the knowledge base for concepts, the code when needed.'
  },
  {
    value: 'deep',
    label: 'In depth',
    hint: 'Checks the code and history one step further: slower, about 2–3× the cost.'
  }
];

export const depthOption = (depth: AnswerDepth): DepthOption =>
  DEPTH_OPTIONS.find((d) => d.value === depth) ?? DEPTH_OPTIONS[1];
