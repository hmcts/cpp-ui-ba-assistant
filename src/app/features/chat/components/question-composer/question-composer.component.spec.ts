import { TestBed } from '@angular/core/testing';
import { QuestionComposerComponent } from './question-composer.component';

describe('QuestionComposerComponent', () => {
  const setUp = (inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(QuestionComposerComponent);
    Object.entries(inputs).forEach(([k, v]) => fixture.componentRef.setInput(k, v));
    const asked: string[] = [];
    let newSessions = 0;
    const exports: string[] = [];
    fixture.componentInstance.ask.subscribe((q) => asked.push(q));
    fixture.componentInstance.newSession.subscribe(() => newSessions++);
    fixture.componentInstance.exportConversation.subscribe((f) => exports.push(f));
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === label
      ) as HTMLButtonElement;
    return { fixture, asked, newSessions: () => newSessions, exports, button };
  };

  const enter = (shiftKey = false): KeyboardEvent =>
    new KeyboardEvent('keydown', { key: 'Enter', shiftKey });

  it('asks the trimmed question on Enter', () => {
    const { fixture, asked } = setUp({ draft: '  What is listing?  ' });
    const event = enter();
    const preventDefault = jest.spyOn(event, 'preventDefault');

    fixture.componentInstance.onEnter(event);

    expect(asked).toEqual(['What is listing?']);
    expect(preventDefault).toHaveBeenCalled();
  });

  it('shows the persona and depth the next question will be asked with', () => {
    const { fixture } = setUp({ personaLabel: 'UX designer', depth: 'deep' });
    const host = fixture.nativeElement as HTMLElement;
    const tags = Array.from(host.querySelectorAll('.asking-with pdk-tag')).map((t) =>
      t.textContent?.trim()
    );
    expect(tags).toEqual(['UX designer', 'In depth']);
    expect(host.querySelector('.asking-with')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Answer as: UX designer, reasoning effort: In depth'
    );
  });

  it('shows the depth alone while the personas are still loading', () => {
    const { fixture } = setUp();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.asking-with')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Reasoning effort: Standard'
    );
  });

  it('exports the conversation as PDF or Markdown, only when there is one to export', () => {
    const off = setUp();
    expect(off.button('Export as PDF').disabled).toBe(true);
    expect(off.button('Export as Markdown').disabled).toBe(true);
    const on = setUp({ canExport: true });
    on.button('Export as PDF').click();
    on.button('Export as Markdown').click();
    expect(on.exports).toEqual(['pdf', 'markdown']);
  });

  it('shows a PDF export in progress, and why one failed', () => {
    const { fixture, button } = setUp({ canExport: true, exportingPdf: true, exportError: 'boom' });
    expect(button('Exporting…').disabled).toBe(true);
    expect(button('Export as Markdown').disabled).toBe(false);
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent
    ).toContain('The conversation could not be exported as a PDF: boom');
  });

  it('starts a new line on Shift+Enter', () => {
    const { fixture, asked } = setUp({ draft: 'Line one' });
    fixture.componentInstance.onEnter(enter(true));
    expect(asked).toEqual([]);
  });

  it('does not ask a blank question, or while an answer is streaming', () => {
    const blank = setUp({ draft: '   ' });
    blank.fixture.componentInstance.send();
    expect(blank.asked).toEqual([]);

    const busy = setUp({ draft: 'Q', busy: true });
    busy.fixture.componentInstance.send();
    expect(busy.asked).toEqual([]);
  });

  it('enables Send only for a question when not busy', () => {
    const empty = setUp({ draft: '' });
    expect(empty.button('Send').disabled).toBe(true);

    const ready = setUp({ draft: 'Q' });
    expect(ready.button('Send').disabled).toBe(false);

    const busy = setUp({ draft: 'Q', busy: true });
    expect(busy.button('Working…').disabled).toBe(true);
  });

  it('is a full-width question box eight lines high', () => {
    const { fixture } = setUp();
    const textarea = (fixture.nativeElement as HTMLElement).querySelector('textarea');
    expect(textarea?.hasAttribute('pdk-resize')).toBe(true);
    expect(fixture.componentInstance.lines).toBe(8);
  });

  it('offers New session only once there is a conversation', () => {
    const none = setUp({ canStartNew: false });
    expect(none.button('New session').disabled).toBe(true);

    const some = setUp({ canStartNew: true });
    some.button('New session').click();
    expect(some.newSessions()).toBe(1);
  });
});
