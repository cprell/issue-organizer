package de.chrisp.backend.board.exception;

public class BoardNotFoundException extends RuntimeException {

	public BoardNotFoundException(long boardId) {
		super("Board " + boardId + " not found");
	}
}
