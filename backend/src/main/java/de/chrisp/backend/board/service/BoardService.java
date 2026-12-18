package de.chrisp.backend.board.service;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardColumnRepository;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.DuplicateBoardNameException;
import de.chrisp.backend.board.exception.InvalidBoardNameException;
import de.chrisp.backend.ticket.domain.TicketRepository;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TicketTypeRepository;
import de.chrisp.backend.ticket.domain.TypeColor;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lists, creates, renames and deletes boards. The UI calls a board a project.
 *
 * <p>A new board starts with default columns and ticket types, so a first ticket can be created
 * at once. Deleting a board deletes everything on it.
 */
@Service
@Transactional
public class BoardService {

	public static final int MAX_NAME_LENGTH = 100;

	/** The columns of a new board, from left to right. UI text, hence German. */
	static final List<String> DEFAULT_COLUMNS = List.of("Offen", "In Arbeit", "Erledigt");

	/** The ticket types of a new board, the same as the first board got from migration V2. */
	static final Map<String, TypeColor> DEFAULT_TYPES =
			Map.of("Bug", TypeColor.RED, "Feature", TypeColor.GREEN, "Task", TypeColor.BLUE);

	private final BoardRepository boards;
	private final BoardColumnRepository columns;
	// Other features' domain packages: types for the defaults, tickets to delete a board.
	private final TicketTypeRepository types;
	private final TicketRepository tickets;

	public BoardService(
			BoardRepository boards,
			BoardColumnRepository columns,
			TicketTypeRepository types,
			TicketRepository tickets) {
		this.boards = boards;
		this.columns = columns;
		this.types = types;
		this.tickets = tickets;
	}

	@Transactional(readOnly = true)
	public List<Board> getBoards() {
		return boards.findAllByOrderByNameAsc();
	}

	@Transactional(readOnly = true)
	public Board getBoard(long boardId) {
		return requireBoard(boardId);
	}

	/** Creates a board with the default columns and ticket types. */
	public Board createBoard(String name) {
		String cleanName = cleanName(name);
		if (boards.existsByNameIgnoreCase(cleanName)) {
			throw new DuplicateBoardNameException(cleanName);
		}
		Board board = boards.save(new Board(cleanName));
		columns.saveAll(IntStream.range(0, DEFAULT_COLUMNS.size())
				.mapToObj(i -> new BoardColumn(board, DEFAULT_COLUMNS.get(i), i))
				.toList());
		types.saveAll(DEFAULT_TYPES.entrySet().stream()
				.map(type -> new TicketType(board, type.getKey(), type.getValue()))
				.toList());
		return board;
	}

	public Board renameBoard(long boardId, String name) {
		Board board = requireBoard(boardId);
		String cleanName = cleanName(name);
		// Excluding the board itself allows a change of case only, e.g. "game" -> "Game".
		if (boards.existsByNameIgnoreCaseAndIdNot(cleanName, boardId)) {
			throw new DuplicateBoardNameException(cleanName);
		}
		board.rename(cleanName);
		return board;
	}

	/**
	 * Deletes a board with everything on it. The tickets go first, since they block deleting
	 * their columns and types; the database then deletes the columns, types and images with the
	 * board (ON DELETE CASCADE).
	 */
	public void deleteBoard(long boardId) {
		Board board = requireBoard(boardId);
		tickets.deleteByColumnBoardId(boardId);
		boards.delete(board);
	}

	private Board requireBoard(long boardId) {
		return boards.findById(boardId).orElseThrow(() -> new BoardNotFoundException(boardId));
	}

	private static String cleanName(String name) {
		String trimmed = name == null ? "" : name.strip();
		if (trimmed.isEmpty()) {
			throw new InvalidBoardNameException("Board name must not be blank");
		}
		if (trimmed.length() > MAX_NAME_LENGTH) {
			throw new InvalidBoardNameException(
					"Board name must be at most " + MAX_NAME_LENGTH + " characters");
		}
		return trimmed;
	}
}
