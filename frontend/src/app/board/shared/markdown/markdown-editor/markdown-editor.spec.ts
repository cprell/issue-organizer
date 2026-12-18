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

  it('marks the textarea invalid and the field touched like a native control', async () => {
    await type('too long');
    textarea()!.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(textarea()?.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.contentForm.content().touched()).toBe(true);
  });
});
