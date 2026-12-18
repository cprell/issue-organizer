package de.chrisp.backend.image.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.chrisp.backend.TestcontainersConfiguration;
import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import jakarta.persistence.EntityManager;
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
class ImageRepositoryTest {

	/** The first bytes of a PNG file; enough for the database, which does not look inside. */
	private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};

	@Autowired
	private BoardRepository boards;

	@Autowired
	private ImageRepository images;

	@Autowired
	private EntityManager entityManager;

	@Autowired
	private JdbcTemplate jdbc;

	private Board board;

	@BeforeEach
	void createBoard() {
		board = boards.save(new Board("Test board"));
	}

	@Test
	void storesTheBytesAndTheContentType() {
		Image image = images.saveAndFlush(new Image(board, "image/png", PNG));
		// Forget the saved object, so the assertions see what comes back from the database.
		entityManager.clear();

		Image loaded = images.findById(image.getId()).orElseThrow();

		assertThat(loaded.getData()).isEqualTo(PNG);
		assertThat(loaded.getContentType()).isEqualTo("image/png");
		assertThat(loaded.getCreatedAt()).isNotNull();
	}

	@Test
	void rejectsAContentTypeThatIsNoPlainPicture() {
		assertThatThrownBy(() -> images.saveAndFlush(new Image(board, "image/svg+xml", PNG)))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("ck_image_content_type");
	}

	@Test
	void rejectsAnEmptyFile() {
		assertThatThrownBy(() -> images.saveAndFlush(new Image(board, "image/png", new byte[0])))
				.isInstanceOf(DataIntegrityViolationException.class)
				.hasMessageContaining("ck_image_size");
	}

	@Test
	void deletesTheImagesWithTheirBoard() {
		Image image = images.saveAndFlush(new Image(board, "image/png", PNG));

		// Plain SQL: Hibernate does not know about ON DELETE CASCADE, the database does it.
		jdbc.update("DELETE FROM board WHERE id = ?", board.getId());

		assertThat(jdbc.queryForObject(
				"SELECT count(*) FROM image WHERE id = ?", Integer.class, image.getId()))
				.isZero();
	}
}
