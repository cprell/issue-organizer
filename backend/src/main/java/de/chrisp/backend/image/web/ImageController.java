package de.chrisp.backend.image.web;

import de.chrisp.backend.image.domain.Image;
import de.chrisp.backend.image.service.ImageService;
import de.chrisp.backend.image.web.dto.ImageResponse;
import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * REST API for the images in tickets: upload one, get its bytes. A file over the multipart limit
 * in application.yaml never reaches this controller: Spring answers 413 itself
 * (ResponseEntityExceptionHandler, the base of ApiExceptionHandler).
 */
@RestController
@RequestMapping("/api")
public class ImageController {

	private final ImageService service;

	public ImageController(ImageService service) {
		this.service = service;
	}

	/** Takes the file from a multipart form field named {@code file}, as a browser sends it. */
	@PostMapping(path = "/boards/{boardId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public ResponseEntity<ImageResponse> uploadImage(
			@PathVariable long boardId, @RequestParam("file") MultipartFile file) throws IOException {
		Image image = service.storeImage(boardId, file.getBytes());
		ImageResponse response = ImageResponse.from(image);
		return ResponseEntity.created(URI.create(response.url())).body(response);
	}

	/**
	 * The image itself. An image never changes, so browsers may keep it for a year without
	 * asking again. nosniff: the browser must use the stored type and never guess another one
	 * from the bytes (it could otherwise take a crafted file for HTML).
	 */
	@GetMapping("/images/{imageId}")
	public ResponseEntity<byte[]> getImage(@PathVariable long imageId) {
		Image image = service.getImage(imageId);
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(image.getContentType()))
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
				.header("X-Content-Type-Options", "nosniff")
				.body(image.getData());
	}
}
