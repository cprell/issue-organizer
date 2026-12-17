import type { MockInstance } from 'vitest';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDropList } from '@angular/cdk/drag-drop';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BoardPage } from './board-page';
import { Column } from '../data/column';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };
const done: Column = { id: 11, boardId: 1, name: 'Done', position: 1 };

describe('BoardPage', () => {
  let fixture: ComponentFixture<BoardPage>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BoardPage);
    fixture.detectChanges(); // starts loading the columns
  });

  afterEach(() => http.verify());

  /** Types and tickets are loaded too; these tests are about the columns, so none come back. */
  function flushTypes() {
    http.match('/api/boards/1/ticket-types').forEach((request) => request.flush([]));
    http.match('/api/boards/1/tickets').forEach((request) => request.flush([]));
  }

  function text(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  function headings(): string[] {
    return [...fixture.nativeElement.querySelectorAll('app-board-column h2')].map((h) =>
      h.textContent.trim(),
    );
  }

  async function loadColumns(columns: Column[]) {
    flushTypes();
    http.expectOne('/api/boards/1/columns').flush(columns);
    await fixture.whenStable();
  }

  it('shows the columns as headings in order', async () => {
    await loadColumns([todo, done]);

    expect(headings()).toEqual(['To Do', 'Done']);
  });

  it('invites to create the first column when the board is empty', async () => {
    await loadColumns([]);

    expect(text()).toContain('Noch keine Spalten');
    expect(fixture.nativeElement.querySelector('app-add-column-form')).not.toBeNull();
  });

  it('shows an alert with a retry button when loading fails', async () => {
    flushTypes();
    http
      .expectOne('/api/boards/1/columns')
      .flush(null, { status: 504, statusText: 'Gateway Timeout' });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=alert]')).not.toBeNull();

    fixture.nativeElement.querySelector('[role=alert] button').click();
    fixture.detectChanges();
    await loadColumns([]);

    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  });

  describe('reordering', () => {
    let announce: MockInstance<LiveAnnouncer['announce']>;

    beforeEach(async () => {
      announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
      await loadColumns([todo, done]);
    });

    function expectOrderSaved(columnIds: number[]) {
      const request = http.expectOne({ method: 'PUT', url: '/api/boards/1/columns/order' });
      expect(request.request.body).toEqual({ columnIds });
      return request;
    }

    it('moves a column with its arrow button and announces the new place', async () => {
      fixture.nativeElement
        .querySelector('button[aria-label="Spalte To Do nach rechts verschieben"]')
        .click();

      expectOrderSaved([11, 10]).flush([]);
      await fixture.whenStable();

      expect(headings()).toEqual(['Done', 'To Do']);
      expect(announce).toHaveBeenCalledWith('Spalte „To Do“ ist jetzt an Position 2 von 2.');
    });

    it('moves a dropped column', async () => {
      // jsdom cannot drag with a mouse, so fire the event the CDK emits after a drop.
      fixture.debugElement
        .query(By.directive(CdkDropList))
        .triggerEventHandler('cdkDropListDropped', { previousIndex: 1, currentIndex: 0 });

      expectOrderSaved([11, 10]).flush([]);
      await fixture.whenStable();

      expect(headings()).toEqual(['Done', 'To Do']);
    });

    it('restores the saved order and says so when saving fails', async () => {
      fixture.nativeElement
        .querySelector('button[aria-label="Spalte To Do nach rechts verschieben"]')
        .click();

      expectOrderSaved([11, 10]).flush(null, { status: 500, statusText: 'Server Error' });
      // The rejection travels through a few promises before the service asks for a reload.
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      await loadColumns([todo, done]);

      expect(headings()).toEqual(['To Do', 'Done']);
      expect(fixture.nativeElement.querySelector('[role=alert]')?.textContent).toContain(
        'Die neue Reihenfolge konnte nicht gespeichert werden.',
      );
    });
  });
});
