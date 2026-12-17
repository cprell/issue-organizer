package de.chrisp.backend.ticket.web.dto;

import de.chrisp.backend.ticket.service.TicketService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** The content is optional. */
public record CreateTicketRequest(
		@NotBlank @Size(max = TicketService.MAX_TITLE_LENGTH) String title,
		@Size(max = TicketService.MAX_CONTENT_LENGTH) String content,
		@NotNull Long typeId) {
}
