import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { ToastService } from '../../../toast/toast-service';
import { BoardService } from '../../data/board-service';
import { Column } from '../../data/column';
import { ColumnNameModel, columnErrorMessage, columnNameSchema } from '../../shared/column-name';

/**
 * Inline form that renames a column. It exists only while the user edits, so it starts with
 * the current name and the focus in the field.
 */
@Component({
  selector: 'app-column-rename-form',
  imports: [FormField, FormRoot],
  templateUrl: './column-rename-form.html',
})
export class ColumnRenameForm {
  private readonly board = inject(BoardService);
  private readonly toast = inject(ToastService);

  readonly column = input.required<Column>();

  /** Emitted after a successful save and on cancel; the parent hides the form. */
  readonly closed = output<void>();

  protected readonly inputId = computed(() => `column-${this.column().id}-name`);
  protected readonly errorId = computed(() => `column-${this.column().id}-error`);

  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  // Inputs are not set yet in the constructor, so the model follows the column's name instead
  // of being filled once. It depends on the name only: moving columns hands in a new Column
  // object with the same name, and that must not wipe what the user has typed.
  private readonly currentName = computed(() => this.column().name);
  private readonly model = linkedSignal<ColumnNameModel>(() => ({ name: this.currentName() }));

  protected readonly renameForm = form(this.model, columnNameSchema, {
    submission: {
      action: async (fields) => {
        const name = fields.name().value().trim();
        if (name === this.column().name) {
          this.closed.emit();
          return undefined;
        }
        try {
          await this.board.renameColumn(this.column().id, name);
          this.closed.emit();
          return undefined;
        } catch (error) {
          this.toast.error(columnErrorMessage(error, 'Die Spalte konnte nicht umbenannt werden.'));
          return undefined;
        }
      },
    },
  });

  protected readonly showError = computed(
    () => this.renameForm.name().touched() && this.renameForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.renameForm.name().errors()[0]?.message);

  constructor() {
    afterNextRender(() => {
      const field = this.nameInput().nativeElement;
      field.focus();
      field.select();
    });
  }
}
