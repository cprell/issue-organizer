package de.chrisp.backend.image.domain;

import de.chrisp.backend.board.domain.Board;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.CreationTimestamp;

/**
 * An uploaded image of a board, such as a screenshot. Maps {@code image}. Never changes after
 * the upload, so it has no methods that change it and every column is {@code updatable = false}.
 */
@Entity
@Table(name = "image")
public class Image {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "board_id", nullable = false, updatable = false)
	private Board board;

	/** A MIME type such as {@code image/png}. */
	@Column(nullable = false, updatable = false, length = 20)
	private String contentType;

	/**
	 * The file's bytes. Hibernate maps {@code byte[]} to Postgres {@code bytea}. Loaded with the
	 * entity: lazy loading of a single column would need bytecode enhancement, and the image is
	 * only loaded when it is served anyway.
	 */
	@Column(nullable = false, updatable = false)
	private byte[] data;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	/** Only for JPA, which creates instances by reflection. */
	protected Image() {
	}

	public Image(Board board, String contentType, byte[] data) {
		this.board = board;
		this.contentType = contentType;
		this.data = data;
	}

	public Long getId() {
		return id;
	}

	public Board getBoard() {
		return board;
	}

	public String getContentType() {
		return contentType;
	}

	/** The stored array itself, not a copy: callers must not change it. */
	public byte[] getData() {
		return data;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}
}
