package de.chrisp.backend.ticket.exception;

import de.chrisp.backend.shared.exception.InvalidInputException;

public class InvalidTicketTypeException extends InvalidInputException {

	public InvalidTicketTypeException(String message) {
		super(message);
	}
}
