package de.chrisp.backend.ticket.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.chrisp.backend.TestcontainersConfiguration;
import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardColumnRepository;
import de.chrisp.backend.board.domain.BoardRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

/** Runs against a real Postgres from Testcontainers; each test is rolled back afterwards. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class TicketRepositoryTest {

	@Autowired
	private BoardRepository boards;

	@Autowired
	private BoardColumnRepository columns;

	@Autowired
	private TicketTypeRepository types;

	@Autowired
	private TicketRepository tickets;

	@Autowired
	private JdbcTemplate jdbc;

	private Board board;
	private BoardColumn todo;
	private BoardColumn done;
	private TicketType bug;

	@BeforeEach
	void createBoard() {
		board = boards.save(new Board("Test board"));
		// Saved out of order on purpose: results must follow the position, not the id.
		done = columns.save(new BoardColumn(board, "Done", 1));
		todo = columns.save(new BoardColumn(board, "To Do", 0));
		bug = types.save(new TicketType(board, "Bug", TypeColor.RED));
	}

	@Test
	void findsTicketsOfABoardByColumnThenPosition() {
		Board otherBoard = boards.save(new Board("Other board"));
		BoardColumn otherColumn = columns.save(new BoardColumn(otherBoard, "Backlog", 0));
		TicketType otherType = types.save(new TicketType(otherBoard, "Bug", TypeColor.RED));
		tickets.save(new Ticket(done, bug, "D0", "", "", 0));
		tickets.save(new Ticket(todo, bug, "T1", "", "", 1));
		tickets.save(new Ticket(otherColumn, otherType, "Other", "", "", 0));
		tickets.save(new Ticket(todo, bug, "T0", "", "", 0));

		assertThat(tickets.findByColumnBoardIdOrderByColumnPositionAscPositionAsc(board.getId()))
				.extracting(Ticket::getTitle)
				.containsExactly("T0", "T1", "D0");
	}

	@Test
	void findsAndCountsTicketsOfOneColumn() {
		tickets.save(new Ticket(todo, bug, "Second", "", "", 1));
		tickets.save(new Ticket(todo, bug, "First", "", "", 0));
		tickets.save(new Ticket(done, bug, "Elsewhere", "", "", 0));

		assertThat(tickets.findByColumnIdOrderByPositionAsc(todo.getId()))
				.extracting(Ticket::getTitle)
				.containsExactly("First", "Second");
		assertThat(tickets.countByColumnId(todo.getId())).isEqualTo(2);
	}

	@Test
	void tellsWhetherAColumnOrATypeIsInUse() {
		TicketType unused = types.save(new TicketType(board, "Idea", TypeColor.PURPLE));
		tickets.save(new Ticket(todo, bug, "A ticket", "", "", 0));

		assertThat(tickets.existsByColumnId(todo.getId())).isTrue();
		assertThat(tickets.existsByColumnId(done.getId())).isFalse();
		assertThat(tickets.existsByTypeId(bug.getId())).isTrue();
		assertThat(tickets.existsByTypeId(unused.getId())).isFalse();
	}

	@Test
	void keepsLongContent() {
		String content = "Line\n".repeat(2000);
		Ticket ticket = tickets.saveAndFlush(new Ticket(todo, bug, "Long", "", content, 0));

		assertThat(ticket.getId()).isNotNull();
		assertThat(ticket.getCreatedAt()).isNotNull();
		assertThat(tickets.findById(ticket.getId())).get()
				.extracting(Ticket::getContent)
				.isEqualTo(content);
	}

	@Test
	void keepsSummaryAndRejectsOneThatIsTooLong() {
		Ticket ticket = tickets.saveAndFlush(new Ticket(todo, bug, "T", "x".repeat(140), "", 0));
		assertThat(tickets.findById(ticket.getId())).get()
				.extracting(Ticket::getSummary)
				.isEqualTo("x".repeat(140));

		assertThatThrownBy(
				() -> tickets.saveAndFlush(new Ticket(todo, bug, "T2", "x".repeat(141), "", 1)))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void columnWithTicketsCannotBeDeleted() {
		tickets.saveAndFlush(new Ticket(todo, bug, "A ticket", "", "", 0));

		// Plain SQL: Hibernate itself would refuse before the database sees the DELETE.
		assertThatThrownBy(() -> jdbc.update("DELETE FROM board_column WHERE id = ?", todo.getId()))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void typeWithTicketsCannotBeDeleted() {
		tickets.saveAndFlush(new Ticket(todo, bug, "A ticket", "", "", 0));

		assertThatThrownBy(() -> jdbc.update("DELETE FROM ticket_type WHERE id = ?", bug.getId()))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void rejectsBlankTitle() {
		assertThatThrownBy(() -> tickets.saveAndFlush(new Ticket(todo, bug, "  ", "", "", 0)))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("ck_ticket_title_not_blank");
	}
}
