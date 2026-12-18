package de.chrisp.backend.image.service;

import de.chrisp.backend.board.domain.Board;
import de.chrisp.backend.board.domain.BoardRepository;
import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.image.domain.Image;
import de.chrisp.backend.image.domain.ImageRepository;
import de.chrisp.backend.image.exception.ImageNotFoundException;
import de.chrisp.backend.image.exception.InvalidImageException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Stores the images of a board and hands them out again. */
@Service
@Transactional
public class ImageService {

	/** 10 MB: a 4K screenshot as PNG can be 5 to 8 MB. Same limit as the database constraint. */
	public static final int MAX_SIZE_BYTES = 10 * 1024 * 1024;

	private final BoardRepository boards;
	private final ImageRepository images;

	public ImageService(BoardRepository boards, ImageRepository images) {
		this.boards = boards;
		this.images = images;
	}

	/**
	 * Stores an uploaded file as an image of the board. The format comes from the file's first
	 * bytes, never from what the client says it is.
	 */
	public Image storeImage(long boardId, byte[] data) {
		Board board = boards.findById(boardId).orElseThrow(() -> new BoardNotFoundException(boardId));
		if (data == null || data.length == 0) {
			throw new InvalidImageException("The file is empty");
		}
		if (data.length > MAX_SIZE_BYTES) {
			throw new InvalidImageException("The image must be at most 10 MB");
		}
		ImageFormat format = ImageFormat.detect(data).orElseThrow(
				() -> new InvalidImageException("Only PNG, JPEG, GIF and WebP images are allowed"));
		return images.save(new Image(board, format.mimeType(), data));
	}

	@Transactional(readOnly = true)
	public Image getImage(long imageId) {
		return images.findById(imageId).orElseThrow(() -> new ImageNotFoundException(imageId));
	}
}
