-- A ticket type such as "Bug" or "Feature". Each board has its own types.
CREATE TABLE ticket_type (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    board_id   BIGINT       NOT NULL REFERENCES board (id) ON DELETE CASCADE,
    name       VARCHAR(50)  NOT NULL,
    -- A key of a fixed palette (Java enum TypeColor), such as 'RED'. The frontend maps it to
    -- colors with enough contrast. Not checked here, so a new color needs no migration.
    color      VARCHAR(20)  NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT ck_ticket_type_name_not_blank CHECK (btrim(name) <> '')
);

-- Type names are unique per board, ignoring case, like column names.
CREATE UNIQUE INDEX uq_ticket_type_name ON ticket_type (board_id, lower(name));

-- A ticket lives in one column and has exactly one type. RESTRICT: a column or a type that
-- still has tickets cannot be deleted. The services check this first and answer 409; the
-- constraint is the safety net. Deleting a board therefore needs its tickets deleted first.
CREATE TABLE ticket (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    column_id  BIGINT        NOT NULL REFERENCES board_column (id) ON DELETE RESTRICT,
    type_id    BIGINT        NOT NULL REFERENCES ticket_type (id) ON DELETE RESTRICT,
    title      VARCHAR(200)  NOT NULL,
    content    TEXT          NOT NULL DEFAULT '',
    position   INT           NOT NULL,
    created_at TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT ck_ticket_title_not_blank CHECK (btrim(title) <> ''),
    CONSTRAINT ck_ticket_content_length CHECK (char_length(content) <= 10000),
    CONSTRAINT ck_ticket_position_non_negative CHECK (position >= 0),

    -- Same pattern as board_column: positions 0..n-1 per column, checked at commit so that a
    -- move may renumber the tickets of two columns in one transaction.
    CONSTRAINT uq_ticket_position UNIQUE (column_id, position)
        DEFERRABLE INITIALLY DEFERRED
);

-- Finds the tickets of a type, for the "type still in use" check.
CREATE INDEX ix_ticket_type_id ON ticket (type_id);

-- Start types for the one board, so tickets can be created right away.
INSERT INTO ticket_type (board_id, name, color)
SELECT id, t.name, t.color
FROM board
CROSS JOIN (VALUES ('Bug', 'RED'), ('Feature', 'GREEN'), ('Task', 'BLUE')) AS t (name, color)
WHERE board.id = 1;
