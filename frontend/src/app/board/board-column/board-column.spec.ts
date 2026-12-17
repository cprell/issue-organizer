import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardColumn } from './board-column';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';

const todo: Column = { id: 10, boardId: 1, name: 'To Do', position: 0 };

describe('BoardColumn', () => {
  let fixture: ComponentFixture<BoardColumn>;
  let element: HTMLElement;
  // A stand-in for BoardService: the column is tested without HTTP.
  const renameColumn = vi.fn();
  const deleteColumn = vi.fn();

  beforeEach(async () => {
    renameColumn.mockReset();
    deleteColumn.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: BoardService, useValue: { renameColumn, deleteColumn } }],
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

    it('shows an error when deleting fails', async () => {
      deleteColumn.mockRejectedValue(new HttpErrorResponse({ status: 504 }));
      await click('Löschen');

      await click('Löschen');

      expect(element.querySelector('[role=alert]')?.textContent).toContain(
        'Der Server ist nicht erreichbar',
      );
    });
  });
});
