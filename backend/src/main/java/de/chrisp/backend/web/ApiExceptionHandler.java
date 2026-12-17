package de.chrisp.backend.web;

import de.chrisp.backend.board.exception.BoardNotFoundException;
import de.chrisp.backend.board.exception.ColumnNotFoundException;
import de.chrisp.backend.board.exception.DuplicateColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnNameException;
import de.chrisp.backend.board.exception.InvalidColumnOrderException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Turns exceptions into RFC 9457 problem responses (content type application/problem+json).
 * The base class already does this for Spring's own errors, such as malformed JSON.
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

	@ExceptionHandler({BoardNotFoundException.class, ColumnNotFoundException.class})
	ProblemDetail handleNotFound(RuntimeException ex) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
	}

	@ExceptionHandler({InvalidColumnNameException.class, InvalidColumnOrderException.class})
	ProblemDetail handleBadRequest(RuntimeException ex) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
	}

	@ExceptionHandler(DuplicateColumnNameException.class)
	ProblemDetail handleDuplicateName(DuplicateColumnNameException ex) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
	}

	/**
	 * A database constraint rejected the change at commit, for example two people created a
	 * column with the same name at the same moment. The service's own checks catch the usual
	 * cases before this.
	 */
	@ExceptionHandler(DataIntegrityViolationException.class)
	ProblemDetail handleConstraintViolation(DataIntegrityViolationException ex) {
		log.warn("Database constraint violated", ex);
		return ProblemDetail.forStatusAndDetail(
				HttpStatus.CONFLICT,
				"The change conflicts with the current data. Reload and try again.");
	}

	/** Bean Validation failed on a request body; lists the message per field. */
	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(
			MethodArgumentNotValidException ex,
			HttpHeaders headers,
			HttpStatusCode status,
			WebRequest request) {
		Map<String, String> errors = new LinkedHashMap<>();
		for (FieldError error : ex.getBindingResult().getFieldErrors()) {
			errors.putIfAbsent(error.getField(), error.getDefaultMessage());
		}
		ProblemDetail body = ex.getBody();
		body.setDetail("The request has invalid fields");
		body.setProperty("errors", errors);
		return handleExceptionInternal(ex, body, headers, status, request);
	}
}
