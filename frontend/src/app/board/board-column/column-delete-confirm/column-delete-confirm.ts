import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { BoardService } from '../../data/board-service';
import { Column } from '../../data/column';
import { columnErrorMessage } from '../../shared/column-name';

/** Asks whether a column should really be deleted, and deletes it on confirmation. */
@Component({
  selector: 'app-column-delete-confirm',
  template: `
    <div
      role="group"
      [attr.aria-labelledby]="questionId()"
      (keydown.escape)="cancel()"
      class="flex flex-col gap-2 rounded border border-red-700 bg-white p-2"
    >
      <p [id]="questionId()" class="text-sm text-slate-900">
        Spalte „{{ column().name }}“ wirklich löschen?
      </p>
      <div class="flex gap-2">
        <button
          #keepButton
          type="button"
          [disabled]="deleting()"
          (click)="cancel()"
          class="rounded px-3 py-1 text-sm font-medium text-slate-800 hover:bg-slate-200 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60"
        >
          Abbrechen
        </button>
        <button
          type="button"
          [disabled]="deleting()"
          (click)="confirm()"
          class="rounded bg-red-700 px-3 py-1 text-sm font-medium text-white hover:bg-red-800 focus:outline-2 focus:outline-offset-2 focus:outline-red-700 disabled:opacity-60"
        >
          Löschen
        </button>
      </div>
    </div>
  `,
})
export class ColumnDeleteConfirm {
  private readonly board = inject(BoardService);

  readonly column = input.required<Column>();

  readonly cancelled = output<void>();
  readonly deleted = output<void>();
  /** Deleting failed; carries the message for the user. */
  readonly failed = output<string>();

  protected readonly questionId = computed(() => `column-${this.column().id}-confirm`);
  protected readonly deleting = signal(false);

  private readonly keepButton = viewChild.required<ElementRef<HTMLButtonElement>>('keepButton');

  constructor() {
    // Focus the harmless choice first, so a stray Enter does not delete.
    afterNextRender(() => this.keepButton().nativeElement.focus());
  }

  /**
   * Not while the delete is running: cancelling would remove this component, and the result of
   * the request (deleted or failed) could no longer reach the column.
   */
  protected cancel(): void {
    if (!this.deleting()) {
      this.cancelled.emit();
    }
  }

  protected async confirm(): Promise<void> {
    this.deleting.set(true);
    try {
      await this.board.deleteColumn(this.column().id);
      this.deleted.emit();
    } catch (error) {
      this.failed.emit(columnErrorMessage(error, 'Die Spalte konnte nicht gelöscht werden.'));
    } finally {
      this.deleting.set(false);
    }
  }
}
