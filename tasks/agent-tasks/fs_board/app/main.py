"""Taskboard API and static UI. Run with ./start.sh (or `uv run uvicorn app.main:app`)."""

import datetime as dt
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app import db

DIST = Path(__file__).resolve().parent.parent / "web" / "dist"


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


class TaskIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    column_id: int


class TaskPatch(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    column_id: int | None = None


class Task(BaseModel):
    id: int
    column_id: int
    title: str
    position: int


class Column(BaseModel):
    id: int
    name: str
    tasks: list[Task]


class Board(BaseModel):
    columns: list[Column]


@asynccontextmanager
async def lifespan(_: FastAPI):
    db.migrate()
    yield


app = FastAPI(lifespan=lifespan)


@app.exception_handler(ApiError)
async def api_error(_: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse({"error": {"code": exc.code, "message": exc.message}}, status_code=exc.status)


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0] if exc.errors() else {}
    where = ".".join(str(p) for p in first.get("loc", ())[1:]) or "body"
    message = f"{where}: {first.get('msg', 'invalid request')}"
    return JSONResponse({"error": {"code": "validation", "message": message}}, status_code=400)


def task_row(conn, task_id: int):
    row = conn.execute("select id, column_id, title, position from tasks where id = ?", (task_id,)).fetchone()
    if row is None:
        raise ApiError(404, "not_found", "no such task")
    return row


def require_column(conn, column_id: int) -> None:
    if conn.execute("select 1 from columns where id = ?", (column_id,)).fetchone() is None:
        raise ApiError(400, "validation", "column_id: no such column")


def next_position(conn, column_id: int) -> int:
    return conn.execute("select coalesce(max(position), 0) + 1 from tasks where column_id = ?", (column_id,)).fetchone()[0]


@app.get("/api/board")
def get_board() -> Board:
    with db.connect() as conn:
        columns = conn.execute("select id, name from columns order by position").fetchall()
        tasks = conn.execute("select id, column_id, title, position from tasks order by position, id").fetchall()
    return Board(
        columns=[
            Column(id=c["id"], name=c["name"], tasks=[Task(**dict(t)) for t in tasks if t["column_id"] == c["id"]])
            for c in columns
        ]
    )


@app.post("/api/tasks", status_code=201)
def create_task(body: TaskIn) -> Task:
    title = body.title.strip()
    if not title:
        raise ApiError(400, "validation", "title: must not be blank")
    with db.connect() as conn:
        conn.execute("begin immediate")
        try:
            require_column(conn, body.column_id)
            cur = conn.execute(
                "insert into tasks (column_id, title, position, created_at) values (?, ?, ?, ?)",
                (body.column_id, title, next_position(conn, body.column_id), dt.datetime.now(dt.UTC).isoformat()),
            )
            conn.execute("commit")
        except Exception:
            conn.execute("rollback")
            raise
        return Task(**dict(task_row(conn, cur.lastrowid)))


@app.patch("/api/tasks/{task_id}")
def update_task(task_id: int, body: TaskPatch) -> Task:
    with db.connect() as conn:
        conn.execute("begin immediate")
        try:
            task = task_row(conn, task_id)
            if body.title is not None:
                title = body.title.strip()
                if not title:
                    raise ApiError(400, "validation", "title: must not be blank")
                conn.execute("update tasks set title = ? where id = ?", (title, task_id))
            if body.column_id is not None and body.column_id != task["column_id"]:
                require_column(conn, body.column_id)
                conn.execute(
                    "update tasks set column_id = ?, position = ? where id = ?",
                    (body.column_id, next_position(conn, body.column_id), task_id),
                )
            conn.execute("commit")
        except Exception:
            conn.execute("rollback")
            raise
        return Task(**dict(task_row(conn, task_id)))


@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: int) -> Response:
    with db.connect() as conn:
        task_row(conn, task_id)
        conn.execute("delete from tasks where id = ?", (task_id,))
    return Response(status_code=204)


@app.api_route("/api/{rest:path}", methods=["GET", "POST", "PATCH", "PUT", "DELETE"])
def unknown_api(rest: str) -> None:
    raise ApiError(404, "not_found", "no such route")


if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="ui")
