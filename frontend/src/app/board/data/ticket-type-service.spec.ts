import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BoardService } from './board-service';
import { TicketType } from './ticket-type';
import { TicketTypeService } from './ticket-type-service';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const task: TicketType = { id: 3, boardId: 1, name: 'Task', color: 'BLUE' };

describe('TicketTypeService', () => {
  let service: TicketTypeService;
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
    service = TestBed.inject(TicketTypeService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function loadTypes(types: TicketType[]) {
    TestBed.tick();
    http.expectOne('/api/boards/1/ticket-types').flush(types);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('loads the types and finds them by id', async () => {
    await loadTypes([bug, task]);

    expect(service.types.value()).toEqual([bug, task]);
    expect(service.byId().get(3)).toEqual(task);
  });

  it('gives an empty list and look-up while loading failed, instead of throwing', async () => {
    TestBed.tick();
    http
      .expectOne('/api/boards/1/ticket-types')
      .flush(null, { status: 504, statusText: 'Gateway Timeout' });
    await TestBed.inject(ApplicationRef).whenStable();

    expect(service.types.error()).toBeTruthy();
    expect(service.list()).toEqual([]);
    expect(service.byId().size).toBe(0);
  });

  it('posts a new type and keeps the list sorted by name', async () => {
    await loadTypes([bug, task]);

    const created = service.createType('Feature', 'GREEN');
    const request = http.expectOne({ method: 'POST', url: '/api/boards/1/ticket-types' });
    expect(request.request.body).toEqual({ name: 'Feature', color: 'GREEN' });
    request.flush({ id: 2, boardId: 1, name: 'Feature', color: 'GREEN' });
    await created;

    expect(service.types.value().map((type) => type.name)).toEqual(['Bug', 'Feature', 'Task']);
  });

  it('updates a type in the loaded list', async () => {
    await loadTypes([bug, task]);

    const updated = service.updateType(1, 'Zebra', 'ORANGE');
    const request = http.expectOne({ method: 'PATCH', url: '/api/ticket-types/1' });
    expect(request.request.body).toEqual({ name: 'Zebra', color: 'ORANGE' });
    request.flush({ ...bug, name: 'Zebra', color: 'ORANGE' });
    await updated;

    expect(service.types.value().map((type) => type.name)).toEqual(['Task', 'Zebra']);
  });

  it('keeps a type that is still in use', async () => {
    await loadTypes([bug]);

    const deleted = service.deleteType(1);
    http
      .expectOne({ method: 'DELETE', url: '/api/ticket-types/1' })
      .flush(null, { status: 409, statusText: 'Conflict' });

    await expect(deleted).rejects.toMatchObject({ status: 409 });
    expect(service.types.value()).toEqual([bug]);
  });

  it('removes a deleted type', async () => {
    await loadTypes([bug, task]);

    const deleted = service.deleteType(1);
    http
      .expectOne({ method: 'DELETE', url: '/api/ticket-types/1' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    expect(service.types.value()).toEqual([task]);
  });
});
