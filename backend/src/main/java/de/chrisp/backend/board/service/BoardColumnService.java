package de.chrisp.backend.board.service;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardColumnRepository;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.ColumnNotEmptyException;
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.board.exception.DuplicateColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnOrderException;
import de.chrisp.backend.ticket.domain.TicketRepository;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates, renames, deletes and reorders the columns of a board.
 *
 * <p>Positions are always 0, 1, 2, ... without gaps. Every method that changes positions
 * renumbers all columns of the board. The database checks that positions are unique only at
 * commit, so the steps in between may briefly hold duplicates.
 */
@Service
@Transactional
public class BoardColumnService {

	public static final int MAX_NAME_LENGTH = 100;

	private final BoardRepository boards;
	private final BoardColumnRepository columns;
	// Only to refuse deleting a column with tickets. The ticket package depends on board.domain,
	// this on ticket.domain; the domain packages themselves stay free of each other's services.
	private final TicketRepository tickets;

	public BoardColumnService(
			BoardRepository boards, BoardColumnRepository columns, TicketRepository tickets) {
		this.boards = boards;
		this.columns = columns;
		this.tickets = tickets;
	}

	@Transactional(readOnly = true)
	public List<BoardColumn> getColumns(long boardId) {
		requireBoard(boardId);
		return columns.findByBoardIdOrderByPositionAsc(boardId);
	}

	@Transactional(readOnly = true)
	public BoardColumn getColumn(long columnId) {
		return requireColumn(columnId);
	}

	/** Adds a column at the right end of the board. */
	public BoardColumn createColumn(long boardId, String name) {
		Board board = requireBoard(boardId);
		String cleanName = cleanName(name);
		if (columns.existsByBoardIdAndNameIgnoreCase(boardId, cleanName)) {
			throw new DuplicateColumnNameException(cleanName);
		}
		int position = (int) columns.countByBoardId(boardId);
		return columns.save(new BoardColumn(board, cleanName, position));
	}

	public BoardColumn renameColumn(long columnId, String name) {
		BoardColumn column = requireColumn(columnId);
		String cleanName = cleanName(name);
		Long boardId = column.getBoard().getId();
		// Excluding the column itself allows a change of case only, e.g. "done" -> "Done".
		if (columns.existsByBoardIdAndNameIgnoreCaseAndIdNot(boardId, cleanName, columnId)) {
			throw new DuplicateColumnNameException(cleanName);
		}
		column.rename(cleanName);
		return column;
	}

	/** Deletes an empty column and closes the gap it leaves. Its tickets must be moved first. */
	public void deleteColumn(long columnId) {
		BoardColumn column = requireColumn(columnId);
		if (tickets.existsByColumnId(columnId)) {
			throw new ColumnNotEmptyException(column.getName());
		}
		List<BoardColumn> remaining =
				new ArrayList<>(columns.findByBoardIdOrderByPositionAsc(column.getBoard().getId()));
		remaining.remove(column);
		columns.delete(column);
		renumber(remaining);
	}

	/**
	 * Puts the columns of a board in the given order.
	 *
	 * @param columnIds every column id of the board exactly once, from left to right
	 * @return the columns in their new order
	 */
	public List<BoardColumn> reorderColumns(long boardId, List<Long> columnIds) {
		requireBoard(boardId);
		Map<Long, BoardColumn> byId = columns.findByBoardIdOrderByPositionAsc(boardId).stream()
				.collect(Collectors.toMap(BoardColumn::getId, Function.identity()));

		if (columnIds.size() != byId.size()
				|| !new HashSet<>(columnIds).equals(byId.keySet())) {
			throw new InvalidColumnOrderException(
					"The order must list every column of board " + boardId + " exactly once");
		}

		List<BoardColumn> ordered = columnIds.stream().map(byId::get).toList();
		renumber(ordered);
		return ordered;
	}

	private void renumber(List<BoardColumn> ordered) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).moveTo(i);
		}
	}

	private Board requireBoard(long boardId) {
		return boards.findById(boardId).orElseThrow(() -> new BoardNotFoundException(boardId));
	}

	private BoardColumn requireColumn(long columnId) {
		return columns.findById(columnId).orElseThrow(() -> new ColumnNotFoundException(columnId));
	}

	private static String cleanName(String name) {
		String trimmed = name == null ? "" : name.strip();
		if (trimmed.isEmpty()) {
			throw new InvalidColumnNameException("Column name must not be blank");
		}
		if (trimmed.length() > MAX_NAME_LENGTH) {
			throw new InvalidColumnNameException(
					"Column name must be at most " + MAX_NAME_LENGTH + " characters");
		}
		return trimmed;
	}
}
