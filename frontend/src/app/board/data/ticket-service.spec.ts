import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BoardService } from './board-service';
import { Ticket } from './ticket';
import { TicketService } from './ticket-service';

const a: Ticket = {
  id: 1,
  columnId: 10,
  typeId: 1,
  title: 'A',
  summary: '',
  content: '',
  position: 0,
};
const b: Ticket = {
  id: 2,
  columnId: 10,
  typeId: 1,
  title: 'B',
  summary: '',
  content: '',
  position: 1,
};
const x: Ticket = {
  id: 3,
  columnId: 11,
  typeId: 1,
  title: 'X',
  summary: '',
  content: '',
  position: 0,
};

describe('TicketService', () => {
  let service: TicketService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Only the board id is needed; the real service would also load the columns.
        { provide: BoardService, useValue: { boardId: signal(1) } },
      ],
    });
    service = TestBed.inject(TicketService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function loadTickets(tickets: Ticket[]) {
    TestBed.tick();
    http.expectOne('/api/boards/1/tickets').flush(tickets);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  function titlesOf(columnId: number): string[] {
    return (service.byColumn().get(columnId) ?? []).map((ticket) => ticket.title);
  }

  it('groups the tickets by column, top to bottom', async () => {
    await loadTickets([b, x, a]);

    expect(titlesOf(10)).toEqual(['A', 'B']);
    expect(titlesOf(11)).toEqual(['X']);
    expect(titlesOf(12)).toEqual([]);
  });

  it('posts a new ticket and adds it to its column', async () => {
    await loadTickets([a]);

    const created = service.createTicket(10, {
      title: 'B',
      summary: 's',
      content: 'text',
      typeId: 1,
    });
    const request = http.expectOne({ method: 'POST', url: '/api/columns/10/tickets' });
    expect(request.request.body).toEqual({ title: 'B', summary: 's', content: 'text', typeId: 1 });
    request.flush({ ...b, content: 'text' });
    await created;

    expect(titlesOf(10)).toEqual(['A', 'B']);
  });

  it('replaces an edited ticket in the loaded list', async () => {
    await loadTickets([a, b]);

    const updated = service.updateTicket(1, {
      title: 'A2',
      summary: 's2',
      content: 'more',
      typeId: 2,
    });
    const request = http.expectOne({ method: 'PATCH', url: '/api/tickets/1' });
    expect(request.request.body).toEqual({
      title: 'A2',
      summary: 's2',
      content: 'more',
      typeId: 2,
    });
    request.flush({ ...a, title: 'A2', content: 'more', typeId: 2 });
    await updated;

    expect(titlesOf(10)).toEqual(['A2', 'B']);
  });

  describe('changing the content alone', () => {
    const contentOf = (id: number) => service.tickets.value().find((t) => t.id === id)?.content;

    it('shows the new content at once and saves it with the other fields', async () => {
      await loadTickets([{ ...a, summary: 's', content: '- [ ] x' }, b]);

      const saved = service.updateContent(1, '- [x] x');

      expect(contentOf(1)).toBe('- [x] x');
      const request = http.expectOne({ method: 'PATCH', url: '/api/tickets/1' });
      expect(request.request.body).toEqual({
        title: 'A',
        summary: 's',
        content: '- [x] x',
        typeId: 1,
      });
      request.flush({ ...a, summary: 's', content: '- [x] x' });
      await saved;
    });

    it('loads the saved state again when saving fails', async () => {
      await loadTickets([a]);

      const saved = service.updateContent(1, 'new');
      http
        .expectOne({ method: 'PATCH', url: '/api/tickets/1' })
        .flush(null, { status: 500, statusText: 'Server Error' });

      await expect(saved).rejects.toMatchObject({ status: 500 });
      TestBed.tick();
      http.expectOne('/api/boards/1/tickets').flush([a]);
      await TestBed.inject(ApplicationRef).whenStable();
      expect(contentOf(1)).toBe('');
    });
  });

  it('removes a deleted ticket and closes the gap in its column', async () => {
    const c: Ticket = { ...a, id: 4, title: 'C', position: 2 };
    await loadTickets([a, b, c, x]);

    const deleted = service.deleteTicket(2);
    http
      .expectOne({ method: 'DELETE', url: '/api/tickets/2' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    expect(service.byColumn().get(10)).toEqual([a, { ...c, position: 1 }]);
    expect(titlesOf(11)).toEqual(['X']);
  });

  describe('moving', () => {
    function layout(): string[] {
      return [10, 11].flatMap((columnId) =>
        (service.byColumn().get(columnId) ?? []).map(
          (ticket) => `${columnId}:${ticket.title}:${ticket.position}`,
        ),
      );
    }

    function expectSaved(ticketId: number, body: { columnId: number; position: number }) {
      const request = http.expectOne({ method: 'PUT', url: `/api/tickets/${ticketId}/position` });
      expect(request.request.body).toEqual(body);
      return request;
    }

    it('moves a ticket into another column at once and then saves it', async () => {
      await loadTickets([a, b, x]);

      const moved = service.moveTicket(1, 11, 1);

      // Already moved and renumbered before the backend answered.
      expect(layout()).toEqual(['10:B:0', '11:X:0', '11:A:1']);
      expectSaved(1, { columnId: 11, position: 1 }).flush({});
      await moved;
    });

    it('moves a ticket inside its column', async () => {
      await loadTickets([a, b, x]);

      const moved = service.moveTicket(1, 10, 1);

      expect(layout()).toEqual(['10:B:0', '10:A:1', '11:X:0']);
      expectSaved(1, { columnId: 10, position: 1 }).flush({});
      await moved;
    });

    it('ignores a move to the same or an impossible place', async () => {
      await loadTickets([a, b, x]);

      await service.moveTicket(1, 10, 0);
      await service.moveTicket(1, 10, 2);
      await service.moveTicket(1, 11, 2);
      await service.moveTicket(99, 11, 0);

      expect(layout()).toEqual(['10:A:0', '10:B:1', '11:X:0']);
    });

    it('loads the saved state again when saving a move fails', async () => {
      await loadTickets([a, b, x]);

      const moved = service.moveTicket(1, 11, 0);
      expectSaved(1, { columnId: 11, position: 0 }).flush(null, {
        status: 500,
        statusText: 'Server Error',
      });

      await expect(moved).rejects.toMatchObject({ status: 500 });
      TestBed.tick();
      http.expectOne('/api/boards/1/tickets').flush([a, b, x]);
      await TestBed.inject(ApplicationRef).whenStable();
      expect(layout()).toEqual(['10:A:0', '10:B:1', '11:X:0']);
    });
  });
});
