package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.ConflictException;

public class DuplicateBoardNameException extends ConflictException {

	public DuplicateBoardNameException(String name) {
		super("A board named '" + name + "' already exists");
	}
}
