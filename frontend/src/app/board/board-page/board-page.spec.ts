import { CdkDropList } from '@angular/cdk/drag-drop';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BoardPage } from './board-page';
import { Column } from '../data/column';
import { ToastService } from '../../toast/toast-service';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };
const done: Column = { id: 11, boardId: 1, name: 'Done', position: 1 };

/** All toast messages shown so far, for tests of failures the server reports. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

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

  function settingsToggle(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[aria-controls=board-settings]');
  }

  function settingsPanel(): HTMLElement {
    return fixture.nativeElement.querySelector('#board-settings');
  }

  it('opens and closes the settings with the header button', async () => {
    await loadColumns([todo]);

    expect(settingsToggle().getAttribute('aria-expanded')).toBe('false');
    expect(settingsPanel().hidden).toBe(true);

    settingsToggle().click();
    await fixture.whenStable();

    expect(settingsToggle().getAttribute('aria-expanded')).toBe('true');
    expect(settingsPanel().hidden).toBe(false);
    expect(settingsPanel().querySelector('#new-column-name')).not.toBeNull();

    settingsToggle().click();
    await fixture.whenStable();

    expect(settingsPanel().hidden).toBe(true);
  });

  it('invites to create the first column in the settings when the board is empty', async () => {
    await loadColumns([]);

    expect(text()).toContain('Noch keine Spalten');

    const invite = [...fixture.nativeElement.querySelectorAll('button')].find(
      (button: HTMLButtonElement) => button.textContent?.trim() === 'In den Einstellungen anlegen',
    ) as HTMLButtonElement;
    invite.click();
    await fixture.whenStable();

    expect(settingsPanel().hidden).toBe(false);
  });

  it('shows an alert with a retry button when the ticket types cannot be loaded', async () => {
    http
      .expectOne('/api/boards/1/ticket-types')
      .flush(null, { status: 504, statusText: 'Gateway Timeout' });
    http.match('/api/boards/1/tickets').forEach((request) => request.flush([]));
    http.expectOne('/api/boards/1/columns').flush([todo]);
    await fixture.whenStable();

    const alert: HTMLElement = fixture.nativeElement.querySelector('[role=alert]');
    expect(alert.textContent).toContain('Die Ticket-Typen konnten nicht geladen werden.');

    alert.querySelector('button')?.click();
    fixture.detectChanges();
    http.expectOne('/api/boards/1/ticket-types').flush([]);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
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
    beforeEach(async () => {
      await loadColumns([todo, done]);
    });

    // jsdom cannot drag with a mouse, so fire the event the CDK emits after a drop.
    function drop(previousIndex: number, currentIndex: number) {
      fixture.debugElement
        .query(By.directive(CdkDropList))
        .triggerEventHandler('cdkDropListDropped', { previousIndex, currentIndex });
    }

    function expectOrderSaved(columnIds: number[]) {
      const request = http.expectOne({ method: 'PUT', url: '/api/boards/1/columns/order' });
      expect(request.request.body).toEqual({ columnIds });
      return request;
    }

    it('moves a dropped column', async () => {
      drop(1, 0);

      expectOrderSaved([11, 10]).flush([]);
      await fixture.whenStable();

      expect(headings()).toEqual(['Done', 'To Do']);
    });

    it('restores the saved order and says so when saving fails', async () => {
      drop(0, 1);

      expectOrderSaved([11, 10]).flush(null, { status: 500, statusText: 'Server Error' });
      // The rejection travels through a few promises before the service asks for a reload.
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      await loadColumns([todo, done]);

      expect(headings()).toEqual(['To Do', 'Done']);
      expect(toastText()).toContain('Die neue Reihenfolge konnte nicht gespeichert werden.');
    });
  });
});
