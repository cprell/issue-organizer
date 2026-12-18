package de.chrisp.backend.image.exception;

import de.chrisp.backend.shared.exception.NotFoundException;

public class ImageNotFoundException extends NotFoundException {

	public ImageNotFoundException(long imageId) {
		super("Image " + imageId + " not found");
	}
}
