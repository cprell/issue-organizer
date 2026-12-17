package de.chrisp.backend.ticket.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.ticket.domain.TicketRepository;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TicketTypeRepository;
import de.chrisp.backend.ticket.domain.TypeColor;
import de.chrisp.backend.ticket.exception.DuplicateTicketTypeNameException;
import de.chrisp.backend.ticket.exception.InvalidTicketTypeException;
import de.chrisp.backend.ticket.exception.TicketTypeInUseException;
import de.chrisp.backend.ticket.exception.TicketTypeNotFoundException;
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
class TicketTypeServiceTest {

	private static final long BOARD_ID = 1L;

	@Mock
	private BoardRepository boards;

	@Mock
	private TicketTypeRepository types;

	@Mock
	private TicketRepository tickets;

	@InjectMocks
	private TicketTypeService service;

	private Board board;

	@BeforeEach
	void setUp() {
		board = withId(new Board("Board"), BOARD_ID);
	}

	@Nested
	class GetTypes {

		@Test
		void failsWhenBoardDoesNotExist() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.getTypes(BOARD_ID))
					.isInstanceOf(BoardNotFoundException.class);
		}
	}

	@Nested
	class CreateType {

		@Test
		void createsTypeWithTrimmedName() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
			when(types.save(any(TicketType.class))).thenAnswer(call -> call.getArgument(0));

			TicketType created = service.createType(BOARD_ID, "  Idea ", TypeColor.PURPLE);

			assertThat(created.getName()).isEqualTo("Idea");
			assertThat(created.getColor()).isEqualTo(TypeColor.PURPLE);
			assertThat(created.getBoard()).isSameAs(board);
		}

		@Test
		void failsWhenNameIsTaken() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
			when(types.existsByBoardIdAndNameIgnoreCase(BOARD_ID, "Bug")).thenReturn(true);

			assertThatThrownBy(() -> service.createType(BOARD_ID, "Bug", TypeColor.RED))
					.isInstanceOf(DuplicateTicketTypeNameException.class);
			verify(types, never()).save(any());
		}

		@Test
		void failsWhenNameIsBlank() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			assertThatThrownBy(() -> service.createType(BOARD_ID, " ", TypeColor.RED))
					.isInstanceOf(InvalidTicketTypeException.class);
		}

		@Test
		void failsWhenNameIsTooLong() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			assertThatThrownBy(() -> service.createType(BOARD_ID, "x".repeat(51), TypeColor.RED))
					.isInstanceOf(InvalidTicketTypeException.class);
		}

		@Test
		void failsWithoutColor() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));

			assertThatThrownBy(() -> service.createType(BOARD_ID, "Idea", null))
					.isInstanceOf(InvalidTicketTypeException.class);
		}
	}

	@Nested
	class UpdateType {

		@Test
		void changesNameAndColor() {
			TicketType type = type(10L, "Bug", TypeColor.RED);
			when(types.findById(10L)).thenReturn(Optional.of(type));

			service.updateType(10L, "Defect", TypeColor.ORANGE);

			assertThat(type.getName()).isEqualTo("Defect");
			assertThat(type.getColor()).isEqualTo(TypeColor.ORANGE);
		}

		@Test
		void failsWhenAnotherTypeHasTheName() {
			TicketType type = type(10L, "Bug", TypeColor.RED);
			when(types.findById(10L)).thenReturn(Optional.of(type));
			when(types.existsByBoardIdAndNameIgnoreCaseAndIdNot(BOARD_ID, "Task", 10L))
					.thenReturn(true);

			assertThatThrownBy(() -> service.updateType(10L, "Task", TypeColor.RED))
					.isInstanceOf(DuplicateTicketTypeNameException.class);
			assertThat(type.getName()).isEqualTo("Bug");
		}

		@Test
		void failsWhenTypeDoesNotExist() {
			when(types.findById(10L)).thenReturn(Optional.empty());

			assertThatThrownBy(() -> service.updateType(10L, "Bug", TypeColor.RED))
					.isInstanceOf(TicketTypeNotFoundException.class);
		}
	}

	@Nested
	class DeleteType {

		@Test
		void deletesUnusedType() {
			TicketType type = type(10L, "Bug", TypeColor.RED);
			when(types.findById(10L)).thenReturn(Optional.of(type));

			service.deleteType(10L);

			verify(types).delete(type);
		}

		@Test
		void failsWhenTicketsUseTheType() {
			TicketType type = type(10L, "Bug", TypeColor.RED);
			when(types.findById(10L)).thenReturn(Optional.of(type));
			when(tickets.existsByTypeId(10L)).thenReturn(true);

			assertThatThrownBy(() -> service.deleteType(10L))
					.isInstanceOf(TicketTypeInUseException.class);
			verify(types, never()).delete(any());
		}
	}

	private TicketType type(long id, String name, TypeColor color) {
		return withId(new TicketType(board, name, color), id);
	}

	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
