package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.NotFoundException;

public class ColumnNotFoundException extends NotFoundException {

	public ColumnNotFoundException(long columnId) {
		super("Column " + columnId + " not found");
	}
}
