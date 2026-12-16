import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  PdkListDirective,
  PdkMarginDirective,
  PdkTagColor,
  PdkTagComponent,
  PdkTypographyDirective
} from '@cpp/pdk';
import { ToolStatus } from '../../../../shared/model/api.model';
import { ToolCall } from '../../model/chat.model';

interface StatusTag {
  label: string;
  color: PdkTagColor;
}

const STATUS_TAGS: Record<ToolStatus, StatusTag> = {
  running: { label: 'Checking', color: 'grey' },
  done: { label: 'Checked', color: 'green' },
  error: { label: 'Failed', color: 'red' }
};

@Component({
  selector: 'tool-activity',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PdkListDirective, PdkMarginDirective, PdkTagComponent, PdkTypographyDirective],
  template: `
    <p pdk-typography="body-small" pdk-margin-bottom="1">Code and history checked:</p>
    <ul pdk-list pdk-margin-bottom="4">
      @for (tool of tools(); track $index) {
        <li pdk-typography="body-small" pdk-margin-bottom="1">
          <pdk-tag condensed [color]="tags[tool.status].color" pdk-margin-right="2">{{
            tags[tool.status].label
          }}</pdk-tag>
          {{ tool.label }}
        </li>
      }
    </ul>
  `
})
export class ToolActivityComponent {
  readonly tools = input.required<ToolCall[]>();
  readonly tags = STATUS_TAGS;
}
