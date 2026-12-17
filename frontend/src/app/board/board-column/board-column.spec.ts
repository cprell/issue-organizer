import type { MockInstance } from 'vitest';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Dialog } from '@angular/cdk/dialog';
import { Subject } from 'rxjs';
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
import { TicketDialog, TicketDialogResult } from './ticket-dialog/ticket-dialog';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };
const done: Column = { id: 11, boardId: 1, name: 'Done', position: 1 };
const bug: TicketType = { id: 1, boardId: 1, name: 'Bug', color: 'RED' };
const crash: Ticket = { id: 30, columnId: 10, typeId: 1, title: 'Crash', content: '', position: 0 };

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
  let dialogClosed: Subject<TicketDialogResult>;
  const openDialog = vi.fn();

  beforeEach(async () => {
    dialogClosed = new Subject();
    openDialog.mockReset();
    openDialog.mockImplementation(() => ({ closed: dialogClosed }));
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

  function button(label: string): HTMLButtonElement {
    const match = [...element.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === label,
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
      await click('Umbenennen');

      expect(input()?.value).toBe('To Do');
      expect(document.activeElement).toBe(input());
    });

    it('saves the trimmed name and returns the focus to the rename button', async () => {
      renameColumn.mockResolvedValue({ ...todo, name: 'Backlog' });
      await click('Umbenennen');
      await type(' Backlog ');

      await click('Speichern');

      expect(renameColumn).toHaveBeenCalledWith(10, 'Backlog');
      expect(input()).toBeNull();
      expect(document.activeElement).toBe(button('Umbenennen'));
    });

    it('does not call the backend when the name is unchanged', async () => {
      await click('Umbenennen');

      await click('Speichern');

      expect(renameColumn).not.toHaveBeenCalled();
      expect(input()).toBeNull();
    });

    it('cancels with Escape', async () => {
      await click('Umbenennen');
      await type('Backlog');

      input()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();

      expect(renameColumn).not.toHaveBeenCalled();
      expect(input()).toBeNull();
      expect(document.activeElement).toBe(button('Umbenennen'));
    });

    it('keeps the typed name when another column moves', async () => {
      await click('Umbenennen');
      await type('Backlog');

      // Moving columns renumbers them, so this column arrives as a new object.
      fixture.componentRef.setInput('column', { ...todo, position: 1 });
      await fixture.whenStable();

      expect(input()?.value).toBe('Backlog');
    });

    it('rejects a blank name', async () => {
      await click('Umbenennen');
      await type('  ');

      await click('Speichern');

      expect(renameColumn).not.toHaveBeenCalled();
      expect(element.textContent).toContain('Bitte gib einen Namen ein.');
    });

    it('keeps the field open and explains a name conflict', async () => {
      renameColumn.mockRejectedValue(new HttpErrorResponse({ status: 409 }));
      await click('Umbenennen');
      await type('Done');

      await click('Speichern');

      expect(input()?.value).toBe('Done');
      expect(element.textContent).toContain('Eine Spalte mit diesem Namen gibt es schon.');
    });
  });

  describe('move', () => {
    function arrow(direction: 'links' | 'rechts'): HTMLButtonElement {
      return element.querySelector(
        `button[aria-label="Spalte To Do nach ${direction} verschieben"]`,
      )!;
    }

    it('disables the arrow towards the edge of the board', async () => {
      fixture.componentRef.setInput('isFirst', true);
      await fixture.whenStable();

      expect(arrow('links').disabled).toBe(true);
      expect(arrow('rechts').disabled).toBe(false);
    });

    it('asks the page to move it one place and keeps the focus on the arrow', async () => {
      const moveBy = vi.fn();
      fixture.componentInstance.moveBy.subscribe(moveBy);

      arrow('rechts').click();
      await fixture.whenStable();

      expect(moveBy).toHaveBeenCalledWith(1);
      expect(document.activeElement).toBe(arrow('rechts'));
    });

    it('moves the focus to the other arrow when the edge is reached', async () => {
      // Simulate the page: after the move the column is the last one.
      fixture.componentInstance.moveBy.subscribe(() =>
        fixture.componentRef.setInput('isLast', true),
      );

      arrow('rechts').click();
      await fixture.whenStable();

      expect(document.activeElement).toBe(arrow('links'));
    });
  });

  describe('delete', () => {
    it('asks first and focuses the harmless choice', async () => {
      await click('Löschen');

      expect(element.textContent).toContain('Spalte „To Do“ wirklich löschen?');
      expect(document.activeElement).toBe(button('Abbrechen'));
      expect(deleteColumn).not.toHaveBeenCalled();
    });

    it('deletes after confirming and tells the page', async () => {
      deleteColumn.mockResolvedValue(undefined);
      const deleted = vi.fn();
      fixture.componentInstance.deleted.subscribe(deleted);
      await click('Löschen');

      await click('Löschen'); // the confirm button

      expect(deleteColumn).toHaveBeenCalledWith(10);
      expect(deleted).toHaveBeenCalled();
    });

    it('keeps the column when cancelled', async () => {
      await click('Löschen');

      await click('Abbrechen');

      expect(deleteColumn).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(button('Löschen'));
    });

    it('cannot be cancelled while the delete is running, so its result still arrives', async () => {
      let finish!: () => void;
      deleteColumn.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
      const deleted = vi.fn();
      fixture.componentInstance.deleted.subscribe(deleted);
      await click('Löschen');
      await click('Löschen'); // the confirm button

      expect(button('Abbrechen').disabled).toBe(true);
      element
        .querySelector('[role=group]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();
      finish();
      await fixture.whenStable();

      expect(deleted).toHaveBeenCalled();
    });

    it('explains that a column with tickets cannot be deleted', async () => {
      deleteColumn.mockRejectedValue(new HttpErrorResponse({ status: 409 }));
      await click('Löschen');

      await click('Löschen');

      expect(element.querySelector('[role=alert]')?.textContent).toContain(
        'Die Spalte enthält noch Tickets.',
      );
    });

    it('shows an error when deleting fails', async () => {
      deleteColumn.mockRejectedValue(new HttpErrorResponse({ status: 504 }));
      await click('Löschen');

      await click('Löschen');

      expect(element.querySelector('[role=alert]')?.textContent).toContain(
        'Der Server ist nicht erreichbar',
      );
    });
  });

  describe('tickets', () => {
    it('invites to add the first ticket when there is none', () => {
      expect(element.textContent).toContain('Noch keine Tickets');
      expect(element.querySelector('app-add-ticket-form')).not.toBeNull();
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
  });

  describe('moving tickets', () => {
    const slow: Ticket = { ...crash, id: 31, title: 'Slow', position: 1 };
    let announce: MockInstance<LiveAnnouncer['announce']>;

    beforeEach(async () => {
      announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
      byColumn.set(new Map([[10, [crash, slow]]]));
      await fixture.whenStable();
    });

    function arrow(title: string, direction: string): HTMLButtonElement {
      return element.querySelector(
        `button[aria-label="Ticket ${title} ${direction} verschieben"]`,
      )!;
    }

    it('enables only the arrows that lead somewhere', async () => {
      fixture.componentRef.setInput('isFirst', true);
      await fixture.whenStable();

      expect(arrow('Crash', 'nach oben').disabled).toBe(true);
      expect(arrow('Crash', 'nach unten').disabled).toBe(false);
      expect(arrow('Slow', 'nach unten').disabled).toBe(true);
      expect(arrow('Crash', 'in die linke Spalte').disabled).toBe(true);
      expect(arrow('Crash', 'in die rechte Spalte').disabled).toBe(false);
    });

    it('moves a ticket down and announces its new place', async () => {
      moveTicket.mockResolvedValue(undefined);

      arrow('Crash', 'nach unten').click();
      await fixture.whenStable();

      expect(moveTicket).toHaveBeenCalledWith(30, 10, 1);
      expect(announce).toHaveBeenCalledWith(
        'Ticket „Crash“ ist jetzt in Spalte „To Do“ an Position 2 von 2.',
      );
    });

    it('keeps the focus on the moved ticket, on another arrow when this one is disabled', async () => {
      // Simulate the service: the list changes at once.
      moveTicket.mockImplementation(async () =>
        byColumn.set(
          new Map([
            [
              10,
              [
                { ...slow, position: 0 },
                { ...crash, position: 1 },
              ],
            ],
          ]),
        ),
      );

      arrow('Crash', 'nach unten').click();
      await fixture.whenStable();

      // Crash is at the bottom now, so "down" is disabled and "up" gets the focus.
      expect(document.activeElement).toBe(arrow('Crash', 'nach oben'));
    });

    it('moves a ticket into the next column at the same height or its bottom', async () => {
      moveTicket.mockResolvedValue(undefined);

      arrow('Slow', 'in die rechte Spalte').click();
      await fixture.whenStable();

      // "Done" is empty, so position 1 becomes 0.
      expect(moveTicket).toHaveBeenCalledWith(31, 11, 0);
    });

    it('moves a dropped ticket to the drop place', async () => {
      moveTicket.mockResolvedValue(undefined);

      // jsdom cannot drag with a mouse, so fire the event the CDK emits after a drop.
      fixture.debugElement
        .query(By.directive(CdkDropList))
        .triggerEventHandler('cdkDropListDropped', { item: { data: slow }, currentIndex: 0 });
      await fixture.whenStable();

      expect(moveTicket).toHaveBeenCalledWith(31, 10, 0);
    });

    it('says so when saving the move fails', async () => {
      moveTicket.mockRejectedValue(new HttpErrorResponse({ status: 500 }));

      arrow('Crash', 'nach unten').click();
      await fixture.whenStable();

      expect(element.querySelector('[role=alert]')?.textContent).toContain(
        'Das Ticket konnte nicht verschoben werden.',
      );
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

    it('focuses the add-ticket button after the ticket was deleted in the dialog', async () => {
      await click('Crash');

      byColumn.set(new Map());
      dialogClosed.next('deleted');
      await fixture.whenStable();

      expect(document.activeElement?.textContent?.trim()).toBe('+ Ticket hinzufügen');
    });
  });
});
