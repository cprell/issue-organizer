package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.InvalidInputException;

public class InvalidBoardNameException extends InvalidInputException {

	public InvalidBoardNameException(String message) {
		super(message);
	}
}
