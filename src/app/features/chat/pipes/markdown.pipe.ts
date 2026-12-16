import { Pipe, PipeTransform } from '@angular/core';
import { renderMarkdown } from '../utils/govuk-markdown';

@Pipe({ name: 'markdown' })
export class MarkdownPipe implements PipeTransform {
  transform(markdown: string | null | undefined): string {
    return renderMarkdown(markdown ?? '');
  }
}
