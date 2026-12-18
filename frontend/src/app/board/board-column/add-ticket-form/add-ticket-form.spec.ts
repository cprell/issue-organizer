import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Column } from '../../data/column';
import { TicketType } from '../../data/ticket-type';
import { TicketService } from '../../data/ticket-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { AddTicketForm } from './add-ticket-form';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };
const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const task: TicketType = { id: 3, boardId: 1, name: 'Task', color: 'BLUE' };

describe('AddTicketForm', () => {
  let fixture: ComponentFixture<AddTicketForm>;
  let element: HTMLElement;
  const createTicket = vi.fn();
  const types = signal<TicketType[]>([bug, task]);

  beforeEach(async () => {
    createTicket.mockReset();
    types.set([bug, task]);
    TestBed.configureTestingModule({
      providers: [
        { provide: TicketService, useValue: { createTicket } },
        { provide: TicketTypeService, useValue: { types: { value: types } } },
      ],
    });
    fixture = TestBed.createComponent(AddTicketForm);
    fixture.componentRef.setInput('column', todo);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  function field<T extends HTMLElement>(name: string): T {
    return element.querySelector(`#column-10-new-ticket-${name}`) as T;
  }

  async function open() {
    element.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
  }

  async function fill(title: string, typeId: string, content = '', summary = '') {
    const titleInput = field<HTMLInputElement>('title');
    titleInput.value = title;
    titleInput.dispatchEvent(new Event('input'));
    const select = field<HTMLSelectElement>('type');
    select.value = typeId;
    select.dispatchEvent(new Event('input'));
    const summaryInput = field<HTMLInputElement>('summary');
    summaryInput.value = summary;
    summaryInput.dispatchEvent(new Event('input'));
    const textarea = field<HTMLTextAreaElement>('content');
    textarea.value = content;
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit() {
    element.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await fixture.whenStable();
  }

  it('opens with the focus in the title and the first type chosen', async () => {
    await open();

    expect(document.activeElement).toBe(field('title'));
    expect(field<HTMLSelectElement>('type').value).toBe('1');
  });

  it('creates a ticket and stays open with an empty title for the next one', async () => {
    createTicket.mockResolvedValue({});
    await open();
    await fill(' Crash ', '3', 'Steps', ' Short ');

    await submit();

    expect(createTicket).toHaveBeenCalledWith(10, {
      title: 'Crash',
      summary: 'Short',
      content: 'Steps',
      typeId: 3,
    });
    expect(field<HTMLInputElement>('title').value).toBe('');
    expect(field<HTMLSelectElement>('type').value).toBe('3');
  });

  it('does not send a summary longer than 140 characters', async () => {
    await open();
    await fill('Crash', '1', '', 'x'.repeat(141));

    await submit();

    expect(createTicket).not.toHaveBeenCalled();
    expect(field('summary-error').textContent).toContain('Höchstens 140 Zeichen.');
  });

  it('does not send a ticket without title', async () => {
    await open();
    await fill('  ', '1');

    await submit();

    expect(createTicket).not.toHaveBeenCalled();
    expect(field('title-error').textContent).toContain('Bitte gib einen Titel ein.');
  });

  it('shows a message when the backend refuses', async () => {
    createTicket.mockRejectedValue(new HttpErrorResponse({ status: 404 }));
    await open();
    await fill('Crash', '1');

    await submit();

    expect(field('title-error').textContent).toContain('existiert nicht mehr');
  });

  it('closes with Escape and gives the focus back to its button', async () => {
    await open();

    field('title').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(element.querySelector('form')).toBeNull();
    expect(document.activeElement?.textContent?.trim()).toBe('+ Ticket hinzufügen');
  });

  it('asks for a type first when there is none', async () => {
    types.set([]);
    await open();

    expect(element.querySelector('form')).toBeNull();
    expect(element.textContent).toContain('Es gibt noch keine Ticket-Typen.');
  });
});
