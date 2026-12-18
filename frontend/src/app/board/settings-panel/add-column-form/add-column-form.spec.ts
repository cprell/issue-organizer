import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddColumnForm } from './add-column-form';
import { BoardService } from '../../data/board-service';
import { ToastService } from '../../../toast/toast-service';

/** All toast messages shown so far, for tests of failures the server reports. */
function toastText(): string {
  return TestBed.inject(ToastService)
    .toasts()
    .map((toast) => toast.message)
    .join('\n');
}

describe('AddColumnForm', () => {
  let fixture: ComponentFixture<AddColumnForm>;
  // A stand-in for BoardService: the form is tested without HTTP.
  const createColumn = vi.fn();

  beforeEach(async () => {
    createColumn.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: BoardService, useValue: { createColumn } }],
    });
    fixture = TestBed.createComponent(AddColumnForm);
    await fixture.whenStable();
  });

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input');
  }

  function errorText(): string {
    return fixture.nativeElement.querySelector('#new-column-error').textContent.trim();
  }

  async function submit(name: string) {
    input().value = name;
    input().dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('button[type=submit]').click();
    await fixture.whenStable();
  }

  it('creates a column with the trimmed name and clears the field', async () => {
    createColumn.mockResolvedValue({ id: 1, boardId: 1, name: 'Review', position: 0 });

    await submit('  Review ');

    expect(createColumn).toHaveBeenCalledWith('Review');
    expect(input().value).toBe('');
    expect(errorText()).toBe('');
  });

  it('does not send a blank name and says why', async () => {
    await submit('   ');

    expect(createColumn).not.toHaveBeenCalled();
    expect(errorText()).toBe('Bitte gib einen Namen ein.');
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('shows a message when the name is taken', async () => {
    createColumn.mockRejectedValue(new HttpErrorResponse({ status: 409 }));

    await submit('Done');

    expect(toastText()).toBe('Eine Spalte mit diesem Namen gibt es schon.');
    expect(input().value).toBe('Done');
  });
});
