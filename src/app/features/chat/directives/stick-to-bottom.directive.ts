import { DOCUMENT } from '@angular/common';
import { Directive, afterRenderEffect, inject, input } from '@angular/core';

const NEAR_BOTTOM_PX = 96;

// Follows the streaming answer only while the reader is at the bottom: scrolling up to read stops
// it, scrolling back down resumes it. A growing `jumpOn` (a new question) always jumps; while it
// is 0 nothing scrolls, so an empty page stays where it is.
@Directive({
  selector: '[stickToBottom]',
  host: { '(window:scroll)': 'onScroll()' }
})
export class StickToBottomDirective {
  readonly stickToBottom = input<unknown>();
  readonly jumpOn = input(0);

  private readonly document = inject(DOCUMENT);
  private following = true;
  private lastJump = 0;

  constructor() {
    afterRenderEffect(() => {
      this.stickToBottom();
      const jump = this.jumpOn();
      if (jump > this.lastJump) this.following = true;
      this.lastJump = jump;
      if (jump > 0 && this.following) {
        this.document.defaultView?.scrollTo({ top: this.document.documentElement.scrollHeight });
      }
    });
  }

  onScroll(): void {
    const view = this.document.defaultView;
    if (!view) return;
    const page = this.document.documentElement;
    this.following = page.scrollHeight - (view.scrollY + view.innerHeight) < NEAR_BOTTOM_PX;
  }
}
