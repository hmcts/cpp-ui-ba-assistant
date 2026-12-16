import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PdkMarginDirective, PdkTagComponent, PdkTypographyDirective } from '@cpp/pdk';
import { AnswerDepth, AnswerTier } from '../../../../shared/model/api.model';
import { depthOption } from '../../model/depth-options';

@Component({
  selector: 'answer-meta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PdkMarginDirective, PdkTagComponent, PdkTypographyDirective],
  template: `
    <p pdk-margin-bottom="2">
      @if (reasked()) {
        <pdk-tag condensed color="purple" pdk-margin-right="2">Re-asked in depth</pdk-tag>
      }
      @if (persona(); as persona) {
        <pdk-tag
          condensed
          color="light-blue"
          pdk-margin-right="2"
          title="The persona this answer was written as"
          >{{ persona }}</pdk-tag
        >
      }
      @if (depth() !== 'standard') {
        <pdk-tag condensed color="yellow" pdk-margin-right="2" [title]="depthHint()">{{
          depthLabel()
        }}</pdk-tag>
      }
      @if (tier(); as tier) {
        <pdk-tag
          condensed
          [color]="tier === 'kb-only' ? 'blue' : 'orange'"
          [title]="
            tier === 'kb-only'
              ? 'Answered from the knowledge base alone (cheaper model)'
              : 'Needed live source and git history (full model and tools)'
          "
          >{{ tier === 'kb-only' ? 'Knowledge base only' : 'Checked the code' }}</pdk-tag
        >
      }
    </p>
    @if (selected().length) {
      <p pdk-typography="body-small" pdk-margin-bottom="1">Knowledge base documents used:</p>
      <p pdk-margin-bottom="2">
        @for (file of selected(); track file) {
          <pdk-tag condensed color="grey" pdk-margin-right="2" pdk-margin-bottom="1">{{
            file
          }}</pdk-tag>
        }
      </p>
    }
  `
})
export class AnswerMetaComponent {
  readonly reasked = input(false);
  readonly persona = input<string>();
  readonly depth = input.required<AnswerDepth>();
  readonly tier = input<AnswerTier>();
  readonly selected = input<string[]>([]);

  readonly depthLabel = computed(() => depthOption(this.depth()).label);
  readonly depthHint = computed(() => depthOption(this.depth()).hint);
}
