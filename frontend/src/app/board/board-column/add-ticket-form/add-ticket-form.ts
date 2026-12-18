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
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { Column } from '../../data/column';
import { TicketService } from '../../data/ticket-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { MarkdownEditor } from '../../shared/markdown/markdown-editor/markdown-editor';
import { TicketFormModel, ticketErrorMessage, ticketFormSchema } from '../../shared/ticket-form';

/**
 * At the bottom of a column: a button that opens a form for a new ticket. The form stays open
 * after saving, so several tickets can be written in a row.
 */
@Component({
  selector: 'app-add-ticket-form',
  imports: [FormField, FormRoot, MarkdownEditor],
  templateUrl: './add-ticket-form.html',
})
export class AddTicketForm {
  private readonly tickets = inject(TicketService);
  private readonly injector = inject(Injector);

  readonly column = input.required<Column>();

  protected readonly types = inject(TicketTypeService).types;
  protected readonly isOpen = signal(false);
  protected readonly idPrefix = computed(() => `column-${this.column().id}-new-ticket`);

  private readonly openButton = viewChild<ElementRef<HTMLButtonElement>>('openButton');
  private readonly titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');

  private readonly model = signal<TicketFormModel>({
    title: '',
    summary: '',
    content: '',
    typeId: '',
  });

  protected readonly ticketForm = form(this.model, ticketFormSchema, {
    submission: {
      action: async (fields) => {
        const typeId = fields.typeId().value();
        try {
          await this.tickets.createTicket(this.column().id, {
            title: fields.title().value().trim(),
            summary: fields.summary().value().trim(),
            content: fields.content().value(),
            typeId: Number(typeId),
          });
          // Keep the type: tickets written in a row are often of one kind.
          this.model.set({ title: '', summary: '', content: '', typeId });
          fields().reset();
          this.titleInput()?.nativeElement.focus();
          return undefined;
        } catch (error) {
          return {
            kind: 'server',
            message: ticketErrorMessage(error, 'Das Ticket konnte nicht angelegt werden.'),
            fieldTree: fields.title,
          };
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

  protected open(): void {
    // Start with the first type, so the common case needs no choice.
    const firstType = this.types.value()[0];
    this.model.set({
      title: '',
      summary: '',
      content: '',
      typeId: firstType ? String(firstType.id) : '',
    });
    this.ticketForm().reset();
    this.isOpen.set(true);
    afterNextRender(() => this.titleInput()?.nativeElement.focus(), { injector: this.injector });
  }

  protected close(): void {
    this.isOpen.set(false);
    afterNextRender(() => this.openButton()?.nativeElement.focus(), { injector: this.injector });
  }
}
