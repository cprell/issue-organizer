package de.chrisp.backend.board.web.dto;

import de.chrisp.backend.board.service.BoardColumnService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateColumnRequest(
		@NotBlank @Size(max = BoardColumnService.MAX_NAME_LENGTH) String name) {
}
