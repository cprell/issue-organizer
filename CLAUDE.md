# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

`gamedev-organizer` is a ticket system (a board like Jira) in a monorepo: a Spring Boot backend, an Angular frontend and a Postgres database run through Docker Compose. The first feature is the board's columns: create, rename, delete and reorder. Tickets come next and will belong to a column.

Layout:
- `backend/`: Spring Boot 4.2, Java 25, Maven (wrapper included). Package `de.chrisp.backend`. Uses Spring Web MVC, Spring Data JPA, Flyway and Bean Validation.
- `frontend/`: Angular 22 with standalone components, Tailwind CSS 4, Vitest for unit tests, ESLint and Prettier. Has its own [frontend/CLAUDE.md](frontend/CLAUDE.md) with Angular and TypeScript coding rules; follow it for frontend work.
- `compose.yaml`: starts only Postgres 17 for now. The apps run on the host.

## Commands

Start the database first (from the repo root): `docker compose up -d`

Backend (run in `backend/`; `./mvnw` works in Git Bash, use `mvnw.cmd` in PowerShell or cmd):
- Run: `./mvnw spring-boot:run`
- Build: `./mvnw package`
- All tests: `./mvnw test`
- One test class: `./mvnw test -Dtest=BackendApplicationTests`
- One test method: `./mvnw test -Dtest=BackendApplicationTests#contextLoads`

Backend tests that touch the database get a throwaway Postgres 17 from Testcontainers (`src/test/java/de/chrisp/backend/TestcontainersConfiguration.java`, pulled in with `@Import`). Docker must be running; the compose database is not used by tests. `@DataJpaTest` classes also need `@AutoConfigureTestDatabase(replace = NONE)`, or Spring swaps in an in-memory database.

