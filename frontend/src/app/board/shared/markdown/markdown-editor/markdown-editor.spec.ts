import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormField, form, maxLength } from '@angular/forms/signals';
import { ToastService } from '../../../../toast/toast-service';
import { ImageService, UploadedImage } from '../../../data/image-service';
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
  // A stand-in for ImageService: each test decides when and how an upload ends.
  const upload = vi.fn<(file: File) => Promise<UploadedImage>>();

  beforeEach(async () => {
    upload.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: ImageService, useValue: { upload } }],
    });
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
      'Bild',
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

  describe('images', () => {
    const shot = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'crash.png', {
      type: 'image/png',
    });
    const content = () => fixture.componentInstance.model().content;
    const toasts = () =>
      TestBed.inject(ToastService)
        .toasts()
        .map((toast) => toast.message);

    /** An upload that the test ends by hand, to look at the text in between. */
    function pendingUpload() {
      let finish!: (image: UploadedImage) => void;
      let fail!: (error: unknown) => void;
      upload.mockReturnValueOnce(
        new Promise((resolve, reject) => {
          finish = resolve;
          fail = reject;
        }),
      );
      return { finish: (id: number) => finish({ id, url: `/api/images/${id}` }), fail };
    }

    /** jsdom cannot build clipboard or drag data, so the event gets a plain object. */
    function fire(type: string, property: string, data: object): Event {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(event, property, { value: data });
      textarea()!.dispatchEvent(event);
      return event;
    }

    it('uploads a pasted screenshot and puts it at the cursor, with a placeholder meanwhile', async () => {
      const pending = pendingUpload();
      select(5, 5);

      const paste = fire('paste', 'clipboardData', { files: [shot] });
      await fixture.whenStable();

      expect(paste.defaultPrevented).toBe(true);
      expect(upload).toHaveBeenCalledWith(shot);
      expect(content()).toBe('Start\n![Bild wird hochgeladen … (1)]()');

      pending.finish(7);
      await fixture.whenStable();

      expect(content()).toBe('Start\n![crash](/api/images/7)');
    });

    it('leaves pasted text to the browser', () => {
      const paste = fire('paste', 'clipboardData', { files: [] });

      expect(paste.defaultPrevented).toBe(false);
      expect(upload).not.toHaveBeenCalled();
    });

    it('takes dropped image files and refuses the others with a toast', async () => {
      pendingUpload().finish(8);
      const pdf = new File(['%PDF'], 'notes.pdf', { type: 'application/pdf' });

      const dragOver = fire('dragover', 'dataTransfer', { types: ['Files'] });
      const drop = fire('drop', 'dataTransfer', { files: [pdf, shot], types: ['Files'] });
      await fixture.whenStable();
      await fixture.whenStable();

      expect(dragOver.defaultPrevented).toBe(true);
      expect(drop.defaultPrevented).toBe(true);
      expect(upload).toHaveBeenCalledTimes(1);
      expect(content()).toContain('![crash](/api/images/8)');
      expect(toasts()).toEqual(['Nur Bilder können eingefügt werden (PNG, JPEG, GIF oder WebP).']);
    });

    it('uploads the files picked with the "Bild" button', async () => {
      pendingUpload().finish(9);
      const input = element.querySelector<HTMLInputElement>('input[type=file]')!;
      const openPicker = vi.spyOn(input, 'click').mockImplementation(() => undefined);

      toolbarButton('Bild')!.click();
      Object.defineProperty(input, 'files', { value: [shot], configurable: true });
      input.dispatchEvent(new Event('change'));
      await fixture.whenStable();
      await fixture.whenStable();

      expect(openPicker).toHaveBeenCalled();
      expect(content()).toContain('![crash](/api/images/9)');
    });

    it('removes the placeholder and explains when the upload fails', async () => {
      const pending = pendingUpload();
      select(5, 5);
      fire('paste', 'clipboardData', { files: [shot] });
      await fixture.whenStable();

      pending.fail(new HttpErrorResponse({ status: 413 }));
      await fixture.whenStable();

      expect(content()).toBe('Start\n');
      expect(toasts()).toEqual(['„crash.png“ ist größer als 10 MB.']);
    });

    it('does not even try a file over 10 MB', async () => {
      const huge = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'huge.png', {
        type: 'image/png',
      });

      fire('paste', 'clipboardData', { files: [huge] });
      await fixture.whenStable();

      expect(upload).not.toHaveBeenCalled();
      expect(content()).toBe('Start');
      expect(toasts()).toEqual(['„huge.png“ ist größer als 10 MB.']);
    });

    it('keeps what the user typed during the upload', async () => {
      const pending = pendingUpload();
      select(5, 5);
      fire('paste', 'clipboardData', { files: [shot] });
      await fixture.whenStable();

      await type(`Before\n${content()}\nafter`);
      pending.finish(7);
      await fixture.whenStable();

      expect(content()).toBe('Before\nStart\n![crash](/api/images/7)\nafter');
    });
  });
});
