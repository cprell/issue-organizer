# Board views (saved filters)

## Goal

Each project can have a few extra views besides "Alle": named, saved filters such as "Nur Bugs" or "Features & Tasks". A view shows the same board (same columns, same order) with only the tickets that match. Built after [projects.md](projects.md).

Mode: step by step

Branch: `feature/board-views`, created from `develop` before step 1.

## Decisions (confirmed)

- **Views are saved in the database**, per board: table `board_view` (`id`, `board_id` → `board` `ON DELETE CASCADE`, `name`, unique per board case-insensitive) and the join table `board_view_type` (`view_id`, `type_id`, both `ON DELETE CASCADE`). A many-to-many relation in JPA (`@ManyToMany` with `@JoinTable`) is new in this project and worth learning. Deleting a type removes it from views silently. *Alternatives:* the filter as a JSON column (flexible for later criteria, but no foreign keys); or no saved views at all, only a filter bar that lives in the URL.
- **First filter criterion: ticket type** (a view matches tickets of any of its types). More criteria come later, each as its own join table or column. The next one is likely the assignee, once several users share a board (an own feature: users and login); it would become a join table `board_view_user` next to `board_view_type`, matching tickets of any of the chosen users. A view with no types is refused (400).
- **Filtering happens in the frontend.** `TicketService` already holds all tickets of the board; a `computed` filters them by the active view. No new ticket endpoint. *Alternative:* `GET /api/boards/{id}/tickets?typeIds=...` (needed only with many thousand tickets).
- **API** (feature package `de.chrisp.backend.view`):
  - `GET /api/boards/{boardId}/views` → 200, ordered by name
  - `POST /api/boards/{boardId}/views` `{ "name", "typeIds" }` → 201 with `Location`
  - `PATCH /api/views/{viewId}` `{ "name", "typeIds" }` → 200
  - `DELETE /api/views/{viewId}` → 204
  - A view is `{ id, boardId, name, typeIds }`. Errors: 404 unknown board or view, 400 blank name or empty/foreign type list, 409 name already used.
- **The active view is in the URL:** `/projects/:boardId/views/:viewId` (plain `/projects/:boardId` = "Alle"), so a view can be bookmarked and survives a reload.
- **UI:** tabs above the columns ("Alle", then the views). Views are created, renamed and deleted in the settings panel (name plus a checkbox per type). The column header counts the visible tickets.
- **Moving in a filtered view:** dragging works as in "Alle". The drop index counts only visible tickets, so the frontend translates it into a position in the full column (directly before the visible ticket it lands in front of, or after the last visible one). Columns can be reordered in a view too; it is the same board.
- **Creating a ticket in a view** preselects the view's first type, so the new ticket stays visible.

## Steps

- [ ] 1. Flyway `V6__create_board_view.sql`, entity `BoardView` with `@ManyToMany` types, `BoardViewRepository`; `@DataJpaTest` (also: deleting a type removes it from the view)
- [ ] 2. `BoardViewService` (list, create, update, delete, checks: types of the same board, at least one); Mockito tests
- [ ] 3. `BoardViewController` with DTOs; `@WebMvcTest`
- [ ] 4. Frontend: `BoardViewService`, route with `viewId`, tabs, filtered columns (no drag yet in views); tests
- [ ] 5. Frontend: drag and drop in a filtered view (index translation as a pure function, unit tested), create ticket preselects the type
- [ ] 6. Frontend: manage views in the settings panel (create, rename, change types, delete); tests
- [ ] 7. Wrap-up: `CLAUDE.md`, full check, pull request against `develop`

## Answers (2026-12-18)

1. Views are saved in the database: yes.
2. Join table for the filter: yes (follows from 1; also fits a later user filter).
3. Drag and drop inside a filtered view: yes.
4. Further filters: later by user, once several users share a board; for now only by type.
5. Mode: step by step.
