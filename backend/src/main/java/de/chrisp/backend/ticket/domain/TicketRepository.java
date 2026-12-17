package de.chrisp.backend.ticket.domain;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

	/** All tickets of a board: column by column from left to right, each from top to bottom. */
	List<Ticket> findByColumnBoardIdOrderByColumnPositionAscPositionAsc(Long boardId);

	/** The tickets of one column, from top to bottom. */
	List<Ticket> findByColumnIdOrderByPositionAsc(Long columnId);

	long countByColumnId(Long columnId);

	boolean existsByColumnId(Long columnId);

	boolean existsByTypeId(Long typeId);
}
