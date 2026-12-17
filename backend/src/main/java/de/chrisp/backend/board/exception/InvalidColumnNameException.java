package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.InvalidInputException;

public class InvalidColumnNameException extends InvalidInputException {

	public InvalidColumnNameException(String message) {
		super(message);
	}
}
