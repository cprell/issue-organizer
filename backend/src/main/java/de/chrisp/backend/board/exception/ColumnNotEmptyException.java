package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.ConflictException;

public class ColumnNotEmptyException extends ConflictException {

	public ColumnNotEmptyException(String name) {
		super("Column '" + name + "' still has tickets");
	}
}
