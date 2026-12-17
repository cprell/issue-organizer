package de.chrisp.backend.board;

public class InvalidColumnNameException extends RuntimeException {

	public InvalidColumnNameException(String message) {
		super(message);
	}
}
