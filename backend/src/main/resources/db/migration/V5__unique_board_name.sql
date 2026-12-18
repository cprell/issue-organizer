-- Boards are shown as projects and chosen by name, so two boards may not share a name,
-- ignoring case ("Game" vs. "game"), like column and type names within a board.
CREATE UNIQUE INDEX uq_board_name ON board (lower(name));
