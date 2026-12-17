package de.chrisp.backend.ticket.domain;

/**
 * The colors a ticket type can have. Stored and sent by name ("RED"). A fixed palette instead
 * of free colors, so the frontend can pick shades whose text contrast is known to be good.
 */
public enum TypeColor {
	RED,
	ORANGE,
	YELLOW,
	GREEN,
	TEAL,
	BLUE,
	PURPLE,
	GRAY
}
