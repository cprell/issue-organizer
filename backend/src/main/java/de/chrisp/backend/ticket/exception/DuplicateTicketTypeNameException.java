package de.chrisp.backend.ticket.exception;

import de.chrisp.backend.shared.exception.ConflictException;

public class DuplicateTicketTypeNameException extends ConflictException {

	public DuplicateTicketTypeNameException(String name) {
		super("A ticket type named '" + name + "' already exists on this board");
	}
}
