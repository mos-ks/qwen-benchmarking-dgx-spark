"""SQLite access: one connection per request, schema migrations applied in order on startup."""

import os
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager

# Each entry upgrades the schema by one version. Never edit a shipped entry: databases already at that
# version would not see the change. Append a new one instead.
MIGRATIONS = [
    """
    create table columns (
        id integer primary key,
        name text not null,
        position integer not null
    );
    create table tasks (
        id integer primary key,
        column_id integer not null references columns(id),
        title text not null,
        position integer not null,
        created_at text not null
    );
    insert into columns (name, position) values ('To do', 1), ('Doing', 2), ('Done', 3);
    """,
]


def path() -> str:
    return os.environ.get("DB_PATH", "./data.db")


def migrate() -> None:
    conn = sqlite3.connect(path())
    try:
        version = conn.execute("pragma user_version").fetchone()[0]
        for number, script in enumerate(MIGRATIONS[version:], start=version + 1):
            conn.executescript(f"begin; {script}; pragma user_version = {number}; commit;")
    finally:
        conn.close()


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(path(), timeout=10, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("pragma foreign_keys = on")
    try:
        yield conn
    finally:
        conn.close()
