import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { ToastService } from '../../../toast/toast-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { COLOR_OPTIONS } from '../../shared/color-options';
import { TypeFormModel, typeErrorMessage, typeFormSchema } from '../../shared/type-form';

/** Form at the end of the settings panel that adds a ticket type. */
@Component({
  selector: 'app-add-type-form',
  imports: [FormField, FormRoot],
  templateUrl: './add-type-form.html',
})
export class AddTypeForm {
  private readonly service = inject(TicketTypeService);
  private readonly toast = inject(ToastService);

  protected readonly colorOptions = COLOR_OPTIONS;

  private readonly model = signal<TypeFormModel>({ name: '', color: 'GRAY' });

  protected readonly typeForm = form(this.model, typeFormSchema, {
    submission: {
      action: async (fields) => {
        try {
          await this.service.createType(fields.name().value().trim(), fields.color().value());
          // Keep the color: several types in a row often share one.
          this.model.update((model) => ({ ...model, name: '' }));
          fields().reset();
          return undefined;
        } catch (error) {
          this.toast.error(typeErrorMessage(error, 'Der Typ konnte nicht angelegt werden.'));
          return undefined;
        }
      },
    },
  });

  protected readonly showError = computed(
    () => this.typeForm.name().touched() && this.typeForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.typeForm.name().errors()[0]?.message);
}
