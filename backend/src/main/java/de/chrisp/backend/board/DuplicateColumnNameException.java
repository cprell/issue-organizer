package de.chrisp.backend.board;

public class DuplicateColumnNameException extends RuntimeException {

	public DuplicateColumnNameException(String name) {
		super("A column named '" + name + "' already exists on this board");
	}
}
