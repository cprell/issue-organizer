import { HttpErrorResponse } from '@angular/common/http';
import { maxLength, schema, validate } from '@angular/forms/signals';
import { TypeColor } from '../data/ticket-type';

/** Same limit as the backend (TicketTypeService.MAX_NAME_LENGTH). */
export const MAX_TYPE_NAME_LENGTH = 50;

/** Form model of the forms that create or change a ticket type. */
export interface TypeFormModel {
  name: string;
  color: TypeColor;
}

/** Validation shared by the create and change forms. */
export const typeFormSchema = schema<TypeFormModel>((path) => {
  validate(path.name, ({ value }) =>
    value().trim() ? undefined : { kind: 'blank', message: 'Bitte gib einen Namen ein.' },
  );
  maxLength(path.name, MAX_TYPE_NAME_LENGTH, {
    message: `Höchstens ${MAX_TYPE_NAME_LENGTH} Zeichen.`,
  });
});

/** Turns a failed request about a type into a message, from the status code. */
export function typeErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 409:
        return 'Einen Typ mit diesem Namen gibt es schon.';
      case 400:
        return 'Name oder Farbe sind ungültig.';
      case 404:
        return 'Diesen Typ gibt es nicht mehr. Lade die Seite neu.';
    }
    if (error.status === 0 || error.status >= 500) {
      return 'Der Server ist nicht erreichbar. Läuft das Backend?';
    }
  }
  return fallback;
}
