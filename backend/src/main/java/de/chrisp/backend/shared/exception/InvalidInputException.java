package de.chrisp.backend.shared.exception;

/**
 * The request is well-formed but its content breaks a rule of the service, such as an
 * incomplete column order. Answered with 400 by ApiExceptionHandler.
 */
public abstract class InvalidInputException extends RuntimeException {

	protected InvalidInputException(String message) {
		super(message);
	}
}
