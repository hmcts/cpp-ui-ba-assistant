import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import {
  PdkListDirective,
  PdkMarginDirective,
  PdkTypographyDirective,
  PdkWarningTextComponent
} from '@cpp/pdk';
import { ConversationExchangeComponent } from '../../components/conversation-exchange/conversation-exchange.component';
import { QuestionComposerComponent } from '../../components/question-composer/question-composer.component';
import { SampleQuestionsComponent } from '../../components/sample-questions/sample-questions.component';
import { SettingsPanelComponent } from '../../components/settings-panel/settings-panel.component';
import { StickToBottomDirective } from '../../directives/stick-to-bottom.directive';
import {
  ExportFormat,
  conversationMarkdown,
  exportFileName
} from '../../utils/conversation-export';
import { BaApiService } from '../../../../core/services/ba-api.service';
import { saveFile } from '../../../../core/utils/save-file';
import { ConversationService } from '../../services/conversation.service';
import { DesignPdfService } from '../../services/design-pdf.service';
import { SampleQuestion } from '../../model/sample-question';
import { PreferencesService } from '../../services/preferences.service';
import { ServerSettingsService } from '../../services/server-settings.service';

export const SAMPLE_QUESTIONS: readonly SampleQuestion[] = [
  { text: 'Does the CRO number appear in the UI?', persona: 'business-analyst' },
  {
    text: 'Draw a diagram that demonstrates how Common Platform works today.',
    persona: 'business-analyst'
  },
  { text: 'What happens when a hearing is resulted, end to end?', persona: 'business-analyst' },
  {
    text: 'When was the SPI (police interface) error-correction page introduced? Provide the Jira tickets that describe it.',
    persona: 'business-analyst'
  },
  {
    text: 'Write acceptance criteria for recording an interpreter requirement (language + reason) for a defendant in cpp-context-hearing.',
    persona: 'business-analyst'
  },
  { text: 'Create a wireframe to handle bulk resulting of cases.', persona: 'ux-designer' }
];

@Component({
  selector: 'chat-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ConversationExchangeComponent,
    PdkListDirective,
    PdkMarginDirective,
    PdkTypographyDirective,
    PdkWarningTextComponent,
    QuestionComposerComponent,
    SampleQuestionsComponent,
    SettingsPanelComponent,
    StickToBottomDirective
  ],
  template: `
    <h1 pdk-typography="heading-large" pdk-margin-bottom="4">AI-Assisted Business Analyst</h1>
    @if (settings.refusal(); as refusal) {
      <pdk-warning-text [error]="true" role="alert">{{ refusal }}</pdk-warning-text>
    }
    <p pdk-typography="body-lead">
      This is your live documentation for Common Platform, built from its code, its change history
      and a curated knowledge base.
    </p>
    <p pdk-typography="body">Use it to:</p>
    <ul pdk-list="bullet">
      <li>find out how something works today</li>
      <li>check when a feature was introduced, and which Jira tickets introduced or changed it</li>
      <li>see what a new requirement would touch, before any work starts</li>
      <li>work out the requirements for your next feature, and write its acceptance criteria</li>
      <li>
        design new or changed screens with the CPP design system, as a PDF (answer as the UX
        designer, in Settings)
      </li>
    </ul>
    <pdk-warning-text>
      Answers are written by AI. Check the documents and code they cite before you rely on them.
    </pdk-warning-text>

    <div class="panel">
      <settings-panel
        [personas]="settings.personas()"
        [persona]="prefs.persona()"
        [depth]="prefs.depth()"
        [serverConfig]="settings.serverConfig()"
        [loaded]="settings.loaded()"
        [docs]="settings.docs()"
        [busy]="conversation.busy()"
        (personaChange)="prefs.setPersona($event)"
        (depthChange)="prefs.setDepth($event)"
      />
    </div>

    <div class="panel panel--ends-with-margin">
      <section
        aria-label="Conversation"
        [stickToBottom]="conversation.exchanges()"
        [jumpOn]="conversation.exchanges().length"
      >
        @if (conversation.isEmpty()) {
          <sample-questions [questions]="samples" (pick)="pickSample($event)" />
        }
        @for (exchange of conversation.exchanges(); track exchange.id) {
          <conversation-exchange
            [exchange]="exchange"
            [personaLabel]="settings.personaLabel(exchange.answer.persona)"
            [busy]="conversation.busy()"
            [designPdfs]="designs.pdfs()"
            (reask)="reaskInDepth($event)"
          />
        }
      </section>

      <question-composer
        [(draft)]="draft"
        [busy]="conversation.busy()"
        [canStartNew]="!conversation.isEmpty()"
        [canExport]="!conversation.isEmpty() && !conversation.busy()"
        [exportingPdf]="exportingPdf()"
        [exportError]="exportError()"
        [personaLabel]="prefs.personaOption()?.label"
        [depth]="prefs.depth()"
        (ask)="ask($event)"
        (newSession)="newSession()"
        (exportConversation)="exportConversation($event)"
      />
    </div>
  `,
  // Panels with a light grey border: no PDK component draws one. GOV.UK's border colour and
  // spacing scale (15px on phones, 30px from tablet up).
  styles: `
    :host {
      display: block;
    }
    .panel {
      border: 1px solid #b1b4b6;
      padding: 15px;
      margin-bottom: 30px;
    }
    @media (min-width: 40.0625em) {
      .panel {
        padding: 30px;
      }
    }
    /* Ends in GOV.UK buttons or warning text, whose own bottom margin is the panel's padding. */
    .panel--ends-with-margin {
      padding-bottom: 0;
    }
  `
})
export class ChatContainer {
  readonly conversation = inject(ConversationService);
  readonly settings = inject(ServerSettingsService);
  readonly prefs = inject(PreferencesService);
  readonly designs = inject(DesignPdfService);
  private readonly document = inject(DOCUMENT);
  private readonly api = inject(BaApiService);

