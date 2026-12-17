package de.chrisp.backend.board.service;

import static org.assertj.core.api.Assertions.assertThat;

import de.chrisp.backend.TestcontainersConfiguration;
import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardRepository;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/**
 * Runs the service against a real Postgres, and unlike {@code @DataJpaTest} each service call
 * commits. Only then does Postgres check the deferred unique constraint on positions, which a
 * reorder or delete violates in between.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class BoardColumnServiceIntegrationTest {

	@Autowired
	private BoardColumnService service;

	@Autowired
	private BoardRepository boards;

	private long boardId;

	@BeforeEach
	void createBoard() {
		boardId = boards.save(new Board("Integration test board")).getId();
	}

	@AfterEach
	void deleteBoard() {
		// The database deletes the board's columns too (ON DELETE CASCADE).
		boards.deleteById(boardId);
	}

	@Test
	void reorderCommitsSwappedPositions() {
		long todo = service.createColumn(boardId, "To Do").getId();
		long doing = service.createColumn(boardId, "Doing").getId();
		long done = service.createColumn(boardId, "Done").getId();

		service.reorderColumns(boardId, List.of(done, doing, todo));

		assertThat(namesInOrder()).containsExactly("Done", "Doing", "To Do");
		assertThat(positionsInOrder()).containsExactly(0, 1, 2);
	}

	@Test
	void deleteCommitsPositionsWithoutGap() {
		service.createColumn(boardId, "To Do");
		long doing = service.createColumn(boardId, "Doing").getId();
		service.createColumn(boardId, "Done");

		service.deleteColumn(doing);

		assertThat(namesInOrder()).containsExactly("To Do", "Done");
		assertThat(positionsInOrder()).containsExactly(0, 1);
	}

	@Test
	void renameMayChangeOnlyTheCase() {
		long done = service.createColumn(boardId, "done").getId();

		service.renameColumn(done, "Done");

		assertThat(namesInOrder()).containsExactly("Done");
	}

	private List<String> namesInOrder() {
		return service.getColumns(boardId).stream().map(BoardColumn::getName).toList();
	}

	private List<Integer> positionsInOrder() {
		return service.getColumns(boardId).stream().map(BoardColumn::getPosition).toList();
	}
}
