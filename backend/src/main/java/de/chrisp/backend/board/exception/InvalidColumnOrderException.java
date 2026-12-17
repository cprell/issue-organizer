package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.InvalidInputException;

public class InvalidColumnOrderException extends InvalidInputException {

	public InvalidColumnOrderException(String message) {
		super(message);
	}
}
