import { Dialog } from '@angular/cdk/dialog';
import { CdkDropList } from '@angular/cdk/drag-drop';
import { HttpErrorResponse } from '@angular/common/http';
import { By } from '@angular/platform-browser';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardColumn } from './board-column';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';
import { signal } from '@angular/core';
import { Ticket } from '../data/ticket';
import { TicketType } from '../data/ticket-type';
import { TicketService } from '../data/ticket-service';
import { TicketTypeService } from '../data/ticket-type-service';
import { CreateTicketDialog } from './create-ticket-dialog/create-ticket-dialog';
import { TicketDialog } from './ticket-dialog/ticket-dialog';
import { ToastService } from '../../toast/toast-service';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };
const done: Column = { id: 11, boardId: 1, name: 'Done', position: 1 };
const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const crash: Ticket = {
  id: 30,
  columnId: 10,
  typeId: 1,
  title: 'Crash',
  summary: '',
  content: '',
  position: 0,
};

/** All toast messages shown so far, for tests of failures the server reports. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

describe('BoardColumn', () => {
  let fixture: ComponentFixture<BoardColumn>;
  let element: HTMLElement;
  // A stand-in for BoardService: the column is tested without HTTP.
  const renameColumn = vi.fn();
  const deleteColumn = vi.fn();
  // Stand-ins for the ticket services: the column reads its tickets and their types from them.
  const byColumn = signal(new Map<number, Ticket[]>());
  const moveTicket = vi.fn();
  // A stand-in for the CDK Dialog: the dialog itself has its own spec.
  const openDialog = vi.fn();

  beforeEach(async () => {
    openDialog.mockReset();
    byColumn.set(new Map());
    moveTicket.mockReset();
    renameColumn.mockReset();
    deleteColumn.mockReset();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: BoardService,
          useValue: { renameColumn, deleteColumn, columns: { value: signal([todo, done]) } },
        },
        { provide: TicketService, useValue: { byColumn, moveTicket } },
        { provide: Dialog, useValue: { open: openDialog } },
        {
          provide: TicketTypeService,
          useValue: { types: { value: signal([bug]) }, byId: signal(new Map([[1, bug]])) },
        },
      ],
    });
    fixture = TestBed.createComponent(BoardColumn);
    fixture.componentRef.setInput('column', todo);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  /** Finds a button by its text or, for icon buttons, by its aria-label. */
  function button(label: string): HTMLButtonElement {
    const match = [...element.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label,
    );
    if (!match) {
      throw new Error(`No button "${label}"`);
    }
    return match;
  }

  function input(): HTMLInputElement | null {
    return element.querySelector('input');
  }

  async function click(label: string) {
    button(label).click();
    await fixture.whenStable();
  }

  async function type(text: string) {
    input()!.value = text;
    input()!.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  describe('rename', () => {
    it('opens a field with the current name and focuses it', async () => {
      await click('Spalte To Do umbenennen');

      expect(input()?.value).toBe('To Do');
      expect(document.activeElement).toBe(input());
    });

    it('saves the trimmed name and returns the focus to the rename button', async () => {
      renameColumn.mockResolvedValue({ ...todo, name: 'Backlog' });
      await click('Spalte To Do umbenennen');
      await type(' Backlog ');

      await click('Speichern');

      expect(renameColumn).toHaveBeenCalledWith(10, 'Backlog');
      expect(input()).toBeNull();
      expect(document.activeElement).toBe(button('Spalte To Do umbenennen'));
    });

    it('does not call the backend when the name is unchanged', async () => {
      await click('Spalte To Do umbenennen');

      await click('Speichern');

      expect(renameColumn).not.toHaveBeenCalled();
      expect(input()).toBeNull();
    });

    it('cancels with Escape', async () => {
      await click('Spalte To Do umbenennen');
      await type('Backlog');

      input()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();

      expect(renameColumn).not.toHaveBeenCalled();
      expect(input()).toBeNull();
      expect(document.activeElement).toBe(button('Spalte To Do umbenennen'));
    });

    it('keeps the typed name when another column moves', async () => {
      await click('Spalte To Do umbenennen');
      await type('Backlog');

      // Moving columns renumbers them, so this column arrives as a new object.
      fixture.componentRef.setInput('column', { ...todo, position: 1 });
      await fixture.whenStable();

      expect(input()?.value).toBe('Backlog');
    });

    it('rejects a blank name', async () => {
      await click('Spalte To Do umbenennen');
      await type('  ');

      await click('Speichern');

      expect(renameColumn).not.toHaveBeenCalled();
      expect(element.textContent).toContain('Bitte gib einen Namen ein.');
    });

    it('keeps the field open and explains a name conflict', async () => {
      renameColumn.mockRejectedValue(new HttpErrorResponse({ status: 409 }));
      await click('Spalte To Do umbenennen');
      await type('Done');

      await click('Speichern');

      expect(input()?.value).toBe('Done');
      expect(toastText()).toContain('Eine Spalte mit diesem Namen gibt es schon.');
    });
  });

  describe('delete', () => {
    it('asks first and focuses the harmless choice', async () => {
      await click('Spalte To Do löschen');

      expect(element.textContent).toContain('Spalte „To Do“ wirklich löschen?');
      expect(document.activeElement).toBe(button('Abbrechen'));
      expect(deleteColumn).not.toHaveBeenCalled();
    });

    it('deletes after confirming', async () => {
      deleteColumn.mockResolvedValue(undefined);
      await click('Spalte To Do löschen');

      await click('Löschen'); // the confirm button

      expect(deleteColumn).toHaveBeenCalledWith(10);
    });

    it('keeps the column when cancelled', async () => {
      await click('Spalte To Do löschen');

      await click('Abbrechen');

      expect(deleteColumn).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(button('Spalte To Do löschen'));
    });

    it('cannot be cancelled while the delete is running, so a failure still arrives', async () => {
      let fail!: (error: unknown) => void;
      deleteColumn.mockReturnValue(new Promise<void>((_resolve, reject) => (fail = reject)));
      await click('Spalte To Do löschen');
      await click('Löschen'); // the confirm button

      expect(button('Abbrechen').disabled).toBe(true);
      element
        .querySelector('[role=group]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();
      fail(new HttpErrorResponse({ status: 504 }));
      // The rejection travels through a few promises before the column shows it.
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();

      expect(toastText()).toContain('Der Server ist nicht erreichbar');
    });

    it('explains that a column with tickets cannot be deleted', async () => {
      deleteColumn.mockRejectedValue(new HttpErrorResponse({ status: 409 }));
      await click('Spalte To Do löschen');

      await click('Löschen');

      expect(toastText()).toContain('Die Spalte enthält noch Tickets.');
    });

    it('shows an error when deleting fails', async () => {
      deleteColumn.mockRejectedValue(new HttpErrorResponse({ status: 504 }));
      await click('Spalte To Do löschen');

      await click('Löschen');

      expect(toastText()).toContain('Der Server ist nicht erreichbar');
    });
  });

  describe('tickets', () => {
    it('invites to add the first ticket when there is none', () => {
      expect(element.textContent).toContain('Noch keine Tickets');
    });

    it('opens the dialog for a new ticket in this column', async () => {
      await click('Ticket in Spalte To Do hinzufügen');

      expect(openDialog).toHaveBeenCalledWith(CreateTicketDialog, {
        data: { columnId: 10, columnName: 'To Do' },
        ariaLabelledBy: 'create-ticket-dialog-title',
      });
    });

    it('lists its tickets as cards', async () => {
      byColumn.set(new Map([[10, [crash, { ...crash, id: 31, title: 'Slow', position: 1 }]]]));
      await fixture.whenStable();

      const titles = [...element.querySelectorAll('app-ticket-card h3')].map((h) =>
        h.textContent?.trim(),
      );
      expect(titles).toEqual(['Crash', 'Slow']);
      expect(element.textContent).not.toContain('Noch keine Tickets');
    });

    it('shows the number of tickets next to the name', async () => {
      expect(element.textContent).toContain('0 Tickets');

      byColumn.set(new Map([[10, [crash, { ...crash, id: 31, title: 'Slow', position: 1 }]]]));
      await fixture.whenStable();

      expect(element.textContent).toContain('2 Tickets');
    });
  });

  describe('moving tickets', () => {
    const slow: Ticket = { ...crash, id: 31, title: 'Slow', position: 1 };

    beforeEach(async () => {
      byColumn.set(new Map([[10, [crash, slow]]]));
      await fixture.whenStable();
    });

    // jsdom cannot drag with a mouse, so fire the event the CDK emits after a drop.
    async function drop(ticket: Ticket, currentIndex: number) {
      fixture.debugElement
        .query(By.directive(CdkDropList))
        .triggerEventHandler('cdkDropListDropped', { item: { data: ticket }, currentIndex });
      await fixture.whenStable();
    }

    it('moves a dropped ticket to the drop place', async () => {
      moveTicket.mockResolvedValue(undefined);

      await drop(slow, 0);

      expect(moveTicket).toHaveBeenCalledWith(31, 10, 0);
    });

    it('says so when saving the move fails', async () => {
      moveTicket.mockRejectedValue(new HttpErrorResponse({ status: 500 }));

      await drop(crash, 1);

      expect(toastText()).toContain('Das Ticket konnte nicht verschoben werden.');
    });
  });

  describe('ticket details', () => {
    beforeEach(async () => {
      byColumn.set(new Map([[10, [crash]]]));
      await fixture.whenStable();
    });

    it('opens the dialog for a ticket from its title', async () => {
      await click('Crash');

      expect(openDialog).toHaveBeenCalledWith(TicketDialog, {
        data: { ticketId: 30 },
        ariaLabelledBy: 'ticket-dialog-title',
      });
    });
  });
});
