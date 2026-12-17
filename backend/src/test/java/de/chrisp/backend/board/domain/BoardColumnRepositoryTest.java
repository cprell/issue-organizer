package de.chrisp.backend.board.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.chrisp.backend.TestcontainersConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Runs against a real Postgres from Testcontainers. Each test runs in a transaction that is
 * rolled back afterwards, so tests do not see each other's data.
 */
@DataJpaTest
// Without this, @DataJpaTest would swap in an in-memory database such as H2.
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class BoardColumnRepositoryTest {

	@Autowired
	private BoardRepository boards;

	@Autowired
	private BoardColumnRepository columns;

	private Board board;

	@BeforeEach
	void createBoard() {
		board = boards.save(new Board("Test board"));
	}

	@Test
	void findsColumnsOfOneBoardOrderedByPosition() {
		Board otherBoard = boards.save(new Board("Other board"));
		columns.save(new BoardColumn(board, "Done", 2));
		columns.save(new BoardColumn(board, "To Do", 0));
		columns.save(new BoardColumn(otherBoard, "Backlog", 0));
		columns.save(new BoardColumn(board, "In Progress", 1));

		var result = columns.findByBoardIdOrderByPositionAsc(board.getId());

		assertThat(result)
				.extracting(BoardColumn::getName)
				.containsExactly("To Do", "In Progress", "Done");
	}

	@Test
	void countsColumnsOfOneBoard() {
		Board otherBoard = boards.save(new Board("Other board"));
		columns.save(new BoardColumn(board, "To Do", 0));
		columns.save(new BoardColumn(board, "Done", 1));
		columns.save(new BoardColumn(otherBoard, "Backlog", 0));

		assertThat(columns.countByBoardId(board.getId())).isEqualTo(2);
	}

	@Test
	void setsIdAndTimestampsWhenSaving() {
		BoardColumn column = columns.saveAndFlush(new BoardColumn(board, "To Do", 0));

		assertThat(column.getId()).isNotNull();
		assertThat(column.getCreatedAt()).isNotNull();
		assertThat(column.getUpdatedAt()).isNotNull();
	}

	@Test
	void rejectsSameNameInOneBoardIgnoringCase() {
		columns.saveAndFlush(new BoardColumn(board, "Done", 0));

		// saveAndFlush sends the INSERT now; plain save() might only do so at commit.
		assertThatThrownBy(() -> columns.saveAndFlush(new BoardColumn(board, "done", 1)))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("uq_board_column_name");
	}

	@Test
	void allowsSameNameOnDifferentBoards() {
		Board otherBoard = boards.save(new Board("Other board"));
		columns.saveAndFlush(new BoardColumn(board, "Done", 0));

		BoardColumn sameName = columns.saveAndFlush(new BoardColumn(otherBoard, "Done", 0));

		assertThat(sameName.getId()).isNotNull();
	}
}
