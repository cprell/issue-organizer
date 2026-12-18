import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketTypeService } from '../../data/ticket-type-service';
import { AddTypeForm } from './add-type-form';
import { ToastService } from '../../../toast/toast-service';

/** All toast messages shown so far, for tests of failures the server reports. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

describe('AddTypeForm', () => {
  let fixture: ComponentFixture<AddTypeForm>;
  const createType = vi.fn();

  beforeEach(async () => {
    createType.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: TicketTypeService, useValue: { createType } }],
    });
    fixture = TestBed.createComponent(AddTypeForm);
    await fixture.whenStable();
  });

  function nameInput(): HTMLInputElement {
    return fixture.nativeElement.querySelector('#new-type-name');
  }

  function errorText(): string {
    return fixture.nativeElement.querySelector('#new-type-error').textContent.trim();
  }

  async function submit(name: string, color: string) {
    nameInput().value = name;
    nameInput().dispatchEvent(new Event('input'));
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#new-type-color');
    select.value = color;
    select.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('button[type=submit]').click();
    await fixture.whenStable();
  }

  it('offers every palette color with a German name', () => {
    const options = [...fixture.nativeElement.querySelectorAll('option')] as HTMLOptionElement[];
    expect(options.map((option) => option.textContent?.trim())).toContain('Lila');
    expect(options).toHaveLength(8);
  });

  it('creates a type with the trimmed name and clears the name', async () => {
    createType.mockResolvedValue({ id: 4, boardId: 1, name: 'Idea', color: 'PURPLE' });

    await submit('  Idea ', 'PURPLE');

    expect(createType).toHaveBeenCalledWith('Idea', 'PURPLE');
    expect(nameInput().value).toBe('');
  });

  it('does not send a blank name', async () => {
    await submit('  ', 'RED');

    expect(createType).not.toHaveBeenCalled();
    expect(errorText()).toBe('Bitte gib einen Namen ein.');
  });

  it('says when the name is taken', async () => {
    createType.mockRejectedValue(new HttpErrorResponse({ status: 409 }));

    await submit('Bug', 'RED');

    expect(toastText()).toBe('Einen Typ mit diesem Namen gibt es schon.');
  });
});
