/** The colors a ticket type can have; the same names as the backend's TypeColor enum. */
export const TYPE_COLORS = [
  'RED',
  'ORANGE',
  'YELLOW',
  'GREEN',
  'TEAL',
  'BLUE',
  'PURPLE',
  'GRAY',
] as const;

export type TypeColor = (typeof TYPE_COLORS)[number];

/** A ticket type as the backend returns it (TicketTypeResponse). */
export interface TicketType {
  id: number;
  boardId: number;
  name: string;
  color: TypeColor;
}
