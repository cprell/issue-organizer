import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BoardService } from './board-service';
import { Column } from './column';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };
const done: Column = { id: 11, boardId: 1, name: 'Done', position: 1 };

describe('BoardService', () => {
  let service: BoardService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // HttpTestingController answers requests instead of a real backend.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BoardService);
    service.boardId.set(1); // the board page sets it from the route
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function loadColumns(columns: Column[]) {
    TestBed.tick(); // lets the resource send its request
    http.expectOne('/api/boards/1/columns').flush(columns);
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('sends no request without a board', async () => {
    service.boardId.set(undefined);
    TestBed.tick();

    http.expectNone((request) => request.url.startsWith('/api/boards'));
    expect(service.columns.value()).toEqual([]);
  });

  it('loads the columns of the board', async () => {
    await loadColumns([todo, done]);

    expect(service.columns.value()).toEqual([todo, done]);
  });

  it('posts a new column and appends it to the loaded list', async () => {
    await loadColumns([todo]);

    const created = service.createColumn('Done');
    const request = http.expectOne({ method: 'POST', url: '/api/boards/1/columns' });
    expect(request.request.body).toEqual({ name: 'Done' });
    request.flush(done);

    await expect(created).resolves.toEqual(done);
    expect(service.columns.value()).toEqual([todo, done]);
  });

  it('keeps the list unchanged when the backend refuses', async () => {
    await loadColumns([todo]);

    const created = service.createColumn('To Do');
    http
      .expectOne({ method: 'POST', url: '/api/boards/1/columns' })
      .flush(null, { status: 409, statusText: 'Conflict' });

    await expect(created).rejects.toMatchObject({ status: 409 });
    expect(service.columns.value()).toEqual([todo]);
  });

  it('moves a column at once and then saves the full order', async () => {
    const review: Column = { id: 12, boardId: 1, name: 'Review', position: 2 };
    await loadColumns([todo, done, review]);

    const moved = service.moveColumn(12, 0);

    // Already reordered before the backend answered.
    expect(service.columns.value().map((c) => [c.name, c.position])).toEqual([
      ['Review', 0],
      ['To Do', 1],
      ['Done', 2],
    ]);
    const request = http.expectOne({ method: 'PUT', url: '/api/boards/1/columns/order' });
    expect(request.request.body).toEqual({ columnIds: [12, 10, 11] });
    request.flush([]);
    await moved;
  });

  it('ignores a move to the same or an impossible place', async () => {
    await loadColumns([todo, done]);

    await service.moveColumn(10, 0);
    await service.moveColumn(10, 5);
    await service.moveColumn(99, 0);

    expect(service.columns.value()).toEqual([todo, done]);
  });

  it('loads the saved order again when saving a move fails', async () => {
    await loadColumns([todo, done]);

    const moved = service.moveColumn(11, 0);
    http
      .expectOne({ method: 'PUT', url: '/api/boards/1/columns/order' })
      .flush(null, { status: 500, statusText: 'Server Error' });

    await expect(moved).rejects.toMatchObject({ status: 500 });
    TestBed.tick();
    http.expectOne('/api/boards/1/columns').flush([todo, done]);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(service.columns.value()).toEqual([todo, done]);
  });

  it('renames a column in the loaded list', async () => {
    await loadColumns([todo, done]);

    const renamed = service.renameColumn(10, 'Backlog');
    const request = http.expectOne({ method: 'PATCH', url: '/api/columns/10' });
    expect(request.request.body).toEqual({ name: 'Backlog' });
    request.flush({ ...todo, name: 'Backlog' });
    await renamed;

    expect(service.columns.value().map((c) => c.name)).toEqual(['Backlog', 'Done']);
  });

  it('removes a deleted column and closes the gap in the positions', async () => {
    const review: Column = { id: 12, boardId: 1, name: 'Review', position: 2 };
    await loadColumns([todo, done, review]);

    const deleted = service.deleteColumn(11);
    http
      .expectOne({ method: 'DELETE', url: '/api/columns/11' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await deleted;

    expect(service.columns.value()).toEqual([todo, { ...review, position: 1 }]);
  });

  it('treats a column that is already gone as deleted', async () => {
    await loadColumns([todo, done]);

    const deleted = service.deleteColumn(11);
    http
      .expectOne({ method: 'DELETE', url: '/api/columns/11' })
      .flush(null, { status: 404, statusText: 'Not Found' });

    await expect(deleted).resolves.toBeUndefined();
    expect(service.columns.value()).toEqual([todo]);
  });
});
