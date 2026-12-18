package de.chrisp.backend.ticket.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.chrisp.backend.TestcontainersConfiguration;
import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.ColumnNotEmptyException;
import de.chrisp.backend.board.service.BoardColumnService;
import de.chrisp.backend.ticket.domain.Ticket;
import de.chrisp.backend.ticket.domain.TypeColor;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Runs the service against a real Postgres, and each service call commits. Only then does
 * Postgres check the deferred unique constraint on ticket positions.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class TicketServiceIntegrationTest {

	@Autowired
	private TicketService service;

	@Autowired
	private TicketTypeService typeService;

	@Autowired
	private BoardColumnService columnService;

	@Autowired
	private BoardRepository boards;

	@Autowired
	private JdbcTemplate jdbc;

	private long boardId;
	private long todo;
	private long done;
	private long bug;

	@BeforeEach
	void createBoard() {
		boardId = boards.save(new Board("Integration test board")).getId();
		todo = columnService.createColumn(boardId, "To Do").getId();
		done = columnService.createColumn(boardId, "Done").getId();
		bug = typeService.createType(boardId, "Bug", TypeColor.RED).getId();
	}

	@AfterEach
	void deleteBoard() {
		// Tickets block deleting their columns and types (ON DELETE RESTRICT), so they go first.
		// The board then takes its columns and types with it (ON DELETE CASCADE).
		jdbc.update(
				"DELETE FROM ticket WHERE column_id IN (SELECT id FROM board_column WHERE board_id = ?)",
				boardId);
		boards.deleteById(boardId);
	}

	@Test
	void moveBetweenColumnsCommitsBothColumnsWithoutGaps() {
		long a = service.createTicket(todo, "A", "", "", bug).getId();
		long b = service.createTicket(todo, "B", "", "", bug).getId();
		service.createTicket(todo, "C", "", "", bug);
		service.createTicket(done, "X", "", "", bug);

		service.moveTicket(b, done, 0);
		service.moveTicket(a, done, 2);

		assertThat(layout()).containsExactly("To Do:C:0", "Done:B:0", "Done:X:1", "Done:A:2");
	}

	@Test
	void moveInsideAColumnCommitsSwappedPositions() {
		long a = service.createTicket(todo, "A", "", "", bug).getId();
		service.createTicket(todo, "B", "", "", bug);

		service.moveTicket(a, todo, 1);

		assertThat(layout()).containsExactly("To Do:B:0", "To Do:A:1");
	}

	@Test
	void deleteCommitsPositionsWithoutGap() {
		service.createTicket(todo, "A", "", "", bug);
		long b = service.createTicket(todo, "B", "", "", bug).getId();
		service.createTicket(todo, "C", "", "", bug);

		service.deleteTicket(b);

		assertThat(layout()).containsExactly("To Do:A:0", "To Do:C:1");
	}

	@Test
	void ticketsCanBeTurnedIntoResponsesOutsideTheTransaction() {
		service.createTicket(todo, "A", "", "", bug);

		// Column and type are lazy; reading their ids after the transaction must not fail.
		Ticket ticket = service.getTickets(boardId).getFirst();

		assertThat(ticket.getColumn().getId()).isEqualTo(todo);
		assertThat(ticket.getType().getId()).isEqualTo(bug);
	}

	@Test
	void columnWithTicketsCannotBeDeleted() {
		service.createTicket(todo, "A", "", "", bug);

		assertThatThrownBy(() -> columnService.deleteColumn(todo))
				.isInstanceOf(ColumnNotEmptyException.class);
	}

	/** "column:title:position" for every ticket of the board, in the order the API returns. */
	private List<String> layout() {
		return jdbc.queryForList("""
				SELECT c.name || ':' || t.title || ':' || t.position
				FROM ticket t JOIN board_column c ON c.id = t.column_id
				WHERE c.board_id = ?
				ORDER BY c.position, t.position
				""", String.class, boardId);
	}
}
