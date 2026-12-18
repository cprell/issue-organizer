package de.chrisp.backend.board.web;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.service.BoardService;
import de.chrisp.backend.board.web.dto.BoardResponse;
import de.chrisp.backend.board.web.dto.CreateBoardRequest;
import de.chrisp.backend.board.web.dto.RenameBoardRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** REST API for boards (projects in the UI). Errors are turned into responses by ApiExceptionHandler. */
@RestController
@RequestMapping("/api/boards")
public class BoardController {

	private final BoardService service;

	public BoardController(BoardService service) {
		this.service = service;
	}

	@GetMapping
	public List<BoardResponse> getBoards() {
		return service.getBoards().stream().map(BoardResponse::from).toList();
	}

	@PostMapping
	public ResponseEntity<BoardResponse> createBoard(@Valid @RequestBody CreateBoardRequest request) {
		Board board = service.createBoard(request.name());
		return ResponseEntity
				.created(URI.create("/api/boards/" + board.getId()))
				.body(BoardResponse.from(board));
	}

	@GetMapping("/{boardId}")
	public BoardResponse getBoard(@PathVariable long boardId) {
		return BoardResponse.from(service.getBoard(boardId));
	}

	@PatchMapping("/{boardId}")
	public BoardResponse renameBoard(
			@PathVariable long boardId, @Valid @RequestBody RenameBoardRequest request) {
		return BoardResponse.from(service.renameBoard(boardId, request.name()));
	}

	@DeleteMapping("/{boardId}")
	public ResponseEntity<Void> deleteBoard(@PathVariable long boardId) {
		service.deleteBoard(boardId);
		return ResponseEntity.noContent().build();
	}
}
