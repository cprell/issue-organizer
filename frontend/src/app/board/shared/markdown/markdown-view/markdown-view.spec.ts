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
});
