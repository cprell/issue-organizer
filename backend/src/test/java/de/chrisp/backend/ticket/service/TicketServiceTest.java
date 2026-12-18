package de.chrisp.backend.ticket.service;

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
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.ticket.domain.Ticket;
import de.chrisp.backend.ticket.domain.TicketRepository;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TicketTypeRepository;
import de.chrisp.backend.ticket.domain.TypeColor;
import de.chrisp.backend.ticket.exception.InvalidTicketException;
import de.chrisp.backend.ticket.exception.TicketNotFoundException;
import de.chrisp.backend.ticket.exception.TicketTypeNotFoundException;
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

/** Tests the service logic alone, with Mockito mocks for the repositories. */
@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

	private static final long BOARD_ID = 1L;

	@Mock
	private BoardRepository boards;

	@Mock
	private BoardColumnRepository columns;

	@Mock
	private TicketTypeRepository types;

	@Mock
	private TicketRepository tickets;

	@InjectMocks
	private TicketService service;

	private Board board;
	private BoardColumn todo;
	private BoardColumn done;
	private TicketType bug;

	@BeforeEach
	void setUp() {
		board = withId(new Board("Board"), BOARD_ID);
		todo = withId(new BoardColumn(board, "To Do", 0), 10L);
		done = withId(new BoardColumn(board, "Done", 1), 11L);
		bug = withId(new TicketType(board, "Bug", TypeColor.RED), 20L);
	}

	@Nested
	class GetTickets {

		@Test
		void failsWhenBoardDoesNotExist() {
			when(boards.existsById(BOARD_ID)).thenReturn(false);

			assertThatThrownBy(() -> service.getTickets(BOARD_ID))
					.isInstanceOf(BoardNotFoundException.class);
		}
	}

	@Nested
	class CreateTicket {

		@Test
		void appendsTicketAtTheBottomWithTrimmedTexts() {
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(20L)).thenReturn(Optional.of(bug));
			when(tickets.countByColumnId(10L)).thenReturn(3L);
			when(tickets.save(any(Ticket.class))).thenAnswer(call -> call.getArgument(0));

			Ticket created = service.createTicket(
					10L, "  Crash on start ", " Game crashes ", " Steps: ... \n", 20L);

			assertThat(created.getTitle()).isEqualTo("Crash on start");
			assertThat(created.getSummary()).isEqualTo("Game crashes");
			assertThat(created.getContent()).isEqualTo("Steps: ...");
			assertThat(created.getPosition()).isEqualTo(3);
			assertThat(created.getColumn()).isSameAs(todo);
			assertThat(created.getType()).isSameAs(bug);
		}

		@Test
		void storesMissingSummaryAndContentAsEmptyText() {
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(20L)).thenReturn(Optional.of(bug));
			when(tickets.save(any(Ticket.class))).thenAnswer(call -> call.getArgument(0));

			Ticket created = service.createTicket(10L, "Title", null, null, 20L);

			assertThat(created.getSummary()).isEmpty();
			assertThat(created.getContent()).isEmpty();
		}

		@Test
		void failsWhenSummaryIsTooLong() {
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(20L)).thenReturn(Optional.of(bug));

			assertThatThrownBy(() -> service.createTicket(10L, "Title", "x".repeat(141), "", 20L))
					.isInstanceOf(InvalidTicketException.class);
			verify(tickets, never()).save(any());
		}

		@Test
		void failsWhenTitleIsBlank() {
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(20L)).thenReturn(Optional.of(bug));

			assertThatThrownBy(() -> service.createTicket(10L, "  ", "", "", 20L))
					.isInstanceOf(InvalidTicketException.class);
			verify(tickets, never()).save(any());
		}

		@Test
		void failsWhenContentIsTooLong() {
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(20L)).thenReturn(Optional.of(bug));

			assertThatThrownBy(() -> service.createTicket(10L, "Title", "", "x".repeat(10_001), 20L))
					.isInstanceOf(InvalidTicketException.class);
		}

		@Test
		void failsWhenColumnDoesNotExist() {
			when(columns.findById(10L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.createTicket(10L, "Title", "", "", 20L))
					.isInstanceOf(ColumnNotFoundException.class);
		}

		@Test
		void failsWhenTypeDoesNotExist() {
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(20L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.createTicket(10L, "Title", "", "", 20L))
					.isInstanceOf(TicketTypeNotFoundException.class);
		}

		@Test
		void failsWhenTypeBelongsToAnotherBoard() {
			Board otherBoard = withId(new Board("Other"), 2L);
			TicketType foreign = withId(new TicketType(otherBoard, "Bug", TypeColor.RED), 21L);
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(types.findById(21L)).thenReturn(Optional.of(foreign));

			assertThatThrownBy(() -> service.createTicket(10L, "Title", "", "", 21L))
					.isInstanceOf(InvalidTicketException.class);
		}
	}

	@Nested
	class UpdateTicket {

		@Test
		void changesTitleSummaryContentAndType() {
			Ticket ticket = ticket(1L, todo, "Old", 0);
			TicketType task = withId(new TicketType(board, "Task", TypeColor.BLUE), 22L);
			when(tickets.findById(1L)).thenReturn(Optional.of(ticket));
			when(types.findById(22L)).thenReturn(Optional.of(task));

			service.updateTicket(1L, " New ", " Short ", "Text", 22L);

			assertThat(ticket.getTitle()).isEqualTo("New");
			assertThat(ticket.getSummary()).isEqualTo("Short");
			assertThat(ticket.getContent()).isEqualTo("Text");
			assertThat(ticket.getType()).isSameAs(task);
			assertThat(ticket.getColumn()).isSameAs(todo);
		}

		@Test
		void failsWhenTitleIsBlankAndKeepsTheTicket() {
			Ticket ticket = ticket(1L, todo, "Old", 0);
			when(tickets.findById(1L)).thenReturn(Optional.of(ticket));
			when(types.findById(20L)).thenReturn(Optional.of(bug));

			assertThatThrownBy(() -> service.updateTicket(1L, " ", "", "", 20L))
					.isInstanceOf(InvalidTicketException.class);
			assertThat(ticket.getTitle()).isEqualTo("Old");
		}

		@Test
		void failsWhenTicketDoesNotExist() {
			when(tickets.findById(99L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.updateTicket(99L, "Title", "", "", 20L))
					.isInstanceOf(TicketNotFoundException.class);
		}
	}

	@Nested
	class DeleteTicket {

		@Test
		void deletesTicketAndClosesTheGap() {
			Ticket a = ticket(1L, todo, "A", 0);
			Ticket b = ticket(2L, todo, "B", 1);
			Ticket c = ticket(3L, todo, "C", 2);
			when(tickets.findById(2L)).thenReturn(Optional.of(b));
			when(tickets.findByColumnIdOrderByPositionAsc(10L)).thenReturn(List.of(a, b, c));

			service.deleteTicket(2L);

			verify(tickets).delete(b);
			assertThat(a.getPosition()).isZero();
			assertThat(c.getPosition()).isEqualTo(1);
		}

		@Test
		void failsWhenTicketDoesNotExist() {
			when(tickets.findById(99L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.deleteTicket(99L))
					.isInstanceOf(TicketNotFoundException.class);
		}
	}

	@Nested
	class MoveTicket {

		private Ticket a;
		private Ticket b;
		private Ticket c;
		private Ticket x;

		@BeforeEach
		void setUp() {
			// To Do: a, b, c; Done: x
			a = ticket(1L, todo, "A", 0);
			b = ticket(2L, todo, "B", 1);
			c = ticket(3L, todo, "C", 2);
			x = ticket(4L, done, "X", 0);
		}

		/** Stubs a move into "Done"; the source column comes from the ticket itself. */
		private void stubColumns() {
			when(columns.findById(11L)).thenReturn(Optional.of(done));
			when(tickets.findByColumnIdOrderByPositionAsc(10L)).thenReturn(List.of(a, b, c));
			when(tickets.findByColumnIdOrderByPositionAsc(11L)).thenReturn(List.of(x));
		}

		@Test
		void movesDownInsideTheColumn() {
			when(tickets.findById(1L)).thenReturn(Optional.of(a));
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(tickets.findByColumnIdOrderByPositionAsc(10L)).thenReturn(List.of(a, b, c));

			service.moveTicket(1L, 10L, 2);

			assertThat(positions(b, c, a)).containsExactly(0, 1, 2);
			assertThat(a.getColumn()).isSameAs(todo);
		}

		@Test
		void movesToAnotherColumnAndClosesTheGap() {
			when(tickets.findById(2L)).thenReturn(Optional.of(b));
			stubColumns();

			service.moveTicket(2L, 11L, 0);

			assertThat(b.getColumn()).isSameAs(done);
			assertThat(positions(b, x)).containsExactly(0, 1);
			assertThat(positions(a, c)).containsExactly(0, 1);
			assertThat(c.getColumn()).isSameAs(todo);
		}

		@Test
		void movesToTheBottomOfAnotherColumn() {
			when(tickets.findById(1L)).thenReturn(Optional.of(a));
			stubColumns();

			service.moveTicket(1L, 11L, 1);

			assertThat(positions(x, a)).containsExactly(0, 1);
			assertThat(positions(b, c)).containsExactly(0, 1);
		}

		@Test
		void failsWhenPositionIsBeyondTheEnd() {
			when(tickets.findById(1L)).thenReturn(Optional.of(a));
			stubColumns();

			assertThatThrownBy(() -> service.moveTicket(1L, 11L, 2))
					.isInstanceOf(InvalidTicketException.class);
			assertThat(a.getColumn()).isSameAs(todo);
			assertThat(a.getPosition()).isZero();
		}

		@Test
		void failsWhenPositionIsNegative() {
			when(tickets.findById(1L)).thenReturn(Optional.of(a));
			when(columns.findById(10L)).thenReturn(Optional.of(todo));
			when(tickets.findByColumnIdOrderByPositionAsc(10L)).thenReturn(List.of(a, b, c));

			assertThatThrownBy(() -> service.moveTicket(1L, 10L, -1))
					.isInstanceOf(InvalidTicketException.class);
		}

		@Test
		void failsWhenColumnBelongsToAnotherBoard() {
			Board otherBoard = withId(new Board("Other"), 2L);
			BoardColumn foreign = withId(new BoardColumn(otherBoard, "Backlog", 0), 12L);
			when(tickets.findById(1L)).thenReturn(Optional.of(a));
			when(columns.findById(12L)).thenReturn(Optional.of(foreign));

			assertThatThrownBy(() -> service.moveTicket(1L, 12L, 0))
					.isInstanceOf(InvalidTicketException.class);
		}

		@Test
		void failsWhenTicketDoesNotExist() {
			when(tickets.findById(99L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.moveTicket(99L, 10L, 0))
					.isInstanceOf(TicketNotFoundException.class);
		}

		private List<Integer> positions(Ticket... inOrder) {
			return List.of(inOrder).stream().map(Ticket::getPosition).toList();
		}
	}

	private Ticket ticket(long id, BoardColumn column, String title, int position) {
		return withId(new Ticket(column, bug, title, "", "", position), id);
	}

	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
