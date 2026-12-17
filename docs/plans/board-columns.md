# Board columns

## Goal

A board like Jira's with columns that can be created, renamed, deleted and reordered. Tickets come later and will belong to a column, so the data model must leave room for them.

## Decisions

- **A `board` table now**, with one board created by the migration; the UI shows only that board. Moving columns onto boards later would be an awkward migration. *Alternative:* columns without a board (simpler now, costly later).
- **Order as an integer `position`, renumbered 0..n-1 on every change.** A board has few columns, so rewriting all positions is cheap and easy to follow. *Alternatives:* gaps (10, 20, 30) or LexoRank, worth it later for tickets; a linked list (hard to query).
- **`UNIQUE (board_id, position) DEFERRABLE INITIALLY DEFERRED`**: checked at commit, so a reorder may swap positions inside one transaction.
- **Column names unique per board, ignoring case** (unique index on `lower(name)`).
- **IDs `BIGINT GENERATED ALWAYS AS IDENTITY`.** *Alternative:* UUIDs.
- **Table `board_column`**, because `column` is reserved in SQL.
- **Tickets later:** `ticket.column_id` with `ON DELETE RESTRICT`; deleting a column with tickets answers 409.
- **Packages by feature** (`de.chrisp.backend.board`). *Alternative:* by layer.
- **API under `/api`**, reached through the Angular dev proxy. *Alternative:* CORS.
- **Reorder sends the full order** (`PUT .../columns/order` with all ids), which is what drag and drop produces and is idempotent. *Alternative:* `PATCH` one position.
- **Tests in every step**, with Testcontainers for the database.

## Steps

- [x] 1. Flyway migration: `board`, `board_column`, constraints, one board
- [x] 2. Entities `Board`, `BoardColumn`; repositories; Testcontainers setup; repository tests
- [x] 3. `BoardColumnService`: create, rename, delete, reorder; Mockito unit tests; integration test that commits
- [x] 4. REST controller with record DTOs, Bean Validation, problem details (404, 400, 409); `@WebMvcTest`
- [x] 5. (folded into each step: tests)
- [x] 6a. Frontend: proxy, `BoardService` with `httpResource`, board page showing columns, form to add one
- [x] 6b. Frontend: rename inline, delete with confirmation
- [x] 6c. Frontend: reorder by drag and drop (Angular CDK) and move buttons
- [x] 7. Wrap-up: `CLAUDE.md`, full check, pull request against `develop` (#2)

## Questions and answers

- One board in the UI, table for many? Yes.
- Duplicate column names? Not allowed, ignoring case.
- Tests per step or at the end? Per step.
- Test database? Testcontainers.
- Who writes the code? Claude writes it fully and explains it; the user reads and commits.
