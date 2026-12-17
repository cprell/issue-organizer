package de.chrisp.backend.ticket.web;

import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.service.TicketTypeService;
import de.chrisp.backend.ticket.web.dto.TicketTypeRequest;
import de.chrisp.backend.ticket.web.dto.TicketTypeResponse;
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

/** REST API for the ticket types of a board. */
@RestController
@RequestMapping("/api")
public class TicketTypeController {

	private final TicketTypeService service;

	public TicketTypeController(TicketTypeService service) {
		this.service = service;
	}

	@GetMapping("/boards/{boardId}/ticket-types")
	public List<TicketTypeResponse> getTypes(@PathVariable long boardId) {
		return service.getTypes(boardId).stream().map(TicketTypeResponse::from).toList();
	}

	@PostMapping("/boards/{boardId}/ticket-types")
	public ResponseEntity<TicketTypeResponse> createType(
			@PathVariable long boardId, @Valid @RequestBody TicketTypeRequest request) {
		TicketType type = service.createType(boardId, request.name(), request.color());
		return ResponseEntity
				.created(URI.create("/api/ticket-types/" + type.getId()))
				.body(TicketTypeResponse.from(type));
	}

	@GetMapping("/ticket-types/{typeId}")
	public TicketTypeResponse getType(@PathVariable long typeId) {
		return TicketTypeResponse.from(service.getType(typeId));
	}

	@PatchMapping("/ticket-types/{typeId}")
	public TicketTypeResponse updateType(
			@PathVariable long typeId, @Valid @RequestBody TicketTypeRequest request) {
		return TicketTypeResponse.from(
				service.updateType(typeId, request.name(), request.color()));
	}

	@DeleteMapping("/ticket-types/{typeId}")
	public ResponseEntity<Void> deleteType(@PathVariable long typeId) {
		service.deleteType(typeId);
		return ResponseEntity.noContent().build();
	}
}
