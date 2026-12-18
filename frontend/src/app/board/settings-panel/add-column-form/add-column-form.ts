import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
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

  private readonly model = signal<ColumnNameModel>({ name: '' });

  protected readonly columnForm = form(this.model, columnNameSchema, {
    submission: {
      // Runs only when the field validators pass. Errors returned here are shown like
      // validation errors until the user edits the field again.
      action: async (fields) => {
        try {
          await this.board.createColumn(fields.name().value().trim());
          this.model.set({ name: '' });
          fields().reset();
          return undefined;
        } catch (error) {
          return {
            kind: 'server',
            message: columnErrorMessage(error, 'Die Spalte konnte nicht angelegt werden.'),
            fieldTree: fields.name,
          };
        }
      },
    },
  });

  protected readonly showError = computed(
    () => this.columnForm.name().touched() && this.columnForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.columnForm.name().errors()[0]?.message);
}
