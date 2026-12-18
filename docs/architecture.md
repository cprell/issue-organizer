# Architecture overview

A ticket board (like Jira) for game development: projects, each with columns, ticket types and tickets with Markdown content and images.

```
Browser ──► Angular dev server :4200 ──/api/*──► Spring Boot :8080 ──► Postgres 17 :5432
            (frontend/, proxy.conf.json)         (backend/)            (compose.yaml, Docker)
```

Only Postgres runs in Docker; backend and frontend run on the host. The frontend calls relative `/api` URLs, so there is no CORS setup.

## Getting started

```sh
docker compose up -d                      # Postgres (user/password/db: tickets)
cd backend && ./mvnw spring-boot:run      # API on :8080, Swagger UI at /swagger-ui.html
cd frontend && npm install && npm start   # UI on http://localhost:4200
```

Tests: `./mvnw test` (needs Docker, Testcontainers starts its own Postgres) and `npm test -- --watch=false`.

## Repository layout

| Path | Contents |
|---|---|
| `backend/` | Spring Boot 4.2, Java 25, Maven wrapper |
| `backend/src/main/java/de/chrisp/backend/` | one package per feature: `board` (boards, columns), `ticket` (types, tickets), `image`; cross-cutting `web` (error handling, OpenAPI) and `shared.exception` |
| `backend/src/main/resources/db/migration/` | Flyway migrations `V1__…`, the only source of the schema |
| `frontend/` | Angular 22, standalone components, Tailwind 4, Vitest |
| `frontend/src/app/projects/` | project overview page |
| `frontend/src/app/board/` | board page: columns, tickets, dialogs, settings, Markdown editor |
| `frontend/src/app/theme/`, `toast/` | dark mode, error toasts |
| `frontend/src/styles.css` | all color tokens (light and dark) |
| `docs/plans/` | one plan per feature, written before building it |
| `.claude/skills/` | project skills for the coding agent (`feature-step`, `review`) |
| `CLAUDE.md`, `frontend/CLAUDE.md` | conventions and pitfalls in detail |

## Backend

Each feature package has the same layers:

```
<feature>/
  domain/     JPA entities and Spring Data repositories
  service/    business logic and transactions
  exception/  feature exceptions (extend NotFound / InvalidInput / Conflict)
  web/        REST controllers
  web/dto/    request and response records
```

Controllers speak only DTOs. Services throw typed exceptions that `ApiExceptionHandler` turns into RFC 9457 problem details (404 / 400 / 409). Hibernate only validates the schema (`ddl-auto: validate`); every change goes through a new migration.

## Frontend

Routes: `/projects` (overview) and `/projects/:boardId` (board), both lazy loaded.

Each area has `data/` (services and models) next to one folder per component. Services hold server state in Angular `httpResource`s and update it locally after saves; moves are optimistic and reload on failure. Forms use Signal Forms. Markdown is rendered with `marked` and always sanitized with `DOMPurify`.

## Data model

```
board 1─n board_column 1─n ticket n─1 ticket_type n─1 board
board 1─n image   (linked from ticket Markdown only, as /api/images/{id})
```

The UI says "project", code and API say `board`. The full API table is in `CLAUDE.md` and in Swagger UI.

## Workflow

Features are planned in `docs/plans/` and built step by step with the agent skill `/feature-step` (one layer per step, with tests). Branches go to `develop` via pull request; `master` will hold releases.
