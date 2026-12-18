import { Dialog } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';
import { Ticket } from '../data/ticket';
import { TicketService } from '../data/ticket-service';
import { ColumnDeleteConfirm } from './column-delete-confirm/column-delete-confirm';
import { ColumnRenameForm } from './column-rename-form/column-rename-form';
import {
  CreateTicketDialog,
  CreateTicketDialogData,
} from './create-ticket-dialog/create-ticket-dialog';
import { TicketCard } from './ticket-card/ticket-card';
import { TicketDialog, TicketDialogData } from './ticket-dialog/ticket-dialog';

/** What the column shows below its name: its buttons, the rename form or the delete question. */
type Mode = 'buttons' | 'renaming' | 'confirmingDelete';

/**
 * One column of the board: its name, the buttons to rename or delete it, and its tickets with
 * the button for a new one. Renaming and the delete question are child components; this one
 * switches between them and puts the focus back on the right button when one closes.
 */
@Component({
  selector: 'app-board-column',
  imports: [CdkDrag, CdkDragHandle, CdkDropList, ColumnDeleteConfirm, ColumnRenameForm, TicketCard],
  templateUrl: './board-column.html',
})
export class BoardColumn {
  private readonly injector = inject(Injector);
  private readonly ticketService = inject(TicketService);
  private readonly board = inject(BoardService);
  private readonly dialog = inject(Dialog);

  readonly column = input.required<Column>();

  protected readonly headingId = computed(() => `column-${this.column().id}-heading`);

  protected readonly tickets = computed(
    () => this.ticketService.byColumn().get(this.column().id) ?? [],
  );

  protected readonly ticketListId = computed(() => ticketListId(this.column().id));

  /** Tickets can be dragged into the ticket list of every other column. */
  protected readonly otherTicketLists = computed(() =>
    this.board.columns
      .value()
      .filter((column) => column.id !== this.column().id)
      .map((column) => ticketListId(column.id)),
  );

  protected readonly ticketError = signal<string | undefined>(undefined);

  protected readonly mode = signal<Mode>('buttons');
  protected readonly deleteError = signal<string | undefined>(undefined);

  private readonly renameButton = viewChild<ElementRef<HTMLButtonElement>>('renameButton');
  private readonly deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');

  protected startRenaming(): void {
    this.mode.set('renaming');
  }

  protected stopRenaming(): void {
    this.mode.set('buttons');
    this.focusAfterRender(() => this.renameButton()?.nativeElement.focus());
  }

  protected askToDelete(): void {
    this.deleteError.set(undefined);
    this.mode.set('confirmingDelete');
  }

  protected cancelDelete(): void {
    this.mode.set('buttons');
    this.focusAfterRender(() => this.deleteButton()?.nativeElement.focus());
  }

  protected deleteFailed(message: string): void {
    this.deleteError.set(message);
    this.cancelDelete();
  }

  /** A ticket was dropped into this column's list, from this column or another one. */
  protected dropTicket(event: CdkDragDrop<number, number, Ticket>): void {
    void this.saveTicketMove(event.item.data, this.column(), event.currentIndex);
  }

  /** Opens the wide dialog for a new ticket at the bottom of this column. */
  protected openCreateDialog(): void {
    this.dialog.open<void, CreateTicketDialogData>(CreateTicketDialog, {
      data: { columnId: this.column().id, columnName: this.column().name },
      ariaLabelledBy: 'create-ticket-dialog-title',
    });
  }

  /** Shows a ticket in full in a dialog, where it can be edited or deleted. */
  protected openTicket(ticket: Ticket): void {
    this.dialog.open<void, TicketDialogData>(TicketDialog, {
      data: { ticketId: ticket.id },
      ariaLabelledBy: 'ticket-dialog-title',
    });
  }

  private async saveTicketMove(ticket: Ticket, target: Column, index: number): Promise<void> {
    this.ticketError.set(undefined);
    try {
      await this.ticketService.moveTicket(ticket.id, target.id, index);
    } catch {
      this.ticketError.set(
        'Das Ticket konnte nicht verschoben werden. Der gespeicherte Stand wird wieder geladen.',
      );
    }
  }

  /** Elements inside @if blocks exist only after the next render. */
  private focusAfterRender(focus: () => void): void {
    afterNextRender(focus, { injector: this.injector });
  }
}

function ticketListId(columnId: number): string {
  return `column-${columnId}-tickets`;
}
