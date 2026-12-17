/** A ticket as the backend returns it (TicketResponse). */
export interface Ticket {
  id: number;
  columnId: number;
  typeId: number;
  title: string;
  content: string;
  /** 0-based place inside its column, from top to bottom. */
  position: number;
}

/** What the user writes when creating or editing a ticket. */
export interface TicketDraft {
  title: string;
  content: string;
  typeId: number;
}