Frontend (run in `frontend/`, after `npm install`):
- Dev server: `npm start` (http://localhost:4200)
- Build: `npm run build` (output in `dist/`)
- Lint: `npm run lint`
- All tests: `npm test` (watches for changes; add `-- --watch=false` for a single run)
- One spec file: `npx ng test --include src/app/board/data/board-service.spec.ts`
- Format: `npx prettier --write .` (100-character lines, single quotes)

## Known pitfalls

- `npm test` sometimes fails at start for every spec file with "Vitest failed to find the runner". It is not caused by the code: run it again.
- A service or component that injects `BoardService` also starts its `httpResource` for the columns. In tests of other services (and components that only need the board id) provide a stand-in `{ provide: BoardService, useValue: { boardId: signal(1) } }`; otherwise `whenStable()` times out and `http.verify()` finds an open request.
- A new `httpResource` on the board page sends one more request in `board-page.spec.ts`; flush it there (see `flushTypes()`).
- Signal Forms bind `<select>` and `<textarea>` as strings. Keep ids as strings in the form model and convert on submit.
- To test that a foreign key refuses a delete, use plain SQL (`JdbcTemplate`): Hibernate stops the delete itself before the database sees it.
- `ticket` references `board_column` and `ticket_type` with `ON DELETE RESTRICT`, so a test that deletes its board must delete the tickets first (see `TicketServiceIntegrationTest`).
- When checking the running app, wait until the backend answers on port 8080 itself. The dev proxy on 4200 answers 502 while the backend is still starting.
- On Windows, stopping `./mvnw spring-boot:run` or `ng serve` leaves the Java or Node process running: stop it by the PID listening on 8080 or 4200.

## How the services connect

| Service | Port | Notes |
|---|---|---|
| Postgres (`db` in `compose.yaml`) | 5432 | database, user and password are all `tickets`; data kept in the `pgdata` volume |
| Backend | 8080 (Spring Boot default) | connects to Postgres via `backend/src/main/resources/application.yaml` |
| Frontend dev server | 4200 | forwards `/api/*` to the backend via `frontend/proxy.conf.json`, so the frontend calls relative URLs and needs no CORS |

Database schema: Hibernate runs with `ddl-auto: validate`, so it never creates or changes tables. Every schema change needs a Flyway migration in `backend/src/main/resources/db/migration/` (named `V1__description.sql`, `V2__...`). Each JPA entity must match the tables those migrations create, or the backend fails at startup.

## API

All endpoints live under `/api`. Bodies are JSON; errors are RFC 9457 problem details (`application/problem+json`) from `backend/src/main/java/de/chrisp/backend/web/ApiExceptionHandler.java`. Validation errors (400) add `errors`, a map of field name to message.

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/api/boards/{boardId}/columns` | – | 200, columns ordered by position |
| POST | `/api/boards/{boardId}/columns` | `{ "name" }` | 201 with `Location`, column appended at the end |
| PUT | `/api/boards/{boardId}/columns/order` | `{ "columnIds": [...] }`, every column of the board exactly once | 200, columns in the new order |
| GET | `/api/columns/{columnId}` | – | 200 |
| PATCH | `/api/columns/{columnId}` | `{ "name" }` | 200 |
| DELETE | `/api/columns/{columnId}` | – | 204 |

A column is `{ id, boardId, name, position }`. Errors: 404 unknown board or column, 400 invalid name or incomplete order, 409 name already used on the board (case-insensitive) or a database constraint hit by a concurrent change. There is one board (id 1), created by the first migration; boards cannot be managed through the API yet.

## Code structure and conventions

Backend:
- Packages by feature, with layer sub-packages inside each feature. Boards and columns live in `de.chrisp.backend.board`: `domain` (entities, repositories), `service`, `exception`, `web` (controller) and `web.dto` (request and response records). A new feature such as tickets gets its own package with the same layout. Classes used across sub-packages must be `public`.
- Cross-cutting code: `de.chrisp.backend.web` (`ApiExceptionHandler`) and `de.chrisp.backend.shared.exception`.
- Tests mirror the main packages (`board/service/BoardColumnServiceTest`, ...).
- Controllers take and return Java records (DTOs), never entities. Services hold the logic and the transactions (`@Transactional`) and throw their own exceptions, each extending one of the abstract base classes in `shared.exception`: `NotFoundException` (404), `InvalidInputException` (400) or `ConflictException` (409). `ApiExceptionHandler` knows only these three, so a new feature needs no change there. `spring.jpa.open-in-view` is off, so load what a response needs inside the service.
- Entities have no setters; they change through methods such as `rename` and `moveTo`, and Hibernate saves the change at commit.
- Column positions are 0, 1, 2, ... without gaps. Every change renumbers the board's columns. The unique constraint on `(board_id, position)` is `DEFERRABLE INITIALLY DEFERRED`, so it is checked at commit and a reorder may hold duplicates in between. A test of this must commit: `@DataJpaTest` rolls back and never checks it.
- Never edit a migration that is committed: Flyway stores a checksum and refuses to start. Add `V2__...` instead. Locally, `docker compose down -v` resets the database.
- Tests: Mockito unit tests for services, `@WebMvcTest` for controllers, `@DataJpaTest` and `@SpringBootTest` with Testcontainers for database behaviour.

Frontend (`frontend/src/app/board/`): one folder per component (`board-page/`, `board-column/`, `add-column-form/`; child components used by only one parent sit in its folder), `data/` for the service and the `Column` model, `shared/` for code used by several components.
- `BoardService` holds the columns of the current board in an `httpResource` and offers create, rename, move and delete. It updates the loaded list locally instead of reloading. Moves are optimistic: the list changes first, and on a failed save the service reloads the saved order.
- `BoardPage` (route `/board`, lazy loaded) shows the columns as a CDK drop list; `BoardColumn` shows one column with its move, rename and delete buttons and switches to its children `ColumnRenameForm` and `ColumnDeleteConfirm`; `AddColumnForm` creates columns. Forms use Signal Forms; shared validation and error texts are in `column-name.ts`.
- The UI text is German, code and comments are English. Error messages come from the HTTP status, not from the backend's English `detail`.
- Every action works with the keyboard (move buttons next to the drag handle), and focus is put back deliberately after an element disappears or moves.
- Tests use `HttpTestingController` for HTTP, or a stand-in `BoardService` for components.

## Working with the owner

This is a learning project. The owner builds it to learn Java and Spring Boot, Angular, databases, and working with a coding agent (including writing skills). Their understanding of the code matters more than speed.

- Talk to the owner in German. Write code, comments, commit messages and docs in English.
- Keep explanations short: say what happens and what was done. Explain a decision only when it matters, in one line (why, and the alternative if useful); details belong in code comments.
- Plan before coding anything larger than a small fix, and ask about decisions that are the owner's to make, each with a recommendation.
- Keep changes small enough to read in one sitting. The owner reviews and commits; do not commit unless asked.
- The owner works on several machines. Anything a future session needs (conventions, plans, preferences) belongs in the repo: this file, `docs/plans/`, `.claude/skills/`. Local agent memory does not travel between machines.

## Working on features

Features are planned in `docs/plans/<feature>.md` and built one step at a time with the project skill `/feature-step` (`.claude/skills/feature-step/SKILL.md`): one layer per step with its tests, a full check, then a stop so the owner can review and commit.

Reviews go through the project skill `/review` (`.claude/skills/review/SKILL.md`): it runs the built-in `code-review` and reports the findings in German.

## Git related
- When creating a pullrequest refer to develop branch
- Later down the line releases that are going to be deployed will be merged to master