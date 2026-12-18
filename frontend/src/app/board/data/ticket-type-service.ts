import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Service, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BoardService, boardUrl } from './board-service';
import { TicketType, TypeColor } from './ticket-type';

/** Holds the ticket types of the current board and talks to the backend about them. */
@Service()
export class TicketTypeService {
  private readonly http = inject(HttpClient);
  private readonly board = inject(BoardService);

  /** Loads the types whenever the board changes; sorted by name, like the backend sends them. */
  readonly types = httpResource<TicketType[]>(
    () => boardUrl(this.board.boardId(), '/ticket-types'),
    {
      defaultValue: [],
    },
  );

  /**
   * The types, or none while loading failed. `types.value()` throws in the error state, so
   * everything that is shown anyway (cards, forms) reads this instead; the board shows the error.
   */
  readonly list = computed(() => (this.types.hasValue() ? this.types.value() : []));

  /** Look-up for ticket cards, which know only the type id. */
  readonly byId = computed(() => new Map(this.list().map((type) => [type.id, type])));

  /** Creates a type. Rejects with the HttpErrorResponse if the backend refuses. */
  async createType(name: string, color: TypeColor): Promise<TicketType> {
    const created = await firstValueFrom(
      this.http.post<TicketType>(`/api/boards/${this.board.boardId()}/ticket-types`, {
        name,
        color,
      }),
    );
    this.types.update((types) => sortByName([...types, created]));
    return created;
  }

  /** Renames and recolors a type. Its tickets follow, since they only hold its id. */
  async updateType(typeId: number, name: string, color: TypeColor): Promise<TicketType> {
    const updated = await firstValueFrom(
      this.http.patch<TicketType>(`/api/ticket-types/${typeId}`, { name, color }),
    );
    this.types.update((types) =>
      sortByName(types.map((type) => (type.id === typeId ? updated : type))),
    );
    return updated;
  }

  /** Deletes a type. Rejects with status 409 while tickets still use it. */
  async deleteType(typeId: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`/api/ticket-types/${typeId}`));
    } catch (error) {
      // 404: already deleted by someone else, which is what we wanted.
      if (!(error instanceof HttpErrorResponse && error.status === 404)) {
        throw error;
      }
    }
    this.types.update((types) => types.filter((type) => type.id !== typeId));
  }
}

function sortByName(types: TicketType[]): TicketType[] {
  return types.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}
