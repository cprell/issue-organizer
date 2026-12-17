package de.chrisp.backend.ticket.exception;

import de.chrisp.backend.shared.exception.NotFoundException;

public class TicketTypeNotFoundException extends NotFoundException {

	public TicketTypeNotFoundException(long typeId) {
		super("Ticket type " + typeId + " not found");
	}
}
