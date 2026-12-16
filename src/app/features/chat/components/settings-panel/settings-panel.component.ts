import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PdkDetailsSummary,
  PdkForm,
  PdkMarginDirective,
  PdkSelectComponent,
  PdkSummaryList,
  PdkTypographyDirective,
  SelectOption
} from '@cpp/pdk';
import {
  ANSWER_DEPTHS,
  AnswerDepth,
  KbDocMeta,
  PersonaOption,
  ServerConfig
} from '../../../../shared/model/api.model';
import { DEPTH_OPTIONS, depthOption } from '../../model/depth-options';
import { kbDocTitle } from '../../utils/kb-doc-title';

@Component({
  selector: 'settings-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    PdkDetailsSummary,
    PdkForm,
    PdkMarginDirective,
    PdkSelectComponent,
    PdkSummaryList,
    PdkTypographyDirective
  ],
  template: `
    <details pdk-details pdk-margin-bottom="0">
      <summary>Settings</summary>
      <pdk-details-text>
        @if (personaOptions().length) {
          <pdk-form-field label="Answer as" [hintText]="personaHint()">
            <pdk-select
              id="persona"
              name="persona"
              [options]="personaOptions()"
              [ngModel]="persona()"
              (ngModelChange)="personaChange.emit($event)"
              [disabled]="busy()"
            ></pdk-select>
          </pdk-form-field>
        }
        <pdk-form-field label="Reasoning effort" [hintText]="depthHint()">
          <pdk-select
            id="depth"
            name="depth"
            [options]="depthOptions"
            [ngModel]="depth()"
            (ngModelChange)="onDepth($event)"
            [disabled]="busy()"
          ></pdk-select>
        </pdk-form-field>
        <p pdk-typography="body-small" pdk-margin-bottom="6">
          These apply from your next question and are remembered on this device.
        </p>

        <h2 pdk-typography="heading-small">What the server uses</h2>
        @if (serverConfig(); as server) {
          <dl pdk-summary-list>
            <div pdk-summary-list-item>
              <dt pdk-summary-list-key>Answer model</dt>
              <dd pdk-summary-list-value>
                {{ server.answerModel }} — questions that need the code or history
              </dd>
            </div>
            <div pdk-summary-list-item>
              <dt pdk-summary-list-key>Knowledge-base model</dt>
              <dd pdk-summary-list-value>
                {{ server.kbOnlyModel }} — when the knowledge base alone is enough
              </dd>
            </div>
            <div pdk-summary-list-item>
              <dt pdk-summary-list-key>Router model</dt>
              <dd pdk-summary-list-value>{{ server.routerModel }} — classifies each question</dd>
            </div>
            <div pdk-summary-list-item>
              <dt pdk-summary-list-key>Most output per model turn</dt>
              <dd pdk-summary-list-value>{{ server.maxTokens }} tokens</dd>
            </div>
            <div pdk-summary-list-item>
              <dt pdk-summary-list-key>Most code and history lookups</dt>
              <dd pdk-summary-list-value>{{ server.maxToolIters }} per answer</dd>
            </div>
          </dl>
          <p pdk-typography="body-small">
            These are set on the server and apply to every question.
          </p>
        } @else {
          <p pdk-typography="body-small">
            {{
              loaded()
                ? "The server's settings could not be loaded."
                : "Loading the server's settings…"
            }}
          </p>
        }

        @if (docs().length) {
          <details pdk-details>
            <summary>Knowledge base ({{ docs().length }} documents)</summary>
            <pdk-details-text>
              <!-- Focusable and labelled, so keyboard users can scroll it. -->
              <div class="kb-docs" tabindex="0" role="region" aria-label="Knowledge base documents">
                <dl pdk-summary-list pdk-margin-bottom="0">
                  @for (doc of docRows(); track doc.file) {
                    <div pdk-summary-list-item>
                      <dt pdk-summary-list-key>{{ doc.title }}</dt>
                      <dd pdk-summary-list-value>{{ doc.file }}</dd>
                    </div>
                  }
                </dl>
              </div>
            </pdk-details-text>
          </details>
        }
      </pdk-details-text>
    </details>
  `,
  // PDK has no scrolling container.
  styles: `
    .kb-docs {
      max-height: 400px;
      overflow-y: auto;
      padding-right: 15px;
    }
    .kb-docs:focus {
      outline: 3px solid #ffdd00;
      outline-offset: 0;
    }
  `
})
export class SettingsPanelComponent {
  readonly personas = input<PersonaOption[]>([]);
  readonly persona = input('');
  readonly depth = input<AnswerDepth>('standard');
  readonly serverConfig = input<ServerConfig | null>(null);
  readonly loaded = input(false);
  readonly docs = input<KbDocMeta[]>([]);
  readonly busy = input(false);
  readonly personaChange = output<string>();
  readonly depthChange = output<AnswerDepth>();

  readonly personaOptions = computed<SelectOption<string>[]>(() =>
    this.personas().map((p) => ({ value: p.id, label: p.label }))
  );
  readonly personaHint = computed(
    () => this.personas().find((p) => p.id === this.persona())?.description ?? ''
  );

  readonly docRows = computed<KbDocMeta[]>(() =>
    this.docs().map((doc) => ({ ...doc, title: kbDocTitle(doc.title) }))
  );

  readonly depthOptions: SelectOption<string>[] = DEPTH_OPTIONS.map((d) => ({
    value: d.value,
    label: d.label
  }));
  readonly depthHint = computed(() => depthOption(this.depth()).hint);

  onDepth(value: string): void {
    const depth = ANSWER_DEPTHS.find((d) => d === value);
    if (depth) this.depthChange.emit(depth);
  }
}
