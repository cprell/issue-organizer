package de.chrisp.backend.ticket.domain;

import de.chrisp.backend.board.domain.BoardColumn;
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
import org.hibernate.annotations.UpdateTimestamp;

/** A ticket in a column of a board. Maps the {@code ticket} table. */
@Entity
@Table(name = "ticket")
public class Ticket {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "column_id", nullable = false)
	private BoardColumn column;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "type_id", nullable = false)
	private TicketType type;

	@Column(nullable = false, length = 200)
	private String title;

	/** Short plain text for the card; empty when there is none. */
	@Column(nullable = false, length = 140)
	private String summary;

	/** Markdown, rendered by the frontend; empty when there is none. */
	@Column(nullable = false, columnDefinition = "text")
	private String content;

	/** 0-based place from top to bottom inside the column. Unique per column. */
	@Column(nullable = false)
	private int position;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	/** Only for JPA, which creates instances by reflection. */
	protected Ticket() {
	}

	public Ticket(
			BoardColumn column,
			TicketType type,
			String title,
			String summary,
			String content,
			int position) {
		this.column = column;
		this.type = type;
		this.title = title;
		this.summary = summary;
		this.content = content;
		this.position = position;
	}

	/** Changes what the ticket says and what kind it is; where it is stays the same. */
	public void edit(String newTitle, String newSummary, String newContent, TicketType newType) {
		this.title = newTitle;
		this.summary = newSummary;
		this.content = newContent;
		this.type = newType;
	}

	/** Puts the ticket into a column (possibly the one it is in) at the given place. */
	public void moveTo(BoardColumn newColumn, int newPosition) {
		this.column = newColumn;
		this.position = newPosition;
	}

	public Long getId() {
		return id;
	}

	public BoardColumn getColumn() {
		return column;
	}

	public TicketType getType() {
		return type;
	}

	public String getTitle() {
		return title;
	}

	public String getSummary() {
		return summary;
	}

	public String getContent() {
		return content;
	}

	public int getPosition() {
		return position;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
