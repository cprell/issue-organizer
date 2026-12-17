package de.chrisp.backend.board;

public class BoardNotFoundException extends RuntimeException {

	public BoardNotFoundException(long boardId) {
		super("Board " + boardId + " not found");
	}
}
