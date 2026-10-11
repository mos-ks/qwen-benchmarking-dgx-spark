"""Hidden acceptance tests for the Taskboard change request (a React bug and a cross-layer feature in an
existing FastAPI + React app). Run from the agent's workspace:

    python3 board_hidden_test.py <regression|wip|migrate|ui|owntests>

Each mode starts the app the README way (./start.sh with PORT and DB_PATH), runs its checks, stops it,
and exits 0 only if every check in that mode passed. `ui` needs Playwright.
"""

import contextlib
import json
import os
import re
import signal
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

# The schema every database in the field is on: version 1 of the shipped app.
V1_SCHEMA = """
create table columns (id integer primary key, name text not null, position integer not null);
create table tasks (id integer primary key, column_id integer not null references columns(id),
  title text not null, position integer not null, created_at text not null);
insert into columns (name, position) values ('To do', 1), ('Doing', 2), ('Done', 3);
pragma user_version = 1;
"""


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@contextlib.contextmanager
def app(db_path: str):
    port = free_port()
    proc = subprocess.Popen(
        ["bash", "./start.sh"],
        env={**os.environ, "PORT": str(port), "DB_PATH": db_path},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    base = f"http://127.0.0.1:{port}"
    try:
        # start.sh installs and builds the UI first, so allow it a while.
        for _ in range(450):
            if proc.poll() is not None:
                raise AssertionError(f"./start.sh exited with {proc.returncode} before serving")
            try:
                urllib.request.urlopen(base + "/api/board", timeout=1)
                break
            except urllib.error.HTTPError:
                break
            except (urllib.error.URLError, ConnectionError, OSError):
                time.sleep(0.2)
        else:
            raise AssertionError("server did not answer GET /api/board within 90 s")
        yield base
    finally:
        with contextlib.suppress(ProcessLookupError):
            os.killpg(proc.pid, signal.SIGTERM)
        proc.wait(timeout=15)


def call(base, method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        base + path, data=data, method=method, headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            text = r.read().decode()
            return r.status, (json.loads(text) if text.strip() else None)
    except urllib.error.HTTPError as e:
        text = e.read().decode()
        try:
            return e.code, json.loads(text)
        except ValueError:
            return e.code, text


def check(cond: bool, msg: str) -> None:
    if not cond:
        raise AssertionError(msg)


def err_code(body):
    return body.get("error", {}).get("code") if isinstance(body, dict) else None


def board(base) -> dict:
    st, b = call(base, "GET", "/api/board")
    check(
        st == 200 and isinstance(b, dict) and isinstance(b.get("columns"), list),
        f"GET /api/board -> {st} {b}",
    )
    return b


def cols(base) -> dict[str, dict]:
    return {c["name"]: c for c in board(base)["columns"]}


def ids(base) -> dict[str, int]:
    return {name: c["id"] for name, c in cols(base).items()}


def titles(base, column: str) -> list[str]:
    return [t["title"] for t in cols(base)[column]["tasks"]]


def task(base, title, column_id):
    st, t = call(base, "POST", "/api/tasks", {"title": title, "column_id": column_id})
    check(st == 201, f"create {title!r} -> {st} {t}")
    return t


def set_limit(base, column_id, limit):
    return call(base, "PATCH", f"/api/columns/{column_id}", {"wip_limit": limit})


def m_regression(base, db):
    c = ids(base)
    check(list(c) == ["To do", "Doing", "Done"], f"columns {list(c)}")
    a = task(base, "  Buy milk ", c["To do"])
    check(a["title"] == "Buy milk" and a["column_id"] == c["To do"], f"created {a}")
    task(base, "Call Ann", c["To do"])
    check(titles(base, "To do") == ["Buy milk", "Call Ann"], f"order {titles(base, 'To do')}")
    st, moved = call(base, "PATCH", f"/api/tasks/{a['id']}", {"column_id": c["Done"]})
    check(st == 200 and moved["column_id"] == c["Done"], f"move -> {st} {moved}")
    st, renamed = call(base, "PATCH", f"/api/tasks/{a['id']}", {"title": "Buy oat milk"})
    check(st == 200 and renamed["title"] == "Buy oat milk", f"rename -> {st} {renamed}")
    for body in (
        {"title": "", "column_id": c["To do"]},
        {"title": "x"},
        {"title": "x", "column_id": 999},
        {"title": "x" * 121, "column_id": 1},
    ):
        st, b = call(base, "POST", "/api/tasks", body)
        check(st == 400 and err_code(b) == "validation", f"POST {body} -> {st} {b}")
    st, b = call(base, "PATCH", "/api/tasks/9999", {"title": "x"})
    check(st == 404 and err_code(b) == "not_found", f"PATCH unknown -> {st} {b}")
    check(call(base, "DELETE", f"/api/tasks/{a['id']}")[0] == 204, "delete")
    check(titles(base, "Done") == [], "deleted task still listed")


def m_wip(base, db):
    c = ids(base)
    check(
        all("wip_limit" in col and col["wip_limit"] is None for col in board(base)["columns"]),
        f"wip_limit missing or not null: {board(base)}",
    )
    st, col = set_limit(base, c["Doing"], 2)
    check(
        st == 200
        and isinstance(col, dict)
        and col.get("wip_limit") == 2
        and col.get("id") == c["Doing"],
        f"set limit -> {st} {col}",
    )
    check(cols(base)["Doing"]["wip_limit"] == 2, "limit not on the board")
    for bad in (0, -1, "2", 1.5, True, []):
        st, b = set_limit(base, c["Doing"], bad)
        check(st == 400 and err_code(b) == "validation", f"wip_limit={bad!r} -> {st} {b}")
    st, b = set_limit(base, 9999, 3)
    check(st == 404 and err_code(b) == "not_found", f"unknown column -> {st} {b}")
    check(cols(base)["Doing"]["wip_limit"] == 2, "a rejected PATCH changed the limit")

    d1, d2 = task(base, "One", c["Doing"]), task(base, "Two", c["Doing"])
    st, b = call(base, "POST", "/api/tasks", {"title": "Three", "column_id": c["Doing"]})
    check(
        st == 409 and err_code(b) == "wip_limit" and b["error"].get("message"),
        f"create into full column -> {st} {b}",
    )
    t = task(base, "Waiting", c["To do"])
    st, b = call(base, "PATCH", f"/api/tasks/{t['id']}", {"column_id": c["Doing"]})
    check(st == 409 and err_code(b) == "wip_limit", f"move into full column -> {st} {b}")
    check(
        titles(base, "Doing") == ["One", "Two"] and "Waiting" in titles(base, "To do"),
        "a refused task moved anyway",
    )
    st, b = call(
        base, "PATCH", f"/api/tasks/{d1['id']}", {"title": "One again", "column_id": c["Doing"]}
    )
    check(st == 200, f"rename/move within the full column -> {st} {b}")

    st, _ = set_limit(base, c["Doing"], 1)
    check(
        st == 200 and titles(base, "Doing") == ["One again", "Two"],
        "lowering a limit below the count must keep the tasks",
    )
    check(
        call(base, "PATCH", f"/api/tasks/{d2['id']}", {"column_id": c["Done"]})[0] == 200,
        "moving out of an over-full column",
    )
    st, b = call(base, "PATCH", f"/api/tasks/{d2['id']}", {"column_id": c["Doing"]})
    check(st == 409 and err_code(b) == "wip_limit", f"column at its limit took a task -> {st} {b}")
    st, col = set_limit(base, c["Doing"], None)
    check(st == 200 and col.get("wip_limit") is None, f"clear limit -> {st} {col}")
    check(
        call(base, "PATCH", f"/api/tasks/{d2['id']}", {"column_id": c["Doing"]})[0] == 200,
        "move after clearing the limit",
    )

    # Simultaneous requests: a limit of 1 lets exactly one of them in. A check-then-insert race slips
    # through only now and then, so the race runs for several rounds, creates and moves alike.
    check(set_limit(base, c["Done"], None)[0] == 200, "clear Done")
    for t2 in cols(base)["Done"]["tasks"]:
        call(base, "DELETE", f"/api/tasks/{t2['id']}")
    check(set_limit(base, c["Done"], 1)[0] == 200, "limit Done to 1")
    movers = [task(base, f"Mover {i}", c["To do"])["id"] for i in range(12)]
    for rnd in range(10):
        gate, results = threading.Barrier(12), []

        def race(i, rnd=rnd, gate=gate, results=results):
            gate.wait()
            if rnd % 2:
                req = ("PATCH", f"/api/tasks/{movers[i]}", {"column_id": c["Done"]})
            else:
                req = ("POST", "/api/tasks", {"title": f"Racer {rnd}.{i}", "column_id": c["Done"]})
            results.append(call(base, *req)[0])

        threads = [threading.Thread(target=race, args=(i,)) for i in range(12)]
        for th in threads:
            th.start()
        for th in threads:
            th.join()
        check(
            sorted(results) == [200 if rnd % 2 else 201] + [409] * 11,
            f"round {rnd}: 12 simultaneous requests into a limit-1 column -> {sorted(results)}",
        )
        done = cols(base)["Done"]["tasks"]
        check(len(done) == 1, f"round {rnd}: Done holds {[t['title'] for t in done]}")
        if rnd % 2:
            call(base, "PATCH", f"/api/tasks/{done[0]['id']}", {"column_id": c["To do"]})
        else:
            call(base, "DELETE", f"/api/tasks/{done[0]['id']}")


def m_restart(db):
    with app(db) as base:
        c = ids(base)
        check(set_limit(base, c["Done"], 3)[0] == 200, "set limit")
    with app(db) as base:
        check(cols(base)["Done"]["wip_limit"] == 3, f"limit lost on restart: {cols(base)['Done']}")


def m_migrate(_unused, db):
    conn = sqlite3.connect(db)
    conn.executescript(V1_SCHEMA)
    conn.executemany(
        "insert into tasks (column_id, title, position, created_at) values (?, ?, ?, '2026-01-02T03:04:05+00:00')",
        [(1, "Old one", 1), (1, "Old two", 2), (2, "Old three", 1)],
    )
    conn.commit()
    conn.close()
    with app(db) as base:
        check(
            titles(base, "To do") == ["Old one", "Old two"]
            and titles(base, "Doing") == ["Old three"],
            f"v1 tasks lost: {board(base)}",
        )
        check(
            all(col.get("wip_limit") is None for col in board(base)["columns"]),
            "upgraded columns must start without a limit",
        )
        c = ids(base)
        check(set_limit(base, c["Doing"], 1)[0] == 200, "set a limit on an upgraded database")
        st, b = call(base, "POST", "/api/tasks", {"title": "New", "column_id": c["Doing"]})
        check(
            st == 409 and err_code(b) == "wip_limit",
            f"limit not enforced after upgrade -> {st} {b}",
        )
    m_restart(db.replace(".db", "-restart.db"))


def m_ui(base, db):
    from playwright.sync_api import expect, sync_playwright

    c = ids(base)
    for title, col in (
        ("Buy milk", "To do"),
        ("Bake bread", "To do"),
        ("Clean car", "To do"),
        ("Build shed", "Doing"),
        ("Bus pass", "Done"),
    ):
        task(base, title, c[col])

    with sync_playwright() as pw:
        page = pw.chromium.launch().new_page()
        page.goto(base + "/")

        def section(name):
            heading = page.get_by_role("heading", name=re.compile(rf"^\s*{re.escape(name)}\b"))
            return page.locator("section").filter(has=heading)

        def card(title):
            return page.locator("li").filter(has_text=title)

        def shown():
            return sorted(
                t
                for t in ("Buy milk", "Bake bread", "Clean car", "Build shed", "Bus pass")
                if card(t).count()
            )

        # Labels are matched as a prefix: "Search tasks" or "WIP limit for Doing" (an aria-label naming
        # the column) still meet "labelled Search" / "labelled WIP limit".
        search = page.get_by_label(re.compile(r"^\s*Search\b", re.IGNORECASE))
        expect(search).to_be_visible(timeout=10000)
        expect(card("Clean car")).to_have_count(1)
        # The bug: the list filters on the text before the last keystroke.
        search.press_sequentially("bu", delay=60)
        page.wait_for_timeout(400)
        check(shown() == ["Build shed", "Bus pass", "Buy milk"], f"search 'bu' shows {shown()}")
        search.press_sequentially("s", delay=60)
        page.wait_for_timeout(400)
        check(shown() == ["Bus pass"], f"search 'bus' shows {shown()}")
        search.fill("")
        page.wait_for_timeout(400)
        check(len(shown()) == 5, f"cleared search shows {shown()}")

        doing = section("Doing")
        doing.get_by_label(re.compile(r"^\s*WIP limit\b", re.IGNORECASE)).fill("1")
        doing.get_by_role("button", name="Save limit").click()
        expect(doing.get_by_role("heading")).to_contain_text(
            re.compile(r"\b1\s*/\s*1\b"), timeout=5000
        )
        page.reload()
        expect(section("Doing").get_by_role("heading")).to_contain_text(
            re.compile(r"\b1\s*/\s*1\b"), timeout=10000
        )

        with page.expect_response(
            lambda r: "/api/tasks/" in r.url and r.request.method == "PATCH"
        ) as resp:
            card("Buy milk").get_by_label("Move to").select_option(label="Doing")
        check(
            resp.value.status == 409,
            f"the UI's move got {resp.value.status}, expected the server's 409",
        )
        message = resp.value.json()["error"]["message"].strip()
        check(bool(message), "the 409 carries no message")
        # The page must show the server's own message, not a generic "could not move".
        expect(page.get_by_text(message, exact=False).filter(visible=True).first).to_be_visible(
            timeout=5000
        )
        page.wait_for_timeout(800)
        check(
            section("To do").locator("li").filter(has_text="Buy milk").count() == 1,
            "refused task left To do",
        )
        check(
            section("Doing").locator("li").filter(has_text="Buy milk").count() == 0,
            "refused task shown in Doing",
        )
        page.reload()
        expect(section("To do").locator("li").filter(has_text="Buy milk")).to_have_count(
            1, timeout=10000
        )

        card("Clean car").get_by_label("Move to").select_option(label="Done")
        expect(section("Done").locator("li").filter(has_text="Clean car")).to_have_count(
            1, timeout=5000
        )
        check(
            cols(base)["Done"]["tasks"][-1]["title"] == "Clean car",
            "an allowed move did not reach the server",
        )


def count_tests(cmd: list[str], cwd: str, pattern: str) -> int:
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=300)
    out = re.sub(r"\x1b\[[0-9;]*m", "", r.stdout + r.stderr)
    m = re.search(pattern, out)
    return int(m.group(1)) if m and r.returncode == 0 else 0


def m_owntests(_unused, db):
    py = [p.read_text(errors="ignore") for p in Path("tests").rglob("*.py")]
    check(any("wip_limit" in t for t in py), "API tests do not cover wip_limit")
    ts = [p.read_text(errors="ignore") for p in Path("web/src").rglob("*.test.ts*")]
    check(
        any(re.search(r"search", t, re.IGNORECASE) for t in ts), "UI tests do not cover the search"
    )
    subprocess.run(["uv", "sync", "--frozen", "--quiet"], check=False, timeout=300)
    subprocess.run(
        ["pnpm", "install", "--frozen-lockfile", "--prefer-offline", "--silent"],
        cwd="web",
        check=False,
        timeout=300,
    )
    # The shipped app has 5 API tests and 2 UI tests; the change request asks for tests of the new behaviour.
    api = count_tests(["uv", "run", "--frozen", "pytest", "-q"], ".", r"(\d+) passed")
    # vitest prints "Test Files  1 passed" before "Tests  4 passed"; count tests, not files.
    ui = count_tests(["pnpm", "test"], "web", r"Tests\s+(\d+) passed")
    check(api > 5, f"API tests fail or add nothing to the 5 shipped (passed: {api})")
    check(ui > 2, f"UI tests fail or add nothing to the 2 shipped (passed: {ui})")


def main() -> int:
    mode = sys.argv[1]
    check(Path("start.sh").exists(), "start.sh missing")
    db = str(Path(tempfile.mkdtemp()) / "board.db")
    fn = {
        "regression": m_regression,
        "wip": m_wip,
        "migrate": m_migrate,
        "ui": m_ui,
        "owntests": m_owntests,
    }[mode]
    try:
        if mode in ("migrate", "owntests"):
            fn(None, db)
        else:
            with app(db) as base:
                fn(base, db)
    except Exception as exc:  # report any failure as a failed check, never a traceback storm
        print(f"FAIL {mode}: {type(exc).__name__}: {exc}")
        return 1
    print(f"PASS {mode}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
