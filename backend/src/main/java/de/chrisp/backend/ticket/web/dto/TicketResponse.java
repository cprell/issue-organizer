package de.chrisp.backend.ticket.web.dto;

import de.chrisp.backend.ticket.domain.Ticket;

/** A ticket as the API returns it. Column and type are given by id. */
public record TicketResponse(
		long id,
		long columnId,
		long typeId,
		String title,
		String summary,
		String content,
		int position) {

	public static TicketResponse from(Ticket ticket) {
		return new TicketResponse(
				ticket.getId(),
				ticket.getColumn().getId(),
				ticket.getType().getId(),
				ticket.getTitle(),
				ticket.getSummary(),
				ticket.getContent(),
				ticket.getPosition());
	}
}
