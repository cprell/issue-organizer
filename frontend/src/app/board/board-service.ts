import { HttpClient, httpResource } from '@angular/common/http';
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
}
