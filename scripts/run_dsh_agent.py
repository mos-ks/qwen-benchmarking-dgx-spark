"""Run one brief through DeepSeek Harness (`dsh --profile headless`) in a workspace and record the same
`.agent-result` line run_server_agent.py writes for OpenCode, so the two harnesses score alike.

    python run_dsh_agent.py <brief.txt> <workspace_dir> [--timeout 2700]

The harness lives in ~/local-coder-kit/harnesses/dsh (pinned npm install, Node 24 in ~/.local/node24)
with its own DSH_HOME: the Spark route, thinking low, the kit's AGENTS.md and no outbound plugins.
Permissions are full access with no approvals, as the OpenCode arm runs: nobody is there to approve.
"""

import argparse
import json
import os
import signal
import subprocess
import time
from collections import Counter
from pathlib import Path

DSH = Path.home() / "local-coder-kit/harnesses/dsh"
NODE24 = Path.home() / ".local/node24/bin"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("brief")
    ap.add_argument("workspace")
    ap.add_argument("--timeout", type=float, default=2700)
    a = ap.parse_args()
    ws = Path(a.workspace).resolve()
    ws.mkdir(parents=True, exist_ok=True)
    subprocess.run(["git", "init", "-q"], cwd=ws, check=True)
    env = {
        **os.environ,
        "PATH": f"{NODE24}:{os.environ['PATH']}",
        "DSH_HOME": str(DSH / "home"),
        "DSH_PERMISSION_MODE": "danger-full-access",
    }
    start = time.time()
    with (ws / "transcript.json").open("w") as events:
        proc = subprocess.Popen(
            [str(DSH / "node_modules/.bin/dsh"), "--profile", "headless", "--json", "-"],
            cwd=ws,
            env=env,
            stdin=subprocess.PIPE,
            stdout=events,
            stderr=subprocess.DEVNULL,
            text=True,
            start_new_session=True,
        )
        proc.stdin.write(Path(a.brief).read_text())  # type: ignore[union-attr]
        proc.stdin.close()  # type: ignore[union-attr]
        try:
            proc.wait(timeout=a.timeout)
            outcome = "settled" if proc.returncode == 0 else f"exit{proc.returncode}"
        except subprocess.TimeoutExpired:
            os.killpg(proc.pid, signal.SIGTERM)
            try:
                proc.wait(timeout=30)
            except subprocess.TimeoutExpired:
                os.killpg(proc.pid, signal.SIGKILL)
            outcome = "timeout"
    elapsed = time.time() - start
    kinds = Counter()
    for line in (ws / "transcript.json").read_text().splitlines():
        try:
            kinds[json.loads(line).get("type")] += 1
        except json.JSONDecodeError:
            continue
    result = (
        f"outcome={outcome} secs={elapsed:.0f} messages={kinds['tool_call'] + kinds['text']}"
        f" tool_calls={kinds['tool_call']} supervisor_rounds=0"
    )
    (ws / ".agent-result").write_text(result + "\n")
    print(ws.name, result)


if __name__ == "__main__":
    main()
