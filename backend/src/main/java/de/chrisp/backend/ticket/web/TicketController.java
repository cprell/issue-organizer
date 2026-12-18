package de.chrisp.backend.ticket.web;

import de.chrisp.backend.ticket.domain.Ticket;
import de.chrisp.backend.ticket.service.TicketService;
import de.chrisp.backend.ticket.web.dto.CreateTicketRequest;
import de.chrisp.backend.ticket.web.dto.MoveTicketRequest;
import de.chrisp.backend.ticket.web.dto.TicketResponse;
import de.chrisp.backend.ticket.web.dto.UpdateTicketRequest;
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

/** REST API for the tickets of a board. */
@RestController
@RequestMapping("/api")
public class TicketController {

	private final TicketService service;

	public TicketController(TicketService service) {
		this.service = service;
	}

	@GetMapping("/boards/{boardId}/tickets")
	public List<TicketResponse> getTickets(@PathVariable long boardId) {
		return service.getTickets(boardId).stream().map(TicketResponse::from).toList();
	}

	@PostMapping("/columns/{columnId}/tickets")
	public ResponseEntity<TicketResponse> createTicket(
			@PathVariable long columnId, @Valid @RequestBody CreateTicketRequest request) {
		Ticket ticket = service.createTicket(
				columnId, request.title(), request.summary(), request.content(), request.typeId());
		return ResponseEntity
				.created(URI.create("/api/tickets/" + ticket.getId()))
				.body(TicketResponse.from(ticket));
	}

	@GetMapping("/tickets/{ticketId}")
	public TicketResponse getTicket(@PathVariable long ticketId) {
		return TicketResponse.from(service.getTicket(ticketId));
	}

	@PatchMapping("/tickets/{ticketId}")
	public TicketResponse updateTicket(
			@PathVariable long ticketId, @Valid @RequestBody UpdateTicketRequest request) {
		return TicketResponse.from(service.updateTicket(
				ticketId, request.title(), request.summary(), request.content(), request.typeId()));
	}

	@DeleteMapping("/tickets/{ticketId}")
	public ResponseEntity<Void> deleteTicket(@PathVariable long ticketId) {
		service.deleteTicket(ticketId);
		return ResponseEntity.noContent().build();
	}

	@PutMapping("/tickets/{ticketId}/position")
	public TicketResponse moveTicket(
			@PathVariable long ticketId, @Valid @RequestBody MoveTicketRequest request) {
		return TicketResponse.from(
				service.moveTicket(ticketId, request.columnId(), request.position()));
	}
}
