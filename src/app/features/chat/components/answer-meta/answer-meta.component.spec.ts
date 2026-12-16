import { TestBed } from '@angular/core/testing';
import { AnswerMetaComponent } from './answer-meta.component';

describe('AnswerMetaComponent', () => {
  const render = (inputs: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(AnswerMetaComponent);
    Object.entries({ depth: 'standard', ...inputs }).forEach(([k, v]) =>
      fixture.componentRef.setInput(k, v)
    );
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return Array.from(host.querySelectorAll('pdk-tag')).map((t) => t.textContent?.trim());
  };

  it('shows nothing for a standard answer still waiting for the router', () => {
    expect(render({})).toEqual([]);
  });

  it('shows how the answer was produced and the documents it was given', () => {
    expect(
      render({
        reasked: true,
        persona: 'Developer',
        depth: 'deep',
        tier: 'needs-source',
        selected: ['05-results.md', '07-listing.md']
      })
    ).toEqual([
      'Re-asked in depth',
      'Developer',
      'In depth',
      'Checked the code',
      '05-results.md',
      '07-listing.md'
    ]);
  });

  it('says when the knowledge base alone answered, and hides the standard depth', () => {
    expect(render({ tier: 'kb-only', depth: 'standard' })).toEqual(['Knowledge base only']);
    expect(render({ depth: 'quick' })).toEqual(['Quick']);
  });
});