  readonly exportingPdf = signal(false);
  readonly exportError = signal<string | undefined>(undefined);

  readonly samples = SAMPLE_QUESTIONS;
  readonly draft = signal('');

  constructor() {
    // A design is printed as soon as its answer brings it.
    effect(() => {
      const artifacts = this.conversation.exchanges().flatMap((e) => e.answer.artifacts);
      untracked(() => artifacts.forEach((a) => this.designs.load(a)));
    });
  }

  pickSample(sample: SampleQuestion): void {
    this.prefs.setPersona(sample.persona);
    this.draft.set(sample.text);
  }

  ask(question: string): void {
    this.draft.set('');
    this.conversation.ask(question, { persona: this.persona(), depth: this.prefs.depth() });
  }

  reaskInDepth(exchangeId: number): void {
    this.conversation.reaskInDepth(exchangeId, this.persona());
  }

  // The PDF is printed by the server from the same Markdown, so both formats say the same thing.
  exportConversation(format: ExportFormat): void {
    const now = new Date();
    const markdown = conversationMarkdown(
      this.conversation.exchanges(),
      (id) => this.settings.personaLabel(id),
      now
    );
    this.exportError.set(undefined);
    if (format === 'markdown') {
      const file = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      saveFile(this.document, exportFileName(now, 'markdown'), file);
      return;
    }
    this.exportingPdf.set(true);
    this.api.conversationPdf(markdown).subscribe({
      next: (pdf) => {
        this.exportingPdf.set(false);
        const file = new Blob([pdf], { type: 'application/pdf' });
        saveFile(this.document, exportFileName(now, 'pdf'), file);
      },
      error: (err: unknown) => {
        this.exportingPdf.set(false);
        this.exportError.set(err instanceof Error ? err.message : String(err));
      }
    });
  }

  newSession(): void {
    this.conversation.newSession();
    this.designs.clear();
    this.exportError.set(undefined);
    this.draft.set('');
  }

  private persona(): string | undefined {
    return this.prefs.persona() || undefined;
  }
}
