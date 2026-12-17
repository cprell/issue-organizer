import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardPage } from './board-page';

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

  function text(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('shows the columns as headings in order', async () => {
    http.expectOne('/api/boards/1/columns').flush([
      { id: 10, boardId: 1, name: 'To Do', position: 0 },
      { id: 11, boardId: 1, name: 'Done', position: 1 },
    ]);
    await fixture.whenStable();

    const headings = [...fixture.nativeElement.querySelectorAll('h2')].map((h) =>
      h.textContent.trim(),
    );
    expect(headings).toEqual(['To Do', 'Done']);
  });

  it('invites to create the first column when the board is empty', async () => {
    http.expectOne('/api/boards/1/columns').flush([]);
    await fixture.whenStable();

    expect(text()).toContain('Noch keine Spalten');
    expect(fixture.nativeElement.querySelector('app-add-column-form')).not.toBeNull();
  });

  it('shows an alert with a retry button when loading fails', async () => {
    http
      .expectOne('/api/boards/1/columns')
      .flush(null, { status: 504, statusText: 'Gateway Timeout' });
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=alert]')).not.toBeNull();

    fixture.nativeElement.querySelector('[role=alert] button').click();
    fixture.detectChanges();
    http.expectOne('/api/boards/1/columns').flush([]);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  });
});
