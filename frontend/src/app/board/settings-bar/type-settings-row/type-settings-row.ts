import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { TicketType } from '../../data/ticket-type';
import { TicketTypeService } from '../../data/ticket-type-service';
import { COLOR_OPTIONS } from '../../shared/color-options';
import { TypeFormModel, typeErrorMessage, typeFormSchema } from '../../shared/type-form';
import { TypeLabel } from '../../shared/type-label/type-label';

/** One ticket type in the settings: name and color to edit, a preview, save and delete. */
@Component({
  selector: 'app-type-settings-row',
  imports: [FormField, FormRoot, TypeLabel],
  templateUrl: './type-settings-row.html',
})
export class TypeSettingsRow {
  private readonly service = inject(TicketTypeService);

  readonly type = input.required<TicketType>();

  /** Emitted after the type was deleted, so the panel can move the focus elsewhere. */
  readonly deleted = output<void>();

  protected readonly colorOptions = COLOR_OPTIONS;
  protected readonly idPrefix = computed(() => `type-${this.type().id}`);
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal<string | undefined>(undefined);
  protected readonly saved = signal(false);

  // Starts from the saved type and starts over when a saved version comes back.
  private readonly model = linkedSignal<TypeFormModel>(() => ({
    name: this.type().name,
    color: this.type().color,
  }));

  /** The label as it would look with what is typed now. */
  protected readonly preview = computed(() => ({
    ...this.type(),
    name: this.model().name.trim() || this.type().name,
    color: this.model().color,
  }));

  protected readonly typeForm = form(this.model, typeFormSchema, {
    submission: {
      action: async (fields) => {
        this.saved.set(false);
        const name = fields.name().value().trim();
        const color = fields.color().value();
        if (name === this.type().name && color === this.type().color) {
          return undefined;
        }
        try {
          await this.service.updateType(this.type().id, name, color);
          this.saved.set(true);
          return undefined;
        } catch (error) {
          return {
            kind: 'server',
            message: typeErrorMessage(error, 'Der Typ konnte nicht gespeichert werden.'),
            fieldTree: fields.name,
          };
        }
      },
    },
  });

  protected readonly showError = computed(
    () => this.typeForm.name().touched() && this.typeForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.typeForm.name().errors()[0]?.message);

  protected async remove(): Promise<void> {
    this.deleteError.set(undefined);
    this.deleting.set(true);
    try {
      await this.service.deleteType(this.type().id);
      this.deleted.emit();
    } catch (error) {
      this.deleteError.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? `„${this.type().name}“ wird noch von Tickets verwendet. Gib ihnen zuerst einen anderen Typ.`
          : typeErrorMessage(error, 'Der Typ konnte nicht gelöscht werden.'),
      );
    } finally {
      this.deleting.set(false);
    }
  }
}
