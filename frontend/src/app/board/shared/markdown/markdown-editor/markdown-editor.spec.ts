import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, form, maxLength } from '@angular/forms/signals';
import { MarkdownEditor } from './markdown-editor';

/** Binds the editor to a Signal Form, as the ticket forms do. */
@Component({
  imports: [FormField, MarkdownEditor],
  template: `<app-markdown-editor inputId="content" [formField]="contentForm.content" />`,
})
class Host {
  readonly model = signal({ content: 'Start' });
  readonly contentForm = form(this.model, (path) => maxLength(path.content, 5));
}

describe('MarkdownEditor', () => {
  let fixture: ComponentFixture<Host>;
  let element: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  function textarea(): HTMLTextAreaElement | null {
    return element.querySelector('textarea#content');
  }

  async function click(label: string) {
    [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!.click();
    await fixture.whenStable();
  }

  async function type(value: string) {
    textarea()!.value = value;
    textarea()!.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows the form value and writes typed text back into the form', async () => {
    expect(textarea()?.value).toBe('Start');

    await type('**Hi**');

    expect(fixture.componentInstance.model().content).toBe('**Hi**');
  });

  it('shows the text rendered in the preview and keeps it when switching back', async () => {
    await type('**Hi**');

    await click('Vorschau');
    expect(textarea()).toBeNull();
    expect(element.querySelector('app-markdown-view strong')?.textContent).toBe('Hi');

    await click('Schreiben');
    expect(textarea()?.value).toBe('**Hi**');
  });

  it('says so when there is nothing to preview', async () => {
    await type('  ');

    await click('Vorschau');

    expect(element.textContent).toContain('Nichts für die Vorschau.');
  });

  function select(start: number, end: number) {
    textarea()!.setSelectionRange(start, end);
  }

  function toolbarButton(label: string): HTMLButtonElement | null {
    return element.querySelector(`[role=toolbar] button[aria-label="${label}"]`);
  }

  it('formats the selection from the toolbar and keeps the formatted text selected', async () => {
    select(0, 5);

    toolbarButton('Fett')!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.model().content).toBe('**Start**');
    expect(textarea()?.value).toBe('**Start**');
    expect([textarea()!.selectionStart, textarea()!.selectionEnd]).toEqual([2, 7]);
    expect(document.activeElement).toBe(textarea());
  });

  it('offers every format of the toolbar', () => {
    const labels = [...element.querySelectorAll('[role=toolbar] button')].map((b) =>
      b.getAttribute('aria-label'),
    );

    expect(labels).toEqual([
      'Fett',
      'Kursiv',
      'Überschrift',
      'Liste',
      'Aufgabe',
      'Zitat',
      'Code',
      'Link',
    ]);
  });

  it('turns the line of the cursor into a task', async () => {
    select(2, 2);

    toolbarButton('Aufgabe')!.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.model().content).toBe('- [ ] Start');
    expect(textarea()!.selectionStart).toBe(8);
  });

  it('knows Ctrl+B and Ctrl+I, and keeps the browser from acting on them', async () => {
    select(0, 5);
    const ctrlI = new KeyboardEvent('keydown', { key: 'i', ctrlKey: true, cancelable: true });

    textarea()!.dispatchEvent(ctrlI);
    await fixture.whenStable();

    expect(fixture.componentInstance.model().content).toBe('*Start*');
    expect(ctrlI.defaultPrevented).toBe(true);
  });

  it('ignores other keys with Ctrl', async () => {
    const ctrlA = new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, cancelable: true });

    textarea()!.dispatchEvent(ctrlA);
    await fixture.whenStable();

    expect(fixture.componentInstance.model().content).toBe('Start');
    expect(ctrlA.defaultPrevented).toBe(false);
  });

  it('hides the toolbar in the preview', async () => {
    await click('Vorschau');

    expect(element.querySelector('[role=toolbar]')).toBeNull();
  });

  it('marks the textarea invalid and the field touched like a native control', async () => {
    await type('too long');
    // Not before the user has left the field, like the other fields of the forms.
    expect(textarea()?.getAttribute('aria-invalid')).toBe('false');

    textarea()!.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(textarea()?.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.contentForm.content().touched()).toBe(true);
  });
});
