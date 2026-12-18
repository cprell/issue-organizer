package de.chrisp.backend.image.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.image.domain.Image;
import de.chrisp.backend.image.domain.ImageRepository;
import de.chrisp.backend.image.exception.ImageNotFoundException;
import de.chrisp.backend.image.exception.InvalidImageException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/** Tests the service logic alone, with Mockito mocks for the repositories. */
@ExtendWith(MockitoExtension.class)
class ImageServiceTest {

	private static final long BOARD_ID = 1L;

	@Mock
	private BoardRepository boards;

	@Mock
	private ImageRepository images;

	@InjectMocks
	private ImageService service;

	private Board board;

	@BeforeEach
	void setUp() {
		board = new Board("Board");
		ReflectionTestUtils.setField(board, "id", BOARD_ID);
	}

	@Nested
	class StoreImage {

		@BeforeEach
		void boardExists() {
			when(boards.findById(BOARD_ID)).thenReturn(Optional.of(board));
		}

		@Test
		void storesTheImageWithTheTypeFoundInItsBytes() {
			when(images.save(any(Image.class))).thenAnswer(call -> call.getArgument(0));

			Image image = service.storeImage(BOARD_ID, ImageFormatTest.PNG);

			assertThat(image.getBoard()).isSameAs(board);
			assertThat(image.getContentType()).isEqualTo("image/png");
			assertThat(image.getData()).isEqualTo(ImageFormatTest.PNG);
		}

		@Test
		void refusesAnEmptyFile() {
			assertThatThrownBy(() -> service.storeImage(BOARD_ID, new byte[0]))
					.isInstanceOf(InvalidImageException.class)
					.hasMessageContaining("empty");
			verify(images, never()).save(any());
		}

		@Test
		void refusesAFileOverTenMegabytes() {
			byte[] tooLarge = Arrays.copyOf(ImageFormatTest.PNG, ImageService.MAX_SIZE_BYTES + 1);

			assertThatThrownBy(() -> service.storeImage(BOARD_ID, tooLarge))
					.isInstanceOf(InvalidImageException.class)
					.hasMessageContaining("10 MB");
			verify(images, never()).save(any());
		}

		@Test
		void acceptsAFileOfExactlyTenMegabytes() {
			when(images.save(any(Image.class))).thenAnswer(call -> call.getArgument(0));
			byte[] largest = Arrays.copyOf(ImageFormatTest.PNG, ImageService.MAX_SIZE_BYTES);

			assertThat(service.storeImage(BOARD_ID, largest).getData()).hasSize(10 * 1024 * 1024);
		}

		@Test
		void refusesAFileThatIsNoAllowedImage() {
			byte[] svg = "<svg onload=\"alert(1)\"/>".getBytes(StandardCharsets.UTF_8);

			assertThatThrownBy(() -> service.storeImage(BOARD_ID, svg))
					.isInstanceOf(InvalidImageException.class)
					.hasMessageContaining("PNG, JPEG, GIF and WebP");
			verify(images, never()).save(any());
		}
	}

	@Test
	void refusesAnUploadToAnUnknownBoard() {
		when(boards.findById(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.storeImage(99L, ImageFormatTest.PNG))
				.isInstanceOf(BoardNotFoundException.class);
	}

	@Test
	void findsAnImageById() {
		Image image = new Image(board, "image/png", ImageFormatTest.PNG);
		when(images.findById(7L)).thenReturn(Optional.of(image));

		assertThat(service.getImage(7L)).isSameAs(image);
	}

	@Test
	void failsForAnUnknownImage() {
		when(images.findById(7L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.getImage(7L)).isInstanceOf(ImageNotFoundException.class);
	}
}
