import { HttpErrorResponse } from '@angular/common/http';
import { maxLength, schema, validate } from '@angular/forms/signals';

/** Same limits as the backend (TicketService). */
export const MAX_TICKET_TITLE_LENGTH = 200;
export const MAX_TICKET_SUMMARY_LENGTH = 140;
export const MAX_TICKET_CONTENT_LENGTH = 10_000;

/**
 * Form model of the forms that create or edit a ticket. The type id is a string because a
 * <select> works with strings; it is turned into a number on submit.
 */
export interface TicketFormModel {
  title: string;
  summary: string;
  content: string;
  typeId: string;
}

/** Validation shared by the create and edit forms. */
export const ticketFormSchema = schema<TicketFormModel>((path) => {
  validate(path.title, ({ value }) =>
    value().trim() ? undefined : { kind: 'blank', message: 'Bitte gib einen Titel ein.' },
  );
  maxLength(path.title, MAX_TICKET_TITLE_LENGTH, {
    message: `Höchstens ${MAX_TICKET_TITLE_LENGTH} Zeichen.`,
  });
  maxLength(path.summary, MAX_TICKET_SUMMARY_LENGTH, {
    message: `Höchstens ${MAX_TICKET_SUMMARY_LENGTH} Zeichen.`,
  });
  maxLength(path.content, MAX_TICKET_CONTENT_LENGTH, {
    message: `Höchstens ${MAX_TICKET_CONTENT_LENGTH} Zeichen.`,
  });
  validate(path.typeId, ({ value }) =>
    value() ? undefined : { kind: 'missing', message: 'Bitte wähle einen Typ.' },
  );
});

/** Turns a failed request about a ticket into a message, from the status code. */
export function ticketErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 400:
        return 'Die Eingaben sind ungültig.';
      case 404:
        return 'Das Ticket, seine Spalte oder sein Typ existiert nicht mehr. Lade die Seite neu.';
    }
    if (error.status === 0 || error.status >= 500) {
      return 'Der Server ist nicht erreichbar. Läuft das Backend?';
    }
  }
  return fallback;
}
