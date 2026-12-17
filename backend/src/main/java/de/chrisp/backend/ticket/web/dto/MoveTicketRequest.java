package de.chrisp.backend.ticket.web.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Where a ticket should go: a column of its board and a place in it (0 = top), counted without
 * the ticket itself.
 */
public record MoveTicketRequest(@NotNull Long columnId, @NotNull @PositiveOrZero Integer position) {
}
