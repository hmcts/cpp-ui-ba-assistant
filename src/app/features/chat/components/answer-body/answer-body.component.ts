import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { PdkTypographyDirective } from '@cpp/pdk';
import { MermaidDirective } from '../../directives/mermaid.directive';
import { MarkdownPipe } from '../../pipes/markdown.pipe';

// Unencapsulated styles, scoped by the element name: Angular's emulated encapsulation does not
// reach HTML put in through [innerHTML]. Only tables, code and diagrams need styling here; the rest
// carries GOV.UK classes (utils/govuk-markdown.ts).
@Component({
  selector: 'answer-body',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [MarkdownPipe, MermaidDirective, PdkTypographyDirective],
  template: `
    <div
      class="answer-body__content"
      pdk-typography="body"
      [innerHTML]="markdown() | markdown"
      [mermaidDiagrams]="complete()"
    ></div>
  `,
  styles: `
    answer-body {
      display: block;
      overflow-wrap: anywhere;
    }
    answer-body table {
      border-collapse: collapse;
      margin: 0 0 20px;
      display: block;
      overflow-x: auto;
    }
    answer-body th,
    answer-body td {
      border-bottom: 1px solid #b1b4b6;
      padding: 8px 16px 8px 0;
      text-align: left;
      vertical-align: top;
    }
    answer-body code {
      background: #f3f2f1;
      padding: 0 4px;
    }
    answer-body pre {
      background: #f3f2f1;
      border-left: 4px solid #b1b4b6;
      padding: 12px;
      overflow-x: auto;
    }
    answer-body pre code {
      padding: 0;
    }
    answer-body figure.mermaid-diagram {
      margin: 0 0 20px;
      padding: 12px;
      border: 1px solid #b1b4b6;
      overflow-x: auto;
    }
    answer-body figure.mermaid-diagram svg {
      max-width: 100%;
      height: auto;
    }
    answer-body .mermaid-source summary {
      cursor: pointer;
      color: #505a5f;
    }
    answer-body .mermaid-failed {
      color: #505a5f;
    }
  `
})
export class AnswerBodyComponent {
  readonly markdown = input.required<string>();
  readonly complete = input(false);
}
