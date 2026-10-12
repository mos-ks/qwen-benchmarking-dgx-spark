"""Hidden acceptance tests for feature requests in real open-source repositories. The agent works on
the commit before a merged pull request; the pull request's own test changes are the hidden tests.
Run from the agent's workspace:

    python3 realrepo_hidden_test.py <case> <feature|regression|owntests>

feature     the pull request's versions of its test files replace the workspace's, then those files run
regression  the base commit's versions of those test files replace the workspace's, then the wider test
            set around the change runs: everything that passed before still passes
owntests    the agent changed or added at least one test file, and the test files it touched pass

The overlay is undone afterwards, so the modes can run in any order and the agent's diff stays as it was.
"""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HIDDEN = Path(__file__).resolve().parent / "realrepo"
VITEST = ["npx", "vitest", "run", "--coverage.enabled=false"]
# The prepared checkout's own virtual environment: test dependencies only, and a .pth entry pointing at
# the workspace's src/ so the package under test is always the agent's copy.
VENV_PYTEST = [".venv/bin/python", "-m", "pytest", "-q", "-p", "no:cacheprovider"]
# Zod's vitest config needs require(esm), unflagged only from Node 22.12. The zod project runs the tests
# with type checks; compile-mode reruns them through the compiled parser.
ZOD_VITEST = [
    "env",
    "NODE_OPTIONS=--experimental-require-module",
    "npx",
    "vitest",
    "run",
    "--project",
    "zod",
    "--project",
    "compile-mode",
]
# Not sys.executable: the case runner starts this script under its own uv environment, which lacks
# pytest and sqlglot's optional test dependencies (pytz). The system python has them, and the base and
# reference checks of every case were made with it.
PY = "/usr/bin/python3"

CASES = {
    "sqlglot-8565": {
        "files": ["tests/dialects/test_mysql.py", "tests/dialects/test_starrocks.py"],
        "feature": [PY, "-m", "pytest", "-q", "-p", "no:cacheprovider"],
        "regression": [
            PY,
            "-m",
            "pytest",
            "-q",
            "-p",
            "no:cacheprovider",
            "tests/dialects",
            "tests/test_parser.py",
            "tests/test_transpile.py",
            # Fails at the base commit too: it needs an installed sqlglot package.
            "--deselect",
            "tests/dialects/test_dialect.py::TestDialect::test_lazy_load",
        ],
        "own": [PY, "-m", "pytest", "-q", "-p", "no:cacheprovider"],
        "is_test": lambda p: p.startswith("tests/") and p.endswith(".py"),
    },
    "hono-5141": {
        "files": ["src/middleware/jwt/index.test.ts", "src/middleware/jwk/index.test.ts"],
        "feature": VITEST,
        "regression": [*VITEST, "src/middleware", "src/helper", "src/utils"],
        "own": VITEST,
        "is_test": lambda p: ".test." in p,
    },
    "hono-5226": {
        "files": ["src/middleware/pretty-json/index.test.ts"],
        "feature": VITEST,
        "regression": [*VITEST, "src/middleware", "src/helper", "src/utils"],
        "own": VITEST,
        "is_test": lambda p: ".test." in p,
    },
    "attrs-1571": {
        "files": ["tests/test_validators.py"],
        "feature": VENV_PYTEST,
        # An agent that syncs attrs' own dev groups gains pytest-mypy-plugins, whose YAML tests then
        # need mypy on PATH; keep the base commit's test set so the regression check measures the code.
        "regression": [*VENV_PYTEST, "-p", "no:pytest-mypy-plugins", "tests"],
        "own": VENV_PYTEST,
        "is_test": lambda p: p.startswith("tests/") and p.endswith(".py"),
    },
    "click-3884": {
        "files": ["tests/test_options.py"],
        "feature": VENV_PYTEST,
        "regression": [*VENV_PYTEST, "tests"],
        "own": VENV_PYTEST,
        "is_test": lambda p: p.startswith("tests/") and p.endswith(".py"),
    },
    "zod-6652": {
        "files": [
            "packages/zod/src/v4/classic/tests/array.test.ts",
            "packages/zod/src/v4/classic/tests/map.test.ts",
            "packages/zod/src/v4/classic/tests/set.test.ts",
        ],
        "feature": ZOD_VITEST,
        "regression": [*ZOD_VITEST, "packages/zod/src"],
        "own": ZOD_VITEST,
        "is_test": lambda p: ".test." in p,
    },
}


def run(cmd: list[str]) -> tuple[bool, str]:
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    out = (r.stdout + r.stderr).strip().splitlines()
    return r.returncode == 0, "\n".join(out[-25:])


def changed_files() -> list[str]:
    """Paths the agent changed or added relative to the base commit, as git sees them."""
    out = subprocess.run(
        ["git", "status", "--porcelain", "--untracked-files=all"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    return [line[3:].split(" -> ")[-1] for line in out.splitlines() if line.strip()]


def overlay(case: dict, source: str) -> Path:
    """Replace the workspace's copies of the pull request's test files with the pull request's versions
    (source "pr") or the base commit's (source "base"); return the backup directory."""
    backup = Path(tempfile.mkdtemp(prefix="realrepo-"))
    for rel in case["files"]:
        target = Path(rel)
        if target.exists():
            (backup / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(target, backup / rel)
        target.parent.mkdir(parents=True, exist_ok=True)
        if source == "pr":
            shutil.copy2(HIDDEN / CASE_NAME / rel, target)
        else:
            base = subprocess.run(
                ["git", "show", f"HEAD:{rel}"], capture_output=True, check=True
            ).stdout
            target.write_bytes(base)
    return backup


def restore(case: dict, backup: Path) -> None:
    for rel in case["files"]:
        saved = backup / rel
        if saved.exists():
            shutil.copy2(saved, rel)
        else:
            Path(rel).unlink(missing_ok=True)
    shutil.rmtree(backup, ignore_errors=True)


def main() -> int:
    global CASE_NAME
    CASE_NAME, mode = sys.argv[1], sys.argv[2]
    case = CASES[CASE_NAME]
    if mode == "owntests":
        tests = [p for p in changed_files() if case["is_test"](p) and Path(p).exists()]
        if not tests:
            print("FAIL owntests: the change adds or edits no test file")
            return 1
        ok, tail = run([*case["own"], *tests])
    else:
        backup = overlay(case, "base" if mode == "regression" else "pr")
        try:
            ok, tail = run(
                case["regression"] if mode == "regression" else [*case["feature"], *case["files"]]
            )
        finally:
            restore(case, backup)
    print(tail)
    print(f"{'PASS' if ok else 'FAIL'} {mode}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
