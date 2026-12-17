import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Dialog } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import {
  Component,
  DOCUMENT,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';
import { Ticket } from '../data/ticket';
import { TicketService } from '../data/ticket-service';
import { AddTicketForm } from './add-ticket-form/add-ticket-form';
import { ColumnDeleteConfirm } from './column-delete-confirm/column-delete-confirm';
import { ColumnRenameForm } from './column-rename-form/column-rename-form';
import { TicketCard, TicketDirection } from './ticket-card/ticket-card';
import { TicketDialog, TicketDialogData, TicketDialogResult } from './ticket-dialog/ticket-dialog';

/** What the column shows below its name: its buttons, the rename form or the delete question. */
type Mode = 'buttons' | 'renaming' | 'confirmingDelete';

/**
 * One column of the board: its name, the buttons to move, rename or delete it, and its tickets
 * with the form for a new one. Renaming and
 * the delete question are child components; this one switches between them and puts the focus
 * back on the right button when one closes.
 */
@Component({
  selector: 'app-board-column',
  imports: [
    AddTicketForm,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    ColumnDeleteConfirm,
    ColumnRenameForm,
    TicketCard,
  ],
  templateUrl: './board-column.html',
})
export class BoardColumn {
  private readonly injector = inject(Injector);
  private readonly ticketService = inject(TicketService);
  private readonly board = inject(BoardService);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);
  private readonly dialog = inject(Dialog);

  readonly column = input.required<Column>();
  readonly isFirst = input(false);
  readonly isLast = input(false);

  /** Asks the page to move this column: -1 one place left, +1 one place right. */
  readonly moveBy = output<number>();

  /** Emitted after the column was deleted, so the page can move the focus elsewhere. */
  readonly deleted = output<void>();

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
  private readonly leftButton = viewChild<ElementRef<HTMLButtonElement>>('leftButton');
  private readonly rightButton = viewChild<ElementRef<HTMLButtonElement>>('rightButton');
  private readonly addTicketForm = viewChild.required<AddTicketForm>('addTicketForm');

  protected startRenaming(): void {
    this.mode.set('renaming');
  }

  protected stopRenaming(): void {
    this.mode.set('buttons');
    this.focusAfterRender(() => this.renameButton()?.nativeElement.focus());
  }

  protected move(step: -1 | 1): void {
    this.moveBy.emit(step);
    // Moving the column moves its DOM element, and the browser drops the focus on the way.
    // Put it back on the same button, or on the other one if this end was reached.
    this.focusAfterRender(() => {
      const [same, other] =
        step < 0
          ? [this.leftButton(), this.rightButton()]
          : [this.rightButton(), this.leftButton()];
      const target = same?.nativeElement.disabled ? other : same;
      target?.nativeElement.focus();
    });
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

  /** One of a ticket's arrow buttons was used. */
  protected moveTicket(ticket: Ticket, direction: TicketDirection): void {
    let target = this.column();
    let index = ticket.position;
    if (direction === 'up' || direction === 'down') {
      index += direction === 'up' ? -1 : 1;
    } else {
      const columns = this.board.columns.value();
      const neighbour = columns[this.column().position + (direction === 'left' ? -1 : 1)];
      if (!neighbour) {
        return;
      }
      target = neighbour;
      // Keep the height if the other column has room, else go to its bottom.
      index = Math.min(index, this.ticketService.byColumn().get(neighbour.id)?.length ?? 0);
    }
    void this.saveTicketMove(ticket, target, index);
    // The card is re-rendered at its new place, possibly in another column, and the browser
    // drops the focus. Put it on the same arrow, or on another one if this one is disabled.
    this.focusAfterRender(() => this.focusTicketButton(ticket.id, direction));
  }

  /** Shows a ticket in full in a dialog, where it can be edited or deleted. */
  protected openTicket(ticket: Ticket): void {
    const ref = this.dialog.open<TicketDialogResult, TicketDialogData>(TicketDialog, {
      data: { ticketId: ticket.id },
      ariaLabelledBy: 'ticket-dialog-title',
    });
    ref.closed.subscribe((result) => {
      // The dialog gives the focus back to the card's title, which is gone after a delete.
      if (result === 'deleted') {
        this.focusAfterRender(() => this.addTicketForm().focus());
      }
    });
  }

  private async saveTicketMove(ticket: Ticket, target: Column, index: number): Promise<void> {
    this.ticketError.set(undefined);
    const saving = this.ticketService.moveTicket(ticket.id, target.id, index);
    // The list is already changed here; tell screen reader users where the ticket went.
    const count = this.ticketService.byColumn().get(target.id)?.length ?? 0;
    void this.announcer.announce(
      `Ticket „${ticket.title}“ ist jetzt in Spalte „${target.name}“ an Position ${index + 1} von ${count}.`,
    );
    try {
      await saving;
    } catch {
      this.ticketError.set(
        'Das Ticket konnte nicht verschoben werden. Der gespeicherte Stand wird wieder geladen.',
      );
    }
  }

  private focusTicketButton(ticketId: number, preferred: TicketDirection): void {
    const order: TicketDirection[] = [preferred, 'up', 'down', 'left', 'right'];
    for (const direction of order) {
      const button = this.document.getElementById(`ticket-${ticketId}-move-${direction}`);
      if (button instanceof HTMLButtonElement && !button.disabled) {
        button.focus();
        return;
      }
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
