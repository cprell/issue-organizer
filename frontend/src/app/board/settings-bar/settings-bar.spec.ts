import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketType } from '../data/ticket-type';
import { TicketTypeService } from '../data/ticket-type-service';
import { SettingsBar } from './settings-bar';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };

describe('SettingsBar', () => {
  let fixture: ComponentFixture<SettingsBar>;
  const deleteType = vi.fn();

  beforeEach(async () => {
    deleteType.mockReset();
    // A stand-in with just what the bar and its children read.
    const types = Object.assign(() => undefined, {
      value: signal([bug]),
      error: () => undefined,
      isLoading: () => false,
    });
    TestBed.configureTestingModule({
      providers: [{ provide: TicketTypeService, useValue: { types, deleteType } }],
    });
    fixture = TestBed.createComponent(SettingsBar);
    await fixture.whenStable();
  });

  function toggle(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[aria-controls=board-settings]');
  }

  function panel(): HTMLElement {
    return fixture.nativeElement.querySelector('#board-settings');
  }

  it('shows the legend and keeps the panel closed at first', () => {
    expect(fixture.nativeElement.textContent).toContain('Legende:');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(panel().hidden).toBe(true);
  });

  it('opens and closes the panel with the button', async () => {
    toggle().click();
    await fixture.whenStable();

    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(panel().hidden).toBe(false);
    expect(panel().querySelector('#type-1-name')).not.toBeNull();

    toggle().click();
    await fixture.whenStable();

    expect(panel().hidden).toBe(true);
  });

  it('puts the focus on the panel heading after a type was deleted', async () => {
    deleteType.mockResolvedValue(undefined);
    toggle().click();
    await fixture.whenStable();

    panel().querySelector<HTMLButtonElement>('button[aria-label="Typ Bug löschen"]')?.click();
    await fixture.whenStable();

    expect(deleteType).toHaveBeenCalledWith(1);
    expect(document.activeElement?.id).toBe('board-settings-heading');
  });
});
