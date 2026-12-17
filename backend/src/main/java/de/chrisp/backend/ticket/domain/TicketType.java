package de.chrisp.backend.ticket.domain;

import de.chrisp.backend.board.domain.Board;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

/** A kind of ticket, such as "Bug", with the color its tickets get. Maps {@code ticket_type}. */
@Entity
@Table(name = "ticket_type")
public class TicketType {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "board_id", nullable = false, updatable = false)
	private Board board;

	@Column(nullable = false, length = 50)
	private String name;

	/** Stored as the constant's name, e.g. 'RED', not its index: reordering the enum is safe. */
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private TypeColor color;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	/** Only for JPA, which creates instances by reflection. */
	protected TicketType() {
	}

	public TicketType(Board board, String name, TypeColor color) {
		this.board = board;
		this.name = name;
		this.color = color;
	}

	public void change(String newName, TypeColor newColor) {
		this.name = newName;
		this.color = newColor;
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

	public TypeColor getColor() {
		return color;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
