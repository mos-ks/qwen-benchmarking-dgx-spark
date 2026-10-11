# Taskboard

A small kanban board: three columns (To do, Doing, Done), tasks that move between them, a search box.
Backend: FastAPI on SQLite (`app/`). Frontend: React + TypeScript built with Vite (`web/`).

## Run

    ./start.sh                      # builds the UI, serves everything on http://127.0.0.1:8080
    PORT=9000 DB_PATH=/tmp/board.db ./start.sh

`start.sh` needs `uv` and `pnpm`. Data lives in SQLite at `$DB_PATH` (default `./data.db`) and survives
restarts. The schema is versioned with `pragma user_version`; `app/db.py` applies `MIGRATIONS` in order
on startup.

For UI work, run `./start.sh` in one terminal and `cd web && pnpm dev` in another: Vite serves the UI on
:5173 and forwards `/api` to :8080.

## Tests

    uv run pytest                   # API tests (tests/)
    cd web && pnpm test             # UI tests (vitest + Testing Library, src/*.test.tsx)
    cd web && pnpm typecheck

## API

All bodies are JSON. Every error is `{ "error": { "code": "...", "message": "..." } }`: invalid input is a
400 with code `validation`, an unknown task is a 404 `not_found`.

- `GET /api/board` → `{ "columns": [ { "id", "name", "tasks": [ { "id", "column_id", "title", "position" } ] } ] }`,
  columns in board order, tasks in the order they were added to their column.
- `POST /api/tasks` `{ "title", "column_id" }` → 201 with the task. `title` is trimmed, 1-120 characters.
  The task goes to the end of the column.
- `PATCH /api/tasks/{id}` `{ "title"?, "column_id"? }` → 200 with the task. Moving to another column puts
  the task at the end of that column.
- `DELETE /api/tasks/{id}` → 204.

## UI

At `/`: a "Search" box that shows only the tasks whose title contains the text (case-insensitive); a form
with "Title", "Column" and an "Add task" button; one section per column with its name and task count, and
on each task a "Move to" select and a delete button. Errors appear in a message on the page.
