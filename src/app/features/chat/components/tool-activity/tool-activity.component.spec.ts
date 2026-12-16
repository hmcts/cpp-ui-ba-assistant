import { TestBed } from '@angular/core/testing';
import { ToolActivityComponent } from './tool-activity.component';

describe('ToolActivityComponent', () => {
  it('lists each lookup with its status', () => {
    const fixture = TestBed.createComponent(ToolActivityComponent);
    fixture.componentRef.setInput('tools', [
      { label: 'read cpp-context-hearing/pom.xml', status: 'done' },
      { label: 'search "Handles" in r', status: 'running' },
      { label: 'git show r@012345678', status: 'error' }
    ]);
    fixture.detectChanges();

    const items = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li')).map(
      (li) => li.textContent?.replace(/\s+/g, ' ').trim()
    );
    expect(items).toEqual([
      'Checked read cpp-context-hearing/pom.xml',
      'Checking search "Handles" in r',
      'Failed git show r@012345678'
    ]);
  });
});
