import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

type Mermaid = typeof import('mermaid').default;

// Loaded lazily, once: mermaid is too large for the initial bundle. Diagram ids must be unique
// across the page, hence one sequence for all answers.
let mermaidLoader: Promise<Mermaid> | undefined;
let diagramSeq = 0;

const loadMermaid = (): Promise<Mermaid> => {
  mermaidLoader ??= import('mermaid').then((m) => {
    m.default.initialize({
      startOnLoad: false,
      // Diagram text comes from a model: keep mermaid's own sanitiser on.
      securityLevel: 'strict',
      theme: 'neutral',
      fontFamily: 'inherit',
      suppressErrorRendering: true
    });
    return m.default;
  });
  return mermaidLoader;
};

// The source stays one click away: BAs paste it into Confluence and Jira.
const diagramFigure = (svg: string, src: string): HTMLElement => {
  const figure = document.createElement('figure');
  figure.className = 'mermaid-diagram';
  figure.innerHTML = svg;
  const details = document.createElement('details');
  details.className = 'mermaid-source';
  const summary = document.createElement('summary');
  summary.textContent = 'Diagram source';
  const pre = document.createElement('pre');
  pre.textContent = src;
  details.append(summary, pre);
  figure.append(details);
  return figure;
};

// Draws only once the answer is complete: mid-stream a fence is usually half-written and mermaid
// throws on it. The SVG goes in through the DOM, not the [innerHTML] binding, because Angular's
// sanitiser strips <svg>; the Markdown around it stays sanitised.
@Directive({ selector: '[mermaidDiagrams]' })
export class MermaidDirective {
  readonly mermaidDiagrams = input(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterRenderEffect(() => {
      if (this.mermaidDiagrams()) void this.render();
    });
  }

  private async render(): Promise<void> {
    const blocks = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>('pre > code.language-mermaid')
    );
    if (blocks.length === 0) return;

    let mermaid: Mermaid;
    try {
      mermaid = await loadMermaid();
    } catch {
      mermaidLoader = undefined; // the chunk failed to load (offline): retry next time
      return;
    }

    for (const code of blocks) {
      const pre = code.parentElement;
      const src = code.textContent ?? '';
      if (!pre || pre.dataset['mermaidDone'] === '1' || !src.trim()) continue;
      pre.dataset['mermaidDone'] = '1';
      try {
        const { svg } = await mermaid.render(`mermaid-${(diagramSeq += 1)}`, src);
        pre.replaceWith(diagramFigure(svg, src));
      } catch {
        const note = document.createElement('p');
        note.className = 'mermaid-failed';
        note.textContent = 'This diagram could not be drawn — its source is shown above.';
        pre.after(note);
      }
    }
  }
}
