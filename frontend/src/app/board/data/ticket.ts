/** A ticket as the backend returns it (TicketResponse). */
export interface Ticket {
  id: number;
  columnId: number;
  typeId: number;
  title: string;
  /** Short plain text for the card; empty when there is none. */
  summary: string;
  /** Markdown; empty when there is none. */
  content: string;
  /** 0-based place inside its column, from top to bottom. */
  position: number;
}

/** What the user writes when creating or editing a ticket. */
export interface TicketDraft {
  title: string;
  summary: string;
  content: string;
  typeId: number;
}
