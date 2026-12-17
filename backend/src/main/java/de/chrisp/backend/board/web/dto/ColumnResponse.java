package de.chrisp.backend.board.web.dto;

import de.chrisp.backend.board.domain.BoardColumn;

/** A column as the API returns it. */
public record ColumnResponse(long id, long boardId, String name, int position) {

	public static ColumnResponse from(BoardColumn column) {
		return new ColumnResponse(
				column.getId(), column.getBoard().getId(), column.getName(), column.getPosition());
	}
}
