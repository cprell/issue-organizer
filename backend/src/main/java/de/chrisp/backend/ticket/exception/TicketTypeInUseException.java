package de.chrisp.backend.ticket.exception;

import de.chrisp.backend.shared.exception.ConflictException;

public class TicketTypeInUseException extends ConflictException {

	public TicketTypeInUseException(String name) {
		super("Ticket type '" + name + "' is still used by tickets");
	}
}
