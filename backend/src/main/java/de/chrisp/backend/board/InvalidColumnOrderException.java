package de.chrisp.backend.board;

public class InvalidColumnOrderException extends RuntimeException {

	public InvalidColumnOrderException(String message) {
		super(message);
	}
}
