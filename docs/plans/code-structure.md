# Code structure

## Goal

Split the flat feature folders (`board/` in the backend with 15 classes, `board/` in the frontend with 13 files) into sub-folders, so a reader finds a class by its role and sees at a glance what belongs together. Behaviour, API and database stay exactly the same; the existing tests prove it after every step.

## Decisions

- **Keep packages by feature, add layer sub-packages inside the feature** (backend):
  ```
  board/
    domain/      Board, BoardColumn, BoardRepository, BoardColumnRepository
    service/     BoardColumnService
    exception/   BoardNotFoundException, ColumnNotFoundException, ... (5)
    web/         BoardColumnController
    web/dto/     ColumnResponse, CreateColumnRequest, RenameColumnRequest, ReorderColumnsRequest
  ```
  Tickets will get their own `ticket/` feature with the same inner layout. *Alternatives:* packages by layer at the top (`controller/`, `service/`, ...), which scatters one feature across the whole tree; or leaving it flat, which gets crowded as soon as tickets arrive.
- **Cost of sub-packages:** in Java each sub-package is its own package, so classes that talk across them must be `public`. Almost all of them already were; step 1 had to make two package-private members public: `BoardColumnService.MAX_NAME_LENGTH` (used by the request DTOs) and `ColumnResponse.from` (used by the controller). Package-private encapsulation inside a feature is given up; at this size readability is worth more.
- **Tests mirror the main packages** (`board/service/BoardColumnServiceTest`, ...), the usual Maven convention, so a test sits next to what it tests in the IDE's tree.
- **Frontend: one folder per component, plus a `data/` folder** (Angular style guide: organize by feature, keep a component's files together, avoid generic folders like `components/`):
  ```
  board/
    board-page/        board-page.ts, .html, .spec.ts
    board-column/      board-column.ts, .html, .spec.ts
    add-column-form/   add-column-form.ts, .spec.ts
    data/              board-service.ts, .spec.ts, column.ts
    shared/            column-name.ts (form schema and error texts used by both forms)
  ```
  *Alternative:* `components/` and `services/` folders, which group by kind of file instead of by what the code does.
- **Abstract base exceptions in `de.chrisp.backend.shared.exception`**: `NotFoundException` (404), `InvalidInputException` (400), `ConflictException` (409). Feature exceptions extend them, `ApiExceptionHandler` handles only the three. Abstract, so code throws a specific subclass that names the problem. They describe what went wrong, not HTTP, so the service stays free of web code. *Alternatives:* `@ResponseStatus` on each exception or Spring's `ErrorResponseException` (puts HTTP status codes into the service layer); listing each exception in the handler (grows with every feature).
- **`BoardColumn` split into two children**, in sub-folders of `board-column/` because only it uses them: `ColumnRenameForm` (the inline form) and `ColumnDeleteConfirm` (the question and the delete call). `BoardColumn` keeps the buttons and one `mode` signal (`buttons`, `renaming`, `confirmingDelete`) instead of two booleans that could both be true. It also keeps the focus handling, because the buttons it focuses are its own. Each child focuses its own first element on creation. *Alternatives:* a third child for the button row (the parent would then have to reach into it to put the focus back); siblings in `board/` (they would look usable elsewhere).
- **The rename form's model is a `linkedSignal` of the column's name**, because inputs are not set in the constructor. It depends on a `computed` of the name only, not on the `Column` object, so a move elsewhere on the board does not wipe what the user typed (covered by a test).
- **Move with `git mv`**, so Git shows renames and `git log --follow` keeps the history of each file.
- **One commit per step**, moves without other edits where possible, so the diff is easy to review.

## Steps

- [x] 1. Backend: move classes and tests into `domain`, `service`, `exception`, `web`, `web/dto`; fix imports; `./mvnw test`
- [x] 2. Backend: base exceptions so `ApiExceptionHandler` no longer lists each feature exception
- [x] 3. Frontend: folder per component, `data/`, `shared/`; fix imports and the lazy route; tests, lint, build
- [x] 4. Frontend: split `BoardColumn` into `ColumnRenameForm` and `ColumnDeleteConfirm` (done together with step 3, as the user asked)
- [ ] 5. Wrap-up: `CLAUDE.md` layout and conventions, full check, pull request against `develop`

## Questions and answers

- Branch? New branch `refactor/code-structure` from `origin/develop` (PR #2 is merged). Yes.
- Step 2, base exceptions? Yes.
- Step 4, split `BoardColumn`? Yes, as its own step after the moves.
