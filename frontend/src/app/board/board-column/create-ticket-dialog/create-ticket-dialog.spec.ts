import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TicketType } from '../../data/ticket-type';
import { TicketService } from '../../data/ticket-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { CreateTicketDialog } from './create-ticket-dialog';
import { ToastService } from '../../../toast/toast-service';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const task: TicketType = { id: 3, boardId: 1, name: 'Task', color: 'BLUE' };

/** All toast messages shown so far, for tests of failures the server reports. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

describe('CreateTicketDialog', () => {
  let fixture: ComponentFixture<CreateTicketDialog>;
  let element: HTMLElement;
  const createTicket = vi.fn();
  const close = vi.fn();
  const types = signal<TicketType[]>([bug, task]);

  async function createDialog() {
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: { columnId: 10, columnName: 'To Do' } },
        { provide: DialogRef, useValue: { close } },
        { provide: TicketService, useValue: { createTicket } },
        { provide: TicketTypeService, useValue: { list: types } },
      ],
    });
    fixture = TestBed.createComponent(CreateTicketDialog);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  beforeEach(() => {
    createTicket.mockReset();
    close.mockReset();
    types.set([bug, task]);
  });

  function field<T extends HTMLElement>(name: string): T {
    return element.querySelector(`#create-ticket-${name}`) as T;
  }

  async function fill(title: string, typeId: string, content = '', summary = '') {
    const values: [string, string][] = [
      ['title', title],
      ['type', typeId],
      ['summary', summary],
      ['content', content],
    ];
    for (const [name, value] of values) {
      const control = field<HTMLInputElement>(name);
      control.value = value;
      control.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
  }

  async function submit() {
    element.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await fixture.whenStable();
  }

  it('names the column and starts with the first type chosen', async () => {
    await createDialog();

    expect(element.querySelector('h2')?.textContent).toContain('Neues Ticket in „To Do“');
    expect(field<HTMLSelectElement>('type').value).toBe('1');
  });

  it('creates the ticket in its column and closes', async () => {
    createTicket.mockResolvedValue({});
    await createDialog();
    await fill(' Crash ', '3', 'Steps', ' Short ');

    await submit();

    expect(createTicket).toHaveBeenCalledWith(10, {
      title: 'Crash',
      summary: 'Short',
      content: 'Steps',
      typeId: 3,
    });
    expect(close).toHaveBeenCalled();
  });

  it('does not send a summary longer than 140 characters', async () => {
    await createDialog();
    await fill('Crash', '1', '', 'x'.repeat(141));

    await submit();

    expect(createTicket).not.toHaveBeenCalled();
    expect(field('summary-error').textContent).toContain('Höchstens 140 Zeichen.');
  });

  it('marks the required fields with an asterisk', async () => {
    await createDialog();

    const label = (id: string) => element.querySelector(`label[for=create-ticket-${id}]`);
    expect(label('title')?.textContent?.trim()).toBe('Titel*');
    expect(label('type')?.textContent?.trim()).toBe('Typ*');
    expect(label('summary')?.textContent).not.toContain('*');
  });

  it('shows an invalid field by its border; the message is only for screen readers', async () => {
    await createDialog();
    await fill('  ', '1');

    await submit();

    expect(field('title').getAttribute('aria-invalid')).toBe('true');
    expect(field('title').className).toContain('aria-invalid:border-danger');
    expect(field('title-error').className).toBe('sr-only');
    expect(field('summary').getAttribute('aria-invalid')).toBe('false');
  });

  it('does not send a ticket without title', async () => {
    await createDialog();
    await fill('  ', '1');

    await submit();

    expect(createTicket).not.toHaveBeenCalled();
    expect(field('title-error').textContent).toContain('Bitte gib einen Titel ein.');
  });

  it('stays open and shows a toast when the backend refuses', async () => {
    createTicket.mockRejectedValue(new HttpErrorResponse({ status: 404 }));
    await createDialog();
    await fill('Crash', '1');

    await submit();

    expect(toastText()).toContain('existiert nicht mehr');
    expect(close).not.toHaveBeenCalled();
  });

  it('closes on "Abbrechen" without saving', async () => {
    await createDialog();

    [...element.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Abbrechen')!
      .click();

    expect(close).toHaveBeenCalled();
    expect(createTicket).not.toHaveBeenCalled();
  });

  it('asks for a type first when there is none', async () => {
    types.set([]);
    await createDialog();

    expect(element.querySelector('form')).toBeNull();
    expect(element.textContent).toContain('Es gibt noch keine Ticket-Typen.');
  });
});
