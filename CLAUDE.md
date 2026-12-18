# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

A short architecture overview for newcomers is in [docs/architecture.md](docs/architecture.md); keep it in step when the structure changes.

`gamedev-organizer` is a ticket system (a board like Jira) in a monorepo: a Spring Boot backend, an Angular frontend and a Postgres database run through Docker Compose. Done so far: several projects (an overview to create, rename and delete them; each project is one board with its own columns, types, tickets and images), the board's columns (create, rename, delete, reorder) and tickets (create, edit, delete, move within and between columns), each with a configurable ticket type that colors it, an optional short summary shown on the card, and Markdown content (editor with a formatting toolbar; task list checkboxes can be ticked in the ticket dialog; screenshots and other images pasted, dropped or picked into the text). Tickets are created and edited in wide dialogs. The frontend has a pastel look with a dark mode.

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

- `npm test` sometimes fails at start for every spec file with "Vitest failed to find the runner". It is not caused by the code: run it again (it can take several tries in a row; running the spec folders one by one with `--include` also works).
- A service or component that injects `BoardService` also starts its `httpResource` for the columns. In tests of other services (and components that only need the board id) provide a stand-in `{ provide: BoardService, useValue: { boardId: signal(1) } }`; otherwise `whenStable()` times out and `http.verify()` finds an open request.
- A new `httpResource` on the board page sends one more request in `board-page.spec.ts`; flush it there (see `flushTypes()` and `flushProjects()`).
- `BoardService.boardId` is `undefined` until the board page sets it from the route, and then the board resources send no request. A test that uses the real `BoardService` sets it first (`boardId.set(1)`, or `setInput('boardId', 1)` on `BoardPage`).
- An `httpResource`'s `value()` throws while the resource is in an error state. Check `error()` first in templates that are rendered anyway (e.g. the hidden settings panel).
- jsdom, the test environment, has no `matchMedia`; stub it with `vi.stubGlobal` (see `theme-service.spec.ts`).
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

