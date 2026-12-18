import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Ticket } from '../../data/ticket';
import { TicketType } from '../../data/ticket-type';
import { TicketService } from '../../data/ticket-service';
import { TicketTypeService } from '../../data/ticket-type-service';
import { TicketDialog } from './ticket-dialog';
import { ToastService } from '../../../toast/toast-service';

const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const task: TicketType = { id: 3, boardId: 1, name: 'Task', color: 'BLUE' };
const crash: Ticket = {
  id: 30,
  columnId: 10,
  typeId: 1,
  title: 'Crash',
  summary: 'Freezes at start',
  content: '## Steps\n\n- start the game',
  position: 0,
};

/** All toast messages shown so far, for tests of failures the server reports. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

describe('TicketDialog', () => {
  let fixture: ComponentFixture<TicketDialog>;
  let element: HTMLElement;
  const tickets = signal<Ticket[]>([]);
  const updateTicket = vi.fn();
  const updateContent = vi.fn();
  const deleteTicket = vi.fn();
  const close = vi.fn();

  beforeEach(async () => {
    tickets.set([crash]);
    updateTicket.mockReset();
    updateContent.mockReset();
    deleteTicket.mockReset();
    close.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: { ticketId: 30 } },
        { provide: DialogRef, useValue: { close } },
        {
          provide: TicketService,
          useValue: {
            tickets: { value: tickets, isLoading: () => false },
            updateTicket,
            updateContent,
            deleteTicket,
          },
        },
        {
          provide: TicketTypeService,
          useValue: {
            list: signal([bug, task]),
            byId: signal(
              new Map([
                [1, bug],
                [3, task],
              ]),
            ),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(TicketDialog);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  function button(label: string): HTMLButtonElement {
    const match = [...element.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label,
    );
    if (!match) {
      throw new Error(`No button "${label}"`);
    }
    return match;
  }

  async function click(label: string) {
    button(label).click();
    await fixture.whenStable();
  }

  function field<T extends HTMLElement>(id: string): T {
    return element.querySelector(`#ticket-dialog-edit-${id}`) as T;
  }

  async function edit(id: string, value: string) {
    const control = field<HTMLInputElement>(id);
    control.value = value;
    control.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows the whole ticket with its type and the content as Markdown', () => {
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Crash');
    expect(element.querySelector('app-type-label')?.textContent?.trim()).toBe('Bug');
    expect(element.textContent).toContain('Freezes at start');
    expect(element.querySelector('app-markdown-view h2')?.textContent).toBe('Steps');
    expect(element.querySelector('app-markdown-view li')?.textContent).toBe('start the game');
  });

  it('edits title, summary, type and content', async () => {
    updateTicket.mockImplementation(async (_id: number, draft) => {
      tickets.set([{ ...crash, ...draft }]);
    });
    await click('Bearbeiten');
    expect(document.activeElement).toBe(field('title'));

    await edit('title', ' Freeze ');
    await edit('summary', ' Short ');
    await edit('type', '3');
    await edit('content', 'New text');
    await click('Speichern');

    expect(updateTicket).toHaveBeenCalledWith(30, {
      title: 'Freeze',
      summary: 'Short',
      content: 'New text',
      typeId: 3,
    });
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Freeze');
    expect(document.activeElement).toBe(button('Bearbeiten'));
  });

  it('keeps the form open and explains when saving fails', async () => {
    updateTicket.mockRejectedValue(new HttpErrorResponse({ status: 400 }));
    await click('Bearbeiten');

    await click('Speichern');

    expect(field('title')).not.toBeNull();
    expect(toastText()).toContain('Die Eingaben sind ungültig.');
  });

  describe('task lists', () => {
    beforeEach(async () => {
      tickets.set([{ ...crash, content: '- [ ] reproduce\n- [ ] fix' }]);
      await fixture.whenStable();
    });

    function box(index: number): HTMLInputElement {
      return element.querySelectorAll<HTMLInputElement>('app-markdown-view input')[index];
    }

    it('saves the ticket when a task is ticked', async () => {
      updateContent.mockImplementation(async (_id: number, content: string) => {
        tickets.set([{ ...crash, content }]);
      });

      box(1).click();
      await fixture.whenStable();

      expect(updateContent).toHaveBeenCalledWith(30, '- [ ] reproduce\n- [x] fix');
      expect(box(1).checked).toBe(true);
    });

    it('explains when ticking cannot be saved', async () => {
      updateContent.mockRejectedValue(new HttpErrorResponse({ status: 500 }));

      box(0).click();
      await fixture.whenStable();

      expect(toastText()).toContain('Der Server ist nicht erreichbar.');
    });
  });

  it('asks before deleting and closes after the delete', async () => {
    deleteTicket.mockImplementation(async () => tickets.set([]));
    await click('Löschen');
    expect(element.textContent).toContain('Ticket „Crash“ wirklich löschen?');
    expect(document.activeElement).toBe(button('Abbrechen'));

    await click('Löschen');

    expect(deleteTicket).toHaveBeenCalledWith(30);
    expect(close).toHaveBeenCalled();
  });

  it('closes when the ticket disappears from the board', async () => {
    tickets.set([]);
    await fixture.whenStable();

    expect(close).toHaveBeenCalledWith();
  });
});
