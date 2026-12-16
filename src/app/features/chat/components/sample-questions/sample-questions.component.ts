import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PdkButton, PdkTypographyDirective } from '@cpp/pdk';
import { SampleQuestion } from '../../model/sample-question';

@Component({
  selector: 'sample-questions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PdkButton, PdkTypographyDirective],
  template: `
    <p pdk-typography="body">Try one of these, or ask your own question:</p>
    <pdk-button-group>
      @for (question of questions(); track question.text) {
        <button pdk-button="secondary" type="button" (click)="pick.emit(question)">
          {{ question.text }}
        </button>
      }
    </pdk-button-group>
  `
})
export class SampleQuestionsComponent {
  readonly questions = input.required<readonly SampleQuestion[]>();
  readonly pick = output<SampleQuestion>();
}
