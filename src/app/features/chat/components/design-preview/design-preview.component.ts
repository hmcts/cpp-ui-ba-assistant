import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  PdkButton,
  PdkMarginDirective,
  PdkTypographyDirective,
  PdkWarningTextComponent
} from '@cpp/pdk';
import { DesignArtifact } from '../../../../shared/model/api.model';
import { DesignPdf } from '../../model/chat.model';
import { DesignPdfViewerComponent } from '../design-pdf-viewer/design-pdf-viewer.component';

export const designFileName = (title: string): string =>
  `${
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'screen-design'
  }.pdf`;

// The viewer (pdf.js, ~1 MB) is a deferred chunk: it loads the first time a design is shown.
@Component({
  selector: 'design-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DesignPdfViewerComponent,
    PdkButton,
    PdkMarginDirective,
    PdkTypographyDirective,
    PdkWarningTextComponent
  ],
  template: `
    @let design = artifact();
    @let file = pdf();
    <section [attr.aria-label]="'Screen design: ' + design.title" pdk-margin-bottom="6">
      <h3 pdk-typography="heading-medium" pdk-margin-bottom="1">
        Screen design: {{ design.title }}
      </h3>
      <p pdk-typography="body-small" class="hint">
        {{ design.screens }} {{ design.screens === 1 ? 'screen' : 'screens' }} · PDF
      </p>
      @switch (file?.status) {
        @case ('ready') {
          @defer (on immediate) {
            <design-pdf-viewer [data]="file!.data!" [title]="'Screen design: ' + design.title" />
          } @placeholder {
            <p pdk-typography="body">Opening the PDF…</p>
          }
          <a pdk-button="secondary" [href]="file?.href" [attr.download]="fileName()">
            Download the PDF
          </a>
        }
        @case ('error') {
          <pdk-warning-text [error]="true">
            The design could not be drawn: {{ file?.error }}
          </pdk-warning-text>
        }
        @default {
          <p pdk-typography="body" role="status">Drawing the screen design…</p>
        }
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .hint {
      color: #505a5f;
    }
  `
})
export class DesignPreviewComponent {
  readonly artifact = input.required<DesignArtifact>();
  readonly pdf = input<DesignPdf>();

  readonly fileName = computed(() => designFileName(this.artifact().title));
}
