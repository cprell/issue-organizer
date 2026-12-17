package de.chrisp.backend.board;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameColumnRequest(
		@NotBlank @Size(max = BoardColumnService.MAX_NAME_LENGTH) String name) {
}
