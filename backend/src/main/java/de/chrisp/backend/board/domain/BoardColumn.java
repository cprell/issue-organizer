package de.chrisp.backend.board.domain;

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

/** A column of a board, such as "To Do" or "Done". Maps the {@code board_column} table. */
@Entity
@Table(name = "board_column")
public class BoardColumn {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "board_id", nullable = false, updatable = false)
	private Board board;

	@Column(nullable = false, length = 100)
	private String name;

	/** 0-based place from left to right. Unique per board. */
	@Column(nullable = false)
	private int position;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	/** Only for JPA, which creates instances by reflection. */
	protected BoardColumn() {
	}

	public BoardColumn(Board board, String name, int position) {
		this.board = board;
		this.name = name;
		this.position = position;
	}

	public void rename(String newName) {
		this.name = newName;
	}

	public void moveTo(int newPosition) {
		this.position = newPosition;
	}

	public Long getId() {
		return id;
	}

	public Board getBoard() {
		return board;
	}

	public String getName() {
		return name;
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
