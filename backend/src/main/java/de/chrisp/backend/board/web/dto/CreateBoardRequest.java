package de.chrisp.backend.board.web.dto;

import de.chrisp.backend.board.service.BoardService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateBoardRequest(@NotBlank @Size(max = BoardService.MAX_NAME_LENGTH) String name) {
}
