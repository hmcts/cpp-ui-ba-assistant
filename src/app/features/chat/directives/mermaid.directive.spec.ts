import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { flushAsync } from '../testing/fixtures';
import { MermaidDirective } from './mermaid.directive';

const mockMermaid = { initialize: jest.fn(), render: jest.fn() };
jest.mock('mermaid', () => ({ __esModule: true, default: mockMermaid }));

@Component({
  imports: [MermaidDirective],
  template: `<div [innerHTML]="html()" [mermaidDiagrams]="complete()"></div>`
})
class HostComponent {
  readonly html = signal('');
  readonly complete = signal(false);
}

const DIAGRAM = '<pre><code class="language-mermaid">graph LR; a--&gt;b</code></pre>';

describe('MermaidDirective', () => {
  const render = async (html: string, complete: boolean) => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.html.set(html);
    fixture.componentInstance.complete.set(complete);
    fixture.detectChanges();
    await flushAsync();
    await flushAsync();
    return fixture;
  };

  beforeEach(() => {
    mockMermaid.render.mockReset();
    mockMermaid.render.mockResolvedValue({ svg: '<svg data-test="diagram"></svg>' });
  });

  it('leaves the code alone while the text is still streaming', async () => {
    const fixture = await render(DIAGRAM, false);
    expect(mockMermaid.render).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('code.language-mermaid')).not.toBeNull();
  });

  it('draws a diagram once the text is complete, keeping its source one click away', async () => {
    const fixture = await render(DIAGRAM, true);
    const host: HTMLElement = fixture.nativeElement;

    expect(mockMermaid.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ securityLevel: 'strict', startOnLoad: false })
    );
    expect(mockMermaid.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-\d+$/),
      'graph LR; a-->b'
    );
    expect(host.querySelector('figure.mermaid-diagram svg')).not.toBeNull();
    expect(host.querySelector('.mermaid-source pre')?.textContent).toBe('graph LR; a-->b');
    expect(host.querySelector('code.language-mermaid')).toBeNull();
  });

  it('keeps the code, with a note, when mermaid cannot draw it', async () => {
    mockMermaid.render.mockRejectedValue(new Error('Parse error'));
    const fixture = await render(DIAGRAM, true);
    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelector('code.language-mermaid')).not.toBeNull();
    expect(host.querySelector('.mermaid-failed')?.textContent).toContain('could not be drawn');
  });

  it('does nothing when there is no diagram', async () => {
    await render('<p>No diagrams here.</p><pre><code class="language-ts">x</code></pre>', true);
    expect(mockMermaid.render).not.toHaveBeenCalled();
  });
});
