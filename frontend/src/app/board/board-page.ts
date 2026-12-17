import { Component, inject } from '@angular/core';
import { AddColumnForm } from './add-column-form';
import { BoardColumn } from './board-column';
import { BoardService } from './board-service';

/** The board: its columns from left to right, followed by the form for a new column. */
@Component({
  selector: 'app-board-page',
  imports: [AddColumnForm, BoardColumn],
  templateUrl: './board-page.html',
})
export class BoardPage {
  protected readonly columns = inject(BoardService).columns;
}
