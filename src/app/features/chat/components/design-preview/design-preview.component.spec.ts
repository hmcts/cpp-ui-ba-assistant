import { TestBed } from '@angular/core/testing';
import { DesignArtifact } from '../../../../shared/model/api.model';
import { DesignPdf } from '../../model/chat.model';
import { DesignPreviewComponent, designFileName } from './design-preview.component';

const artifact: DesignArtifact = {
  kind: 'screen-design',
  id: 'a1',
  title: 'Record a plea',
  screens: 3,
  design: {}
};

const render = (pdf?: DesignPdf): HTMLElement => {
  const fixture = TestBed.createComponent(DesignPreviewComponent);
  fixture.componentRef.setInput('artifact', artifact);
  fixture.componentRef.setInput('pdf', pdf);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
};

describe('DesignPreviewComponent', () => {
  it('names the design and says it is being drawn until the PDF arrives', () => {
    const el = render({ status: 'loading' });
    expect(el.querySelector('h3')?.textContent?.trim()).toBe('Screen design: Record a plea');
    expect(el.textContent).toContain('3 screens');
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Drawing the screen design');
  });

  it('shows the PDF in the page (pdf.js), with a download link named after the design', async () => {
    const fixture = TestBed.createComponent(DesignPreviewComponent);
    fixture.componentRef.setInput('artifact', artifact);
    fixture.componentRef.setInput('pdf', {
      status: 'ready',
      href: 'blob:x',
      data: new Uint8Array([1])
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('iframe')).toBeNull();
    expect(el.querySelector('design-pdf-viewer [role="region"]')?.getAttribute('aria-label')).toBe(
      'Screen design: Record a plea'
    );
    const link = el.querySelector('a');
    expect(link?.getAttribute('download')).toBe('record-a-plea.pdf');
    expect(link?.textContent?.trim()).toBe('Download the PDF');
  });

  it('says why when the design could not be drawn', () => {
    expect(render({ status: 'error', error: 'boom' }).textContent).toContain(
      'The design could not be drawn: boom'
    );
  });

  it('makes a safe file name from any title', () => {
    expect(designFileName("Update a defendant's details (v2)")).toBe(
      'update-a-defendant-s-details-v2.pdf'
    );
    expect(designFileName('!!!')).toBe('screen-design.pdf');
  });
});
