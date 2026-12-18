import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { BoardColumn } from '../board-column/board-column';
import { ToastService } from '../../toast/toast-service';
import { BoardService } from '../data/board-service';
import { Column } from '../data/column';
import { TicketService } from '../data/ticket-service';
import { TicketTypeService } from '../data/ticket-type-service';
import { SettingsPanel } from '../settings-panel/settings-panel';
import { ThemeToggle } from '../../theme/theme-toggle/theme-toggle';
import { ProjectService } from '../../projects/data/project-service';

/**
 * The board of one project (route `/projects/:boardId`): a header with the project name, the
 * theme and settings buttons, the settings panel and the columns from left to right.
 */
@Component({
  selector: 'app-board-page',
  imports: [BoardColumn, CdkDrag, CdkDropList, RouterLink, SettingsPanel, ThemeToggle],
  templateUrl: './board-page.html',
})
export class BoardPage {
  private readonly board = inject(BoardService);
  private readonly toast = inject(ToastService);
  private readonly projects = inject(ProjectService).projects;

  /** From the route parameter :boardId. */
  readonly boardId = input.required({ transform: numberAttribute });

  /** The name for the header, once the project list is loaded. */
  protected readonly projectName = computed(() =>
    this.projects.hasValue()
      ? this.projects.value().find((project) => project.id === this.boardId())?.name
      : undefined,
  );

  protected readonly columns = this.board.columns;
  protected readonly tickets = inject(TicketService).tickets;
  protected readonly types = inject(TicketTypeService).types;
  protected readonly settingsOpen = signal(false);

  /** The columns answered 404: the address names a project that does not exist. */
  protected readonly unknownProject = computed(() => {
    const error = this.columns.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  constructor() {
    // The board services load the lists of the board whose id they hold.
    effect(() => this.board.boardId.set(this.boardId()));
    // Without a board page, no board: the next project opened does not show this one's lists
    // while its own are loading.
    inject(DestroyRef).onDestroy(() => this.board.boardId.set(undefined));
  }

  protected toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }

  protected openSettings(): void {
    this.settingsOpen.set(true);
  }

  /** A column was dragged to another place. */
  protected drop(event: CdkDragDrop<unknown>): void {
    const column = this.columns.value()[event.previousIndex];
    if (column) {
      void this.moveTo(column, event.currentIndex);
    }
  }

  private async moveTo(column: Column, toIndex: number): Promise<void> {
    try {
      await this.board.moveColumn(column.id, toIndex);
    } catch {
      this.toast.error(
        'Die neue Reihenfolge konnte nicht gespeichert werden. Die gespeicherte Reihenfolge wird wieder geladen.',
      );
    }
  }
}
