package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.ConflictException;

public class DuplicateColumnNameException extends ConflictException {

	public DuplicateColumnNameException(String name) {
		super("A column named '" + name + "' already exists on this board");
	}
}
