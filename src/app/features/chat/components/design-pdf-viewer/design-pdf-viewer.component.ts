import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  signal,
  viewChild
} from '@angular/core';
import { PdkButton, PdkMarginDirective, PdkTypographyDirective } from '@cpp/pdk';
import { PdfViewerModule } from 'ng2-pdf-viewer';

// pdf.js loads its worker and character maps from public CDNs unless told otherwise; ours are
// copied into assets by angular.json. Set before the first viewer is created: this file is only
// loaded with the viewer (a deferred chunk).
(window as unknown as PdfJsWindow).pdfWorkerSrc = 'assets/pdfjs/pdf.worker.min.mjs';

interface PdfJsWindow {
  pdfWorkerSrc: string;
}

const ZOOM_STEP = 0.25;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;

// The PDF is drawn by pdf.js in the page, as cpp-ui-bulkscan's cpp-pdf-viewer does, not by the
// browser's own viewer in a frame: managed browsers may turn that off, and it needs a CSP that
// allows blob: frames.
// Every page is shown, one under the other. pdf.js requires its scroll container to be absolutely
// positioned, so the sheet is sized to the pages pdf.js drew (after each page renders, so zoom
// resizes it too) and the page scrolls normally — no box with a scroll bar of its own.
@Component({
  selector: 'design-pdf-viewer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PdfViewerModule, PdkButton, PdkMarginDirective, PdkTypographyDirective],
  template: `
    <pdk-button-group>
      <button
        pdk-button="secondary"
        type="button"
        [disabled]="zoom() <= minZoom"
        (click)="zoomBy(-step)"
      >
        Zoom out
      </button>
      <button
        pdk-button="secondary"
        type="button"
        [disabled]="zoom() >= maxZoom"
        (click)="zoomBy(step)"
      >
        Zoom in
      </button>
    </pdk-button-group>
    <p pdk-typography="body-small" pdk-margin-bottom="2" aria-live="polite">
      Zoom {{ zoomPercent() }}%
    </p>
    <div
      #sheet
      class="sheet"
      role="region"
      [class.sizing]="!height()"
      [style.height.px]="height()"
      [attr.aria-label]="title()"
    >
      <pdf-viewer
        [src]="source()"
        [show-all]="true"
        [original-size]="false"
        [fit-to-page]="true"
        [zoom]="zoom()"
        [render-text]="true"
        [autoresize]="true"
        [c-maps-url]="cMapsUrl"
        (page-rendered)="fitToPages()"
        (error)="failed.set(true)"
      />
    </div>
    @if (failed()) {
      <p pdk-typography="body">The PDF could not be shown here. Download it to open it.</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .sheet {
      box-sizing: content-box;
      border: 1px solid #b1b4b6;
      margin-bottom: 20px;
    }
    .sizing {
      aspect-ratio: 1.414 / 1;
    }
    pdf-viewer {
      height: 100%;
    }
    :host ::ng-deep .ng2-pdf-viewer-container {
      overflow-y: hidden;
    }
  `
})
export class DesignPdfViewerComponent {
  readonly data = input.required<Uint8Array>();
  readonly title = input('');

  readonly zoom = signal(1);
  readonly height = signal<number | null>(null);
  readonly failed = signal(false);
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));

  readonly step = ZOOM_STEP;
  readonly minZoom = MIN_ZOOM;
  readonly maxZoom = MAX_ZOOM;
  readonly cMapsUrl = 'assets/pdfjs/cmaps/';

  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');

  // A copy each time: pdf.js transfers the bytes to its worker, which empties the buffer it got.
  // isEvalSupported: false is the CVE-2024-4367 mitigation (ng2-pdf-viewer also sets it).
  readonly source = computed(() => ({ data: this.data().slice(), isEvalSupported: false }));

  zoomBy(delta: number): void {
    this.zoom.set(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom() + delta)));
  }

  // The sheet ends at the last page's bottom edge, plus room for a horizontal scroll bar (zoomed
  // in). The measure must not depend on the height it sets, or each page pdf.js draws moves the
  // sheet again and the whole page jumps: so it is the page's own box (pdf.js gives pages a
  // negative bottom margin, so `.pdfViewer`'s height is not it), and the container never scrolls
  // vertically (`overflow-y: hidden` below), so no scroll bar comes and goes to change its width.
  fitToPages(): void {
    const container = this.sheet().nativeElement.querySelector<HTMLElement>(
      '.ng2-pdf-viewer-container'
    );
    const last = container?.querySelector<HTMLElement>('.pdfViewer > .page:last-child');
    if (!container || !last?.offsetHeight) return;
    const scrollBar = container.offsetHeight - container.clientHeight;
    this.height.set(last.offsetTop + last.offsetHeight + scrollBar);
  }
}
