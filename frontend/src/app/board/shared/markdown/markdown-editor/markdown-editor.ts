import { Component, input, model, output, signal } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { MarkdownView } from '../markdown-view/markdown-view';

type Tab = 'write' | 'preview';

/**
 * A textarea for Markdown with a "Schreiben / Vorschau" switch, as on GitHub. A form control
 * for Signal Forms: bind it with `[formField]` like a textarea; the form then sets `value`,
 * `invalid` and listens to `touch`.
 */
@Component({
  selector: 'app-markdown-editor',
  imports: [MarkdownView],
  templateUrl: './markdown-editor.html',
  host: { class: 'flex flex-col gap-1' },
})
export class MarkdownEditor implements FormValueControl<string> {
  readonly value = model('');
  readonly invalid = input(false);
  readonly touch = output<void>();

  /** Id of the textarea, for the `for` of the form's label. */
  readonly inputId = input.required<string>();
  /** Id of the element with the error message. */
  readonly describedBy = input<string>();
  readonly rows = input(3);

  protected readonly tab = signal<Tab>('write');

  protected show(tab: Tab): void {
    this.tab.set(tab);
  }

  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLTextAreaElement).value);
  }
}
