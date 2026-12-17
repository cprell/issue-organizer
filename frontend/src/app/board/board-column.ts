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
import { FormField, FormRoot, form } from '@angular/forms/signals';
import { BoardService } from './board-service';
import { Column } from './column';
import { ColumnNameModel, columnErrorMessage, columnNameSchema } from './column-name';

/** One column of the board: shows its name and lets the user rename or delete it. */
@Component({
  selector: 'app-board-column',
  imports: [CdkDragHandle, FormField, FormRoot],
  templateUrl: './board-column.html',
})
export class BoardColumn {
  private readonly board = inject(BoardService);
  private readonly injector = inject(Injector);

  readonly column = input.required<Column>();
  readonly isFirst = input(false);
  readonly isLast = input(false);

  /** Asks the page to move this column: -1 one place left, +1 one place right. */
  readonly moveBy = output<number>();

  /** Emitted after the column was deleted, so the page can move the focus elsewhere. */
  readonly deleted = output<void>();

  protected readonly headingId = computed(() => `column-${this.column().id}-heading`);
  protected readonly inputId = computed(() => `column-${this.column().id}-name`);
  protected readonly errorId = computed(() => `column-${this.column().id}-error`);

  protected readonly editing = signal(false);
  protected readonly confirmingDelete = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal<string | undefined>(undefined);

  private readonly renameButton = viewChild<ElementRef<HTMLButtonElement>>('renameButton');
  private readonly deleteButton = viewChild<ElementRef<HTMLButtonElement>>('deleteButton');
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
  private readonly keepButton = viewChild<ElementRef<HTMLButtonElement>>('keepButton');
  private readonly leftButton = viewChild<ElementRef<HTMLButtonElement>>('leftButton');
  private readonly rightButton = viewChild<ElementRef<HTMLButtonElement>>('rightButton');

  private readonly model = signal<ColumnNameModel>({ name: '' });

  protected readonly renameForm = form(this.model, columnNameSchema, {
    submission: {
      action: async (fields) => {
        const name = fields.name().value().trim();
        if (name === this.column().name) {
          this.stopEditing();
          return undefined;
        }
        try {
          await this.board.renameColumn(this.column().id, name);
          this.stopEditing();
          return undefined;
        } catch (error) {
          return {
            kind: 'server',
            message: columnErrorMessage(error, 'Die Spalte konnte nicht umbenannt werden.'),
            fieldTree: fields.name,
          };
        }
      },
    },
  });

  protected readonly showRenameError = computed(
    () => this.renameForm.name().touched() && this.renameForm.name().invalid(),
  );

  protected readonly renameErrorMessage = computed(
    () => this.renameForm.name().errors()[0]?.message,
  );

  protected startEditing(): void {
    this.model.set({ name: this.column().name });
    this.renameForm().reset();
    this.confirmingDelete.set(false);
    this.editing.set(true);
    this.focusAfterRender(() => {
      const input = this.nameInput()?.nativeElement;
      input?.focus();
      input?.select();
    });
  }

  protected stopEditing(): void {
    this.editing.set(false);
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
    this.confirmingDelete.set(true);
    // Focus the harmless choice first, so a stray Enter does not delete.
    this.focusAfterRender(() => this.keepButton()?.nativeElement.focus());
  }

  protected cancelDelete(): void {
    this.confirmingDelete.set(false);
    this.focusAfterRender(() => this.deleteButton()?.nativeElement.focus());
  }

  protected async confirmDelete(): Promise<void> {
    this.deleting.set(true);
    try {
      await this.board.deleteColumn(this.column().id);
      this.deleted.emit();
    } catch (error) {
      this.deleteError.set(columnErrorMessage(error, 'Die Spalte konnte nicht gelöscht werden.'));
      this.cancelDelete();
    } finally {
      this.deleting.set(false);
    }
  }

  /** Elements inside @if blocks exist only after the next render. */
  private focusAfterRender(focus: () => void): void {
    afterNextRender(focus, { injector: this.injector });
  }
}
