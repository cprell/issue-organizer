# Tickets

## Goal

Tickets on the board: create them in a column, move them between columns (drag and drop and keyboard), each with a title, a content text and a type. The type gives the ticket its color and shows as a small label like a GitHub label. A legend above the board lists the types, and a settings bar above the board lets the user create, rename, recolor and delete types.

Mode: all at once (each step verified; the user reviews the end result)

Branch: `feature/tickets`, created from `develop` before step 1.

## Decisions

- **Ticket types are their own table `ticket_type`, per board** (`board_id`), like columns. Configurable at run time, so not a Java enum. *Alternative:* global types for all boards (simpler, but boards will differ later).
- **The migration seeds three types for board 1:** Bug, Feature, Task. So a fresh board can create tickets at once.
- **Type names unique per board, ignoring case**, like column names.
- **Color from a fixed palette, stored as a key** (`RED`, `ORANGE`, `YELLOW`, `GREEN`, `TEAL`, `BLUE`, `PURPLE`, `GRAY`, the names of the Java enum `TypeColor`); the backend checks the key against a Java enum, the frontend maps it to Tailwind classes whose contrast passes WCAG AA. *Alternative:* free hex color (more freedom, but text contrast must be computed and can fail).
- **The type label is a pill with a colored dot and the type name** (GitHub style); the card gets a colored left border and a light tint in the type color. Color is never the only signal: the name is always written.
- **Type is required** on a ticket. `ticket.type_id` with `ON DELETE RESTRICT`: deleting a type still in use answers 409. *Alternative:* reassign tickets to another type on delete.
- **`ticket.column_id` with `ON DELETE RESTRICT`** (as planned in board-columns): deleting a column with tickets answers 409. `BoardColumnService` checks this first and throws its own `ConflictException`, so the user gets a clear message instead of a constraint error.
- **Order inside a column as `position` 0..n-1**, renumbered on every change, `UNIQUE (column_id, position) DEFERRABLE INITIALLY DEFERRED`. Same pattern as columns; a column holds few tickets. *Alternative:* gaps or LexoRank, worth it only with many tickets.
- **Moving sends target column and index:** `PUT /api/tickets/{id}/position` with `{ columnId, position }`. The service renumbers the source and the target column. *Alternative:* send the full order of both columns (like the column reorder), but a move between columns touches two lists and the single target is what a drop produces.
- **Tickets are loaded per board** (`GET /api/boards/{id}/tickets`, each ticket with `columnId` and `position`), and the frontend groups them by column. One request instead of one per column.
- **Content is plain text** (up to 10 000 characters), title up to 200. Markdown can come later.
- **Backend package `de.chrisp.backend.ticket`** with the usual sub-packages, holding both tickets and ticket types (separate services `TicketTypeService` and `TicketService`).
- **Frontend:** `TicketService` and `TicketTypeService` in `board/data/`. Components: `type-legend/` and `settings-bar/` (with `type-settings-row/`, `add-type-form/`) under `board/`; `ticket-card/`, `add-ticket-form/` and `ticket-dialog/` under `board-column/`, the only parent using them; `shared/type-label/` is used by legend, settings, card and dialog. Moves optimistic, like columns.
- **Mouse and keyboard moves:** each column's ticket list is a CDK drop list connected to the others by id (not `cdkDropListGroup`, which would also connect the column list). Each card has four arrow buttons: up/down inside the column, left/right into the next column at the same height, or at its bottom. After a move the column finds the card's arrow again by element id, because the card may now live in another column.
- **Details in a CDK Dialog** (`@angular/cdk/dialog`): it traps the focus, closes on Escape and gives the focus back. The column opens it, not the card: after a delete the card is gone, and the column puts the focus on its "add ticket" button.
- **Deleting a type needs no confirmation**: an unused type is quick to recreate, and a used one cannot be deleted (409).
- **`BoardColumnService` uses `TicketRepository`** to refuse deleting a column with tickets. The packages depend on each other's `domain` only (ticket.domain -> board.domain, board.service -> ticket.domain), so there is no cycle between layers.
- **Also added:** `GET /api/ticket-types/{typeId}` and `GET /api/tickets/{ticketId}`, the targets of the `Location` headers.

## API

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/api/boards/{boardId}/ticket-types` | – | 200, ordered by name |
| POST | `/api/boards/{boardId}/ticket-types` | `{ "name", "color" }` | 201 with `Location` |
| PATCH | `/api/ticket-types/{typeId}` | `{ "name", "color" }` | 200 |
| DELETE | `/api/ticket-types/{typeId}` | – | 204; 409 while tickets use it |
| GET | `/api/boards/{boardId}/tickets` | – | 200, ordered by column, then position |
| POST | `/api/columns/{columnId}/tickets` | `{ "title", "content", "typeId" }` | 201, appended at the end of the column |
| GET | `/api/ticket-types/{typeId}` | – | 200 |
| GET | `/api/tickets/{ticketId}` | – | 200 |
| PATCH | `/api/tickets/{ticketId}` | `{ "title", "content", "typeId" }` | 200 |
| DELETE | `/api/tickets/{ticketId}` | – | 204, the gap in the column is closed |
| PUT | `/api/tickets/{ticketId}/position` | `{ "columnId", "position" }`, position counted without the ticket | 200 |

A type is `{ id, boardId, name, color }`, a ticket `{ id, columnId, typeId, title, content, position }`. Errors: 404 unknown board, column, type or ticket; 400 invalid fields, unknown color, a type or column of another board, a position beyond the end; 409 duplicate type name, type still in use, column with tickets (`DELETE /api/columns/{id}`).

## Not checked

- Real mouse drag and drop (jsdom cannot drag; the tests fire the CDK drop event) and the look in a browser.
- An AXE run.
- `npm test` sometimes fails at start with "Vitest failed to find the runner" for all files; the next run passes. Not caused by this feature's code.

## Steps

- [x] 1. Flyway migration `V2`: `ticket_type` and `ticket` with constraints, three seeded types
- [x] 2. Entities `TicketType` (with `TypeColor` enum) and `Ticket`; repositories; repository tests
- [x] 3. `TicketTypeService`: list, create, update, delete (409 when in use); unit tests
- [x] 4. `TicketService`: list per board, create, move (renumber both columns); `BoardColumnService` refuses to delete a column with tickets (409); unit tests and an integration test that commits
- [x] 5. Controllers with record DTOs for types and tickets; `@WebMvcTest`
- [x] 6a. Frontend: `TicketTypeService`, legend above the board
- [x] 6b. Frontend: settings bar above the board to manage types (create, rename, recolor, delete)
- [x] 6c. Frontend: `TicketService`, ticket cards in the columns colored by type, form to create a ticket with a type dropdown
- [x] 6d. Frontend: move tickets by drag and drop between and within columns, and by keyboard
- [x] 6e. Backend and frontend: edit and delete tickets, view the full content
- [ ] 7. Wrap-up: `CLAUDE.md`, full check, pull request against `develop`

## Questions and answers

1. Icon on the type label? No, only the name (pill with colored dot and name).
2. Edit and delete tickets, view the full content? Yes, in this feature (step 6e).
3. Order inside a column too? Yes.
4. Settings bar? A collapsible panel above the board.
5. Mode? All at once: every step built and verified, the user reviews the end result.
