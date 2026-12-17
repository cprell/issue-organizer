import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, validate } from '@angular/forms/signals';
import { BoardService } from './board-service';

const MAX_NAME_LENGTH = 100;

/** Form at the end of the board that adds a column. */
@Component({
  selector: 'app-add-column-form',
  imports: [FormField, FormRoot],
  template: `
    <form
      [formRoot]="columnForm"
      class="flex w-72 shrink-0 flex-col gap-2 rounded-lg border border-dashed border-slate-400 p-3"
    >
      <label for="new-column-name" class="text-sm font-medium text-slate-900">Neue Spalte</label>
      <input
        id="new-column-name"
        type="text"
        autocomplete="off"
        [formField]="columnForm.name"
        [attr.aria-invalid]="showError()"
        aria-describedby="new-column-error"
        class="rounded border border-slate-400 bg-white px-2 py-1 text-slate-900 focus:outline-2 focus:outline-blue-700"
      />
      <p id="new-column-error" class="text-sm text-red-700" aria-live="polite">
        @if (showError()) {
          {{ errorMessage() }}
        }
      </p>
      <button
        type="submit"
        [disabled]="columnForm().submitting()"
        class="self-start rounded bg-blue-700 px-3 py-1 font-medium text-white hover:bg-blue-800 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60"
      >
        Hinzufügen
      </button>
    </form>
  `,
})
export class AddColumnForm {
  private readonly board = inject(BoardService);

  private readonly model = signal({ name: '' });

  protected readonly columnForm = form(
    this.model,
    (path) => {
      validate(path.name, ({ value }) =>
        value().trim() ? undefined : { kind: 'blank', message: 'Bitte gib einen Namen ein.' },
      );
      maxLength(path.name, MAX_NAME_LENGTH, {
        message: `Höchstens ${MAX_NAME_LENGTH} Zeichen.`,
      });
    },
    {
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
            return { kind: 'server', message: messageFor(error), fieldTree: fields.name };
          }
        },
      },
    },
  );

  protected readonly showError = computed(
    () => this.columnForm.name().touched() && this.columnForm.name().invalid(),
  );

  protected readonly errorMessage = computed(() => this.columnForm.name().errors()[0]?.message);
}

function messageFor(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 409) {
      return 'Eine Spalte mit diesem Namen gibt es schon.';
    }
    if (error.status === 400) {
      return 'Dieser Name ist ungültig.';
    }
    if (error.status === 0 || error.status >= 500) {
      return 'Der Server ist nicht erreichbar. Läuft das Backend?';
    }
  }
  return 'Die Spalte konnte nicht angelegt werden.';
}
