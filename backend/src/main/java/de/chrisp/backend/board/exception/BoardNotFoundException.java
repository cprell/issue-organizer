package de.chrisp.backend.board.exception;

import de.chrisp.backend.shared.exception.NotFoundException;

public class BoardNotFoundException extends NotFoundException {

	public BoardNotFoundException(long boardId) {
		super("Board " + boardId + " not found");
	}
}
