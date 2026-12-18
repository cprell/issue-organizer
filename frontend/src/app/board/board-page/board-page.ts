import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';
import { BoardColumn } from '../board-column/board-column';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';
import { TicketService } from '../data/ticket-service';
import { TicketTypeService } from '../data/ticket-type-service';
import { SettingsPanel } from '../settings-panel/settings-panel';
import { ThemeToggle } from '../../theme/theme-toggle/theme-toggle';

/**
 * The board: a header with the theme and settings buttons, the settings panel and the columns
 * from left to right.
 */
@Component({
  selector: 'app-board-page',
  imports: [BoardColumn, CdkDrag, CdkDropList, SettingsPanel, ThemeToggle],
  templateUrl: './board-page.html',
})
export class BoardPage {
  private readonly board = inject(BoardService);

  protected readonly columns = this.board.columns;
  protected readonly tickets = inject(TicketService).tickets;
  protected readonly types = inject(TicketTypeService).types;
  protected readonly moveError = signal<string | undefined>(undefined);
  protected readonly settingsOpen = signal(false);

  protected toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }

  protected openSettings(): void {
    this.settingsOpen.set(true);
  }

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
