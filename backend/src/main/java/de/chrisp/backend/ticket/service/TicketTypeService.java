package de.chrisp.backend.ticket.service;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.ticket.domain.TicketRepository;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TicketTypeRepository;
import de.chrisp.backend.ticket.domain.TypeColor;
import de.chrisp.backend.ticket.exception.DuplicateTicketTypeNameException;
import de.chrisp.backend.ticket.exception.InvalidTicketTypeException;
import de.chrisp.backend.ticket.exception.TicketTypeInUseException;
import de.chrisp.backend.ticket.exception.TicketTypeNotFoundException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Lists, creates, changes and deletes the ticket types of a board. */
@Service
@Transactional
public class TicketTypeService {

	public static final int MAX_NAME_LENGTH = 50;

	private final BoardRepository boards;
	private final TicketTypeRepository types;
	private final TicketRepository tickets;

	public TicketTypeService(
			BoardRepository boards, TicketTypeRepository types, TicketRepository tickets) {
		this.boards = boards;
		this.types = types;
		this.tickets = tickets;
	}

	@Transactional(readOnly = true)
	public List<TicketType> getTypes(long boardId) {
		requireBoard(boardId);
		return types.findByBoardIdOrderByNameAsc(boardId);
	}

	@Transactional(readOnly = true)
	public TicketType getType(long typeId) {
		return requireType(typeId);
	}

	public TicketType createType(long boardId, String name, TypeColor color) {
		Board board = requireBoard(boardId);
		String cleanName = cleanName(name);
		requireColor(color);
		if (types.existsByBoardIdAndNameIgnoreCase(boardId, cleanName)) {
			throw new DuplicateTicketTypeNameException(cleanName);
		}
		return types.save(new TicketType(board, cleanName, color));
	}

	/** Renames and recolors a type. Its tickets follow, since they only point to it. */
	public TicketType updateType(long typeId, String name, TypeColor color) {
		TicketType type = requireType(typeId);
		String cleanName = cleanName(name);
		requireColor(color);
		// Excluding the type itself allows a change of case only, e.g. "bug" -> "Bug".
		if (types.existsByBoardIdAndNameIgnoreCaseAndIdNot(
				type.getBoard().getId(), cleanName, typeId)) {
			throw new DuplicateTicketTypeNameException(cleanName);
		}
		type.change(cleanName, color);
		return type;
	}

	/** Deletes a type that no ticket uses. The user must give its tickets another type first. */
	public void deleteType(long typeId) {
		TicketType type = requireType(typeId);
		if (tickets.existsByTypeId(typeId)) {
			throw new TicketTypeInUseException(type.getName());
		}
		types.delete(type);
	}

	private Board requireBoard(long boardId) {
		return boards.findById(boardId).orElseThrow(() -> new BoardNotFoundException(boardId));
	}

	private TicketType requireType(long typeId) {
		return types.findById(typeId).orElseThrow(() -> new TicketTypeNotFoundException(typeId));
	}

	private static void requireColor(TypeColor color) {
		if (color == null) {
			throw new InvalidTicketTypeException("Ticket type color must be given");
		}
	}

	private static String cleanName(String name) {
		String trimmed = name == null ? "" : name.strip();
		if (trimmed.isEmpty()) {
			throw new InvalidTicketTypeException("Ticket type name must not be blank");
		}
		if (trimmed.length() > MAX_NAME_LENGTH) {
			throw new InvalidTicketTypeException(
					"Ticket type name must be at most " + MAX_NAME_LENGTH + " characters");
		}
		return trimmed;
	}
}