All endpoints live under `/api`. springdoc-openapi describes them from the controllers: Swagger UI at http://localhost:8080/swagger-ui.html, the OpenAPI JSON at `/v3/api-docs` (title in `web/OpenApiConfig`). Bodies are JSON; errors are RFC 9457 problem details (`application/problem+json`) from `backend/src/main/java/de/chrisp/backend/web/ApiExceptionHandler.java`. Validation errors (400) add `errors`, a map of field name to message.

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/api/boards` | – | 200, all boards ordered by name |
| POST | `/api/boards` | `{ "name" }` | 201 with `Location`; the board gets the columns Offen, In Arbeit, Erledigt and the types Bug, Feature, Task |
| GET | `/api/boards/{boardId}` | – | 200 |
| PATCH | `/api/boards/{boardId}` | `{ "name" }` | 200 |
| DELETE | `/api/boards/{boardId}` | – | 204, deletes its tickets, columns, types and images too |
| GET | `/api/boards/{boardId}/columns` | – | 200, columns ordered by position |
| POST | `/api/boards/{boardId}/columns` | `{ "name" }` | 201 with `Location`, column appended at the end |
| PUT | `/api/boards/{boardId}/columns/order` | `{ "columnIds": [...] }`, every column of the board exactly once | 200, columns in the new order |
| GET | `/api/columns/{columnId}` | – | 200 |
| PATCH | `/api/columns/{columnId}` | `{ "name" }` | 200 |
| DELETE | `/api/columns/{columnId}` | – | 204; 409 while the column has tickets |
| GET | `/api/boards/{boardId}/ticket-types` | – | 200, ordered by name |
| POST | `/api/boards/{boardId}/ticket-types` | `{ "name", "color" }` | 201 with `Location` |
| GET | `/api/ticket-types/{typeId}` | – | 200 |
| PATCH | `/api/ticket-types/{typeId}` | `{ "name", "color" }` | 200 |
| DELETE | `/api/ticket-types/{typeId}` | – | 204; 409 while tickets use it |
| GET | `/api/boards/{boardId}/tickets` | – | 200, ordered by column, then position |
| POST | `/api/columns/{columnId}/tickets` | `{ "title", "summary", "content", "typeId" }`, summary and content optional | 201 with `Location`, ticket appended at the bottom |
| GET | `/api/tickets/{ticketId}` | – | 200 |
| PATCH | `/api/tickets/{ticketId}` | `{ "title", "summary", "content", "typeId" }`, summary and content optional | 200 |
| DELETE | `/api/tickets/{ticketId}` | – | 204 |
| PUT | `/api/tickets/{ticketId}/position` | `{ "columnId", "position" }`, position counted without the ticket | 200 |
| POST | `/api/boards/{boardId}/images` | multipart form, field `file` (PNG, JPEG, GIF or WebP, at most 10 MB) | 201 with `Location` and `{ id, url }` |
| GET | `/api/images/{imageId}` | – | 200, the bytes with their content type, `Cache-Control: max-age=31536000, public, immutable`, `X-Content-Type-Options: nosniff` |

A board is `{ id, name }` (name up to 100 characters, unique case-insensitive), a column `{ id, boardId, name, position }`, a ticket type `{ id, boardId, name, color }` with `color` one of `RED, ORANGE, YELLOW, GREEN, TEAL, BLUE, PURPLE, GRAY` (Java enum `TypeColor`), a ticket `{ id, columnId, typeId, title, summary, content, position }` (title up to 200, summary up to 140, content up to 10 000 characters; a missing summary or content is stored as `""`). The summary is plain text; the content is Markdown, stored raw and rendered by the frontend.

Errors: 404 unknown board, column, type, ticket or image; 400 invalid fields, an unknown color, an empty file or one that is no allowed image (checked by its first bytes, not its name or content type), an incomplete column order, a type or column of another board, a ticket position beyond the end; 409 a board name already used, a column or type name already used on the board (case-insensitive), a type still used by tickets, a column that still has tickets, or a database constraint hit by a concurrent change; 413 an upload over 10 MB (Spring's multipart limit in `application.yaml`, answered by the base class of `ApiExceptionHandler`). The UI calls a board a project; code, tables and API keep `board`. The first migration creates board 1 ("Board"), the second gives it the types Bug, Feature and Task. `BoardService` deletes a board's tickets before the board (they block their columns and types with `ON DELETE RESTRICT`); the database deletes columns, types and images with it (`ON DELETE CASCADE`).

Images (table `image`, `bytea`) belong to the board, not to a ticket: they are uploaded while the text is written, often before the ticket exists, and the Markdown `![name](/api/images/7)` is the only link. An image whose text is deleted stays as an orphan; there is no cleanup yet.

## Code structure and conventions

Backend:
- Packages by feature, with layer sub-packages inside each feature. Boards and columns live in `de.chrisp.backend.board`, ticket types and tickets in `de.chrisp.backend.ticket`, images in `de.chrisp.backend.image`, each with `domain` (entities, repositories), `service`, `exception`, `web` (controller) and `web.dto` (request and response records). A new feature gets its own package with the same layout. Features may use each other's `domain` (e.g. `BoardColumnService` asks `TicketRepository` whether a column is empty, `BoardService` creates the default types through `TicketTypeRepository`), not each other's services. Classes used across sub-packages must be `public`.
- Cross-cutting code: `de.chrisp.backend.web` (`ApiExceptionHandler`) and `de.chrisp.backend.shared.exception`.
- Tests mirror the main packages (`board/service/BoardColumnServiceTest`, ...).
- Controllers take and return Java records (DTOs), never entities. Services hold the logic and the transactions (`@Transactional`) and throw their own exceptions, each extending one of the abstract base classes in `shared.exception`: `NotFoundException` (404), `InvalidInputException` (400) or `ConflictException` (409). `ApiExceptionHandler` knows only these three, so a new feature needs no change there. `spring.jpa.open-in-view` is off, so load what a response needs inside the service.
- Entities have no setters; they change through methods such as `rename` and `moveTo`, and Hibernate saves the change at commit.
- Column positions (per board) and ticket positions (per column) are 0, 1, 2, ... without gaps. Every change renumbers the affected list; a ticket move renumbers the column it leaves and the one it enters. The unique constraints on `(board_id, position)` and `(column_id, position)` are `DEFERRABLE INITIALLY DEFERRED`, so it is checked at commit and a reorder may hold duplicates in between. A test of this must commit: `@DataJpaTest` rolls back and never checks it.
- Never edit a migration that is committed: Flyway stores a checksum and refuses to start. Add the next `V3__...` instead. Locally, `docker compose down -v` resets the database.
- Tests: Mockito unit tests for services, `@WebMvcTest` for controllers, `@DataJpaTest` and `@SpringBootTest` with Testcontainers for database behaviour.

Frontend (`frontend/src/app/board/`): one folder per component (`board-page/`, `board-column/`, `settings-panel/`; child components used by only one parent sit in its folder), `data/` for the services and models, `shared/` for code used by several components (`type-label/`, `type-colors.ts`, `markdown/`, form schemas and error texts). App-wide code outside the board sits next to it in `frontend/src/app/` (`projects/`: `data/` with `Project`, `ProjectService` and the name schema, `projects-page/` with `project-card/`; `theme/`: `ThemeService`, `ThemeToggle`; `toast/`: `ToastService`, `ToastHost`).
- Routes (`app.routes.ts`, both pages lazy loaded): `/projects` is the overview `ProjectsPage` (the projects as cards; a card links to its board and renames or deletes the project in place), `/projects/:boardId` the `BoardPage`; `''`, the old `/board` and unknown paths redirect to `/projects`. `withComponentInputBinding()` hands `:boardId` to `BoardPage` as an input; an `effect` copies it into `BoardService.boardId`, and closing the page sets it back to `undefined`. The board resources build their URLs with `boardUrl(boardId, path)`, which gives `undefined` (no request) without a board.
- `ProjectService` holds all projects in an `httpResource` on `/api/boards`, kept sorted by name after local changes. The board page takes the project name for its header from it; an unknown project shows up as a 404 of the columns ("Dieses Projekt gibt es nicht.").
- `BoardService`, `TicketTypeService` and `TicketService` each hold their list for the current board in an `httpResource` and update it locally instead of reloading. Moves are optimistic: the list changes first, and on a failed save the service reloads the saved state. `TicketService.byColumn` groups the tickets per column.
- `BoardPage` shows a header with a link back to the projects, the project name, the theme toggle and the "Einstellungen" button, the collapsible `SettingsPanel` (new column, ticket types as a grid of small cards) and the columns as a horizontal CDK drop list. It also shows the alerts when columns, ticket types or tickets cannot be loaded. `BoardColumn` shows one column: a header (drag handle, name, ticket count, rename and delete as icon buttons) set off by a divider, its tickets as a CDK drop list connected by id to the other columns' lists, and a "+ Ticket hinzufügen" button. It opens two wide CDK Dialogs: `CreateTicketDialog` for a new ticket (closes after saving) and `TicketDialog` to view, edit or delete one. Forms use Signal Forms.
- Markdown: `shared/markdown/markdown.ts` (`renderMarkdown()`) parses GitHub Flavored Markdown with `marked` (single line breaks kept, raw HTML shown as text) and always cleans the result with `DOMPurify`; never put user text into `[innerHTML]` any other way. `MarkdownView` shows it with the Tailwind typography plugin (`prose`); `MarkdownEditor` is a Signal Forms control (`FormValueControl<string>`, bound with `[formField]`) with a "Schreiben / Vorschau" switch and a formatting toolbar (Ctrl+B / Ctrl+I). The toolbar's edits are pure functions on text and selection in `markdown-format.ts`. The card shows only the summary, never the content.
- Images: `MarkdownEditor` uploads pasted, dropped or picked image files through `ImageService` (in `data/`), one placeholder per upload (`uploadPlaceholder`, `insertBlock`, `replacePlaceholder` in `markdown-format.ts`), and reports failures as toasts. `renderMarkdown` wraps every image in a link to itself (new tab).
- Task lists: `renderMarkdown(text, { clickableTasks: true })` enables the checkboxes and numbers them (`data-task-index`) after DOMPurify; only the ticket dialog's `MarkdownView` uses it (`[tasksClickable]`, output `taskToggled`). `toggleTask()` in `markdown-tasks.ts` flips the n-th task in the raw text, counting as marked does (fenced code skipped), and `TicketService.updateContent` saves it optimistically.
- Colors: never use Tailwind's palette (`slate-700`, `blue-600`) in templates. Every color is a token in the `@theme` block of `frontend/src/styles.css`, named by purpose (`canvas`, `surface`, `card`, `line`, `ink`, `ink-muted`, `accent`, `focus`, `danger…`, `type-<color>-fill/-mark/-ink`), and used as a class (`bg-surface`, `text-ink`). A new color needs a light value in `@theme` and a dark value under `.dark` in the same file. Transparent buttons hover with `hover:bg-ink/10`.
- Dark mode: the class `dark` on `<html>` switches the token values, so templates need no `dark:` classes (exception: `dark:prose-invert` for Markdown). `ThemeService` follows the system setting until the user toggles and keeps the choice in `localStorage` (`theme`); an inline script in `index.html` applies the same rule before the first paint.
- Type colors come from a fixed palette; `type-colors.ts` writes every Tailwind class out in full (Tailwind finds classes by scanning the source). A type is always shown with its name, never by color alone.
- Icons are small inline SVGs with `stroke="currentColor"` and `aria-hidden="true"`; the button carries a German `aria-label` and `title`. No icon library.
- The UI text is German, code and comments are English. Error messages come from the HTTP status, not from the backend's English `detail`.
- Errors: an input error shows at its field as a red border only (message `sr-only`, see `frontend/CLAUDE.md`), and only after the field was touched or the form submitted. Every failure reported by the server (a refused save, delete or move, an unreachable backend) goes to `ToastService.error()`: a toast at the bottom right, above open dialogs, closing after 5 s (a progress bar shows the time left) or by its button. A form's submission action returns `undefined` after a server error, so the field is not marked. Only the load errors of the board and projects pages (with "Erneut versuchen") stay in the page. Tests read the messages from `TestBed.inject(ToastService).toasts()`.
- Accessibility is kept to cheap basics (semantic HTML, labels, visible focus, keyboard-friendly forms and dialogs), see `frontend/CLAUDE.md`. Columns and tickets are moved by mouse only.
- Tests use `HttpTestingController` for HTTP, or stand-in services (and a stand-in `Dialog`) for components.

## Working with the owner

The owner is an experienced software developer. This project is where they deepen their knowledge of Spring Boot, Angular and Postgres and try out an agentic workflow (planning with an agent, project skills, reviews). They stay in control of the code: every change should be easy to follow and review.

- Talk to the owner in German. Write code, comments, commit messages and docs in English.
- Keep explanations short and on a senior level: say what happens and what was done, skip the basics. Explain a decision only when it matters, in one line (why, and the alternative if useful); details belong in code comments.
- Plan before coding anything larger than a small fix, and ask about decisions that are the owner's to make, each with a recommendation.
- Keep changes small enough to read in one sitting. The owner reviews and commits; do not commit unless asked.
- The owner works on several machines. Anything a future session needs (conventions, plans, preferences) belongs in the repo: this file, `docs/plans/`, `.claude/skills/`. Local agent memory does not travel between machines.

## Working on features

Features are planned in `docs/plans/<feature>.md` and built one step at a time with the project skill `/feature-step` (`.claude/skills/feature-step/SKILL.md`): one layer per step with its tests, a full check, then a stop so the owner can review and commit.

Reviews go through the project skill `/review` (`.claude/skills/review/SKILL.md`): it runs the built-in `code-review` and reports the findings in German.

## Git related
- When creating a pullrequest refer to develop branch
- Later down the line releases that are going to be deployed will be merged to master