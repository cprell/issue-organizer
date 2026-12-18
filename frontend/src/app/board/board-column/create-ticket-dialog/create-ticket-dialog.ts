import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { ToastService } from '../../../toast/toast-service';
import { TicketService } from '../../data/ticket-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { MarkdownEditor } from '../../shared/markdown/markdown-editor/markdown-editor';
import { TicketFormModel, ticketErrorMessage, ticketFormSchema } from '../../shared/ticket-form';

/** What the dialog opens with: the column the new ticket goes into. */
export interface CreateTicketDialogData {
  columnId: number;
  columnName: string;
}

/**
 * A wide dialog for a new ticket, appended at the bottom of a column. Opened with the CDK
 * Dialog, which traps the focus inside, closes on Escape and gives the focus back to the button
 * that opened it. Closes after saving.
 */
@Component({
  selector: 'app-create-ticket-dialog',
  imports: [FormField, FormRoot, MarkdownEditor],
  templateUrl: './create-ticket-dialog.html',
  host: {
    class:
      'flex max-h-[90vh] w-[min(72rem,95vw)] flex-col gap-4 overflow-y-auto rounded-lg bg-card p-5 text-ink shadow-xl',
  },
})
export class CreateTicketDialog {
  protected readonly data = inject<CreateTicketDialogData>(DIALOG_DATA);
  private readonly dialogRef = inject(DialogRef);
  private readonly tickets = inject(TicketService);
  private readonly toast = inject(ToastService);

  protected readonly types = inject(TicketTypeService).list;

  // Starts with the first type, so the common case needs no choice.
  private readonly model = signal<TicketFormModel>({
    title: '',
    summary: '',
    content: '',
    typeId: this.types()[0] ? String(this.types()[0].id) : '',
  });

  protected readonly ticketForm = form(this.model, ticketFormSchema, {
    submission: {
      action: async (fields) => {
        try {
          await this.tickets.createTicket(this.data.columnId, {
            title: fields.title().value().trim(),
            summary: fields.summary().value().trim(),
            content: fields.content().value(),
            typeId: Number(fields.typeId().value()),
          });
          this.dialogRef.close();
          return undefined;
        } catch (error) {
          this.toast.error(ticketErrorMessage(error, 'Das Ticket konnte nicht angelegt werden.'));
          return undefined;
        }
      },
    },
  });

  protected readonly titleError = computed(() =>
    this.ticketForm.title().touched() ? this.ticketForm.title().errors()[0]?.message : undefined,
  );

  protected readonly summaryError = computed(() =>
    this.ticketForm.summary().touched()
      ? this.ticketForm.summary().errors()[0]?.message
      : undefined,
  );

  protected readonly contentError = computed(() =>
    this.ticketForm.content().touched()
      ? this.ticketForm.content().errors()[0]?.message
      : undefined,
  );

  protected close(): void {
    this.dialogRef.close();
  }
}
