"""Export each real-repo workspace's change as a unified diff against the base commit, new files
included, plus a one-line size summary. Usage: export_diffs.py <out_dir> [case ...]

Writes <out_dir>/<case>.diff and <out_dir>/<case>.diffstat.json ({"files", "added", "removed", "paths"}).
Linked dependency folders are excluded by the workspace's .git/info/exclude.
"""

import json
import subprocess
import sys
from pathlib import Path


def git(ws: Path, *args: str) -> str:
    return subprocess.run(
        ["git", "-C", str(ws), *args], capture_output=True, text=True, check=False
    ).stdout


def export(ws: Path) -> tuple[str, dict]:
    tracked = git(ws, "diff", "--no-color", "HEAD")
    untracked = [p for p in git(ws, "ls-files", "--others", "--exclude-standard").splitlines() if p]
    # Agent bookkeeping files are not part of the change.
    untracked = [
        p
        for p in untracked
        if not p.startswith((".done", ".agent-result", ".look", ".scratch", "transcript.json"))
    ]
    new = "".join(git(ws, "diff", "--no-color", "--no-index", "/dev/null", p) for p in untracked)
    added = removed = 0
    paths = []
    for line in git(ws, "diff", "--numstat", "HEAD").splitlines():
        a, r, path = line.split("\t", 2)
        added += int(a) if a.isdigit() else 0
        removed += int(r) if r.isdigit() else 0
        paths.append(path)
    for p in untracked:
        added += sum(1 for _ in (ws / p).open(errors="ignore"))
        paths.append(p)
    return tracked + new, {"files": len(paths), "added": added, "removed": removed, "paths": paths}


def main() -> None:
    out = Path(sys.argv[1])
    cases = sys.argv[2:] or sorted(p.name for p in out.iterdir() if (p / ".git").is_dir())
    for case in cases:
        diff, stat = export(out / case)
        (out / f"{case}.diff").write_text(diff)
        (out / f"{case}.diffstat.json").write_text(json.dumps(stat, indent=1) + "\n")
        print(f"{case}: {stat['files']} files, +{stat['added']} -{stat['removed']}")


if __name__ == "__main__":
    main()
