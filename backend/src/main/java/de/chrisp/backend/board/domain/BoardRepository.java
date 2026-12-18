package de.chrisp.backend.board.domain;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardRepository extends JpaRepository<Board, Long> {

	/** All boards, sorted by name for the project overview. */
	List<Board> findAllByOrderByNameAsc();

	boolean existsByNameIgnoreCase(String name);

	/** Like {@link #existsByNameIgnoreCase}, but ignores the board being renamed. */
	boolean existsByNameIgnoreCaseAndIdNot(String name, Long boardId);
}
