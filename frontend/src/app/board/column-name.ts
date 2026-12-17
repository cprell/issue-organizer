import { HttpErrorResponse } from '@angular/common/http';
import { maxLength, schema, validate } from '@angular/forms/signals';

/** Same limit as the backend (BoardColumnService.MAX_NAME_LENGTH). */
export const MAX_COLUMN_NAME_LENGTH = 100;

/** Form model of the forms that create or rename a column. */
export interface ColumnNameModel {
  name: string;
}

/** Validation shared by the create and rename forms. */
export const columnNameSchema = schema<ColumnNameModel>((path) => {
  validate(path.name, ({ value }) =>
    value().trim() ? undefined : { kind: 'blank', message: 'Bitte gib einen Namen ein.' },
  );
  maxLength(path.name, MAX_COLUMN_NAME_LENGTH, {
    message: `Höchstens ${MAX_COLUMN_NAME_LENGTH} Zeichen.`,
  });
});

/**
 * Turns a failed request into a message for the user. The backend's own texts are English and
 * meant for developers, so the UI words its messages from the status code.
 */
export function columnErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 409:
        return 'Eine Spalte mit diesem Namen gibt es schon.';
      case 400:
        return 'Dieser Name ist ungültig.';
      case 404:
        return 'Diese Spalte gibt es nicht mehr. Lade die Seite neu.';
    }
    if (error.status === 0 || error.status >= 500) {
      return 'Der Server ist nicht erreichbar. Läuft das Backend?';
    }
  }
  return fallback;
}
