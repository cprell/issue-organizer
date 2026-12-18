package de.chrisp.backend.board.web.dto;

import de.chrisp.backend.board.domain.Board;

/** A board as the API returns it. The UI calls it a project. */
public record BoardResponse(long id, String name) {

	public static BoardResponse from(Board board) {
		return new BoardResponse(board.getId(), board.getName());
	}
}
