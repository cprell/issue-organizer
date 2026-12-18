# Several projects

## Goal

The app holds several projects ("Projekt 1", "Projekt 2", ...), each with its own board: columns, ticket types, tickets and images. A start page lists the projects; a project can be created, renamed and deleted, and opening one shows its board.

Mode: step by step for steps 1–3 (backend), all at once for steps 4–6 (frontend)

Branch: `feature/projects`, created from `develop` before step 1.

## Decisions (confirmed)

- **A project is a board (1:1).** The table `board` already owns columns, types, tickets (through columns) and images, so no new table is needed. The UI says "Projekt", the code and API keep `board`. *Alternatives:* rename everything to `project` (big churn, a migration renaming the table, all URLs change), or a new `project` table that holds several boards (only worth it if one project needs several boards).
- **Project names are unique**, case-insensitive (like column and type names): a unique index on `lower(name)` in a new migration `V5`. Up to 100 characters (existing column).
- **A new project starts with defaults:** the columns "Offen", "In Arbeit", "Erledigt" and the types of the first board (Bug `RED`, Feature `GREEN`, Task `BLUE`, as in `V2`), created by the service in the same transaction. They are fixed defaults in code, not copied from board 1 at runtime, since board 1 may be renamed, changed or deleted. *Alternative:* an empty project (the user first has to create columns and types before the first ticket).
- **Deleting a project deletes everything in it** (tickets, columns, types, images) after a confirmation dialog. `ticket` refers to `board_column` and `ticket_type` with `ON DELETE RESTRICT`, so the service deletes the tickets first, then the board (columns, types and images go by `ON DELETE CASCADE`). *Alternative:* refuse with 409 while the project has tickets (safer, but emptying a project by hand is tedious).
- **API** (new `BoardController`, `BoardService` in `de.chrisp.backend.board`):
  - `GET /api/boards` → 200, ordered by name
  - `POST /api/boards` `{ "name" }` → 201 with `Location`
  - `GET /api/boards/{boardId}` → 200
  - `PATCH /api/boards/{boardId}` `{ "name" }` → 200
  - `DELETE /api/boards/{boardId}` → 204
  - A board is `{ id, name }`. Errors: 404 unknown board, 400 blank or too long name, 409 name already used.
- **Routing:** `/projects` (start page, `''` redirects there) and `/projects/:boardId` (the board page). `BoardService.boardId` follows the route parameter (component input binding), so `TicketService`, `TicketTypeService` and `ImageService` switch with it, without change. An unknown id shows the load error with a link back to the overview.
- **Start page** `ProjectsPage`: the projects as a grid of cards (name, link to the board), a "+ Projekt" form. Rename and delete sit on the card (icon buttons, like columns). The board header shows the project name and a link "← Projekte".

## Changes while coding

- Step 2: tickets are deleted with the derived `TicketRepository.deleteByColumnBoardId`, which loads them and deletes one by one; fine for a board's few hundred tickets, and Hibernate runs these deletes before the board's. The default columns and types are constants in `BoardService`; a name taken by a concurrent create still hits `uq_board_name` and becomes a 409.
- Steps 4–6: `BoardService.boardId` starts `undefined` (no request until a board page sets it from the route, via an `effect`) and goes back to `undefined` when the page closes, so the next project does not show the last one's lists while loading. The three board resources build their URL with the exported function `boardUrl(boardId, path)`; the stand-in `{ boardId: signal(1) }` in tests still works.
- Steps 4–6: the frontend speaks of projects: `src/app/projects/` holds `data/` (`Project`, `ProjectService` on `/api/boards`, name schema and error texts) and `projects-page/` with its `project-card/`. The board page reads the project name from `ProjectService.projects` (one more request in `board-page.spec.ts`, see `flushProjects()`); an unknown id shows "Dieses Projekt gibt es nicht." from the columns' 404.
- Steps 4–6: deleting asks inside the card (like deleting a column), not in a CDK dialog: same pattern as the rest of the board, less code. The old address `/board` and unknown ones redirect to `/projects`.

## Steps

- [x] 1. Flyway `V5__unique_board_name.sql`, `Board.rename()`, `BoardRepository` queries (ordered list, name exists); `@DataJpaTest`
- [x] 2. `BoardService`: list, get, create (with default columns and types), rename, delete (tickets first); Mockito tests and an integration test for create and delete against the database
- [x] 3. `BoardController` with DTOs; `@WebMvcTest`
- [x] 4. Frontend: routes `/projects/:boardId`, `BoardService.boardId` from the route, header with project name and back link; component tests
- [x] 5. Frontend: `ProjectService` and `ProjectsPage` (list, create); tests
- [x] 6. Frontend: rename and delete a project (confirmation dialog); tests
- [x] 7. Wrap-up: `CLAUDE.md` (state, API, routes), full check, pull request against `develop`

## Answers (2026-12-18)

1. Project = board, UI "Projekt", code keeps `board`: yes.
2. Defaults for a new project: yes; the types as on the current board (Bug, Feature, Task).
3. Deleting a project deletes everything in it, after confirmation: yes.
4. Mode: backend step by step, frontend steps 4–6 all at once.
