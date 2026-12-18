import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardService } from '../data/board-service';
import { TicketType } from '../data/ticket-type';
import { TicketTypeService } from '../data/ticket-type-service';
import { SettingsPanel } from './settings-panel';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };

describe('SettingsPanel', () => {
  let fixture: ComponentFixture<SettingsPanel>;
  const deleteType = vi.fn();

  beforeEach(async () => {
    deleteType.mockReset();
    // Stand-ins with just what the panel and its children read.
    const types = Object.assign(() => undefined, {
      value: signal([bug]),
      error: () => undefined,
      isLoading: () => false,
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: TicketTypeService, useValue: { types, deleteType } },
        { provide: BoardService, useValue: { createColumn: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(SettingsPanel);
    await fixture.whenStable();
  });

  function headings(): string[] {
    return [...fixture.nativeElement.querySelectorAll('h2')].map((h) => h.textContent.trim());
  }

  it('shows the column form and the ticket types', () => {
    expect(headings()).toEqual(['Spalten', 'Ticket-Typen']);
    expect(fixture.nativeElement.querySelector('#new-column-name')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#type-1-name')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#new-type-name')).not.toBeNull();
  });

  it('deletes a type', async () => {
    deleteType.mockResolvedValue(undefined);

    const element: HTMLElement = fixture.nativeElement;
    element.querySelector<HTMLButtonElement>('button[aria-label="Typ Bug löschen"]')?.click();
    await fixture.whenStable();

    expect(deleteType).toHaveBeenCalledWith(1);
  });
});
