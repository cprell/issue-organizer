import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardService } from '../data/board-service';
import { TypeLegend } from './type-legend';

describe('TypeLegend', () => {
  let fixture: ComponentFixture<TypeLegend>;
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
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(TypeLegend);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('lists every type as a colored label with its name', async () => {
    http.expectOne('/api/boards/1/ticket-types').flush([
      { id: 1, boardId: 1, name: 'Bug', color: 'RED' },
      { id: 3, boardId: 1, name: 'Task', color: 'BLUE' },
    ]);
    await fixture.whenStable();

    const items = [...fixture.nativeElement.querySelectorAll('li')] as HTMLElement[];
    expect(items.map((item) => item.textContent?.trim())).toEqual(['Bug', 'Task']);
    expect(items[0].querySelector('span')?.className).toContain('bg-type-red-fill');
  });

  it('says so when there are no types', async () => {
    http.expectOne('/api/boards/1/ticket-types').flush([]);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Noch keine Ticket-Typen.');
  });
});
