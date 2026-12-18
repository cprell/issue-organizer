-- An optional short text that the card shows instead of the content. Plain text, no Markdown.
-- Empty means "no summary", like an empty content. VARCHAR(140) already limits the length.
ALTER TABLE ticket
    ADD COLUMN summary VARCHAR(140) NOT NULL DEFAULT '';
