package de.chrisp.backend.ticket.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import de.chrisp.backend.TestcontainersConfiguration;
import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;

/** Runs against a real Postgres from Testcontainers; each test is rolled back afterwards. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class TicketTypeRepositoryTest {

	@Autowired
	private BoardRepository boards;

	@Autowired
	private TicketTypeRepository types;

	private Board board;

	@BeforeEach
	void createBoard() {
		board = boards.save(new Board("Test board"));
	}

	@Test
	void migrationSeedsThreeTypesForTheFirstBoard() {
		assertThat(types.findByBoardIdOrderByNameAsc(1L))
				.extracting(TicketType::getName, TicketType::getColor)
				.containsExactly(
						tuple("Bug", TypeColor.RED),
						tuple("Feature", TypeColor.GREEN),
						tuple("Task", TypeColor.BLUE));
	}

	@Test
	void findsTypesOfOneBoardSortedByName() {
		Board otherBoard = boards.save(new Board("Other board"));
		types.save(new TicketType(board, "Task", TypeColor.BLUE));
		types.save(new TicketType(board, "Bug", TypeColor.RED));
		types.save(new TicketType(otherBoard, "Chore", TypeColor.GRAY));

		assertThat(types.findByBoardIdOrderByNameAsc(board.getId()))
				.extracting(TicketType::getName)
				.containsExactly("Bug", "Task");
	}

	@Test
	void storesTheColorByName() {
		TicketType type = types.saveAndFlush(new TicketType(board, "Idea", TypeColor.PURPLE));

		assertThat(types.findById(type.getId())).get()
				.extracting(TicketType::getColor)
				.isEqualTo(TypeColor.PURPLE);
	}

	@Test
	void rejectsSameNameInOneBoardIgnoringCase() {
		types.saveAndFlush(new TicketType(board, "Bug", TypeColor.RED));

		assertThatThrownBy(() -> types.saveAndFlush(new TicketType(board, "bug", TypeColor.BLUE)))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("uq_ticket_type_name");
	}
}
