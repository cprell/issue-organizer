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
  template: `
    <form [formRoot]="renameForm" class="flex flex-col gap-2">
      <label [for]="inputId()" class="sr-only">Neuer Name für Spalte {{ column().name }}</label>
      <input
        #nameInput
        [id]="inputId()"
        type="text"
        autocomplete="off"
        [formField]="renameForm.name"
        [attr.aria-invalid]="showError()"
        [attr.aria-describedby]="errorId()"
        (keydown.escape)="closed.emit()"
        class="rounded border border-slate-400 bg-white px-2 py-1 font-semibold text-slate-900 focus:outline-2 focus:outline-blue-700"
      />
      <p [id]="errorId()" class="text-sm text-red-700" aria-live="polite">
        @if (showError()) {
          {{ errorMessage() }}
        }
      </p>
      <div class="flex gap-2">
        <button
          type="submit"
          [disabled]="renameForm().submitting()"
          class="rounded bg-blue-700 px-3 py-1 text-sm font-medium text-white hover:bg-blue-800 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60"
        >
          Speichern
        </button>
        <button
          type="button"
          (click)="closed.emit()"
          class="rounded px-3 py-1 text-sm font-medium text-slate-800 hover:bg-slate-200 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
        >
          Abbrechen
        </button>
      </div>
    </form>
  `,
})
export class ColumnRenameForm {
  private readonly board = inject(BoardService);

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
          return {
            kind: 'server',
            message: columnErrorMessage(error, 'Die Spalte konnte nicht umbenannt werden.'),
            fieldTree: fields.name,
          };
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
