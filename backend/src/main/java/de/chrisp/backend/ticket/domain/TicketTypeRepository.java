package de.chrisp.backend.ticket.domain;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketTypeRepository extends JpaRepository<TicketType, Long> {

	/** The types of one board, sorted by name for the legend and the dropdown. */
	List<TicketType> findByBoardIdOrderByNameAsc(Long boardId);

	boolean existsByBoardIdAndNameIgnoreCase(Long boardId, String name);

	/** Like {@link #existsByBoardIdAndNameIgnoreCase}, but ignores the type being changed. */
	boolean existsByBoardIdAndNameIgnoreCaseAndIdNot(Long boardId, String name, Long typeId);
}
