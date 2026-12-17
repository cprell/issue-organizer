import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Column } from './column';

/** Until boards can be chosen in the UI, the app shows the one board the migration creates. */
const DEFAULT_BOARD_ID = 1;

/** Holds the columns of the current board and talks to the backend about them. */
@Service()
export class BoardService {
  private readonly http = inject(HttpClient);

  readonly boardId = signal(DEFAULT_BOARD_ID);

  /**
   * Loads the columns whenever boardId changes. Offers value(), isLoading(), error() and
   * reload() as signals and methods; update() changes the loaded list locally.
   */
  readonly columns = httpResource<Column[]>(() => `/api/boards/${this.boardId()}/columns`, {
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
