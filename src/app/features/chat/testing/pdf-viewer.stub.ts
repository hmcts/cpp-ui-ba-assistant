import { Component, input, output } from '@angular/core';

/* eslint-disable @angular-eslint/no-input-rename, @angular-eslint/no-output-rename, @angular-eslint/no-output-native */
// Stands in for ng2-pdf-viewer in every unit test (test-setup.ts): jsdom has no canvas or workers
// for pdf.js. Its bindings copy ng2-pdf-viewer's names (`show-all`, `after-load-complete`, `error`).
// Its template copies the two elements our viewer measures (pdf.js's container and page list).
@Component({
  selector: 'pdf-viewer',
  template: '<div class="ng2-pdf-viewer-container"><div class="pdfViewer"></div></div>'
})
export class PdfViewerStubComponent {
  readonly src = input<unknown>();
  readonly page = input<number>();
  readonly zoom = input<number>();
  readonly showAll = input<boolean>(true, { alias: 'show-all' });
  readonly originalSize = input<boolean>(true, { alias: 'original-size' });
  readonly fitToPage = input<boolean>(false, { alias: 'fit-to-page' });
  readonly renderText = input<boolean>(true, { alias: 'render-text' });
  readonly autoresize = input<boolean>(true);
  readonly cMapsUrl = input<string>('', { alias: 'c-maps-url' });
  readonly afterLoadComplete = output<{ numPages: number }>({ alias: 'after-load-complete' });
  readonly pageRendered = output<unknown>({ alias: 'page-rendered' });
  readonly error = output<unknown>();
}

export const PdfViewerModule = [PdfViewerStubComponent];
