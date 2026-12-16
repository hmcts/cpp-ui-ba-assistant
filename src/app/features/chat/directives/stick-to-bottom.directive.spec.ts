import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StickToBottomDirective } from './stick-to-bottom.directive';

@Component({
  imports: [StickToBottomDirective],
  template: `<section [stickToBottom]="content()" [jumpOn]="count()"></section>`
})
class HostComponent {
  readonly content = signal('');
  readonly count = signal(0);
}

describe('StickToBottomDirective', () => {
  let scrollTo: jest.SpyInstance;

  const pageHeight = (px: number): void => {
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: px,
      configurable: true
    });
  };

  const setUp = () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    pageHeight(0);
  });

  afterEach(() => scrollTo.mockRestore());

  it('leaves an empty conversation where it is', () => {
    setUp();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('follows the conversation to the bottom as it grows', () => {
    const fixture = setUp();
    pageHeight(2000);
    fixture.componentInstance.count.set(1);
    fixture.detectChanges();
    fixture.componentInstance.content.set('more');
    fixture.detectChanges();

    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 2000 });
  });

  it('stops following when the reader scrolls up, and jumps again for a new question', () => {
    const fixture = setUp();
    fixture.componentInstance.count.set(1);
    fixture.detectChanges();
    scrollTo.mockClear();

    pageHeight(5000); // far below the window: the reader has scrolled up
    window.dispatchEvent(new Event('scroll'));
    fixture.componentInstance.content.set('streaming on');
    fixture.detectChanges();
    expect(scrollTo).not.toHaveBeenCalled();

    fixture.componentInstance.count.set(2);
    fixture.detectChanges();
    expect(scrollTo).toHaveBeenCalledWith({ top: 5000 });
  });

  it('resumes following when the reader scrolls back to the bottom', () => {
    const fixture = setUp();
    fixture.componentInstance.count.set(1);
    fixture.detectChanges();
    pageHeight(5000);
    window.dispatchEvent(new Event('scroll'));
    scrollTo.mockClear();

    pageHeight(window.innerHeight + 10); // back within reach of the bottom
    window.dispatchEvent(new Event('scroll'));
    fixture.componentInstance.content.set('streaming on');
    fixture.detectChanges();

    expect(scrollTo).toHaveBeenCalled();
  });
});
