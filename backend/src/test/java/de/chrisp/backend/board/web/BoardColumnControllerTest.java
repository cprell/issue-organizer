package de.chrisp.backend.board.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardColumn;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.board.exception.DuplicateColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnOrderException;
import de.chrisp.backend.board.service.BoardColumnService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Tests the HTTP layer only: URLs, JSON, status codes, validation and error responses. Spring
 * starts just the web part; the service is a Mockito mock.
 */
@WebMvcTest(BoardColumnController.class)
class BoardColumnControllerTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private BoardColumnService service;

	private final Board board = withId(new Board("Board"), 1L);

	@Test
	void listsColumnsOfABoard() throws Exception {
		when(service.getColumns(1L))
				.thenReturn(List.of(column(10L, "To Do", 0), column(11L, "Done", 1)));

		mvc.perform(get("/api/boards/1/columns"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].id").value(10))
				.andExpect(jsonPath("$[0].boardId").value(1))
				.andExpect(jsonPath("$[0].name").value("To Do"))
				.andExpect(jsonPath("$[0].position").value(0))
				.andExpect(jsonPath("$[1].name").value("Done"));
	}

	@Test
	void answers404AsProblemDetailWhenBoardIsUnknown() throws Exception {
		when(service.getColumns(99L)).thenThrow(new BoardNotFoundException(99L));

		mvc.perform(get("/api/boards/99/columns"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(404))
				.andExpect(jsonPath("$.detail").value("Board 99 not found"));
	}

	@Test
	void createsColumn() throws Exception {
		when(service.createColumn(1L, "Review")).thenReturn(column(12L, "Review", 2));

		mvc.perform(post("/api/boards/1/columns")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Review" }
								"""))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/columns/12"))
				.andExpect(jsonPath("$.id").value(12))
				.andExpect(jsonPath("$.position").value(2));
	}

	@Test
	void rejectsBlankNameWithoutCallingTheService() throws Exception {
		mvc.perform(post("/api/boards/1/columns")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "   " }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.errors.name").exists());

		verify(service, never()).createColumn(anyLong(), any());
	}

	@Test
	void rejectsMalformedJson() throws Exception {
		mvc.perform(post("/api/boards/1/columns")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{ not json"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void answers409WhenNameIsTaken() throws Exception {
		when(service.createColumn(1L, "Done")).thenThrow(new DuplicateColumnNameException("Done"));

		mvc.perform(post("/api/boards/1/columns")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Done" }
								"""))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.detail").value("A column named 'Done' already exists on this board"));
	}

	@Test
	void answers409WhenTheDatabaseRejectsTheChange() throws Exception {
		when(service.createColumn(1L, "Done"))
				.thenThrow(new DataIntegrityViolationException("uq_board_column_name"));

		mvc.perform(post("/api/boards/1/columns")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Done" }
								"""))
				.andExpect(status().isConflict())
				// The database message stays in the log; clients get a neutral text.
				.andExpect(jsonPath("$.detail").value("The change conflicts with the current data. Reload and try again."));
	}

	@Test
	void getsOneColumn() throws Exception {
		when(service.getColumn(10L)).thenReturn(column(10L, "To Do", 0));

		mvc.perform(get("/api/columns/10"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("To Do"));
	}

	@Test
	void renamesColumn() throws Exception {
		when(service.renameColumn(10L, "Backlog")).thenReturn(column(10L, "Backlog", 0));

		mvc.perform(patch("/api/columns/10")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Backlog" }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Backlog"));
	}

	@Test
	void answers404WhenRenamingUnknownColumn() throws Exception {
		when(service.renameColumn(99L, "Backlog")).thenThrow(new ColumnNotFoundException(99L));

		mvc.perform(patch("/api/columns/99")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Backlog" }
								"""))
				.andExpect(status().isNotFound());
	}

	@Test
	void answers400WhenTheServiceRejectsTheName() throws Exception {
		when(service.renameColumn(10L, "Backlog"))
				.thenThrow(new InvalidColumnNameException("rejected"));

		mvc.perform(patch("/api/columns/10")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Backlog" }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.detail").value("rejected"));
	}

	@Test
	void deletesColumn() throws Exception {
		mvc.perform(delete("/api/columns/10"))
				.andExpect(status().isNoContent());

		verify(service).deleteColumn(10L);
	}

	@Test
	void reordersColumns() throws Exception {
		when(service.reorderColumns(1L, List.of(11L, 10L)))
				.thenReturn(List.of(column(11L, "Done", 0), column(10L, "To Do", 1)));

		mvc.perform(put("/api/boards/1/columns/order")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "columnIds": [11, 10] }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].id").value(11))
				.andExpect(jsonPath("$[0].position").value(0));
	}

	@Test
	void answers400WhenOrderIsIncomplete() throws Exception {
		when(service.reorderColumns(1L, List.of(11L)))
				.thenThrow(new InvalidColumnOrderException("incomplete"));

		mvc.perform(put("/api/boards/1/columns/order")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "columnIds": [11] }
								"""))
				.andExpect(status().isBadRequest());
	}

	@Test
	void rejectsOrderWithoutColumnIds() throws Exception {
		mvc.perform(put("/api/boards/1/columns/order")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.columnIds").exists());
	}

	private BoardColumn column(long id, String name, int position) {
		return withId(new BoardColumn(board, name, position), id);
	}

	private static <T> T withId(T entity, long id) {
		ReflectionTestUtils.setField(entity, "id", id);
		return entity;
	}
}
