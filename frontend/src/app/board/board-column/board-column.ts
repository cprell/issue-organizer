import { CdkDragHandle } from '@angular/cdk/drag-drop';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Column } from '../data/column';
import { ColumnDeleteConfirm } from './column-delete-confirm/column-delete-confirm';
import { ColumnRenameForm } from './column-rename-form/column-rename-form';

/** What the column shows below its name: its buttons, the rename form or the delete question. */
type Mode = 'buttons' | 'renaming' | 'confirmingDelete';

/**
 * One column of the board: its name and the buttons to move, rename or delete it. Renaming and
 * the delete question are child components; this one switches between them and puts the focus
 * back on the right button when one closes.
 */
@Component({
  selector: 'app-board-column',
  imports: [CdkDragHandle, ColumnDeleteConfirm, ColumnRenameForm],
  templateUrl: './board-column.html',
})
export class BoardColumn {
  private readonly injector = inject(Injector);

  readonly column = input.required<Column>();
  readonly isFirst = input(false);
  readonly isLast = input(false);

  /** Asks the page to move this column: -1 one place left, +1 one place right. */
  readonly moveBy = output<number>();

  /** Emitted after the column was deleted, so the page can move the focus elsewhere. */
  readonly deleted = output<void>();

  protected readonly headingId = computed(() => `column-${this.column().id}-heading`);

  protected readonly mode = signal<Mode>('buttons');
  protected readonly deleteError = signal<string | undefined>(undefined);

  private readonly renameButton = viewChild<ElementRef<HTMLButtonElement>>('renameButton');
  private readonly deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');
  private readonly leftButton = viewChild<ElementRef<HTMLButtonElement>>('leftButton');
  private readonly rightButton = viewChild<ElementRef<HTMLButtonElement>>('rightButton');

  protected startRenaming(): void {
    this.mode.set('renaming');
  }

  protected stopRenaming(): void {
    this.mode.set('buttons');
    this.focusAfterRender(() => this.renameButton()?.nativeElement.focus());
  }

  protected move(step: -1 | 1): void {
    this.moveBy.emit(step);
    // Moving the column moves its DOM element, and the browser drops the focus on the way.
    // Put it back on the same button, or on the other one if this end was reached.
    this.focusAfterRender(() => {
      const [same, other] =
        step < 0
          ? [this.leftButton(), this.rightButton()]
          : [this.rightButton(), this.leftButton()];
      const target = same?.nativeElement.disabled ? other : same;
      target?.nativeElement.focus();
    });
  }

  protected askToDelete(): void {
    this.deleteError.set(undefined);
    this.mode.set('confirmingDelete');
  }

  protected cancelDelete(): void {
    this.mode.set('buttons');
    this.focusAfterRender(() => this.deleteButton()?.nativeElement.focus());
  }

  protected deleteFailed(message: string): void {
    this.deleteError.set(message);
    this.cancelDelete();
  }

  /** Elements inside @if blocks exist only after the next render. */
  private focusAfterRender(focus: () => void): void {
    afterNextRender(focus, { injector: this.injector });
  }
}
