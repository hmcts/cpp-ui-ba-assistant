import { TestBed } from '@angular/core/testing';
import { AnswerBodyComponent } from './answer-body.component';

jest.mock('mermaid', () => ({
  __esModule: true,
  default: { initialize: jest.fn(), render: jest.fn().mockResolvedValue({ svg: '<svg></svg>' }) }
}));

describe('AnswerBodyComponent', () => {
  afterEach(() => jest.restoreAllMocks());

  const render = (markdown: string) => {
    const fixture = TestBed.createComponent(AnswerBodyComponent);
    fixture.componentRef.setInput('markdown', markdown);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it("renders the answer's Markdown", () => {
    const host = render('## Impact\n\n| Context | Change |\n|---|---|\n| hearing | new field |');
    expect(host.querySelector('h3.govuk-heading-s')?.textContent).toBe('Impact');
    expect(host.querySelector('table td')?.textContent).toBe('hearing');
  });

  it('strips script from model-written HTML (Angular sanitises the binding)', () => {
    // Angular warns when it strips content; that is what this test expects.
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = render('Hello <script>alert(1)</script><img src="x" onerror="alert(1)">');
    expect(host.querySelector('script')).toBeNull();
    expect(host.querySelector('img')?.getAttribute('onerror')).toBeNull();
  });

  it("keeps a cited link's new-tab attributes through Angular's sanitiser", () => {
    const link = render(
      '[H.java:42](https://github.com/hmcts/r/blob/abc/H.java#L42)'
    ).querySelector('a');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.className).toBe('govuk-link');
  });
});
