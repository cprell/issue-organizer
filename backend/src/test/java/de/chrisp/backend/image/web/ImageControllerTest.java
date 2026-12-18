package de.chrisp.backend.image.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.image.domain.Image;
import de.chrisp.backend.image.exception.ImageNotFoundException;
import de.chrisp.backend.image.exception.InvalidImageException;
import de.chrisp.backend.image.service.ImageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/** Tests the HTTP layer of the images; the service is a Mockito mock. */
@WebMvcTest(ImageController.class)
class ImageControllerTest {

	private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};

	@Autowired
	private MockMvc mvc;

	@MockitoBean
	private ImageService service;

	private final Board board = new Board("Board");

	/** The name and type the browser sends do not matter; the service looks at the bytes. */
	private static MockMultipartFile file(byte[] data) {
		return new MockMultipartFile("file", "screenshot.png", "image/png", data);
	}

	@Test
	void uploadsAnImageAndAnswersWithItsUrl() throws Exception {
		when(service.storeImage(1L, PNG)).thenReturn(image(7L));

		mvc.perform(multipart("/api/boards/1/images").file(file(PNG)))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/images/7"))
				.andExpect(jsonPath("$.id").value(7))
				.andExpect(jsonPath("$.url").value("/api/images/7"));
	}

	@Test
	void answers400WhenTheFileIsNoAllowedImage() throws Exception {
		when(service.storeImage(anyLong(), any()))
				.thenThrow(new InvalidImageException("Only PNG, JPEG, GIF and WebP images are allowed"));

		mvc.perform(multipart("/api/boards/1/images").file(file("<svg/>".getBytes())))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void answers400WhenTheFileFieldIsMissing() throws Exception {
		mvc.perform(multipart("/api/boards/1/images")
						.file(new MockMultipartFile("other", "x.png", "image/png", PNG)))
				.andExpect(status().isBadRequest());

		verify(service, never()).storeImage(anyLong(), any());
	}

	@Test
	void answers404ForAnUnknownBoard() throws Exception {
		when(service.storeImage(anyLong(), any())).thenThrow(new BoardNotFoundException(99L));

		mvc.perform(multipart("/api/boards/99/images").file(file(PNG)))
				.andExpect(status().isNotFound());
	}

	/**
	 * MockMvc does not apply the multipart limit of application.yaml (the curl check does), so
	 * the exception Spring throws for it is simulated here: it must become 413.
	 */
	@Test
	void answers413WhenTheUploadIsTooLarge() throws Exception {
		when(service.storeImage(anyLong(), any()))
				.thenThrow(new MaxUploadSizeExceededException(10 * 1024 * 1024));

		mvc.perform(multipart("/api/boards/1/images").file(file(PNG)))
				.andExpect(status().isContentTooLarge())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
	}

	@Test
	void servesTheImageWithItsTypeAndLongCaching() throws Exception {
		when(service.getImage(7L)).thenReturn(image(7L));

		mvc.perform(get("/api/images/7"))
				.andExpect(status().isOk())
				.andExpect(content().contentType(MediaType.IMAGE_PNG))
				.andExpect(content().bytes(PNG))
				.andExpect(header().string("Cache-Control", "max-age=31536000, public, immutable"))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"));
	}

	@Test
	void answers404ForAnUnknownImage() throws Exception {
		when(service.getImage(8L)).thenThrow(new ImageNotFoundException(8L));

		mvc.perform(get("/api/images/8"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
	}

	private Image image(long id) {
		Image image = new Image(board, "image/png", PNG);
		ReflectionTestUtils.setField(image, "id", id);
		return image;
	}
}
