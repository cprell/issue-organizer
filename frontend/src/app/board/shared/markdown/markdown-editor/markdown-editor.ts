import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import {
  TextSelection,
  insertLink,
  prefixLines,
  wrapCode,
  wrapSelection,
} from '../markdown-format';
import { MarkdownView } from '../markdown-view/markdown-view';

type Tab = 'write' | 'preview';

/** One toolbar button: its German label, the icon's SVG paths and what it does to the text. */
interface FormatAction {
  readonly label: string;
  /** Letter for Ctrl (or Cmd) + key in the textarea. */
  readonly shortcut?: string;
  readonly icon: readonly string[];
  readonly apply: (selection: TextSelection) => TextSelection;
}

const ACTIONS: readonly FormatAction[] = [
  {
    label: 'Fett',
    shortcut: 'b',
    icon: ['M7 5h6a3.5 3.5 0 0 1 0 7H7z', 'M7 12h7a3.5 3.5 0 0 1 0 7H7z'],
    apply: (s) => wrapSelection(s, '**'),
  },
  {
    label: 'Kursiv',
    shortcut: 'i',
    icon: ['M10 5h8', 'M6 19h8', 'M14 5l-4 14'],
    apply: (s) => wrapSelection(s, '*'),
  },
  {
    label: 'Überschrift',
    icon: ['M6 5v14', 'M18 5v14', 'M6 12h12'],
    apply: (s) => prefixLines(s, '### '),
  },
  {
    label: 'Liste',
    icon: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
    apply: (s) => prefixLines(s, '- '),
  },
  {
    label: 'Aufgabe',
    icon: ['M3 5h6v6H3z', 'M13 8h8', 'M3 15h6v6H3z', 'M13 18h8', 'M4.5 8l1.5 1.5 2-2.5'],
    apply: (s) => prefixLines(s, '- [ ] '),
  },
  {
    label: 'Zitat',
    icon: ['M5 6v12', 'M10 8h9', 'M10 12h9', 'M10 16h6'],
    apply: (s) => prefixLines(s, '> '),
  },
  {
    label: 'Code',
    icon: ['M8 7l-5 5 5 5', 'M16 7l5 5-5 5'],
    apply: wrapCode,
  },
  {
    label: 'Link',
    icon: [
      'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1',
      'M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
    ],
    apply: insertLink,
  },
];

/**
 * A textarea for Markdown with a "Schreiben / Vorschau" switch and a formatting toolbar, as on
 * GitHub. A form control for Signal Forms: bind it with `[formField]` like a textarea; the form
 * then sets `value`, `invalid` and `touched` and listens to `touch`.
 */
@Component({
  selector: 'app-markdown-editor',
  imports: [MarkdownView],
  templateUrl: './markdown-editor.html',
  host: { class: 'flex flex-col gap-1' },
})
export class MarkdownEditor implements FormValueControl<string> {
  private readonly injector = inject(Injector);

  readonly value = model('');
  readonly invalid = input(false);
  readonly touched = input(false);
  readonly touch = output<void>();

  /** Id of the textarea, for the `for` of the form's label. */
  readonly inputId = input.required<string>();
  /** Id of the element with the error message. */
  readonly describedBy = input<string>();
  readonly rows = input(3);

  protected readonly tab = signal<Tab>('write');
  protected readonly actions = ACTIONS;

  private readonly textarea = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');

  protected show(tab: Tab): void {
    this.tab.set(tab);
  }

  protected onInput(event: Event): void {
    this.value.set((event.target as HTMLTextAreaElement).value);
  }

  /** The tooltip names the shortcut, if there is one. */
  protected titleOf(action: FormatAction): string {
    return action.shortcut
      ? `${action.label} (Strg+${action.shortcut.toUpperCase()})`
      : action.label;
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) {
      return;
    }
    const action = ACTIONS.find((a) => a.shortcut === event.key.toLowerCase());
    if (action) {
      // Otherwise the browser would also act on it (Ctrl+B opens the bookmarks in Firefox).
      event.preventDefault();
      this.format(action);
    }
  }

  /**
   * Applies a format to the text and selection of the textarea. The new value reaches the
   * textarea with the next render; only then can its selection be set, and the focus goes back
   * to it (a click on a toolbar button took it away).
   */
  protected format(action: FormatAction): void {
    const element = this.textarea()?.nativeElement;
    if (!element) {
      return;
    }
    const result = action.apply({
      text: this.value(),
      start: element.selectionStart,
      end: element.selectionEnd,
    });
    this.value.set(result.text);
    afterNextRender(
      () => {
        element.focus();
        element.setSelectionRange(result.start, result.end);
      },
      { injector: this.injector },
    );
  }
}
