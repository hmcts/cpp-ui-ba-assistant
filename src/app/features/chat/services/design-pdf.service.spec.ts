import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';
import { BaApiService } from '../../../core/services/ba-api.service';
import { DesignArtifact } from '../../../shared/model/api.model';
import { DesignPdfService } from './design-pdf.service';

const artifact = (id: string): DesignArtifact => ({
  kind: 'screen-design',
  id,
  title: id,
  screens: 1,
  design: { title: id }
});

describe('DesignPdfService', () => {
  let designPdf: jest.Mock;

  beforeEach(() => {
    designPdf = jest.fn();
    URL.createObjectURL = jest.fn(() => 'blob:pdf');
    URL.revokeObjectURL = jest.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: BaApiService, useValue: { designPdf } }]
    });
  });

  it('prints each design once: loading, then ready with an object URL', () => {
    const pdf = new Subject<ArrayBuffer>();
    designPdf.mockReturnValue(pdf);
    const service = TestBed.inject(DesignPdfService);

    service.load(artifact('a'));
    service.load(artifact('a'));
    expect(designPdf).toHaveBeenCalledTimes(1);
    expect(service.pdfs()['a'].status).toBe('loading');

    pdf.next(new Uint8Array([37, 80, 68, 70]).buffer);
    expect(service.pdfs()['a']).toMatchObject({ status: 'ready', href: 'blob:pdf' });
    expect(Array.from(service.pdfs()['a'].data ?? [])).toEqual([37, 80, 68, 70]);
  });

  it('keeps the reason when printing fails', () => {
    designPdf.mockReturnValue(throwError(() => new Error('does not check')));
    const service = TestBed.inject(DesignPdfService);
    service.load(artifact('b'));
    expect(service.pdfs()['b']).toEqual({ status: 'error', error: 'does not check' });
  });

  it('forgets every design, and frees its object URL, when cleared', () => {
    const pdf = new Subject<ArrayBuffer>();
    designPdf.mockReturnValue(pdf);
    const service = TestBed.inject(DesignPdfService);
    service.load(artifact('a'));
    pdf.next(new Uint8Array([37, 80, 68, 70]).buffer);

    service.clear();
    expect(service.pdfs()).toEqual({});
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:pdf');
  });
});
