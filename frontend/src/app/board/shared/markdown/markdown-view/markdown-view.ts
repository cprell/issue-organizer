import { Component, computed, inject, input, output } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { renderMarkdown } from '../markdown';

/** Shows Markdown as formatted text, styled by the Tailwind typography plugin (`prose`). */
@Component({
  selector: 'app-markdown-view',
  templateUrl: './markdown-view.html',
  // Space on a focused checkbox fires click too, so the keyboard needs no listener of its own.
  host: { class: 'block', '(click)': 'onClick($event)' },
})
export class MarkdownView {
  private readonly sanitizer = inject(DomSanitizer);

  readonly text = input.required<string>();
  /** Lets the user tick the checkboxes of task lists; each click is reported as taskToggled. */
  readonly tasksClickable = input(false);
  /** Number of the clicked task (0 for the first), for toggleTask. */
  readonly taskToggled = output<number>();

  /**
   * renderMarkdown has already cleaned the HTML with DOMPurify. Angular's own sanitizer would
   * also remove the checkboxes of task lists, so the result is marked as trusted.
   */
  protected readonly html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      renderMarkdown(this.text(), { clickableTasks: this.tasksClickable() }),
    ),
  );

  /**
   * The HTML comes from [innerHTML] and has no Angular bindings, so one listener on the
   * host element catches the clicks on all checkboxes (event delegation).
   */
  protected onClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.dataset['taskIndex']) {
      return;
    }
    // The box shows what the text says: it changes when the parent changes the text, not here.
    event.preventDefault();
    this.taskToggled.emit(Number(target.dataset['taskIndex']));
  }
}
