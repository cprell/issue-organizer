import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { ToastService } from '../../../toast/toast-service';
import { BoardService } from '../../data/board-service';
import { ColumnNameModel, columnErrorMessage, columnNameSchema } from '../../shared/column-name';

/** Form in the settings panel that adds a column at the end of the board. */
@Component({
  selector: 'app-add-column-form',
  imports: [FormField, FormRoot],
  templateUrl: './add-column-form.html',
})
export class AddColumnForm {
  private readonly board = inject(BoardService);
  private readonly toast = inject(ToastService);

  private readonly model = signal<ColumnNameModel>({ name: '' });

  protected readonly columnForm = form(this.model, columnNameSchema, {
    submission: {
      // Runs only when the field validators pass. A refusal of the server is no input error,
      // so it goes to a toast, not to the field.
      action: async (fields) => {
        try {
          await this.board.createColumn(fields.name().value().trim());
          this.model.set({ name: '' });
          fields().reset();
          return undefined;
        } catch (error) {
          this.toast.error(columnErrorMessage(error, 'Die Spalte konnte nicht angelegt werden.'));
          return undefined;
        }
      },
    },
  });

  protected readonly showError = computed(
    () => this.columnForm.name().touched() && this.columnForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.columnForm.name().errors()[0]?.message);
}
