import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  PdkAlertComponent,
  PdkButton,
  PdkDetailsSummary,
  PdkDividerComponent,
  PdkInsetTextComponent,
  PdkMarginDirective,
  PdkTypographyDirective,
  PdkWarningTextComponent
} from '@cpp/pdk';
import { DesignPdf, Exchange } from '../../model/chat.model';
import { depthOption } from '../../model/depth-options';
import { AnswerBodyComponent } from '../answer-body/answer-body.component';
import { AnswerMetaComponent } from '../answer-meta/answer-meta.component';
import { DesignPreviewComponent } from '../design-preview/design-preview.component';
import { ToolActivityComponent } from '../tool-activity/tool-activity.component';

// Inset text marks the question and nothing else (notices are pdk-alerts), so questions and
// answers stay easy to tell apart.
@Component({
  selector: 'conversation-exchange',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AnswerBodyComponent,
    AnswerMetaComponent,
    DesignPreviewComponent,
    PdkAlertComponent,
    PdkButton,
    PdkDetailsSummary,
    PdkDividerComponent,
    PdkInsetTextComponent,
    PdkMarginDirective,
    PdkTypographyDirective,
    PdkWarningTextComponent,
    ToolActivityComponent
  ],
  template: `
    @let a = exchange().answer;
    <article>
      <pdk-inset-text>
        <span pdk-typography="caption-medium">Your question</span>
        <!-- .question keeps the question's line breaks (pre-wrap), so no whitespace may sit
             around the text: keep it on one line, unformatted. -->
        <!-- prettier-ignore -->
        <h2 pdk-typography="heading-small" pdk-margin-bottom="0" class="question">{{ exchange().question }}</h2>
      </pdk-inset-text>

      <answer-meta
        [reasked]="exchange().reasked"
        [persona]="personaLabel()"
        [depth]="a.depth"
        [tier]="a.tier"
        [selected]="a.selected"
      />

      @if (a.tools.length) {
        <tool-activity [tools]="a.tools" />
      }

      @if (a.thinking) {
        <details pdk-details pdk-margin-bottom="4">
          <summary>Reasoning</summary>
          <pdk-details-text
            ><div class="reasoning">{{ a.thinking }}</div></pdk-details-text
          >
        </details>
      }

      @for (notice of a.notices; track $index) {
        <!-- The margin goes on a wrapper, as cpp-ui-courtscheduler does: the alert host takes none. -->
        <div pdk-margin-bottom="4">
          <pdk-alert type="notice" icon="true">{{ notice }}</pdk-alert>
        </div>
      }

      @if (a.streaming && !a.content) {
        <p pdk-typography="body" role="status">Working on the answer…</p>
      }

      <answer-body [markdown]="a.content" [complete]="!a.streaming" />

      @for (artifact of a.artifacts; track artifact.id) {
        <design-preview [artifact]="artifact" [pdf]="designPdfs()[artifact.id]" />
      }

      @if (a.error) {
        <pdk-warning-text [error]="true">{{ a.error }}</pdk-warning-text>
      }

      @if (a.usage) {
        <p pdk-typography="body-xsmall" class="usage">
          Tokens: {{ a.usage['input_tokens'] ?? 0 }} in · {{ a.usage['output_tokens'] ?? 0 }} out ·
          {{ a.usage['cache_read_input_tokens'] ?? 0 }} read from cache
        </p>
      }

      @if (canReask()) {
        <button
          pdk-button="secondary"
          type="button"
          [disabled]="busy()"
          [title]="deepHint"
          (click)="reask.emit(exchange().id)"
        >
          Re-ask in depth
        </button>
      }
      <pdk-divider />
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .question,
    .reasoning {
      white-space: pre-wrap;
    }
    .usage {
      color: #505a5f;
    }
  `
})
export class ConversationExchangeComponent {
  readonly exchange = input.required<Exchange>();
  readonly personaLabel = input<string>();
  readonly busy = input(false);
  readonly designPdfs = input<Record<string, DesignPdf>>({});
  readonly reask = output<number>();

  readonly canReask = computed(() => {
    const answer = this.exchange().answer;
    return !answer.streaming && answer.depth !== 'deep';
  });
  readonly deepHint = depthOption('deep').hint;
}
