package de.chrisp.backend.ticket.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.ticket.domain.Ticket;
import de.chrisp.backend.ticket.domain.TicketType;
import de.chrisp.backend.ticket.domain.TypeColor;
import de.chrisp.backend.ticket.exception.InvalidTicketException;
import de.chrisp.backend.ticket.exception.TicketNotFoundException;
import de.chrisp.backend.ticket.service.TicketService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/** Tests the HTTP layer of the tickets; the service is a Mockito mock. */
@WebMvcTest(TicketController.class)
class TicketControllerTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private TicketService service;

	private final Board board = withId(new Board("Board"), 1L);
	private final BoardColumn todo = withId(new BoardColumn(board, "To Do", 0), 10L);
	private final BoardColumn done = withId(new BoardColumn(board, "Done", 1), 11L);
	private final TicketType bug = withId(new TicketType(board, "Bug", TypeColor.RED), 20L);

	@Test
	void listsTicketsOfABoard() throws Exception {
		when(service.getTickets(1L)).thenReturn(List.of(ticket(30L, todo, "Crash", 0)));

		mvc.perform(get("/api/boards/1/tickets"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].id").value(30))
				.andExpect(jsonPath("$[0].columnId").value(10))
				.andExpect(jsonPath("$[0].typeId").value(20))
				.andExpect(jsonPath("$[0].title").value("Crash"))
				.andExpect(jsonPath("$[0].summary").value("Short"))
				.andExpect(jsonPath("$[0].content").value("Steps"))
				.andExpect(jsonPath("$[0].position").value(0));
	}

	@Test
	void createsTicket() throws Exception {
		when(service.createTicket(10L, "Crash", "Short", "Steps", 20L))
				.thenReturn(ticket(30L, todo, "Crash", 2));

		mvc.perform(post("/api/columns/10/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "title": "Crash", "summary": "Short", "content": "Steps", "typeId": 20 }
								"""))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/tickets/30"))
				.andExpect(jsonPath("$.position").value(2));
	}

	@Test
	void rejectsTicketWithoutTitleOrType() throws Exception {
		mvc.perform(post("/api/columns/10/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "title": "" }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.title").exists())
				.andExpect(jsonPath("$.errors.typeId").exists());

		verify(service, never()).createTicket(anyLong(), any(), any(), any(), anyLong());
	}

	@Test
	void rejectsTicketWithTooLongSummary() throws Exception {
		mvc.perform(post("/api/columns/10/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "title": "Crash", "summary": "%s", "typeId": 20 }
								""".formatted("x".repeat(141))))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.summary").exists());

		verify(service, never()).createTicket(anyLong(), any(), any(), any(), anyLong());
	}

	@Test
	void answers404WhenColumnIsUnknown() throws Exception {
		when(service.createTicket(99L, "Crash", null, null, 20L))
				.thenThrow(new ColumnNotFoundException(99L));

		mvc.perform(post("/api/columns/99/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "title": "Crash", "typeId": 20 }
								"""))
				.andExpect(status().isNotFound());
	}

	@Test
	void getsOneTicket() throws Exception {
		when(service.getTicket(30L)).thenReturn(ticket(30L, todo, "Crash", 0));

		mvc.perform(get("/api/tickets/30"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title").value("Crash"));
	}

	@Test
	void answers404ForUnknownTicket() throws Exception {
		when(service.getTicket(99L)).thenThrow(new TicketNotFoundException(99L));

		mvc.perform(get("/api/tickets/99"))
				.andExpect(status().isNotFound());
	}

	@Test
	void updatesTicket() throws Exception {
		when(service.updateTicket(30L, "Crash", "Short", "Steps", 20L))
				.thenReturn(ticket(30L, todo, "Crash", 0));

		mvc.perform(patch("/api/tickets/30")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "title": "Crash", "summary": "Short", "content": "Steps", "typeId": 20 }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title").value("Crash"));
	}

	@Test
	void rejectsUpdateWithoutTitle() throws Exception {
		mvc.perform(patch("/api/tickets/30")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "title": " ", "typeId": 20 }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.title").exists());

		verify(service, never()).updateTicket(anyLong(), any(), any(), any(), anyLong());
	}

	@Test
	void deletesTicket() throws Exception {
		mvc.perform(delete("/api/tickets/30"))
				.andExpect(status().isNoContent());

		verify(service).deleteTicket(30L);
	}

	@Test
	void movesTicket() throws Exception {
		when(service.moveTicket(30L, 11L, 1)).thenReturn(ticket(30L, done, "Crash", 1));

		mvc.perform(put("/api/tickets/30/position")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "columnId": 11, "position": 1 }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.columnId").value(11))
				.andExpect(jsonPath("$.position").value(1));
	}

	@Test
	void rejectsNegativeOrMissingPosition() throws Exception {
		mvc.perform(put("/api/tickets/30/position")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "position": -1 }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.columnId").exists())
				.andExpect(jsonPath("$.errors.position").exists());

		verify(service, never()).moveTicket(anyLong(), anyLong(), anyInt());
	}

	@Test
	void answers400WhenTheServiceRejectsTheMove() throws Exception {
		when(service.moveTicket(30L, 11L, 5)).thenThrow(new InvalidTicketException("too far"));

		mvc.perform(put("/api/tickets/30/position")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "columnId": 11, "position": 5 }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("too far"));
	}

	private Ticket ticket(long id, BoardColumn column, String title, int position) {
		return withId(new Ticket(column, bug, title, "Short", "Steps", position), id);
	}

	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
