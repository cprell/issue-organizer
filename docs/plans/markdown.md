# Markdown in tickets

## Goal

Ticket content can be formatted with Markdown, as in GitHub Projects: headings, bold and italic, lists, task lists, links, code, quotes and tables. The dialog shows the content rendered, and the forms that write it get a "Schreiben / Vorschau" switch. A ticket also gets an optional short summary, which the card shows instead of the start of the content.

Mode: all at once (each step verified; the user reviews the end result)

Branch: `feature/markdown`, created from `develop` before step 1.

## Decisions

- **Rendered in the frontend, stored as raw Markdown.** The content needs no backend change. *Alternative:* render in the backend and store HTML (harder to edit, and the HTML must still be cleaned).
- **GitHub Flavored Markdown** (tables, task lists, strikethrough, autolinks), because that is what the user knows from GitHub.
- **Parser `marked`, cleaned with `DOMPurify`**, wrapped in one function `renderMarkdown()` in `board/shared/markdown/`. Content is user input, so the HTML must be cleaned before it reaches the page (XSS). Angular's own sanitizer for `[innerHTML]` would also remove the checkboxes of task lists, so DOMPurify cleans and the result is marked as trusted. *Alternatives:* `ngx-markdown` (a wrapper around marked, one more dependency that must keep up with Angular 22); `markdown-it` (similar to marked).
- **Look from `@tailwindcss/typography`** (`prose` classes), so headings, lists and tables get readable styles without writing them by hand. *Alternative:* own CSS for every element.
- **Links open in a new tab** (`target="_blank" rel="noopener noreferrer"`), so the board stays open.
- **Raw HTML in the Markdown is shown as text** (marked's `html` renderer escapes it), so nothing the user wrote silently vanishes. Plain Markdown is enough for tickets. DOMPurify still cleans the result. *Changed while coding:* the plan first said "removed".
- **Single line breaks stay line breaks** (`breaks: true`), as in GitHub issues. Tickets written as plain text before this feature keep their line breaks.
- **Own DOMPurify instance** (`DOMPurify(window)`) for the hook that adds `target`/`rel` to links, so the global instance stays untouched.
- **New field `summary`**, optional, plain text (no Markdown), at most 140 characters, stored as `''` when empty (like `content`). The card shows it in full instead of a cut-off piece of the content; a card without summary shows only title and type. 140 characters fit into about four lines of a card. *Alternative:* derive a preview from the content (the user found that not useful).
- **The summary has its own input** ("Zusammenfassung", optional) in the create and edit forms, and the dialog shows it under the title.
- **"Schreiben / Vorschau" as a Signal Forms control `MarkdownEditor`** (`FormValueControl<string>`: `value` model, `invalid` input, `touch` output), bound with `[formField]` like a textarea. Both forms use it, and it is where the toolbar goes later. *Alternative:* the switch written into both forms (duplicated).
- **API:** `summary` joins `title`, `content` and `typeId` in the create and update bodies (optional) and in the response.

## Steps

- [x] 1. Flyway migration `V3__add_ticket_summary.sql` and the `summary` field on `Ticket`; repository test
- [x] 2. `TicketService`: create and update take the summary (trimmed, at most 140, empty if missing); unit tests
- [x] 3. Controller and DTOs: `summary` in requests and response; `@WebMvcTest`
- [x] 4. Frontend: `summary` in the model, `TicketService`, both forms and the dialog; the card shows the summary instead of the content; tests
- [x] 5. Markdown pipeline: install `marked`, `dompurify`, `@tailwindcss/typography`; `renderMarkdown()` and a `MarkdownView` component in `shared/markdown/`; tests for GFM, links and XSS
- [x] 6. Ticket dialog shows the content rendered with `MarkdownView`; component test
- [x] 7. Editor: "Schreiben / Vorschau" switch around the content textarea, used in the dialog's edit form and in `AddTicketForm`, with a hint that Markdown works; tests
- [x] 8. New plan `docs/plans/markdown-toolbar-and-tasks.md` for the toolbar and clickable task list checkboxes
- [x] 9. Wrap-up: `CLAUDE.md`, full check, pull request against `develop`

## Questions and answers

- Card preview? Not from the content: an optional summary written separately, which always fits the card.
- Toolbar with buttons? Later, own plan (step 8).
- Clickable task list checkboxes? Later, same plan.
- Syntax highlighting in code blocks? No.
- Mode? All at once, the user reviews the end result.
