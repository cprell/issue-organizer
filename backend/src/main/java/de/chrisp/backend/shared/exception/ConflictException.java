package de.chrisp.backend.shared.exception;

/**
 * The request is valid on its own but clashes with the current data, such as a name that is
 * already taken. Answered with 409 by ApiExceptionHandler.
 */
public abstract class ConflictException extends RuntimeException {

	protected ConflictException(String message) {
		super(message);
	}
}
