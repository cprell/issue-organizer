package de.chrisp.backend.ticket.exception;

import de.chrisp.backend.shared.exception.InvalidInputException;

public class InvalidTicketException extends InvalidInputException {

	public InvalidTicketException(String message) {
		super(message);
	}
}
