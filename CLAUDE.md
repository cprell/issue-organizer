# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

`gamedev-organizer` is a monorepo with a Spring Boot backend, an Angular frontend and a Postgres database run through Docker Compose. Both apps are fresh scaffolds: there are no domain features, REST endpoints or database migrations yet.

Layout:
- `backend/`: Spring Boot 4.2, Java 25, Maven (wrapper included). Package `de.chrisp.backend`. Uses Spring Web MVC, Spring Data JPA, Flyway and Bean Validation.
- `frontend/`: Angular 22 with standalone components, Tailwind CSS 4, Vitest for unit tests, ESLint and Prettier. Has its own [frontend/CLAUDE.md](frontend/CLAUDE.md) with Angular and TypeScript coding rules; follow it for frontend work.
- `compose.yaml`: starts only Postgres 17 for now. The apps run on the host.

## Commands

Start the database first (from the repo root): `docker compose up -d`

Backend (run in `backend/`; on Windows use `mvnw.cmd` instead of `./mvnw`):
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
- All tests: `npm test`
- One spec file: `npx ng test --include src/app/app.spec.ts`
- Format: `npx prettier --write .` (100-character lines, single quotes)

## How the services connect

| Service | Port | Notes |
|---|---|---|
| Postgres (`db` in `compose.yaml`) | 5432 | database, user and password are all `tickets`; data kept in the `pgdata` volume |
| Backend | 8080 (Spring Boot default) | connects to Postgres via `backend/src/main/resources/application.yaml` |
| Frontend dev server | 4200 | forwards `/api/*` to the backend via `frontend/proxy.conf.json`, so the frontend calls relative URLs and needs no CORS |

Database schema: Hibernate runs with `ddl-auto: validate`, so it never creates or changes tables. Every schema change needs a Flyway migration in `backend/src/main/resources/db/migration/` (named `V1__description.sql`, `V2__...`). Each JPA entity must match the tables those migrations create, or the backend fails at startup.

There is no API contract between frontend and backend yet. When you add the first endpoints, document the base path (for example `/api`) and how the frontend reaches the backend in development (an Angular dev proxy or CORS) here.

## Git related
- When creating a pullrequest refer to develop branch
- Later down the line releases that are going to be deployed will be merged to master