import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { TicketService } from '../../data/ticket-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { MarkdownEditor } from '../../shared/markdown/markdown-editor/markdown-editor';
import { toggleTask } from '../../shared/markdown/markdown-tasks';
import { MarkdownView } from '../../shared/markdown/markdown-view/markdown-view';
import { TicketFormModel, ticketErrorMessage, ticketFormSchema } from '../../shared/ticket-form';
import { TypeLabel } from '../../shared/type-label/type-label';

/** What the dialog opens with. */
export interface TicketDialogData {
  ticketId: number;
}

type Mode = 'view' | 'edit' | 'confirmingDelete';

/**
 * Shows a ticket in full and lets the user edit or delete it. Opened with the CDK Dialog, which
 * traps the focus inside, closes on Escape and puts the focus back where it was.
 */
@Component({
  selector: 'app-ticket-dialog',
  imports: [FormField, FormRoot, MarkdownEditor, MarkdownView, TypeLabel],
  templateUrl: './ticket-dialog.html',
  host: {
    class:
      'flex max-h-[90vh] w-[min(72rem,95vw)] flex-col gap-4 overflow-y-auto rounded-lg bg-card p-5 text-ink shadow-xl',
  },
})
export class TicketDialog {
  private readonly data = inject<TicketDialogData>(DIALOG_DATA);
  private readonly dialogRef = inject(DialogRef);
  private readonly ticketService = inject(TicketService);
  private readonly injector = inject(Injector);

  protected readonly types = inject(TicketTypeService).list;
  private readonly typesById = inject(TicketTypeService).byId;

  /** Read from the service, so the dialog shows saved changes at once. */
  protected readonly ticket = computed(() =>
    this.ticketService.tickets.value().find((ticket) => ticket.id === this.data.ticketId),
  );
  protected readonly type = computed(() => {
    const ticket = this.ticket();
    return ticket ? this.typesById().get(ticket.typeId) : undefined;
  });

  protected readonly mode = signal<Mode>('view');
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal<string | undefined>(undefined);
  protected readonly taskError = signal<string | undefined>(undefined);

  private readonly editButton = viewChild<ElementRef<HTMLButtonElement>>('editButton');
  private readonly deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');
  private readonly keepButton = viewChild<ElementRef<HTMLButtonElement>>('keepButton');
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');

  // Starts from the saved ticket each time the form opens (mode changes to 'edit').
  private readonly model = linkedSignal<TicketFormModel>(() => {
    this.mode();
    const ticket = this.ticket();
    return {
      title: ticket?.title ?? '',
      summary: ticket?.summary ?? '',
      content: ticket?.content ?? '',
      typeId: ticket ? String(ticket.typeId) : '',
    };
  });

  protected readonly editForm = form(this.model, ticketFormSchema, {
    submission: {
      action: async (fields) => {
        try {
          await this.ticketService.updateTicket(this.data.ticketId, {
            title: fields.title().value().trim(),
            summary: fields.summary().value().trim(),
            content: fields.content().value(),
            typeId: Number(fields.typeId().value()),
          });
          this.show('view', () => this.editButton());
          return undefined;
        } catch (error) {
          return {
            kind: 'server',
            message: ticketErrorMessage(error, 'Das Ticket konnte nicht gespeichert werden.'),
            fieldTree: fields.title,
          };
        }
      },
    },
  });

  protected readonly titleError = computed(() =>
    this.editForm.title().touched() ? this.editForm.title().errors()[0]?.message : undefined,
  );

  protected readonly summaryError = computed(() =>
    this.editForm.summary().touched() ? this.editForm.summary().errors()[0]?.message : undefined,
  );

  protected readonly contentError = computed(() =>
    this.editForm.content().touched() ? this.editForm.content().errors()[0]?.message : undefined,
  );

  constructor() {
    // Deleted elsewhere (or the board reloaded without it): nothing left to show.
    effect(() => {
      if (!this.ticketService.tickets.isLoading() && !this.ticket() && !this.deleting()) {
        this.dialogRef.close();
      }
    });
  }

  /** Ticks or unticks a task of the content and saves the ticket at once. */
  protected async toggleTask(index: number): Promise<void> {
    const ticket = this.ticket();
    const content = ticket ? toggleTask(ticket.content, index) : undefined;
    if (content === undefined) {
      return;
    }
    this.taskError.set(undefined);
    try {
      await this.ticketService.updateContent(this.data.ticketId, content);
    } catch (error) {
      this.taskError.set(ticketErrorMessage(error, 'Die Aufgabe konnte nicht gespeichert werden.'));
    }
  }

  protected startEditing(): void {
    this.show('edit', () => this.titleInput());
  }

  protected cancelEditing(): void {
    this.show('view', () => this.editButton());
  }

  protected askToDelete(): void {
    this.deleteError.set(undefined);
    // The harmless choice gets the focus, so a stray Enter does not delete.
    this.show('confirmingDelete', () => this.keepButton());
  }

  protected cancelDelete(): void {
    if (!this.deleting()) {
      this.show('view', () => this.deleteButton());
    }
  }

  protected async confirmDelete(): Promise<void> {
    this.deleting.set(true);
    try {
      await this.ticketService.deleteTicket(this.data.ticketId);
      this.dialogRef.close();
    } catch (error) {
      this.deleteError.set(ticketErrorMessage(error, 'Das Ticket konnte nicht gelöscht werden.'));
      this.deleting.set(false);
      this.show('view', () => this.deleteButton());
    }
  }

  protected close(): void {
    this.dialogRef.close();
  }

  /** Switches the mode and focuses an element of the new mode once it is rendered. */
  private show(mode: Mode, target: () => ElementRef<HTMLElement> | undefined): void {
    this.mode.set(mode);
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this.injector });
  }
}
