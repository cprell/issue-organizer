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
import { HttpErrorResponse } from '@angular/common/http';
import { FormValueControl } from '@angular/forms/signals';
import { ToastService } from '../../../../toast/toast-service';
import { ImageService } from '../../../data/image-service';
import {
  TextSelection,
  imageMarkdown,
  insertBlock,
  insertLink,
  prefixLines,
  replacePlaceholder,
  uploadPlaceholder,
  wrapCode,
  wrapSelection,
} from '../markdown-format';
import { MarkdownView } from '../markdown-view/markdown-view';

type Tab = 'write' | 'preview';

/** Same limit as the backend (ImageService.MAX_SIZE_BYTES): checked here to fail fast. */
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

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
 * GitHub. Images are pasted, dropped or picked with the "Bild" button; each one is uploaded at
 * once and holds its place in the text with a placeholder until the upload is done. A form control for Signal Forms: bind it with `[formField]` like a textarea; the form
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
  private readonly images = inject(ImageService);
  private readonly toast = inject(ToastService);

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

  /** True while a file is dragged over the textarea, to show where it can be dropped. */
  protected readonly dragging = signal(false);

  private readonly textarea = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  /** Tells the placeholders of parallel uploads apart. */
  private nextUploadId = 1;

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
    const current = this.selection();
    if (current) {
      this.apply(action.apply(current), true);
    }
  }

  /** An image in the clipboard (e.g. a screenshot) is uploaded; plain text is pasted as usual. */
  protected onPaste(event: ClipboardEvent): void {
    const files = imageFiles(event.clipboardData?.files);
    if (files.length > 0) {
      event.preventDefault();
      this.uploadAll(files);
    }
  }

  /** Only files may be dropped; dragged text keeps the browser's own handling. */
  protected onDragOver(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files')) {
      // Without this, the browser would open the dropped file instead of handing it to us.
      event.preventDefault();
      this.dragging.set(true);
    }
  }

  protected onDrop(event: DragEvent): void {
    this.dragging.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      event.preventDefault();
      // At the cursor, not at the drop point: finding the character under the mouse is not
      // worth the code here.
      this.uploadAll(imageFiles(files), files.length);
    }
  }

  protected pickFiles(): void {
    this.fileInput()?.nativeElement.click();
  }

  protected onFilesPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.uploadAll(imageFiles(input.files), input.files?.length ?? 0);
    // Lets the same file be picked again.
    input.value = '';
  }

  /** `offered` counts all files, so a dropped PDF is reported instead of silently ignored. */
  private uploadAll(files: File[], offered = files.length): void {
    if (files.length < offered) {
      this.toast.error('Nur Bilder können eingefügt werden (PNG, JPEG, GIF oder WebP).');
    }
    for (const file of files) {
      void this.upload(file);
    }
  }

  /**
   * Puts a placeholder at the cursor, uploads the file and then swaps the placeholder for the
   * image, or removes it and shows a toast if the upload fails. The user may go on typing
   * meanwhile; replacePlaceholder finds the placeholder wherever it is now.
   */
  private async upload(file: File): Promise<void> {
    if (file.size > MAX_IMAGE_BYTES) {
      this.toast.error(`„${file.name}“ ist größer als 10 MB.`);
      return;
    }
    const placeholder = uploadPlaceholder(this.nextUploadId++);
    const current = this.selection() ?? endOf(this.value());
    this.apply(insertBlock(current, placeholder), true);

    let replacement = '';
    try {
      const image = await this.images.upload(file);
      replacement = imageMarkdown(file.name, image.url);
    } catch (error) {
      this.toast.error(imageErrorMessage(error, file.name));
    }
    const result = replacePlaceholder(
      this.selection() ?? endOf(this.value()),
      placeholder,
      replacement,
    );
    if (result) {
      this.apply(result, false);
    }
  }

  /** Text and selection of the textarea; undefined while the preview is shown. */
  private selection(): TextSelection | undefined {
    const element = this.textarea()?.nativeElement;
    return element
      ? { text: this.value(), start: element.selectionStart, end: element.selectionEnd }
      : undefined;
  }

  /**
   * Writes a result into the value. It reaches the textarea with the next render; only then can
   * its selection be set. `focus`: after a toolbar click or a paste the textarea gets the focus
   * back; when an upload finishes, the selection only moves if the user is still in it.
   */
  private apply(result: TextSelection, focus: boolean): void {
    this.value.set(result.text);
    afterNextRender(
      () => {
        const element = this.textarea()?.nativeElement;
        if (!element || (!focus && document.activeElement !== element)) {
          return;
        }
        element.focus();
        element.setSelectionRange(result.start, result.end);
      },
      { injector: this.injector },
    );
  }
}

/** The images among the files; other files are left out (the backend would refuse them). */
function imageFiles(files: FileList | null | undefined): File[] {
  return [...(files ?? [])].filter((file) => file.type.startsWith('image/'));
}

function endOf(text: string): TextSelection {
  return { text, start: text.length, end: text.length };
}

/** The message for a failed upload, from the HTTP status (see ImageController). */
function imageErrorMessage(error: unknown, fileName: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 400) {
      return `„${fileName}“ ist kein unterstütztes Bild (PNG, JPEG, GIF oder WebP).`;
    }
    if (error.status === 413) {
      return `„${fileName}“ ist größer als 10 MB.`;
    }
    if (error.status === 0 || error.status >= 500) {
      return 'Der Server ist nicht erreichbar. Läuft das Backend?';
    }
  }
  return `„${fileName}“ konnte nicht hochgeladen werden.`;
}
