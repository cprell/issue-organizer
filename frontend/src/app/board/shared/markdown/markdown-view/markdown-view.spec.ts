import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarkdownView } from './markdown-view';

describe('MarkdownView', () => {
  let fixture: ComponentFixture<MarkdownView>;
  let element: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(MarkdownView);
    fixture.componentRef.setInput('text', '## Steps\n\n- [ ] reproduce');
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the Markdown formatted, task list checkboxes included', () => {
    expect(element.querySelector('.prose h2')?.textContent).toBe('Steps');
    expect(element.querySelector('input[type=checkbox]')).not.toBeNull();
  });

  it('follows a changed text', async () => {
    fixture.componentRef.setInput('text', '**new**');
    await fixture.whenStable();

    expect(element.querySelector('strong')?.textContent).toBe('new');
    expect(element.querySelector('h2')).toBeNull();
  });

  it('keeps the checkboxes read-only unless asked otherwise', () => {
    expect(element.querySelector<HTMLInputElement>('input')?.disabled).toBe(true);
  });

  describe('with clickable tasks', () => {
    let toggled: number[];

    beforeEach(async () => {
      toggled = [];
      fixture.componentInstance.taskToggled.subscribe((index) => toggled.push(index));
      fixture.componentRef.setInput('text', '- [ ] one\n- [x] two\n\nplain text');
      fixture.componentRef.setInput('tasksClickable', true);
      await fixture.whenStable();
    });

    function box(index: number): HTMLInputElement {
      return element.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[index];
    }

    it('reports the number of the clicked task and leaves the box as the text says', () => {
      box(1).click();

      expect(toggled).toEqual([1]);
      // The click was cancelled: the box changes only when the text changes.
      expect(box(1).checked).toBe(true);
    });

    it('ignores clicks elsewhere', () => {
      element.querySelector<HTMLElement>('p')!.click();

      expect(toggled).toEqual([]);
    });
  });
});
