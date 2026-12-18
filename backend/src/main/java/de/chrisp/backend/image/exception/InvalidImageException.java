package de.chrisp.backend.image.exception;

import de.chrisp.backend.shared.exception.InvalidInputException;

/** The upload is empty, too large or not one of the allowed image formats. */
public class InvalidImageException extends InvalidInputException {

	public InvalidImageException(String message) {
		super(message);
	}
}
