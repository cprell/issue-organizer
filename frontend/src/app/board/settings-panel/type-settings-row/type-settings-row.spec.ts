import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketType } from '../../data/ticket-type';
import { TicketTypeService } from '../../data/ticket-type-service';
import { TypeSettingsRow } from './type-settings-row';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };

describe('TypeSettingsRow', () => {
  let fixture: ComponentFixture<TypeSettingsRow>;
  const updateType = vi.fn();
  const deleteType = vi.fn();

  beforeEach(async () => {
    updateType.mockReset();
    deleteType.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: TicketTypeService, useValue: { updateType, deleteType } }],
    });
    fixture = TestBed.createComponent(TypeSettingsRow);
    fixture.componentRef.setInput('type', bug);
    await fixture.whenStable();
  });

  function nameInput(): HTMLInputElement {
    return fixture.nativeElement.querySelector('#type-1-name');
  }

  function colorSelect(): HTMLSelectElement {
    return fixture.nativeElement.querySelector('#type-1-color');
  }

  function errorText(): string {
    return fixture.nativeElement.querySelector('#type-1-error').textContent.trim();
  }

  async function edit(name: string, color: string) {
    nameInput().value = name;
    nameInput().dispatchEvent(new Event('input'));
    colorSelect().value = color;
    colorSelect().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function click(label: string) {
    fixture.nativeElement.querySelector(`button[aria-label="${label}"]`).click();
  }

  it('starts with the saved name and color', () => {
    expect(nameInput().value).toBe('Bug');
    expect(colorSelect().value).toBe('RED');
  });

  it('saves a new name and color and previews them before', async () => {
    updateType.mockResolvedValue({ ...bug, name: 'Defect', color: 'ORANGE' });

    await edit(' Defect ', 'ORANGE');
    expect(fixture.nativeElement.querySelector('app-type-label').textContent.trim()).toBe('Defect');
    click('Typ Bug speichern');
    await fixture.whenStable();

    expect(updateType).toHaveBeenCalledWith(1, 'Defect', 'ORANGE');
  });

  it('does not send anything when nothing changed', async () => {
    click('Typ Bug speichern');
    await fixture.whenStable();

    expect(updateType).not.toHaveBeenCalled();
  });

  it('says when the name is taken', async () => {
    updateType.mockRejectedValue(new HttpErrorResponse({ status: 409 }));

    await edit('Task', 'RED');
    click('Typ Bug speichern');
    await fixture.whenStable();

    expect(errorText()).toBe('Einen Typ mit diesem Namen gibt es schon.');
  });

  it('explains why a type in use cannot be deleted', async () => {
    deleteType.mockRejectedValue(new HttpErrorResponse({ status: 409 }));

    click('Typ Bug löschen');
    await fixture.whenStable();

    expect(errorText()).toContain('„Bug“ wird noch von Tickets verwendet.');
  });
});
