package de.chrisp.backend.board;

import jakarta.validation.constraints.NotNull;
import java.util.List;

/** Every column id of the board exactly once, from left to right. */
public record ReorderColumnsRequest(@NotNull List<@NotNull Long> columnIds) {
}
