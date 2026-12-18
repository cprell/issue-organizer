-- An uploaded image (a screenshot), shown inline in a ticket's Markdown content through
-- /api/images/{id}. It belongs to the board, not to a ticket: it is uploaded while the text is
-- written, often before the ticket exists, and the Markdown text is the only link to it.
-- Images never change, so the table has no updated_at.
CREATE TABLE image (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    board_id     BIGINT       NOT NULL REFERENCES board (id) ON DELETE CASCADE,
    -- The MIME type the GET answers with. The service sets it from the file's first bytes.
    -- Only formats a browser shows as a plain picture; no SVG, which can carry scripts.
    content_type VARCHAR(20)  NOT NULL,
    -- BYTEA keeps the bytes in the row (Postgres moves large values out of line by itself).
    data         BYTEA        NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT ck_image_content_type
        CHECK (content_type IN ('image/png', 'image/jpeg', 'image/gif', 'image/webp')),
    -- 10 MB, the upload limit of the service; the constraint is the safety net.
    CONSTRAINT ck_image_size CHECK (octet_length(data) BETWEEN 1 AND 10485760)
);

-- Finds the images of a board, for ON DELETE CASCADE and a later cleanup of unused images.
CREATE INDEX ix_image_board_id ON image (board_id);
