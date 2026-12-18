package de.chrisp.backend.board.service;

import static org.assertj.core.api.Assertions.assertThat;

import de.chrisp.backend.TestcontainersConfiguration;
import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Runs the service against a real Postgres, and each service call commits. Only then do the
 * foreign keys decide whether a board with tickets can be deleted.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class BoardServiceIntegrationTest {

	private static final String NAME = "Board service integration test";

	@Autowired
	private BoardService service;

	@Autowired
	private BoardRepository boards;

	@Autowired
	private JdbcTemplate jdbc;

	@AfterEach
	void deleteLeftovers() {
		// Only needed if a test fails before it deletes its board itself.
		jdbc.update(
				"DELETE FROM ticket WHERE column_id IN (SELECT c.id FROM board_column c "
						+ "JOIN board b ON b.id = c.board_id WHERE b.name = ?)",
				NAME);
		jdbc.update("DELETE FROM board WHERE name = ?", NAME);
	}

	@Test
	void createCommitsTheBoardWithDefaultColumnsAndTypes() {
		long boardId = service.createBoard(NAME).getId();

		assertThat(jdbc.queryForList(
				"SELECT name FROM board_column WHERE board_id = ? ORDER BY position",
				String.class, boardId))
				.containsExactly("Offen", "In Arbeit", "Erledigt");
		assertThat(jdbc.queryForList(
				"SELECT name || ':' || color FROM ticket_type WHERE board_id = ? ORDER BY name",
				String.class, boardId))
				.containsExactly("Bug:RED", "Feature:GREEN", "Task:BLUE");
	}

	@Test
	void deleteRemovesTicketsColumnsTypesAndImages() {
		long boardId = service.createBoard(NAME).getId();
		long ticketId = jdbc.queryForObject("""
				INSERT INTO ticket (column_id, type_id, title, summary, content, position)
				SELECT c.id, t.id, 'A ticket', '', '', 0
				FROM board_column c JOIN ticket_type t ON t.board_id = c.board_id
				WHERE c.board_id = ? AND c.position = 0 AND t.name = 'Bug'
				RETURNING id
				""", Long.class, boardId);
		jdbc.update(
				"INSERT INTO image (board_id, content_type, data) VALUES (?, 'image/png', ?)",
				boardId, new byte[] {1, 2, 3});

		service.deleteBoard(boardId);

		assertThat(boards.findById(boardId)).isEmpty();
		assertThat(count("SELECT count(*) FROM board_column WHERE board_id = ?", boardId)).isZero();
		assertThat(count("SELECT count(*) FROM ticket_type WHERE board_id = ?", boardId)).isZero();
		assertThat(count("SELECT count(*) FROM image WHERE board_id = ?", boardId)).isZero();
		assertThat(count("SELECT count(*) FROM ticket WHERE id = ?", ticketId)).isZero();
	}

	@Test
	void renameMayChangeOnlyTheCase() {
		long boardId = service.createBoard(NAME.toLowerCase()).getId();

		service.renameBoard(boardId, NAME);

		assertThat(service.getBoard(boardId).getName()).isEqualTo(NAME);
	}

	private long count(String sql, Object... args) {
		return jdbc.queryForObject(sql, Long.class, args);
	}
}
