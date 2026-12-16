import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PdkButton,
  PdkForm,
  PdkHintComponent,
  PdkInput,
  PdkMarginDirective,
  PdkResizeDirective,
  PdkTagComponent,
  PdkTextInput,
  PdkVisuallyHiddenDirective,
  PdkWarningTextComponent
} from '@cpp/pdk';
import { AnswerDepth } from '../../../../shared/model/api.model';
import { depthOption } from '../../model/depth-options';
import { ExportFormat } from '../../utils/conversation-export';

const QUESTION_LINES = 8;

@Component({
  selector: 'question-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    PdkButton,
    PdkForm,
    PdkHintComponent,
    PdkInput,
    PdkMarginDirective,
    PdkResizeDirective,
    PdkTagComponent,
    PdkTextInput,
    PdkVisuallyHiddenDirective,
    PdkWarningTextComponent
  ],
  template: `
    <form pdk-form novalidate (validSubmit)="send()">
      <pdk-form-field label="Your question">
        <!-- Our own hint, not hintText, so the settings this question will be asked with (set in
             Settings) follow its text on the same line. Their labels are for screen readers
             only, as in each answer's header: with them the line would not fit. -->
        <div pdk-hint>
          Describe a requirement, or ask how a CPP context works. Enter sends; Shift+Enter starts a
          new line.
          <span class="asking-with">
            @if (personaLabel(); as persona) {
              <span pdk-visually-hidden>Answer as: </span>
              <pdk-tag
                condensed
                color="light-blue"
                pdk-margin-right="2"
                title="The persona the answer will be written as. Change it in Settings."
                >{{ persona }}</pdk-tag
              >
            }
            <span pdk-visually-hidden>{{
              personaLabel() ? ', reasoning effort: ' : 'Reasoning effort: '
            }}</span>
            <pdk-tag condensed color="yellow" [title]="depthHint()">{{ depthLabel() }}</pdk-tag>
          </span>
        </div>
        <!-- pdk-input loads the GOV.UK input styles; without it the browser's monospace shows. -->
        <textarea
          pdk-text-input
          pdk-input
          pdk-resize
          [minRows]="lines"
          [maxRows]="lines"
          id="question"
          name="question"
          [(ngModel)]="draft"
          [disabled]="busy()"
          (keydown.enter)="onEnter($event)"
        ></textarea>
      </pdk-form-field>
      <!-- Send on the right, the conversation's buttons on the left: the width of the form apart,
           so one is not clicked for the other (New session clears the conversation). Send comes
           first in the markup, so keyboard users reach it first at every width. -->
      <div class="actions">
        <button pdk-button type="submit" [disabled]="busy() || !draft().trim()">
          {{ busy() ? 'Working…' : 'Send' }}
        </button>
        <div class="conversation-actions">
          <button
            pdk-button="secondary"
            type="button"
            [disabled]="!canStartNew()"
            (click)="newSession.emit()"
          >
            New session
          </button>
          <button
            pdk-button="secondary"
            type="button"
            [disabled]="!canExport() || exportingPdf()"
            (click)="exportConversation.emit('pdf')"
          >
            {{ exportingPdf() ? 'Exporting…' : 'Export as PDF' }}
          </button>
          <button
            pdk-button="secondary"
            type="button"
            [disabled]="!canExport()"
            (click)="exportConversation.emit('markdown')"
          >
            Export as Markdown
          </button>
        </div>
      </div>
      @if (exportError(); as error) {
        <pdk-warning-text [error]="true" role="alert">
          The conversation could not be exported as a PDF: {{ error }}
        </pdk-warning-text>
      }
    </form>
  `,
  styles: `
    :host {
      display: block;
    }
    /* pdk-resize sets the height: govuk-input's fixed 2.5rem would make it one line. */
    textarea {
      width: 100%;
      box-sizing: border-box;
    }
    /* On a phone GOV.UK buttons are full width: they stack, Send first, with space between. */
    .actions {
      display: flex;
      flex-direction: row-reverse;
      justify-content: space-between;
    }
    .conversation-actions {
      display: flex;
      gap: 15px;
    }
    @media (max-width: 40.0525em) {
      .actions,
      .conversation-actions {
        flex-direction: column;
        gap: 20px;
      }
    }
    .asking-with {
      margin-left: 10px;
    }
  `
})
export class QuestionComposerComponent {
  readonly draft = model('');
  readonly busy = input(false);
  readonly canStartNew = input(false);
  readonly canExport = input(false);
  /** A PDF export is being printed by the server. */
  readonly exportingPdf = input(false);
  readonly exportError = input<string>();
  /** The persona the next question is asked as; unset while the server config loads. */
  readonly personaLabel = input<string>();
  readonly depth = input<AnswerDepth>('standard');

  readonly depthLabel = computed(() => depthOption(this.depth()).label);
  readonly depthHint = computed(
    () => `Depth: ${depthOption(this.depth()).hint} Change it in Settings.`
  );

  readonly ask = output<string>();
  readonly newSession = output<void>();
  readonly exportConversation = output<ExportFormat>();

  readonly lines = QUESTION_LINES;

  send(): void {
    const question = this.draft().trim();
    if (!question || this.busy()) return;
    this.ask.emit(question);
  }

  onEnter(event: Event): void {
    if ((event as KeyboardEvent).shiftKey) return;
    event.preventDefault();
    this.send();
  }
}
