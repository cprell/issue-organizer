# Markdown toolbar and clickable task lists

## Goal

Two follow-ups to [markdown.md](markdown.md). A toolbar above the content textarea inserts Markdown with one click (bold, italic, heading, list, task, link, code), as on GitHub. And the checkboxes of task lists (`- [ ]`) can be ticked in the ticket dialog: ticking changes the raw Markdown and saves the ticket at once.

Frontend only: the content stays Markdown text, the API is unchanged.

Mode: all at once

Branch: `feature/markdown-toolbar`, created from `develop` before step 1.

## Decisions (confirmed)

- **Toolbar inside `MarkdownEditor`** (`shared/markdown/markdown-editor/`), shown only on the "Schreiben" tab. Both ticket forms get it without change.
- **Formatting as pure functions** in `shared/markdown/markdown-format.ts`: each takes the text and the selection (`selectionStart`, `selectionEnd`) and returns the new text and the new selection. Easy to unit test without a DOM. Two kinds:
  - wrap the selection (`**bold**`, `*italic*`, `` `code` ``, `[text](url)`); with nothing selected, insert the markers and put the cursor between them;
  - prefix each selected line (`# `, `- `, `- [ ] `, `> `).
- **The component writes the result into `value`** and sets the selection on the textarea after the next render (`afterNextRender`). *Alternative:* `document.execCommand('insertText')`, which keeps the browser's undo, but is deprecated.
- **Keyboard shortcuts** Ctrl+B and Ctrl+I in the textarea (cheap, like GitHub).
- **Clickable checkboxes:** `renderMarkdown()` gets an option to leave the task checkboxes enabled and number them in order (`data-task-index`); DOMPurify must keep that attribute (`ADD_ATTR`). Only the dialog's view uses the option; previews stay read-only.
- **Ticking changes the n-th task marker** in the raw text (`[ ]` ↔ `[x]`) with a pure function `toggleTask(text, index)`. It finds task items the way marked does (list item start, then `[ ]`, `[x]` or `[X]`) and skips fenced code blocks, so a `- [ ]` inside a code example does not count. Unit tests cover nested lists, code blocks and `*`/`+`/numbered lists.
- **Saving is optimistic** through `TicketService.updateTicket` with the changed content; on an error the service reloads (as for moves) and the dialog shows a short message. *Alternative:* a separate endpoint for one task (not needed, the content is small).
- **`MarkdownView` reports a click** on a checkbox as an output `taskToggled(index)`, via one click listener on the container (event delegation), since the HTML comes from `[innerHTML]` and has no Angular bindings.

## Changes while coding

- The heading button inserts `### `, as GitHub's toolbar does: `#` is far too big inside a ticket.
- The buttons do not toggle (a second "Fett" does not remove `**`): telling `*` from `**` around a selection is error-prone, and Ctrl+Z is there.
- The checkboxes are numbered *after* DOMPurify (`enableTasks` in `markdown.ts`), so no `ADD_ATTR` is needed; it only removes `disabled` and sets numbers, which adds nothing unsafe.
- New `TicketService.updateContent(ticketId, content)`: optimistic, sends the other fields from the local ticket, reloads on failure. `updateTicket` stays as it is for the edit form.
- `MarkdownView` cancels the checkbox click (`preventDefault`), so a box only changes when the text does. The click listener sits in the component's `host`, so the template needs no lint exception.
- `toggleTask` lives in `shared/markdown/markdown-tasks.ts`; a test checks its numbering against the checkboxes marked really renders. Known gaps: a code fence that starts on a list item line (`- ```) and indented code blocks are not skipped.

## Steps

- [x] 1. `markdown-format.ts`: wrap and prefix functions; unit tests
- [x] 2. Toolbar in `MarkdownEditor` (buttons with German `aria-label`, e.g. "Fett"), applies the functions and restores the selection; Ctrl+B / Ctrl+I if wanted; component tests
- [x] 3. `toggleTask(text, index)`; unit tests including code blocks and nested lists
- [x] 4. `renderMarkdown` option for clickable tasks, `MarkdownView` output `taskToggled`; tests (attribute kept by DOMPurify, click emits the index)
- [x] 5. Ticket dialog: ticking saves the ticket, message on failure; component test
- [x] 6. Wrap-up: `CLAUDE.md`, full check, pull request against `develop`

## Questions

- Which buttons? **Answer:** bold, italic, heading, list, task, quote, code, link.
- Keyboard shortcuts Ctrl+B / Ctrl+I? **Answer:** yes.
- Tick checkboxes also on the card? Not possible: the card shows only the summary, no Markdown.
- Mode? **Answer:** all at once.
- Other decisions? **Answer:** as proposed.
