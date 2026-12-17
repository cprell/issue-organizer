package de.chrisp.backend.board;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BoardColumnRepository extends JpaRepository<BoardColumn, Long> {

	/** The columns of one board, from left to right. */
	List<BoardColumn> findByBoardIdOrderByPositionAsc(Long boardId);

	long countByBoardId(Long boardId);
}
