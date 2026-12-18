import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { ToastService } from '../../../toast/toast-service';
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
  private readonly toast = inject(ToastService);

  readonly type = input.required<TicketType>();

  protected readonly colorOptions = COLOR_OPTIONS;
  protected readonly idPrefix = computed(() => `type-${this.type().id}`);
  protected readonly deleting = signal(false);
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
          this.toast.error(typeErrorMessage(error, 'Der Typ konnte nicht gespeichert werden.'));
          return undefined;
        }
      },
    },
  });

  protected readonly showError = computed(
    () => this.typeForm.name().touched() && this.typeForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.typeForm.name().errors()[0]?.message);

  protected async remove(): Promise<void> {
    this.deleting.set(true);
    try {
      await this.service.deleteType(this.type().id);
    } catch (error) {
      this.toast.error(
        error instanceof HttpErrorResponse && error.status === 409
          ? `„${this.type().name}“ wird noch von Tickets verwendet. Gib ihnen zuerst einen anderen Typ.`
          : typeErrorMessage(error, 'Der Typ konnte nicht gelöscht werden.'),
      );
    } finally {
      this.deleting.set(false);
    }
  }
}
