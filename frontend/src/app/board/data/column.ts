/** A board column as the backend returns it (ColumnResponse). */
export interface Column {
  id: number;
  boardId: number;
  name: string;
  position: number;
}
