import { TestBed } from '@angular/core/testing';
import { AnswerDepth, PersonaOption } from '../../../../shared/model/api.model';
import { SettingsPanelComponent } from './settings-panel.component';

const PERSONAS: PersonaOption[] = [
  { id: 'business-analyst', label: 'Business analyst', description: 'Business framing.' },
  { id: 'developer', label: 'Developer', description: 'Code-level detail.' }
];

describe('SettingsPanelComponent', () => {
  const render = (inputs: Record<string, unknown>) => {
    const fixture = TestBed.createComponent(SettingsPanelComponent);
    Object.entries(inputs).forEach(([k, v]) => fixture.componentRef.setInput(k, v));
    fixture.detectChanges();
    return fixture;
  };
  const text = (el: HTMLElement): string => el.textContent?.replace(/\s+/g, ' ') ?? '';

  it('offers the personas, with the chosen one described', () => {
    const fixture = render({ personas: PERSONAS, persona: 'developer' });
    expect(fixture.componentInstance.personaOptions()).toEqual([
      { value: 'business-analyst', label: 'Business analyst' },
      { value: 'developer', label: 'Developer' }
    ]);
    expect(fixture.componentInstance.personaHint()).toBe('Code-level detail.');
    expect(text(fixture.nativeElement)).toContain('Answer as');
  });

  it('offers the depths, with the chosen one described', () => {
    const fixture = render({ depth: 'deep' });
    expect(fixture.componentInstance.depthOptions.map((o) => o.label)).toEqual([
      'Quick',
      'Standard',
      'In depth'
    ]);
    expect(fixture.componentInstance.depthHint()).toContain('2–3× the cost');
    expect(text(fixture.nativeElement)).toContain('Reasoning effort');
  });

  it('emits a depth the user picks, and ignores anything else', () => {
    const fixture = render({});
    const depths: AnswerDepth[] = [];
    fixture.componentInstance.depthChange.subscribe((d) => depths.push(d));
    fixture.componentInstance.onDepth('quick');
    fixture.componentInstance.onDepth('bottomless');
    expect(depths).toEqual(['quick']);
  });

  it('keeps the depth choice when the server offers no personas', () => {
    expect(text(render({ personas: [] }).nativeElement)).toContain('Reasoning effort');
  });

  it('hides the persona choice when the server offers none', () => {
    expect(text(render({ personas: [] }).nativeElement)).not.toContain('Answer as');
  });

  it("shows the server's models and budgets read-only", () => {
    const fixture = render({
      loaded: true,
      serverConfig: {
        answerModel: 'sonnet-5',
        kbOnlyModel: 'haiku',
        routerModel: 'haiku-5-5',
        maxTokens: 16000,
        maxToolIters: 30
      }
    });
    const shown = text(fixture.nativeElement);
    expect(shown).toContain('sonnet-5');
    expect(shown).toContain('16000 tokens');
    expect(shown).toContain('30 per answer');
  });

  it('says whether the settings are loading or failed to load', () => {
    expect(text(render({ loaded: false }).nativeElement)).toContain(
      "Loading the server's settings"
    );
    expect(text(render({ loaded: true }).nativeElement)).toContain('could not be loaded');
  });

  it('lists the knowledge-base documents', () => {
    const fixture = render({ docs: [{ file: '07-listing.md', title: 'Listing', summary: 's' }] });
    expect(text(fixture.nativeElement)).toContain('Knowledge base (1 documents)');
    expect(text(fixture.nativeElement)).toContain('07-listing.md');
  });

  it('shows each title as plain text, without its prefix', () => {
    const fixture = render({
      docs: [
        {
          file: '05-context-results.md',
          title: 'Knowledge Base: `cpp-context-results` — legacy CQRS backend context',
          summary: 's'
        }
      ]
    });
    const key = (fixture.nativeElement as HTMLElement).querySelector('dt[pdk-summary-list-key]');
    expect(key?.textContent?.trim()).toBe('cpp-context-results — legacy CQRS backend context');
  });

  it('puts the documents in a labelled region that keyboard users can scroll', () => {
    const fixture = render({ docs: [{ file: '07-listing.md', title: 'Listing', summary: 's' }] });
    const region = (fixture.nativeElement as HTMLElement).querySelector('.kb-docs');
    expect(region?.getAttribute('tabindex')).toBe('0');
    expect(region?.getAttribute('role')).toBe('region');
    expect(region?.getAttribute('aria-label')).toBe('Knowledge base documents');
    expect(region?.querySelector('dl[pdk-summary-list]')).not.toBeNull();
  });
});
