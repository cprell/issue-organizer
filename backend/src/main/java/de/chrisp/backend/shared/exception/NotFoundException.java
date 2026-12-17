package de.chrisp.backend.shared.exception;

/**
 * Something the request refers to does not exist. Answered with 404 by ApiExceptionHandler.
 * Abstract, so that each feature throws its own subclass that names what is missing.
 */
public abstract class NotFoundException extends RuntimeException {

	protected NotFoundException(String message) {
		super(message);
	}
}
