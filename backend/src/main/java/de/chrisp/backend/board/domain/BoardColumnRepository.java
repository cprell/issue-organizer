package de.chrisp.backend.board.domain;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardColumnRepository extends JpaRepository<BoardColumn, Long> {

	/** The columns of one board, from left to right. */
	List<BoardColumn> findByBoardIdOrderByPositionAsc(Long boardId);

	long countByBoardId(Long boardId);

	boolean existsByBoardIdAndNameIgnoreCase(Long boardId, String name);

	/** Like {@link #existsByBoardIdAndNameIgnoreCase}, but ignores the column being renamed. */
	boolean existsByBoardIdAndNameIgnoreCaseAndIdNot(Long boardId, String name, Long columnId);
}
