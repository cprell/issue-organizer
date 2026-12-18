package de.chrisp.backend.board.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.groups.Tuple.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardColumnRepository;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.DuplicateBoardNameException;
import de.chrisp.backend.board.exception.InvalidBoardNameException;
import de.chrisp.backend.ticket.domain.TicketRepository;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TicketTypeRepository;
import de.chrisp.backend.ticket.domain.TypeColor;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/** Tests the service logic alone, with Mockito mocks instead of the repositories. */
@ExtendWith(MockitoExtension.class)
class BoardServiceTest {

	private static final long BOARD_ID = 7L;

	@Mock
	private BoardRepository boards;

	@Mock
	private BoardColumnRepository columns;

	@Mock
	private TicketTypeRepository types;

	@Mock
	private TicketRepository tickets;

	@InjectMocks
	private BoardService service;

	@Captor
	private ArgumentCaptor<List<BoardColumn>> savedColumns;

	@Captor
	private ArgumentCaptor<List<TicketType>> savedTypes;

	@Nested
	class CreateBoard {

		@Test
		void savesTrimmedNameWithDefaultColumnsAndTypes() {
			when(boards.save(any(Board.class))).thenAnswer(call -> call.getArgument(0));

			Board created = service.createBoard("  Game Jam  ");

			assertThat(created.getName()).isEqualTo("Game Jam");
			verify(columns).saveAll(savedColumns.capture());
			assertThat(savedColumns.getValue())
					.extracting(BoardColumn::getName, BoardColumn::getPosition)
					.containsExactly(
							tuple("Offen", 0),
							tuple("In Arbeit", 1),
							tuple("Erledigt", 2));
			assertThat(savedColumns.getValue())
					.allSatisfy(column -> assertThat(column.getBoard()).isSameAs(created));
			verify(types).saveAll(savedTypes.capture());
			assertThat(savedTypes.getValue())
					.extracting(TicketType::getName, TicketType::getColor)
					.containsExactlyInAnyOrder(
							tuple("Bug", TypeColor.RED),
							tuple("Feature", TypeColor.GREEN),
							tuple("Task", TypeColor.BLUE));
			assertThat(savedTypes.getValue())
					.allSatisfy(type -> assertThat(type.getBoard()).isSameAs(created));
		}

		@Test
		void failsWhenNameIsTakenIgnoringCase() {
			when(boards.existsByNameIgnoreCase("Game Jam")).thenReturn(true);

			assertThatThrownBy(() -> service.createBoard("Game Jam"))
					.isInstanceOf(DuplicateBoardNameException.class);
			verify(boards, never()).save(any());
			verify(columns, never()).saveAll(anyList());
		}

		@Test
		void failsWhenNameIsBlank() {
			assertThatThrownBy(() -> service.createBoard("   "))
					.isInstanceOf(InvalidBoardNameException.class);
			assertThatThrownBy(() -> service.createBoard(null))
					.isInstanceOf(InvalidBoardNameException.class);
		}

		@Test
		void failsWhenNameIsTooLong() {
			String tooLong = "x".repeat(BoardService.MAX_NAME_LENGTH + 1);

			assertThatThrownBy(() -> service.createBoard(tooLong))
					.isInstanceOf(InvalidBoardNameException.class);
		}

		@Test
		void acceptsNameOfMaximumLength() {
			when(boards.save(any(Board.class))).thenAnswer(call -> call.getArgument(0));
			String longest = "x".repeat(BoardService.MAX_NAME_LENGTH);

			assertThat(service.createBoard(longest).getName()).isEqualTo(longest);
		}
	}

	@Nested
	class RenameBoard {

		@Test
		void renamesWithTrimmedName() {
			Board board = withId(new Board("Game Jam"), BOARD_ID);
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			Board renamed = service.renameBoard(BOARD_ID, " Prototype ");

			assertThat(renamed.getName()).isEqualTo("Prototype");
		}

		@Test
		void checksTheNameAgainstOtherBoardsOnly() {
			Board board = withId(new Board("game jam"), BOARD_ID);
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			service.renameBoard(BOARD_ID, "Game Jam");

			verify(boards).existsByNameIgnoreCaseAndIdNot("Game Jam", BOARD_ID);
			assertThat(board.getName()).isEqualTo("Game Jam");
		}

		@Test
		void failsWhenAnotherBoardHasTheName() {
			Board board = withId(new Board("Game Jam"), BOARD_ID);
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
			when(boards.existsByNameIgnoreCaseAndIdNot("Prototype", BOARD_ID)).thenReturn(true);

			assertThatThrownBy(() -> service.renameBoard(BOARD_ID, "Prototype"))
					.isInstanceOf(DuplicateBoardNameException.class);
			assertThat(board.getName()).isEqualTo("Game Jam");
		}

		@Test
		void failsWhenBoardDoesNotExist() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.renameBoard(BOARD_ID, "Prototype"))
					.isInstanceOf(BoardNotFoundException.class);
		}
	}

	@Nested
	class DeleteBoard {

		@Test
		void deletesTheTicketsBeforeTheBoard() {
			Board board = withId(new Board("Game Jam"), BOARD_ID);
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			service.deleteBoard(BOARD_ID);

			var order = inOrder(tickets, boards);
			order.verify(tickets).deleteByColumnBoardId(BOARD_ID);
			order.verify(boards).delete(board);
		}

		@Test
		void failsWhenBoardDoesNotExist() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.deleteBoard(BOARD_ID))
					.isInstanceOf(BoardNotFoundException.class);
			verify(tickets, never()).deleteByColumnBoardId(any());
		}
	}

	@Test
	void getBoardFailsWhenBoardDoesNotExist() {
		when(boards.findById(BOARD_ID)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.getBoard(BOARD_ID))
				.isInstanceOf(BoardNotFoundException.class);
	}

	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
