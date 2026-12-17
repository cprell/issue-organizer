-- A board groups columns (and, later, tickets).
CREATE TABLE board (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT ck_board_name_not_blank CHECK (btrim(name) <> '')
);

-- "column" is a reserved word in SQL, hence "board_column".
CREATE TABLE board_column (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    board_id   BIGINT       NOT NULL REFERENCES board (id) ON DELETE CASCADE,
    name       VARCHAR(100) NOT NULL,
    position   INT          NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT ck_board_column_name_not_blank CHECK (btrim(name) <> ''),
    CONSTRAINT ck_board_column_position_non_negative CHECK (position >= 0),

    -- No two columns of a board share a position. Checked at commit, not per
    -- statement, so a reorder may swap positions inside one transaction.
    -- Its index starts with board_id, so it also serves lookups by board.
    CONSTRAINT uq_board_column_position UNIQUE (board_id, position)
        DEFERRABLE INITIALLY DEFERRED
);

-- Column names are unique per board, ignoring case ("Done" vs. "done").
CREATE UNIQUE INDEX uq_board_column_name ON board_column (board_id, lower(name));

-- Until boards can be managed in the UI, there is exactly one.
INSERT INTO board (name) VALUES ('Board');
