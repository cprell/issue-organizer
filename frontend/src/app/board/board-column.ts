import { Component, computed, input } from '@angular/core';
import { Column } from './column';

/** One column of the board. Tickets will be listed here later. */
@Component({
  selector: 'app-board-column',
  template: `
    <section
      class="flex w-72 shrink-0 flex-col gap-2 rounded-lg bg-slate-100 p-3"
      [attr.aria-labelledby]="headingId()"
    >
      <h2 [id]="headingId()" class="font-semibold text-slate-900">{{ column().name }}</h2>
      <p class="text-sm text-slate-600">Noch keine Tickets</p>
    </section>
  `,
})
export class BoardColumn {
  readonly column = input.required<Column>();

  protected readonly headingId = computed(() => `column-${this.column().id}-heading`);
}
