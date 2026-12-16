import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PdfViewerStubComponent } from '../../testing/pdf-viewer.stub';
import { DesignPdfViewerComponent } from './design-pdf-viewer.component';

describe('DesignPdfViewerComponent', () => {
  let fixture: ComponentFixture<DesignPdfViewerComponent>;
  let host: HTMLElement;
  const viewer = (): PdfViewerStubComponent =>
    fixture.debugElement.query(By.directive(PdfViewerStubComponent)).componentInstance;
  const button = (label: string): HTMLButtonElement =>
    Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === label
    ) as HTMLButtonElement;
  const sheet = (): HTMLElement => host.querySelector('.sheet') as HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(DesignPdfViewerComponent);
    fixture.componentRef.setInput('data', new Uint8Array([37, 80, 68, 70]));
    fixture.componentRef.setInput('title', 'Screen design: Record a plea');
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  it('gives pdf.js a copy of the bytes with eval off, and local character maps and worker', () => {
    const source = viewer().src() as { data: Uint8Array; isEvalSupported: boolean };
    expect(Array.from(source.data)).toEqual([37, 80, 68, 70]);
    expect(source.isEvalSupported).toBe(false);
    expect(viewer().cMapsUrl()).toBe('assets/pdfjs/cmaps/');
    expect((window as unknown as { pdfWorkerSrc: string }).pdfWorkerSrc).toBe(
      'assets/pdfjs/pdf.worker.min.mjs'
    );
  });

  it('shows every page, with no page buttons, in a labelled region', () => {
    expect(viewer().showAll()).toBe(true);
    expect(button('Next page')).toBeUndefined();
    expect(sheet().getAttribute('role')).toBe('region');
    expect(sheet().getAttribute('aria-label')).toBe('Screen design: Record a plea');
  });

  it('grows to the bottom of the last page pdf.js drew, so the page scrolls instead of a box', () => {
    expect(sheet().classList).toContain('sizing');
    const pages = host.querySelector('.pdfViewer') as HTMLElement;
    const page = (top: number, height: number): void => {
      const div = document.createElement('div');
      div.className = 'page';
      Object.defineProperty(div, 'offsetTop', { value: top });
      Object.defineProperty(div, 'offsetHeight', { value: height });
      pages.append(div);
    };
    page(1, 1190);
    page(1192, 1190);
    // `.pdfViewer` is shorter than its pages (pdf.js's negative page margin): not the measure.
    Object.defineProperty(pages, 'offsetHeight', { value: 2374 });
    viewer().pageRendered.emit({});
    fixture.detectChanges();
    expect(sheet().style.height).toBe('2382px');
    expect(sheet().classList).not.toContain('sizing');

    // The same pages give the same height: rendering another page does not move the sheet.
    viewer().pageRendered.emit({});
    fixture.detectChanges();
    expect(sheet().style.height).toBe('2382px');
  });

  it('zooms in steps, within limits, and says the zoom level', () => {
    expect(host.textContent).toContain('Zoom 100%');
    button('Zoom in').click();
    fixture.detectChanges();
    expect(viewer().zoom()).toBe(1.25);
    expect(host.textContent).toContain('Zoom 125%');
    for (let i = 0; i < 10; i++) button('Zoom out').click();
    fixture.detectChanges();
    expect(viewer().zoom()).toBe(0.5);
    expect(button('Zoom out').disabled).toBe(true);
  });

  it('says to download the PDF when pdf.js cannot show it', () => {
    viewer().error.emit(new Error('bad PDF'));
    fixture.detectChanges();
    expect(host.textContent).toContain('The PDF could not be shown here. Download it to open it.');
  });
});
