package de.chrisp.backend.board.exception;

public class ColumnNotFoundException extends RuntimeException {

	public ColumnNotFoundException(long columnId) {
		super("Column " + columnId + " not found");
	}
}
