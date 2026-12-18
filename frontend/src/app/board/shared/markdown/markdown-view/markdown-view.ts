import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { renderMarkdown } from '../markdown';

/** Shows Markdown as formatted text, styled by the Tailwind typography plugin (`prose`). */
@Component({
  selector: 'app-markdown-view',
  templateUrl: './markdown-view.html',
  host: { class: 'block' },
})
export class MarkdownView {
  private readonly sanitizer = inject(DomSanitizer);

  readonly text = input.required<string>();

  /**
   * renderMarkdown has already cleaned the HTML with DOMPurify. Angular's own sanitizer would
   * also remove the checkboxes of task lists, so the result is marked as trusted.
   */
  protected readonly html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderMarkdown(this.text())),
  );
}
