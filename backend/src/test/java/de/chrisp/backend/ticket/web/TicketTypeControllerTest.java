package de.chrisp.backend.ticket.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TypeColor;
import de.chrisp.backend.ticket.exception.DuplicateTicketTypeNameException;
import de.chrisp.backend.ticket.exception.TicketTypeInUseException;
import de.chrisp.backend.ticket.exception.TicketTypeNotFoundException;
import de.chrisp.backend.ticket.service.TicketTypeService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/** Tests the HTTP layer of the ticket types; the service is a Mockito mock. */
@WebMvcTest(TicketTypeController.class)
class TicketTypeControllerTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private TicketTypeService service;

	private final Board board = withId(new Board("Board"), 1L);

	@Test
	void listsTypesOfABoard() throws Exception {
		when(service.getTypes(1L)).thenReturn(List.of(type(20L, "Bug", TypeColor.RED)));

		mvc.perform(get("/api/boards/1/ticket-types"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value(20))
				.andExpect(jsonPath("$[0].boardId").value(1))
				.andExpect(jsonPath("$[0].name").value("Bug"))
				.andExpect(jsonPath("$[0].color").value("RED"));
	}

	@Test
	void createsType() throws Exception {
		when(service.createType(1L, "Idea", TypeColor.PURPLE))
				.thenReturn(type(21L, "Idea", TypeColor.PURPLE));

		mvc.perform(post("/api/boards/1/ticket-types")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Idea", "color": "PURPLE" }
								"""))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/ticket-types/21"))
				.andExpect(jsonPath("$.color").value("PURPLE"));
	}

	@Test
	void rejectsUnknownColor() throws Exception {
		mvc.perform(post("/api/boards/1/ticket-types")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Idea", "color": "PINK" }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));

		verify(service, never()).createType(anyLong(), any(), any());
	}

	@Test
	void rejectsMissingColorAndBlankName() throws Exception {
		mvc.perform(post("/api/boards/1/ticket-types")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": " " }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.name").exists())
				.andExpect(jsonPath("$.errors.color").exists());
	}

	@Test
	void answers409WhenNameIsTaken() throws Exception {
		when(service.createType(1L, "Bug", TypeColor.RED))
				.thenThrow(new DuplicateTicketTypeNameException("Bug"));

		mvc.perform(post("/api/boards/1/ticket-types")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Bug", "color": "RED" }
								"""))
				.andExpect(status().isConflict());
	}

	@Test
	void updatesType() throws Exception {
		when(service.updateType(20L, "Defect", TypeColor.ORANGE))
				.thenReturn(type(20L, "Defect", TypeColor.ORANGE));

		mvc.perform(patch("/api/ticket-types/20")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Defect", "color": "ORANGE" }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Defect"))
				.andExpect(jsonPath("$.color").value("ORANGE"));
	}

	@Test
	void answers404ForUnknownType() throws Exception {
		when(service.getType(99L)).thenThrow(new TicketTypeNotFoundException(99L));

		mvc.perform(get("/api/ticket-types/99"))
				.andExpect(status().isNotFound());
	}

	@Test
	void deletesType() throws Exception {
		mvc.perform(delete("/api/ticket-types/20"))
				.andExpect(status().isNoContent());

		verify(service).deleteType(20L);
	}

	@Test
	void answers409WhenDeletingATypeInUse() throws Exception {
		doThrow(new TicketTypeInUseException("Bug"))
				.when(service).deleteType(20L);

		mvc.perform(delete("/api/ticket-types/20"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.detail").value("Ticket type 'Bug' is still used by tickets"));
	}

	private TicketType type(long id, String name, TypeColor color) {
		return withId(new TicketType(board, name, color), id);
	}

	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
