import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';
import { AddColumnForm } from '../add-column-form/add-column-form';
import { BoardColumn } from '../board-column/board-column';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';
import { TicketService } from '../data/ticket-service';
import { SettingsBar } from '../settings-bar/settings-bar';

/** The board: its columns from left to right, followed by the form for a new column. */
@Component({
  selector: 'app-board-page',
  imports: [AddColumnForm, BoardColumn, CdkDrag, CdkDropList, SettingsBar],
  templateUrl: './board-page.html',
})
export class BoardPage {
  private readonly board = inject(BoardService);

  protected readonly columns = this.board.columns;
  protected readonly tickets = inject(TicketService).tickets;
  protected readonly moveError = signal<string | undefined>(undefined);

  /** A column was dragged to another place. */
  protected drop(event: CdkDragDrop<unknown>): void {
    const column = this.columns.value()[event.previousIndex];
    if (column) {
      void this.moveTo(column, event.currentIndex);
    }
  }

  private async moveTo(column: Column, toIndex: number): Promise<void> {
    this.moveError.set(undefined);
    try {
      await this.board.moveColumn(column.id, toIndex);
    } catch {
      this.moveError.set(
        'Die neue Reihenfolge konnte nicht gespeichert werden. Die gespeicherte Reihenfolge wird wieder geladen.',
      );
    }
  }
}
