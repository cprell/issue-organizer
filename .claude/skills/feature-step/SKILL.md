---
name: feature-step
description: Plans a feature of the gamedev-organizer ticket system in small steps and then implements exactly one step at a time (database migration, entity and repository, service, REST controller, frontend parts), with tests, a full check, a very short German report, and a stop so the user can read and commit (or, if the user chooses, all steps in one go with one short summary at the end). Use it whenever the user wants to start a new feature, asks for a plan before code, or says something like "weiter mit Schritt 3", "nächster Schritt", "mach den nächsten Schritt", "starte mit Schritt 1" or "committet, weiter", even if they do not name the skill.
---

# Feature step

The user is an experienced developer who uses this ticket system to deepen their knowledge of Spring Boot, Angular and Postgres and to work with an agentic workflow. That shapes everything here: small steps they can read in one sitting, and by default a stop after every step so they review and commit the code themselves. Staying in control of what was built matters more than speed.

Talk to the user in German. Write code, comments, commit messages and the plan file in English, like the rest of the repo.

Keep everything you write to the user short: say what happens and what was done. Explain a decision only when it matters for understanding or reviewing the code, in one line. No detail the code comments already cover.

## The plan file

A feature's plan lives in `docs/plans/<feature-slug>.md`, so a new session can pick up where the last one stopped. See `docs/plans/board-columns.md` for a finished example. It holds:

- the goal in two or three sentences,
- the design decisions, each with why and the alternatives,
- the steps as a checklist (`- [ ] 1. Flyway migration: ...`), ticked when a step is done,
- the mode (`Mode: step by step` or `Mode: all at once`, see below),
- open questions and the user's answers.

Find the plan from the user's words (feature name or step number). If several plans have unchecked steps and it is unclear which one is meant, ask.

## Starting a feature (no plan yet)

1. Read the root `CLAUDE.md` (and `frontend/CLAUDE.md` if the frontend is involved) and look at the code the feature touches.
2. Write the plan file. Cut the work along the layers: migration, entity and repository, service, controller with DTOs, then frontend in pieces the size of one screen feature (show and create, edit and delete, reorder, ...). Each step brings its own tests. The last step is the wrap-up (see below).
3. Show the plan in the chat, briefly, with the questions where the user's answer changes the design. Give a recommendation for each question.
4. Also ask for the mode, with a recommendation: **step by step** for things the user wants to look at closely (new layers, new libraries), **all at once** for routine work (refactoring, small additions).
5. Stop. Write no code until the user agrees. Record their answers and the mode in the plan file.

## Modes

- **Step by step** (default if the plan names none): do one step, report, stop, the user commits. As described under "Doing one step".
- **All at once**: do all steps up to the wrap-up in a row. Per step still: tests, the check from "Verify", ticking the plan. Stop early only for a decision that is the user's to make, or when something fails that you cannot fix. At the end give one summary (see "Report"), with one commit command per step so the history stays readable, then stop before the wrap-up so the user can review and commit. The wrap-up follows when the user says so.
- The user may switch at any time ("mach den Rest in einem"). Update the mode in the plan file.

## Doing one step

### 1. Orient

- Read the plan file and find the step.
- Run `git status` and `git log --oneline -5`. If the previous step's changes are still uncommitted, say so and ask before adding more on top: mixing two steps in one commit defeats the point of stopping.
- Read the parts of `CLAUDE.md` that the step touches.

### 2. Check the APIs you are about to use

Spring Boot 4, Angular 22, Testcontainers 2 and Signal Forms are newer than much of what you remember, and packages and names have moved. Before using an API you are not sure of, look it up in what is installed: the `.d.ts` files in `frontend/node_modules`, the jars and poms in `~/.m2/repository`. A wrong import costs a build cycle; a quick grep does not.

### 3. Implement the step, and only this step

- Follow the conventions in `CLAUDE.md` and `frontend/CLAUDE.md`. They record decisions already made in this project; keep to them unless the step is about changing one, and then say so.
- Write the tests for this step in the same step: unit tests for logic, a slice test for the layer (`@DataJpaTest`, `@WebMvcTest`, a component test), and an integration test when the behaviour only shows up against the real database or a commit.
- If a later step will need something, leave it for that step. Mention it instead.
- Never change a committed Flyway migration; add a new one.

### 4. Verify

Run what applies, and fix what fails before reporting:

- Backend: `./mvnw test` in `backend/` (Docker must run for Testcontainers).
- Frontend, in `frontend/`: `npx prettier --write src`, `npm test -- --watch=false`, `npm run lint`, `npm run build`.
- If the step changes how the running app behaves (new endpoints, the proxy, startup config), start it and try it with `curl`: `docker compose up -d`, then the backend with `./mvnw spring-boot:run`, and `npx ng serve` for the frontend. Delete any test data you create.
- Stop every process you started. On Windows, stopping the Maven or npm command leaves the Java or Node process running: find the process listening on port 8080 or 4200, check from its command line that it is the one you started, and stop it.

Be honest about what was not checked, for example real mouse drag and drop or the look in a browser. The user decides whether that matters.

### 5. Update the records

- Tick the step in the plan file. Add decisions that came up while coding, and changes to the plan.
- If a fact in `CLAUDE.md` became wrong through this step (a command, a port, a test setup), fix it now. Larger documentation belongs to the wrap-up step.

### 6. Report and stop

Very short: what was done, what was checked, what to commit. Use this shape (in "all at once" mode one report for all steps, with one line per step under the title):

~~~markdown
# Schritt N ist fertig: <Titel>

<one or two sentences: what changed>

**Geprüft:** <e.g. "38/38 Tests grün, Lint und Build sauber">. <What was not checked, if anything.>

**Wichtig beim Review:** <only if there is something: at most three one-line points, e.g. a decision with its reason, or a change of a convention. Leave the section out otherwise.>

## Zum Committen
```
git add <paths>
git commit -m "<English message>"
```

Gib Bescheid, wenn du so weit bist. Dann folgt Schritt N+1: <one line>.
~~~

Then stop. Do not commit: the user reads the code and commits it. No file-by-file list: the user sees the files in the diff.

## The wrap-up step

The last step of every plan:

1. Update the root `CLAUDE.md`: project state, the API (endpoints, bodies, errors) and new conventions. Keep it about what a future session needs; leave out history.
2. Run the full check for backend and frontend.
3. Check that the branch is ahead of `develop` and has no conflicts with it (`git fetch`, `git log HEAD..origin/develop`).
4. Commit the documentation changes (tell the user you do, since this is the one commit you make), push the branch and open a pull request against `develop` with `gh pr create --base develop`. The body lists what changed per layer, what was tested and what was not, and how to try it. If `gh` is not found from the shell, the PATH may be stale: reload it from the registry in PowerShell (`$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`).
5. Report the link and stop.
