import { HttpErrorResponse } from '@angular/common/http';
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
  templateUrl: './column-delete-confirm.html',
})
export class ColumnDeleteConfirm {
  private readonly board = inject(BoardService);

  readonly column = input.required<Column>();

  readonly cancelled = output<void>();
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
   * Not while the delete is running: cancelling would remove this component, and a failure of
   * the request could no longer reach the column.
   */
  protected cancel(): void {
    if (!this.deleting()) {
      this.cancelled.emit();
    }
  }

  protected async confirm(): Promise<void> {
    this.deleting.set(true);
    try {
      // On success the column disappears from the list, and this component with it.
      await this.board.deleteColumn(this.column().id);
    } catch (error) {
      this.failed.emit(
        // On delete, 409 means the column still has tickets, not a name clash.
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Die Spalte enthält noch Tickets. Verschiebe oder lösche sie zuerst.'
          : columnErrorMessage(error, 'Die Spalte konnte nicht gelöscht werden.'),
      );
    } finally {
      this.deleting.set(false);
    }
  }
}
