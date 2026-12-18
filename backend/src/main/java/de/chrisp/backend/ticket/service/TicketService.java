package de.chrisp.backend.ticket.service;

import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.domain.BoardColumnRepository;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.ticket.domain.Ticket;
import de.chrisp.backend.ticket.domain.TicketRepository;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TicketTypeRepository;
import de.chrisp.backend.ticket.exception.InvalidTicketException;
import de.chrisp.backend.ticket.exception.TicketNotFoundException;
import de.chrisp.backend.ticket.exception.TicketTypeNotFoundException;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates, edits, deletes and moves the tickets of a board.
 *
 * <p>Positions inside a column are always 0, 1, 2, ... without gaps, as for columns. A move
 * renumbers the column the ticket leaves and the one it enters; the database checks the unique
 * positions only at commit.
 */
@Service
@Transactional
public class TicketService {

	public static final int MAX_TITLE_LENGTH = 200;
	public static final int MAX_SUMMARY_LENGTH = 140;
	public static final int MAX_CONTENT_LENGTH = 10_000;

	private final BoardRepository boards;
	private final BoardColumnRepository columns;
	private final TicketTypeRepository types;
	private final TicketRepository tickets;

	public TicketService(
			BoardRepository boards,
			BoardColumnRepository columns,
			TicketTypeRepository types,
			TicketRepository tickets) {
		this.boards = boards;
		this.columns = columns;
		this.types = types;
		this.tickets = tickets;
	}

	/** All tickets of a board, column by column; the client groups them by {@code columnId}. */
	@Transactional(readOnly = true)
	public List<Ticket> getTickets(long boardId) {
		if (!boards.existsById(boardId)) {
			throw new BoardNotFoundException(boardId);
		}
		return tickets.findByColumnBoardIdOrderByColumnPositionAscPositionAsc(boardId);
	}

	@Transactional(readOnly = true)
	public Ticket getTicket(long ticketId) {
		return requireTicket(ticketId);
	}

	/** Adds a ticket at the bottom of a column. The type must belong to the column's board. */
	public Ticket createTicket(
			long columnId, String title, String summary, String content, long typeId) {
		BoardColumn column = requireColumn(columnId);
		TicketType type = requireTypeOfBoard(typeId, column);
		int position = (int) tickets.countByColumnId(columnId);
		return tickets.save(new Ticket(
				column, type, cleanTitle(title), cleanSummary(summary), cleanContent(content),
				position));
	}

	/** Changes title, summary, content and type. The type must belong to the ticket's board. */
	public Ticket updateTicket(
			long ticketId, String title, String summary, String content, long typeId) {
		Ticket ticket = requireTicket(ticketId);
		TicketType type = requireTypeOfBoard(typeId, ticket.getColumn());
		ticket.edit(cleanTitle(title), cleanSummary(summary), cleanContent(content), type);
		return ticket;
	}

	/** Deletes a ticket and closes the gap it leaves in its column. */
	public void deleteTicket(long ticketId) {
		Ticket ticket = requireTicket(ticketId);
		BoardColumn column = ticket.getColumn();
		List<Ticket> remaining = ticketsOf(column);
		remaining.remove(ticket);
		tickets.delete(ticket);
		place(remaining, column);
	}

	/**
	 * Moves a ticket to a place in a column of the same board, possibly the column it is in.
	 *
	 * @param position the place in the target column, counted without the ticket itself: from
	 *     0 (top) to the number of other tickets there (bottom)
	 */
	public Ticket moveTicket(long ticketId, long columnId, int position) {
		Ticket ticket = requireTicket(ticketId);
		BoardColumn source = ticket.getColumn();
		BoardColumn target = requireColumn(columnId);
		if (!Objects.equals(source.getBoard().getId(), target.getBoard().getId())) {
			throw new InvalidTicketException("A ticket can only move to a column of its own board");
		}

		List<Ticket> sourceTickets = ticketsOf(source);
		sourceTickets.remove(ticket);
		boolean sameColumn = Objects.equals(source.getId(), target.getId());
		List<Ticket> targetTickets = sameColumn ? sourceTickets : ticketsOf(target);

		if (position < 0 || position > targetTickets.size()) {
			throw new InvalidTicketException(
					"Position must be between 0 and " + targetTickets.size());
		}
		targetTickets.add(position, ticket);

		if (!sameColumn) {
			place(sourceTickets, source);
		}
		place(targetTickets, target);
		return ticket;
	}

	private List<Ticket> ticketsOf(BoardColumn column) {
		return new ArrayList<>(tickets.findByColumnIdOrderByPositionAsc(column.getId()));
	}

	/** Puts the tickets into the column at positions 0, 1, 2, ... in list order. */
	private static void place(List<Ticket> ordered, BoardColumn column) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).moveTo(column, i);
		}
	}

	private Ticket requireTicket(long ticketId) {
		return tickets.findById(ticketId).orElseThrow(() -> new TicketNotFoundException(ticketId));
	}

	private BoardColumn requireColumn(long columnId) {
		return columns.findById(columnId).orElseThrow(() -> new ColumnNotFoundException(columnId));
	}

	/** A type of another board counts as invalid input (400), not as missing (404). */
	private TicketType requireTypeOfBoard(long typeId, BoardColumn column) {
		TicketType type =
				types.findById(typeId).orElseThrow(() -> new TicketTypeNotFoundException(typeId));
		if (!Objects.equals(type.getBoard().getId(), column.getBoard().getId())) {
			throw new InvalidTicketException("The ticket type belongs to another board");
		}
		return type;
	}

	private static String cleanTitle(String title) {
		String trimmed = title == null ? "" : title.strip();
		if (trimmed.isEmpty()) {
			throw new InvalidTicketException("Ticket title must not be blank");
		}
		if (trimmed.length() > MAX_TITLE_LENGTH) {
			throw new InvalidTicketException(
					"Ticket title must be at most " + MAX_TITLE_LENGTH + " characters");
		}
		return trimmed;
	}

	/** The summary is optional; a missing one is stored as an empty text. */
	private static String cleanSummary(String summary) {
		String trimmed = summary == null ? "" : summary.strip();
		if (trimmed.length() > MAX_SUMMARY_LENGTH) {
			throw new InvalidTicketException(
					"Ticket summary must be at most " + MAX_SUMMARY_LENGTH + " characters");
		}
		return trimmed;
	}

	/** Content is optional; missing content is stored as an empty text. */
	private static String cleanContent(String content) {
		String trimmed = content == null ? "" : content.strip();
		if (trimmed.length() > MAX_CONTENT_LENGTH) {
			throw new InvalidTicketException(
					"Ticket content must be at most " + MAX_CONTENT_LENGTH + " characters");
		}
		return trimmed;
	}
}
