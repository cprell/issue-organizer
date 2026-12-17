package de.chrisp.backend.board;

/** A column as the API returns it. */
public record ColumnResponse(long id, long boardId, String name, int position) {

	static ColumnResponse from(BoardColumn column) {
		return new ColumnResponse(
				column.getId(), column.getBoard().getId(), column.getName(), column.getPosition());
	}
}
