import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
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
  private readonly announcer = inject(LiveAnnouncer);

  protected readonly columns = this.board.columns;
  protected readonly tickets = inject(TicketService).tickets;
  protected readonly moveError = signal<string | undefined>(undefined);

  private readonly heading = viewChild.required<ElementRef<HTMLHeadingElement>>('heading');

  /** A column was dragged to another place. */
  protected drop(event: CdkDragDrop<unknown>): void {
    const column = this.columns.value()[event.previousIndex];
    if (column) {
      void this.moveTo(column, event.currentIndex);
    }
  }

  /** A column's "move left" or "move right" button was used. */
  protected move(column: Column, step: number): void {
    void this.moveTo(column, column.position + step);
  }

  /** The deleted column's buttons are gone; keep keyboard users from landing at the page start. */
  protected focusHeading(): void {
    this.heading().nativeElement.focus();
  }

  private async moveTo(column: Column, toIndex: number): Promise<void> {
    this.moveError.set(undefined);
    const saving = this.board.moveColumn(column.id, toIndex);
    // The list is already reordered here; tell screen reader users where the column went.
    const count = this.columns.value().length;
    void this.announcer.announce(
      `Spalte „${column.name}“ ist jetzt an Position ${toIndex + 1} von ${count}.`,
    );
    try {
      await saving;
    } catch {
      this.moveError.set(
        'Die neue Reihenfolge konnte nicht gespeichert werden. Die gespeicherte Reihenfolge wird wieder geladen.',
      );
    }
  }
}
