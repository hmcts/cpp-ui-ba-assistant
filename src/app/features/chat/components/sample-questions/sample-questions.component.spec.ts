import { TestBed } from '@angular/core/testing';
import { SampleQuestion } from '../../model/sample-question';
import { SampleQuestionsComponent } from './sample-questions.component';

describe('SampleQuestionsComponent', () => {
  it('offers each question and emits the one picked', () => {
    const fixture = TestBed.createComponent(SampleQuestionsComponent);
    const listing: SampleQuestion = { text: 'What is listing?', persona: 'business-analyst' };
    const design: SampleQuestion = { text: 'Draw a listing screen', persona: 'ux-designer' };
    fixture.componentRef.setInput('questions', [listing, design]);
    const picked: SampleQuestion[] = [];
    fixture.componentInstance.pick.subscribe((q) => picked.push(q));
    fixture.detectChanges();

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    expect(Array.from(buttons).map((b) => b.textContent?.trim())).toEqual([
      'What is listing?',
      'Draw a listing screen'
    ]);

    buttons[1].click();
    expect(picked).toEqual([design]);
  });
});
