package de.chrisp.backend.board.web;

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
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.DuplicateBoardNameException;
import de.chrisp.backend.board.service.BoardService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/** Tests the HTTP layer only; the service is a Mockito mock. */
@WebMvcTest(BoardController.class)
class BoardControllerTest {

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private BoardService service;

	@Test
	void listsBoards() throws Exception {
		when(service.getBoards()).thenReturn(List.of(board(2L, "Game Jam"), board(1L, "Prototype")));

		mvc.perform(get("/api/boards"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].id").value(2))
				.andExpect(jsonPath("$[0].name").value("Game Jam"))
				.andExpect(jsonPath("$[1].name").value("Prototype"));
	}

	@Test
	void getsOneBoard() throws Exception {
		when(service.getBoard(1L)).thenReturn(board(1L, "Prototype"));

		mvc.perform(get("/api/boards/1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.name").value("Prototype"));
	}

	@Test
	void answers404WhenBoardIsUnknown() throws Exception {
		when(service.getBoard(99L)).thenThrow(new BoardNotFoundException(99L));

		mvc.perform(get("/api/boards/99"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.detail").value("Board 99 not found"));
	}

	@Test
	void createsBoard() throws Exception {
		when(service.createBoard("Game Jam")).thenReturn(board(3L, "Game Jam"));

		mvc.perform(post("/api/boards")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Game Jam" }
								"""))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/boards/3"))
				.andExpect(jsonPath("$.id").value(3))
				.andExpect(jsonPath("$.name").value("Game Jam"));
	}

	@Test
	void rejectsBlankNameWithoutCallingTheService() throws Exception {
		mvc.perform(post("/api/boards")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "   " }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.errors.name").exists());

		verify(service, never()).createBoard(any());
	}

	@Test
	void rejectsTooLongName() throws Exception {
		String name = "x".repeat(BoardService.MAX_NAME_LENGTH + 1);

		mvc.perform(patch("/api/boards/1")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{ \"name\": \"" + name + "\" }"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.name").exists());

		verify(service, never()).renameBoard(anyLong(), any());
	}

	@Test
	void answers409WhenNameIsTaken() throws Exception {
		when(service.createBoard("Game Jam")).thenThrow(new DuplicateBoardNameException("Game Jam"));

		mvc.perform(post("/api/boards")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Game Jam" }
								"""))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.detail").value("A board named 'Game Jam' already exists"));
	}

	@Test
	void renamesBoard() throws Exception {
		when(service.renameBoard(1L, "Prototype")).thenReturn(board(1L, "Prototype"));

		mvc.perform(patch("/api/boards/1")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "Prototype" }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Prototype"));
	}

	@Test
	void deletesBoard() throws Exception {
		mvc.perform(delete("/api/boards/1")).andExpect(status().isNoContent());

		verify(service).deleteBoard(1L);
	}

	@Test
	void answers404WhenDeletingUnknownBoard() throws Exception {
		doThrow(new BoardNotFoundException(99L)).when(service).deleteBoard(99L);

		mvc.perform(delete("/api/boards/99")).andExpect(status().isNotFound());
	}

	private static Board board(long id, String name) {
		Board board = new Board(name);
		ReflectionTestUtils.setField(board, "id", id);
		return board;
	}
}
