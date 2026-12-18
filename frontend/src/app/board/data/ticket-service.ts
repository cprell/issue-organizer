import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Service, computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BoardService, boardUrl } from './board-service';
import { Ticket, TicketDraft } from './ticket';

/** Holds the tickets of the current board and talks to the backend about them. */
@Service()
export class TicketService {
  private readonly http = inject(HttpClient);
  private readonly board = inject(BoardService);

  /** All tickets of the board in one request; the columns pick theirs from byColumn. */
  readonly tickets = httpResource<Ticket[]>(() => boardUrl(this.board.boardId(), '/tickets'), {
    defaultValue: [],
  });

  /** The tickets of each column, from top to bottom. */
  readonly byColumn = computed(() => {
    const result = new Map<number, Ticket[]>();
    const sorted = [...this.tickets.value()].sort((a, b) => a.position - b.position);
    for (const ticket of sorted) {
      result.set(ticket.columnId, [...(result.get(ticket.columnId) ?? []), ticket]);
    }
    return result;
  });

  /** Creates a ticket at the bottom of a column. Rejects with the HttpErrorResponse on failure. */
  async createTicket(columnId: number, draft: TicketDraft): Promise<Ticket> {
    const created = await firstValueFrom(
      this.http.post<Ticket>(`/api/columns/${columnId}/tickets`, draft),
    );
    this.tickets.update((tickets) => [...tickets, created]);
    return created;
  }

  /** Changes title, summary, content and type. Rejects with the HttpErrorResponse on failure. */
  async updateTicket(ticketId: number, draft: TicketDraft): Promise<Ticket> {
    const updated = await firstValueFrom(
      this.http.patch<Ticket>(`/api/tickets/${ticketId}`, draft),
    );
    this.tickets.update((tickets) =>
      tickets.map((ticket) => (ticket.id === ticketId ? updated : ticket)),
    );
    return updated;
  }

  /**
   * Saves a new content, for small changes such as a ticked task. Optimistic like a move: the
   * list changes at once; if saving fails, the saved state is loaded again. The answer does not
   * replace the local ticket, so a second change made meanwhile is not undone by the first answer.
   */
  async updateContent(ticketId: number, content: string): Promise<void> {
    const ticket = this.tickets.value().find((t) => t.id === ticketId);
    if (!ticket) {
      return;
    }
    this.tickets.update((tickets) =>
      tickets.map((t) => (t.id === ticketId ? { ...t, content } : t)),
    );
    const { title, summary, typeId } = ticket;
    try {
      await firstValueFrom(
        this.http.patch<Ticket>(`/api/tickets/${ticketId}`, { title, summary, content, typeId }),
      );
    } catch (error) {
      this.tickets.reload();
      throw error;
    }
  }

  /** Deletes a ticket. The backend closes the gap in its column; the local list does the same. */
  async deleteTicket(ticketId: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`/api/tickets/${ticketId}`));
    } catch (error) {
      // 404: someone else deleted it already, which is what we wanted.
      if (!(error instanceof HttpErrorResponse && error.status === 404)) {
        throw error;
      }
    }
    const deleted = this.tickets.value().find((ticket) => ticket.id === ticketId);
    this.tickets.update((tickets) =>
      tickets
        .filter((ticket) => ticket.id !== ticketId)
        .map((ticket) =>
          deleted && ticket.columnId === deleted.columnId && ticket.position > deleted.position
            ? { ...ticket, position: ticket.position - 1 }
            : ticket,
        ),
    );
  }

  /**
   * Moves a ticket to a place in a column (possibly its own). The place counts the other
   * tickets of that column: 0 is the top, their number the bottom. The list changes at once,
   * before the backend answers; if saving fails, the saved state is loaded again.
   */
  async moveTicket(ticketId: number, toColumnId: number, toIndex: number): Promise<void> {
    const current = this.tickets.value();
    const ticket = current.find((t) => t.id === ticketId);
    if (!ticket) {
      return;
    }
    const others = (columnId: number) =>
      (this.byColumn().get(columnId) ?? []).filter((t) => t.id !== ticketId);
    const target = others(toColumnId);
    const sameColumn = ticket.columnId === toColumnId;
    if (toIndex < 0 || toIndex > target.length || (sameColumn && ticket.position === toIndex)) {
      return;
    }
    target.splice(toIndex, 0, { ...ticket, columnId: toColumnId });
    const source = sameColumn ? [] : others(ticket.columnId);

    // Renumber both columns 0, 1, 2, ... as the backend does.
    const changed = new Map<number, Ticket>();
    for (const list of [source, target]) {
      list.forEach((t, index) => changed.set(t.id, { ...t, position: index }));
    }
    this.tickets.set(current.map((t) => changed.get(t.id) ?? t));

    try {
      await firstValueFrom(
        this.http.put<Ticket>(`/api/tickets/${ticketId}/position`, {
          columnId: toColumnId,
          position: toIndex,
        }),
      );
    } catch (error) {
      this.tickets.reload();
      throw error;
    }
  }
}
