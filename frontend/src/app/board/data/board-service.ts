import { moveItemInArray } from '@angular/cdk/drag-drop';
import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Column } from './column';

/**
 * The URL of a list of a board, e.g. `/api/boards/1/columns`, for the httpResources of the board
 * services. Undefined without a board: a resource then sends no request and shows its default
 * value.
 */
export function boardUrl(boardId: number | undefined, path: string): string | undefined {
  return boardId === undefined ? undefined : `/api/boards/${boardId}${path}`;
}

/** Holds the columns of the current board and talks to the backend about them. */
@Service()
export class BoardService {
  private readonly http = inject(HttpClient);

  /**
   * The board (project) shown, set by the board page from the route; undefined while no board
   * page is open. The column, type and ticket lists follow it.
   */
  readonly boardId = signal<number | undefined>(undefined);

  /**
   * Loads the columns whenever boardId changes. Offers value(), isLoading(), error() and
   * reload() as signals and methods; update() changes the loaded list locally.
   */
  readonly columns = httpResource<Column[]>(() => boardUrl(this.boardId(), '/columns'), {
    defaultValue: [],
  });

  /** Creates a column at the right end. Rejects with the HttpErrorResponse if the backend refuses. */
  async createColumn(name: string): Promise<Column> {
    const created = await firstValueFrom(
      this.http.post<Column>(`/api/boards/${this.boardId()}/columns`, { name }),
    );
    // Add the new column to the list we already have instead of loading all columns again.
    this.columns.update((columns) => [...columns, created]);
    return created;
  }

  /** Renames a column. Rejects with the HttpErrorResponse if the backend refuses. */
  async renameColumn(columnId: number, name: string): Promise<Column> {
    const renamed = await firstValueFrom(
      this.http.patch<Column>(`/api/columns/${columnId}`, { name }),
    );
    this.columns.update((columns) =>
      columns.map((column) => (column.id === columnId ? renamed : column)),
    );
    return renamed;
  }

  /**
   * Moves a column to another place (0 = leftmost). The list changes at once, before the backend
   * answers, so dragging feels instant. If saving fails, the saved order is loaded again.
   */
  async moveColumn(columnId: number, toIndex: number): Promise<void> {
    const current = this.columns.value();
    const fromIndex = current.findIndex((column) => column.id === columnId);
    if (fromIndex < 0 || toIndex < 0 || toIndex >= current.length || fromIndex === toIndex) {
      return;
    }
    const reordered = [...current];
    moveItemInArray(reordered, fromIndex, toIndex);
    this.columns.set(reordered.map((column, index) => ({ ...column, position: index })));

    try {
      await firstValueFrom(
        this.http.put<Column[]>(`/api/boards/${this.boardId()}/columns/order`, {
          columnIds: reordered.map((column) => column.id),
        }),
      );
    } catch (error) {
      this.columns.reload();
      throw error;
    }
  }

  /** Deletes a column. The backend closes the gap in the positions; the local list does the same. */
  async deleteColumn(columnId: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`/api/columns/${columnId}`));
    } catch (error) {
      // 404: someone else deleted it already. That is the state we wanted, so carry on.
      if (!(error instanceof HttpErrorResponse && error.status === 404)) {
        throw error;
      }
    }
    this.columns.update((columns) =>
      columns
        .filter((column) => column.id !== columnId)
        .map((column, index) => ({ ...column, position: index })),
    );
  }
}
