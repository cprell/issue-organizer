# Screenshots in tickets and a wide create dialog

## Goal

Screenshots (and other images) can be placed inline in a ticket's Markdown content: by pasting from the clipboard, by dropping a file on the editor, or with a toolbar button. The image is uploaded to the backend at once and lands in the text as `![name](/api/images/7)`.

Creating a ticket moves from the small inline form at the bottom of a column into a wide modal dialog, so there is room to write. The ticket dialog (view and edit) gets the same width.

Mode: step by step

Branch: `feature/screenshots`, created from `develop` before step 1.

## Decisions (confirmed)

- **Images live in Postgres** in a new table `image` (`bytea` column), one row per upload, belonging to the board (`ON DELETE CASCADE`). No extra service, one backup, transactions as for everything else; fine for a single user. *Alternatives:* files in a Docker volume (path config, files and rows can drift apart), or MinIO/S3 (closest to production, one more container and a client library).
- **Images are not linked to a ticket.** An image is uploaded the moment it is pasted, often before the ticket exists (create dialog). The Markdown text is the only link. *Consequence:* an image whose text is deleted, or whose ticket is never saved, stays as an orphan. Accepted for now; a cleanup (delete images no ticket content mentions) can come later. *Alternative:* attach images to tickets on save by parsing the content (more code, and the create case still needs temporary images).
- **API:** `POST /api/boards/{boardId}/images` (multipart, field `file`) → 201 with `Location` and `{ id, url }`; `GET /api/images/{imageId}` → the bytes with their content type. Images never change, so the GET sends `Cache-Control: max-age=31536000, immutable`, plus `X-Content-Type-Options: nosniff`.
- **Only PNG, JPEG, GIF and WebP**, checked by the file's first bytes (magic numbers), not by the name or the browser's content type. No SVG: it can carry scripts. Unknown types → 400.
- **Size limit 10 MB** per image (a 4K screenshot as PNG can be 5–8 MB). Spring's multipart default is 1 MB, so `application.yaml` raises it. A larger file → 413; `ApiExceptionHandler` gets one handler for Spring's `MaxUploadSizeExceededException` (the request fails before our code runs, so none of our three base exceptions fits).
- **Frontend upload in `MarkdownEditor`**, so the create and the edit form get it without change. Paste (`paste` event with image files), drop (`dragover`/`drop` on the textarea) and a toolbar button "Bild" (hidden `<input type=file accept="image/*">`). While uploading, a placeholder `![Bild wird hochgeladen …]()` sits at the cursor; on success it is replaced with the real image, on failure removed and a short message shown. Several images at once work, each with its own placeholder.
- **Rendering:** `/api/images/7` is a relative path, which DOMPurify keeps and the dev proxy forwards. Images get `max-width: 100%` (`prose` already does) and open in full size in a new tab on click (wrap in a link). *Alternative:* a lightbox overlay, later if wanted.
- **Create dialog:** a new `CreateTicketDialog` (CDK Dialog, like `TicketDialog`) replaces `AddTicketForm`; the column keeps the "+ Ticket hinzufügen" button and opens it. Width `min(72rem, 95vw)`, content editor with about 16 rows. Both dialogs use the same width.

## Changes while coding

- Step 1: `AddTicketForm` was moved (`git mv`) to `board-column/create-ticket-dialog/`. The title gets the focus through the CDK Dialog's default `autoFocus` (first tabbable element), and the CDK gives the focus back to the "+ Ticket hinzufügen" button on close, so the component needs no focus code. The first type is chosen when the dialog opens; the types are loaded long before in practice.

- Step 1a: the convention "never by color alone" gets an exception for invalid fields (owner's choice); the message stays as `sr-only` text for screen readers. Server errors were the same field messages before; now they are toasts, since a red border does not explain them. `MarkdownEditor` takes the form's `touched`, so its border turns red only after the field was left, like the others.
- Step 2: the MIME type is stored as a string (`content_type`), checked by a CHECK constraint; the service will pick it from the file's first bytes. No file name and no size column: neither is needed to serve an image (the size is `octet_length(data)`). `data` is loaded with the entity; lazy loading of one column would need bytecode enhancement.
- Step 3: format detection is its own enum `ImageFormat` (magic numbers, MIME type), tested without Spring. The service also checks the 10 MB itself (400), as a second line behind the multipart limit (413) that step 4 configures. One `InvalidImageException` for empty, too large and wrong format.
- Step 4: no change to `ApiExceptionHandler` was needed: its base class `ResponseEntityExceptionHandler` already answers `MaxUploadSizeExceededException` with a 413 problem response (and a missing `file` part with 400). Checked with curl against the running app: a real 11 MB upload gets 413, not a dropped connection. `max-request-size` is 11 MB, a little above the file limit, for the multipart headers.
- Step 4a: springdoc 3.3.0, the version built against Spring Boot 4.2.0; not managed by Boot, so its version is a property in the pom. No annotations on the controllers: springdoc reads paths, bodies and the multipart file field by itself.
- Step 5: the placeholder is `![Bild wird hochgeladen … (n)]()`: the number tells parallel uploads apart, the empty URL keeps the preview from requesting a broken image. Images go on a line of their own (`insertBlock`). `replacePlaceholder` also moves the user's selection, since they may type on while an upload runs. Alt text = file name without extension, brackets escaped.
- Step 6: a drop inserts at the cursor, not at the mouse position (finding the character under the mouse is not worth the code). Non-image files and files over 10 MB are refused in the browser with a toast, before any upload. When an upload ends, the selection only moves if the textarea still has the focus, so the user typing in another field is not disturbed. Images are wrapped in a link to themselves by marked's `image` renderer; DOMPurify still checks both URLs.

## Steps

- [x] 1. `CreateTicketDialog` replaces the inline `AddTicketForm`; both dialogs wide; component tests
- [x] 1a. Intermediate step (owner's request): invalid fields show a red border instead of a message; required fields get `*`; server errors become toasts (`ToastService`, `ToastHost`) in all forms and for failed moves, deletes and ticked tasks
- [x] 2. Flyway `V4__create_image.sql`, entity `Image` and `ImageRepository` in a new feature package `de.chrisp.backend.image`; `@DataJpaTest`
- [x] 3. `ImageService`: store (board exists, type by magic number, size) and load; exceptions; Mockito tests
- [x] 4. `ImageController` with DTO, multipart config and the 413 handler; `@WebMvcTest`, try it with `curl`
- [x] 4a. Intermediate step (owner's request): springdoc-openapi 3.3.0 for Swagger UI; test that `/v3/api-docs` lists the endpoints
- [x] 5. Frontend `ImageService.upload()`; placeholder insert and replace as pure functions in `markdown-format.ts`; unit tests
- [x] 6. `MarkdownEditor`: paste, drop and "Bild" button, upload with placeholder, error message; images in the view open in a new tab; component tests
- [ ] 7. Wrap-up: `CLAUDE.md`, full check, pull request against `develop`

## Questions

- Where to store the images? **Answer:** in Postgres (`bytea`).
- After "Hinzufügen" in the create dialog: close it or keep it open? **Answer:** close it.
- Should the ticket dialog (view and edit) get the same width? **Answer:** yes.
- Mode? **Answer:** step by step.
