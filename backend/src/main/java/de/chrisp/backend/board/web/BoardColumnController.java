package de.chrisp.backend.board.web;

import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.service.BoardColumnService;
import de.chrisp.backend.board.web.dto.ColumnResponse;
import de.chrisp.backend.board.web.dto.CreateColumnRequest;
import de.chrisp.backend.board.web.dto.RenameColumnRequest;
import de.chrisp.backend.board.web.dto.ReorderColumnsRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** REST API for the columns of a board. Errors are turned into responses by ApiExceptionHandler. */
@RestController
@RequestMapping("/api")
public class BoardColumnController {

	private final BoardColumnService service;

	public BoardColumnController(BoardColumnService service) {
		this.service = service;
	}

	@GetMapping("/boards/{boardId}/columns")
	public List<ColumnResponse> getColumns(@PathVariable long boardId) {
		return toResponses(service.getColumns(boardId));
	}

	@PostMapping("/boards/{boardId}/columns")
	public ResponseEntity<ColumnResponse> createColumn(
			@PathVariable long boardId, @Valid @RequestBody CreateColumnRequest request) {
		BoardColumn column = service.createColumn(boardId, request.name());
		return ResponseEntity
				.created(URI.create("/api/columns/" + column.getId()))
				.body(ColumnResponse.from(column));
	}

	@PutMapping("/boards/{boardId}/columns/order")
	public List<ColumnResponse> reorderColumns(
			@PathVariable long boardId, @Valid @RequestBody ReorderColumnsRequest request) {
		return toResponses(service.reorderColumns(boardId, request.columnIds()));
	}

	@GetMapping("/columns/{columnId}")
	public ColumnResponse getColumn(@PathVariable long columnId) {
		return ColumnResponse.from(service.getColumn(columnId));
	}

	@PatchMapping("/columns/{columnId}")
	public ColumnResponse renameColumn(
			@PathVariable long columnId, @Valid @RequestBody RenameColumnRequest request) {
		return ColumnResponse.from(service.renameColumn(columnId, request.name()));
	}

	@DeleteMapping("/columns/{columnId}")
	public ResponseEntity<Void> deleteColumn(@PathVariable long columnId) {
		service.deleteColumn(columnId);
		return ResponseEntity.noContent().build();
	}

	private static List<ColumnResponse> toResponses(List<BoardColumn> columns) {
		return columns.stream().map(ColumnResponse::from).toList();
	}
}
