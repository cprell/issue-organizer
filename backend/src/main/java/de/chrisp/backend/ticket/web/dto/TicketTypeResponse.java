package de.chrisp.backend.ticket.web.dto;

import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TypeColor;

/** A ticket type as the API returns it. */
public record TicketTypeResponse(long id, long boardId, String name, TypeColor color) {

	public static TicketTypeResponse from(TicketType type) {
		return new TicketTypeResponse(
				type.getId(), type.getBoard().getId(), type.getName(), type.getColor());
	}
}
