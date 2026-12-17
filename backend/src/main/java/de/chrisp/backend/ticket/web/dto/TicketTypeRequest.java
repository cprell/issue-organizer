package de.chrisp.backend.ticket.web.dto;

import de.chrisp.backend.ticket.domain.TypeColor;
import de.chrisp.backend.ticket.service.TicketTypeService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body to create a type and to change one. An unknown color such as "PINK" fails already when
 * the JSON is read, with 400.
 */
public record TicketTypeRequest(
		@NotBlank @Size(max = TicketTypeService.MAX_NAME_LENGTH) String name,
		@NotNull TypeColor color) {
}
