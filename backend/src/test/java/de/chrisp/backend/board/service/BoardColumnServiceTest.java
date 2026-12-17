package de.chrisp.backend.board.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardColumnRepository;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.ColumnNotEmptyException;
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.board.exception.DuplicateColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnOrderException;
import de.chrisp.backend.ticket.domain.TicketRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * Tests the service logic alone: the repositories are Mockito mocks, so no Spring and no
 * database are involved and the tests run in milliseconds.
 */
@ExtendWith(MockitoExtension.class)
class BoardColumnServiceTest {

	private static final long BOARD_ID = 1L;

	@Mock
	private BoardRepository boards;

	@Mock
	private BoardColumnRepository columns;

	@Mock
	private TicketRepository tickets;

	@InjectMocks
	private BoardColumnService service;

	private Board board;

	@BeforeEach
	void setUp() {
		board = withId(new Board("Board"), BOARD_ID);
	}

	@Nested
	class CreateColumn {

		@Test
		void appendsColumnAtTheEndWithTrimmedName() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
			when(columns.countByBoardId(BOARD_ID)).thenReturn(2L);
			when(columns.save(any(BoardColumn.class))).thenAnswer(call -> call.getArgument(0));

			BoardColumn created = service.createColumn(BOARD_ID, "  Review  ");

			assertThat(created.getName()).isEqualTo("Review");
			assertThat(created.getPosition()).isEqualTo(2);
			assertThat(created.getBoard()).isSameAs(board);
		}

		@Test
		void failsWhenBoardDoesNotExist() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.createColumn(BOARD_ID, "Review"))
					.isInstanceOf(BoardNotFoundException.class);
		}

		@Test
		void failsWhenNameIsTaken() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
			when(columns.existsByBoardIdAndNameIgnoreCase(BOARD_ID, "Done")).thenReturn(true);

			assertThatThrownBy(() -> service.createColumn(BOARD_ID, "Done"))
					.isInstanceOf(DuplicateColumnNameException.class);
			verify(columns, never()).save(any());
		}

		@Test
		void failsWhenNameIsBlank() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			assertThatThrownBy(() -> service.createColumn(BOARD_ID, "   "))
					.isInstanceOf(InvalidColumnNameException.class);
		}

		@Test
		void failsWhenNameIsTooLong() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			assertThatThrownBy(() -> service.createColumn(BOARD_ID, "x".repeat(101)))
					.isInstanceOf(InvalidColumnNameException.class);
		}
	}

	@Nested
	class GetColumn {

		@Test
		void failsWhenColumnDoesNotExist() {
			when(columns.findById(10L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.getColumn(10L))
					.isInstanceOf(ColumnNotFoundException.class);
		}
	}

	@Nested
	class RenameColumn {

		@Test
		void renamesColumn() {
			BoardColumn column = column(10L, "To Do", 0);
			when(columns.findById(10L)).thenReturn(Optional.of(column));

			service.renameColumn(10L, "Backlog");

			assertThat(column.getName()).isEqualTo("Backlog");
		}

		@Test
		void failsWhenAnotherColumnHasTheName() {
			BoardColumn column = column(10L, "To Do", 0);
			when(columns.findById(10L)).thenReturn(Optional.of(column));
			when(columns.existsByBoardIdAndNameIgnoreCaseAndIdNot(BOARD_ID, "Done", 10L))
					.thenReturn(true);

			assertThatThrownBy(() -> service.renameColumn(10L, "Done"))
					.isInstanceOf(DuplicateColumnNameException.class);
			assertThat(column.getName()).isEqualTo("To Do");
		}

		@Test
		void failsWhenColumnDoesNotExist() {
			when(columns.findById(10L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.renameColumn(10L, "Backlog"))
					.isInstanceOf(ColumnNotFoundException.class);
		}
	}

	@Nested
	class DeleteColumn {

		@Test
		void deletesColumnAndClosesTheGap() {
			BoardColumn todo = column(10L, "To Do", 0);
			BoardColumn doing = column(11L, "Doing", 1);
			BoardColumn done = column(12L, "Done", 2);
			when(columns.findById(11L)).thenReturn(Optional.of(doing));
			when(columns.findByBoardIdOrderByPositionAsc(BOARD_ID))
					.thenReturn(List.of(todo, doing, done));

			service.deleteColumn(11L);

			verify(columns).delete(doing);
			assertThat(todo.getPosition()).isZero();
			assertThat(done.getPosition()).isEqualTo(1);
		}

		@Test
		void failsWhenColumnHasTickets() {
			BoardColumn doing = column(11L, "Doing", 1);
			when(columns.findById(11L)).thenReturn(Optional.of(doing));
			when(tickets.existsByColumnId(11L)).thenReturn(true);

			assertThatThrownBy(() -> service.deleteColumn(11L))
					.isInstanceOf(ColumnNotEmptyException.class);
			verify(columns, never()).delete(any());
		}

		@Test
		void failsWhenColumnDoesNotExist() {
			when(columns.findById(10L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.deleteColumn(10L))
					.isInstanceOf(ColumnNotFoundException.class);
		}
	}

	@Nested
	class ReorderColumns {

		private BoardColumn todo;
		private BoardColumn doing;
		private BoardColumn done;

		@BeforeEach
		void setUp() {
			todo = column(10L, "To Do", 0);
			doing = column(11L, "Doing", 1);
			done = column(12L, "Done", 2);
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
			when(columns.findByBoardIdOrderByPositionAsc(BOARD_ID))
					.thenReturn(List.of(todo, doing, done));
		}

		@Test
		void setsPositionsInTheGivenOrder() {
			List<BoardColumn> result = service.reorderColumns(BOARD_ID, List.of(12L, 10L, 11L));

			assertThat(result).containsExactly(done, todo, doing);
			assertThat(done.getPosition()).isZero();
			assertThat(todo.getPosition()).isEqualTo(1);
			assertThat(doing.getPosition()).isEqualTo(2);
		}

		@Test
		void failsWhenAColumnIsMissing() {
			assertThatThrownBy(() -> service.reorderColumns(BOARD_ID, List.of(12L, 10L)))
					.isInstanceOf(InvalidColumnOrderException.class);
		}

		@Test
		void failsWhenAColumnIsListedTwice() {
			assertThatThrownBy(() -> service.reorderColumns(BOARD_ID, List.of(12L, 10L, 10L)))
					.isInstanceOf(InvalidColumnOrderException.class);
		}

		@Test
		void failsWhenAnUnknownColumnIsListed() {
			assertThatThrownBy(() -> service.reorderColumns(BOARD_ID, List.of(12L, 10L, 99L)))
					.isInstanceOf(InvalidColumnOrderException.class);
			assertThat(todo.getPosition()).isZero();
		}
	}

	private BoardColumn column(long id, String name, int position) {
		return withId(new BoardColumn(board, name, position), id);
	}

	/** The database assigns ids; without one, set it the way Hibernate does: by reflection. */
	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
