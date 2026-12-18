package de.chrisp.backend.board.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.chrisp.backend.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Runs against a real Postgres from Testcontainers; each test is rolled back. The board "Board"
 * from the first migration is always there, so names here avoid it.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class BoardRepositoryTest {

	@Autowired
	private BoardRepository boards;

	@Test
	void findsAllBoardsOrderedByName() {
		boards.save(new Board("Zeta"));
		boards.save(new Board("Alpha"));

		var names = boards.findAllByOrderByNameAsc().stream().map(Board::getName).toList();

		// The migration's board "Board" sorts between the two.
		assertThat(names).containsSubsequence("Alpha", "Board", "Zeta");
	}

	@Test
	void findsExistingNameIgnoringCase() {
		boards.save(new Board("Game Jam"));

		assertThat(boards.existsByNameIgnoreCase("game jam")).isTrue();
		assertThat(boards.existsByNameIgnoreCase("Other")).isFalse();
	}

	@Test
	void ignoresTheBoardItselfWhenCheckingANameForRename() {
		Board board = boards.save(new Board("Game Jam"));
		Board other = boards.save(new Board("Prototype"));

		assertThat(boards.existsByNameIgnoreCaseAndIdNot("GAME JAM", board.getId())).isFalse();
		assertThat(boards.existsByNameIgnoreCaseAndIdNot("GAME JAM", other.getId())).isTrue();
	}

	@Test
	void savesARename() {
		Board board = boards.saveAndFlush(new Board("Game Jam"));

		board.rename("Game Jam 2027");
		boards.flush();

		assertThat(boards.findById(board.getId())).get()
				.extracting(Board::getName)
				.isEqualTo("Game Jam 2027");
	}

	@Test
	void rejectsSameNameIgnoringCase() {
		boards.saveAndFlush(new Board("Game Jam"));

		assertThatThrownBy(() -> boards.saveAndFlush(new Board("GAME JAM")))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("uq_board_name");
	}
}
