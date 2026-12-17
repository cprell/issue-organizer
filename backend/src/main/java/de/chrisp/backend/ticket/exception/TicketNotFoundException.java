package de.chrisp.backend.ticket.exception;

import de.chrisp.backend.shared.exception.NotFoundException;

public class TicketNotFoundException extends NotFoundException {

	public TicketNotFoundException(long ticketId) {
		super("Ticket " + ticketId + " not found");
	}
}
