# History and detailed results

Everything behind the [README](../README.md): every kit version, every experiment and the full result
tables, as written when each run finished. Scores for the visual briefs come from Claude Opus 5.5 as
judge, which knew which model built each page (not blind). "Live kit" in the sections below means the
kit live at the time of writing: kit v10 + lint rule from 2026-10-12, kit v10.1 from 2026-10-16.

## Bug fixes in public repositories: kit against a bash-only harness (2026-11-27)

Does the kit help on real bug reports, compared with a bare agent loop on the same model? Both arms drove
Qwen3.8-Flash-Next on 30 held-out bug-fix tasks from FreshSWE: issues from four public Python
repositories (litestar 8, pydantic-settings 8, sqlite-utils 8, urllib3 6), chosen so that four sizes of
reference fix are equally represented. Each task runs in a sandbox at the commit before the fix, offline,
with its dependencies installed. The agent gets the issue text and nothing about tests. The task's own
tests grade the result: the merged pull request's tests must pass and the rest of the suite must keep
passing. Arm "kit" is OpenCode 1.18.35 with kit v10.1 running inside the sandbox, 30 minutes per task (web
search dropped, the sandbox is offline). Arm "bash" is a minimal harness whose only tool runs a shell
command: 60 minutes, 80 turns, history compacted from 14k tokens. Both arms ran two sessions at once, so
minutes here are not the single-session times used elsewhere in this repository.

| Per task | Kit | Bash harness |
|---|---|---|
| Solved | 15 of 30 | 14 of 30 |
| Minutes (sandbox setup and grading included) | 8.3 | 23.0 |
| Model calls | 38 | 64 |
| Output tokens | 12k | 50k |
| Sessions cut by the time limit | 0 | 0 |

| Size of the reference fix | Tasks | Kit | Bash |
|---|---|---|---|
| 1 to 5 lines | 8 | 6 | 6 |
| 6 to 15 lines | 8 | 7 | 6 |
| 16 to 49 lines | 7 | 2 | 2 |
| 50 lines or more | 7 | 0 | 0 |

- **One run of each arm. The solve counts are not significantly different**: 12 tasks both solved, 3 only
  the kit, 2 only the bash harness (sign test p = 1.0). Two runs of one setup on tasks like these flip
  about 10% of them, so only a paired run on the same tasks with a sign test can show a kit change helps.
- **The kit gets there 2.8 times faster with a quarter of the output tokens.**
- **Neither solves a large fix.** Nothing at 50 lines or more, 2 of 7 at 16 to 49. The kit's sessions on
  the largest tasks ended after 12 minutes on average with "done", well inside the limit. Of its 12
  failures at 16 lines or more, 4 are tests that import a private name the issue never gives, about 7 fix
  one part of the issue or one code path and miss another, and 1 never edited the source.
- **Not slow to start, and no history summaries.** 42% of a kit session went by before its first edit
  (3.4 of 7.0 minutes). The largest context was 87k tokens, so OpenCode never compacted a session: it
  compacts at the context size minus the output limit (230k here), and its pruning of old tool output is
  off unless configured.
- Output tokens of the bash arm come from a request log and include sessions that ran twice.

## Full run of the live kit (2026-10-12)

The bar: one configuration that scores at least 8 on every pixel-art brief and passes every coding case,
with no trade between them. The live kit (Qwen3.8-Flash-Next + OpenCode + kit v10 + lint rule) ran every
benchmark once, one session at a time, offline, with the same config the local coding API serves.

| Benchmark | Result | Opus 5.5 |
|---|---|---|
| Bonsai | 8.0 in 17.1 min, 7.0 in 22.7 min | 9.0 in 14 min |
| Lighthouse | 7.0 in 23.8 min, 7.5 in 26.0 min | 9.0 in 24.5 min |
| Windmill | 6.5 in 22.4 min | 9.0 in 17.7 min |
| Dashboard | 8.0 in 25.8 min (2.6 min over the budget) | 9.5 in 11.6 min |
| 11 full-stack and small coding cases | all 1.0, 98.0 min in total (1.6x) | all 1.0, 62.7 min |
| 6 real-repository feature requests | five 1.0, Zod 0.8; 64.0 min in total (1.4x) | all 1.0, 46.7 min |

- **The coding bar is met, the pixel-art bar is not.** Every coding case passes its hidden tests. The
  one exception is Zod, which the 45-minute limit stopped mid-change: the pull request's tests and the
  wider suite pass, but 5 of its own new tests fail. Three full-stack cases took more than twice Opus's
  time: `habits-api` 2.4x, `garden-feature` 2.4x and `status-page` 2.8x. On pixel art, two of six runs
  reach 8.0; the windmill (6.5) and both lighthouse runs (7.0, 7.5) do not.
- **This is not a trade the lint rule or kit v10 made.** In the 81 judged Flash-Next runs before this
  one, no configuration scored 8 or more on all four briefs, and only 7% of bonsai runs and 11% of
  lighthouse runs reached 8. Across 23 kit and harness variants the mean ranged from 6.25 to 7.75; the
  best (kit v3, kit v6 with thinking low, kit v8.1, kit v8.5) sit at 7.6 to 7.8. The live kit's 7.3 over
  six runs is inside that spread: single runs swing by a point.
- **The misses are drawing faults that survive the critique rounds** (one to three per run here): a boxy
  rock, a chimney-thin windmill tower, a tree with four small foliage pads, a row of glitch pixels.
  Best-of-2 with the critic picking gave no gain with kit v7: the drafts were usually close, and the
  critic picked the weaker windmill.


![Bonsai brief: quality against time](../results/charts/bonsai_quality_vs_time.png)

![Best run per brief](../results/charts/best_per_brief.png)

## Two speed experiments: DeepSeek Harness and thinking off (2026-10-12/13)

Both ran the same model (Qwen3.8-Flash-Next on the Spark), one session at a time, against the live kit.
**Neither is adopted: the live kit stays.** Pixel-art scores are by Opus 5.5, which knew which setup made
each picture (not blind).

| Setup | Coding: mean hidden-test score | Minutes on the 10 cases every run covered (Opus 41.1) | Bonsai | Lighthouse |
|---|---|---|---|---|
| Live kit, full run (morning) | 1.00 | 72.0 (1.75x) | 8.0, 7.0 | 7.0, 7.5 |
| Live kit, rerun beside DeepSeek Harness | 1.00 | 82.8 (2.0x) | | |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 0.2.0-rc.2, thinking low | 0.90 | 92.6 (2.25x) | | |
| Live kit, thinking off after the plan, run 1 | 1.00 | 41.4 (1.0x) | 6.5 | 7.0 |
| Live kit, thinking off after the plan, run 2 | 0.96 | 120.3 (2.9x) | 7.5, 6.0 | 5.0, 6.0 |

- **DeepSeek Harness** (headless profile, the kit's `AGENTS.md` and skills, telemetry and web tools off,
  thinking low on every request) was slower on 7 of the 10 cases, often 2 to 3 times on the small ones,
  with about twice the tool calls. It quit `habits-api` after the first test: the model answered "No
  response requested." with no tool call, which ends a headless turn. Its `notes-fullstack` rejects
  partial updates (0.7). The run was stopped after 11 cases as not worth finishing.
- **Thinking off after the plan is not faster, it swings.** Run 1 matched Opus's time on those 10 cases;
  run 2 took 2.9 times. Without thinking, the model loops when it is stuck: on `splitter-feature` it ran
  378 shell commands (207 with errors), reran the same ad-hoc test script 35 times and hit the 45-minute
  limit at 0.56; `habits-api` took 33.5 minutes against 6.9 in run 1. Zod scored 0.0 and 0.4 (the live
  kit: 0.8). Pixel art dropped too: a mean of 6.3 over six runs against the live kit's 7.4, with one
  lighthouse missing its tower.
- **One real-repository detail went the other way:** run 2 is the first Qwen run whose Click change
  leaves error messages alone where the request did not ask for a change. All its real-repository
  changes pass the repositories' lint, format and type gates.
- **A memory-watchdog stop mid-run is a harness fault, not a model one.** A GPU text-to-speech job that
  starts at 20:00 stopped vLLM during the live kit's `splitter-feature` run (0.89); the rerun scored 1.0.
  The serving recipe's supervisor now restarts the server after such a stop.

## Headline results

One configuration, all four briefs: the shipped setup is a single harness and kit version, so it
is judged as one, not as the best run any version ever produced on each brief.

| Brief | Opus 5.5 (reference) | Live config: Qwen3.8-Flash-Next + OpenCode + kit v10 + lint rule | Gap |
|---|---|---|---|
| Pixel-art bonsai with wind | 9.0 in 14 min | 8.0 in 17.1 min, 7.0 in 22.7 min | -1.5 |
| Pixel-art lighthouse at night (held out) | 9.0 in 24.5 min | 7.0 in 23.8 min, 7.5 in 26.0 min | -1.75 |
| Pixel-art windmill in a tulip field (held out from every kit change) | 9.0 in 17.7 min | 6.5 in 22.4 min | -2.5 |
| Personal finance dashboard (held out) | 9.5 in 11.6 min | 8.0 in 25.8 min (2.6 min over budget) | -1.5 |
| Mean | 9.1 | 7.3 | -1.8 |

Kit v7, the shipped setup before kit v10, averaged 7.4 (7.5, 7.5, 7.0, 7.5).

Visual goal, lowered from 8.5 to 8.0 on 2026-10-11: reached by kit v8.1, which scored 8.0 on the
bonsai (on its second run) and on the lighthouse. The work has since moved to what the agent is for:
[full-stack coding](#full-stack-coding-hidden-tests) and
[feature requests in real repositories](#feature-requests-in-real-repositories), matching Opus on every
hidden test within twice its total time. Kit v10 with a lint-and-format rule is live. Kit v8.5's windmill and dashboard runs
were never made. Every other
configuration is in [Flash-Next configurations side by side](#flash-next-configurations-side-by-side).

**[Open the results viewer](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/)**: Opus's page
on the left, every local run on a slider on the right, per brief.

Static comparison sheets (Opus first, then runs by score):
[bonsai](../results/screenshots/sheet-bonsai.png) ·
[lighthouse](../results/screenshots/sheet-lighthouse.png) ·
[dashboard](../results/screenshots/sheet-dashboard.png) ·
[windmill](../results/screenshots/sheet-windmill.png)

Open the pages live (they animate):

| Brief | Opus 5.5 | Best local run |
|---|---|---|
| Bonsai | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/bonsai/opus-5-5-claude-code-ref/) | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/bonsai/qwen3-8-flash-next-kit-v3-1/) (Flash-Next + kit v3) |
| Lighthouse | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/lighthouse/opus-5-5-claude-code-ref/) | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/lighthouse/qwen3-8-flash-next-kit-v7-thinking-medium-1/) (Flash-Next + kit v7, thinking medium) |
| Windmill | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/windmill/opus-5-5-claude-code-ref/) | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/windmill/qwen3-8-flash-next-kit-v5-thinking-low-1/) (Flash-Next + kit v5, thinking low) |
| Dashboard | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/dashboard/opus-5-5-claude-code-ref/) | [open](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/results/apps/dashboard/qwen3-6-35b-a3b-kit-v3-1/) (Qwen3.6-35B-A3B + kit v3) |

All generated pages are in [`results/apps/`](../results/apps/) and open directly in a browser; the
frames are in [`results/screenshots/`](../results/screenshots/). Raw numbers:
[`results/data/`](../results/data/).

## Full-stack coding (hidden tests)

The agent is meant for full-stack development, so every kit is also measured on coding cases scored by
deterministic [hidden tests](../tasks/agent-tasks/hidden-tests/) the agent never sees: they start the app the
way its README says, call the API, restart it, and drive the UI in a real browser. Case files:
[`tasks/agent-tasks/cases/`](../tasks/agent-tasks/cases/); runner: [`scripts/run_code_cases.py`](../scripts/run_code_cases.py).
Opus 5.5 ran each case as a Claude Code subagent restricted to the workspace; Qwen ran through the
OpenCode server with the kit. Score is the weighted share of hidden checks passed; time is wall clock.

| Case | What it tests | Opus 5.5 | kit v8.5 | kit v9 |
|---|---|---|---|---|
| `ledger-cents` | fix two money bugs in an existing Python module | 1.0 in 0.7 min | 1.0 in 0.9 min | 1.0 in 1.2 min |
| `ringbuf-c` | C ring buffer, built with ASan and UBSan | 1.0 in 0.8 min | 1.0 in 5.1 min | 1.0 in 1.0 min |
| `garden-feature` | feature in an existing TypeScript project | 1.0 in 1.2 min | 1.0 in 5.9 min | 1.0 in 6.4 min |
| `plants-fullstack` | API + SQLite + web UI from a README, UI driven in a real browser | 1.0 in 9.5 min | 1.0 in 19.5 min | 0.9 in 25.9 min |
| `habits-api` | standard-library HTTP + SQLite API from an empty folder | 1.0 in 5.3 min | 1.0 in 12.3 min | 1.0 in 18.0 min |
| `wordfreq-cli` | Python CLI with an exact output contract | 1.0 in 1.4 min | 1.0 in 1.2 min | 1.0 in 8.0 min |
| `status-page` | static incident status page (mechanical checks only) | 1.0 in 4.8 min | 1.0 in 14.6 min | 1.0 in 14.8 min |
| `duration-module` | strict TypeScript module, signatures pinned by type tests | 1.0 in 1.0 min | 1.0 in 0.8 min | 1.0 in 2.2 min |
| **All eight** | | **1.00**, 25 min | **1.00**, 60 min | **0.99**, 78 min |

- **Quality matches, time does not.** Kit v8.5 passes every hidden check, but takes 2.4 times Opus's
  time over the eight cases, and 2 to 3 times on the greenfield full-stack apps.
- **Kit v9 (a requirements checklist in `PLAN.md` before coding, plus the harness running the project's
  checks on every stop) made it slower and no better.** The agents already ran their own tests; the
  check supervisor found one real failure in eight runs.
- **These eight cases no longer separate configurations.** Two harder cases were added: a multi-user
  notes app (accounts and sessions, per-user privacy, keyset pagination, lost-update protection,
  idempotent retries, UI) and a change request in an existing app (a money bug plus a feature across
  schema migration, API, money logic and UI). Each hidden mode was checked against a reference
  implementation and against mutants that make one typical mistake (a 403 that leaks a note exists,
  last write wins, a retried POST that duplicates, editing a shipped migration instead of adding one).
  Raw data: [`results/data/fullstack_runs.json`](../results/data/fullstack_runs.json).

The times above for v8.5 and v9 come from two sessions sharing the GPU, which slows decoding by about
26%. The serial A/B below runs one session at a time, so its times compare directly with Opus's
(in progress; the [site](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/) shows the latest).
Kit v10 is v8.5 plus speed changes: a thinking-token budget (8192 on the first turn, 4096 after), no
effort switch after a critique (it re-prefilled the whole context), a bash guard (a `pkill -f` pattern
no longer matches its own shell, servers started in the foreground move to the background with a log,
background jobs no longer hold the tool's output pipe), and autonomous-mode rules in `AGENTS.md`.

Every case ran one to five times per kit, one session at a time, alternating kits; scores and times
of each run in order, then the mean time and its multiple of Opus's time. The low-thinking arm is kit
v10 with `reasoning_effort: low` from the first request instead of `xhigh` (see below).

| Case | Opus 5.5 | kit v8.5, serial | kit v10, serial | kit v10, low thinking |
|---|---|---|---|---|
| `splitter-feature` | 1.0, 6.7 min | 1.0, 1.0, 1.0 in 11.0, 20.7, 19.4 min; mean 17.0 min (2.5x) | 1.0, 1.0, 0.67, 1.0, 1.0 in 13.8, 6.0, 13.2, 9.4, 12.2 min; mean 10.9 min (1.6x) | 1.0 in 13.2 min (2.0x) |
| `notes-fullstack` | 1.0, 21.6 min | 1.0, 1.0, 1.0 in 36.2, 29.4, 17.7 min; mean 27.8 min (1.3x) | 1.0, 1.0, 1.0, 0.9 in 20.4, 13.3, 21.2, 7.3 min; mean 15.6 min (0.7x) | 0.7 in 14.3 min (0.7x) |
| `plants-fullstack` | 1.0, 9.5 min | 1.0, 0.7 in 9.8, 21.6 min; mean 15.7 min (1.6x) | 1.0, 0.8, 1.0 in 16.9, 21.9, 13.2 min; mean 17.4 min (1.8x) | 1.0 in 23.9 min (2.5x) |
| `habits-api` | 1.0, 5.3 min | 1.0, 1.0 in 15.4, 19.9 min; mean 17.7 min (3.4x) | 1.0, 1.0, 1.0 in 13.4, 10.5, 9.0 min; mean 11.0 min (2.1x) | 1.0 in 13.2 min (2.5x) |
| **All four** | **1.00**, 43.1 min | **0.97** mean score, 78.2 min (1.8x) | **0.96** mean score, 54.8 min (1.3x) | **0.93** mean score, 64.5 min (1.5x) |
| `board-feature` | 1.0, 9.9 min | 1.0 in 8.8 min (0.9x) | 1.0, 1.0 in 9.3, 12.8 min; mean 11.1 min (1.1x) | 1.0 in 10.1 min (1.0x) |

- **Kit v10 is about 30% faster than v8.5 at the same quality.** Summed over the mean time per case,
  v10 needs 1.3 times Opus's time and v8.5 1.8 times. Quality is level within noise: v8.5 missed hidden
  checks in one of 10 runs and v10 in three of 15, and every other run passed every check.
  - v8.5: a form label with a hint inside it, so not the exact label the README asks for.
  - v10: an equally split expense added through the UI after a reload that never appeared; validation
    errors coded `bad_json` instead of `validation`; and a server that does not percent-decode query
    values, so a URL-encoded pagination cursor (base64 padding sent as `%3D`) is rejected.
- **Low thinking from the first request is slower here, not faster.** DeepSeek reports good results
  with low thinking, so kit v10 ran against itself with only the first request's effort changed
  (`xhigh` with an 8192-token budget against `low`), one session at a time, arms alternating per case.
  Over the five cases the low arm took 74.6 minutes against 54.5, was faster only on `board-feature`
  (10.1 against 12.8 min), and scored lower on `notes-fullstack` (0.7 against 0.9). With less planning up
  front it took more turns: 66 messages against 50 on `plants-fullstack`, 30 against 22 on notes. Its
  notes app has a real race: after a reload the session check finishes after the password is typed and
  clears the field, so sign-in sends an empty password. On the three
  [real-repository cases](#feature-requests-in-real-repositories) it was faster on sqlglot (10.6 against
  19.5 min) and level on Hono; over all eight cases it took 91 minutes against 79. One run per case, so
  this is a direction, not a ranking; the shipped `xhigh` first turn stays.
- **Kit v10 + lint rule** (see [real repositories](#feature-requests-in-real-repositories)): 1.0 on
  `board-feature` in 12.7 min and on `splitter-feature` in 13.0 min, one run each.
- **Run-to-run spread is large.** The same kit on the same case varies by up to 2x in time (v10 on
  splitter: 6.0 to 13.8 minutes), so one run per case cannot rank two configurations.
- **On notes, v10 is faster than Opus.** In v8.5's first notes run, two shell commands ran to the 120 s
  tool limit: a `pkill -f` that killed its own shell, and a backgrounded `&&` list that held the output
  pipe. v10's bash guard rewrites both, and its thinking budget cut that run's reasoning from 32.8k to
  19.6k tokens. The Opus notes run read files outside its workspace, so its time is not a clean baseline.
- **Decoding is the bottleneck.** In v10's first round, 6.6 of 64.7 minutes were tool time; the rest is
  the model writing 28k to 51k tokens per case, reasoning included, at about 42 tokens a second. Raising
  MTP from 3 to 6 draft tokens made it slower, not faster: replaying captured agent requests with thinking
  on, decode fell from 39.8 to 36.5 tokens a second, because draft positions 4 to 6 were accepted only
  20%, 13% and 9% of the time.
- **`board-feature`** is a change request in an existing FastAPI + React + TypeScript app (uv, pnpm,
  pytest, vitest): fix a React search box that filters on the previous keystroke, and add per-column
  work-in-progress limits across a v2 schema migration, an API that answers 409 and must hold under 12
  simultaneous requests, and a UI that rolls back a refused move and shows the server's message. Each
  hidden mode was checked against a reference implementation and nine one-mistake mutants. Both kits match
  Opus on it in about the same time.

## Feature requests in real repositories

Each agent gets a real open-source repository at the commit before a merged pull request (merged after
June 2026, past the models' training data) and a feature request written from the pull request. The pull
request's own tests, which the agent never sees, decide whether the feature works; the wider test suite
around the change checks nothing broke; and the agent must add tests of its own. Every change is
published as a diff next to the upstream pull request's, in [`results/diffs/`](../results/diffs/). Opus ran
as a Claude Code subagent with the same brief; the Qwen arms ran in OpenCode on the Spark, one session at
a time.

| Case | Upstream PR | Opus 5.5 | kit v10 | kit v10, low thinking | kit v10 + lint rule (live), run 1 | run 2 | run 3 |
|---|---|---|---|---|---|---|---|
| [`sqlglot-alter-options`](https://github.com/tobymao/sqlglot/pull/8565): MySQL `ALTER TABLE` options between actions (parser, Python) | [+31 −13](../results/diffs/upstream-pr/sqlglot-alter-options.diff) | 1.0 in 7.3 min, [+86 −6](../results/diffs/opus-5-5/sqlglot-alter-options.diff) | 1.0 in 19.5 min (2.7x), [+56 −12](../results/diffs/kit-v10/sqlglot-alter-options.diff) | 1.0 in 10.6 min (1.5x), [+51 −13](../results/diffs/kit-v10-low-thinking/sqlglot-alter-options.diff) | 1.0 in 12.8 min (1.8x), [+51 −11](../results/diffs/kit-v10-lint-rule/sqlglot-alter-options.diff) | 1.0 in 9.5 min (1.3x), [+42 −7](../results/diffs/kit-v10-lint-rule-run-2/sqlglot-alter-options.diff) | 1.0 in 5.7 min (0.8x), [+39 −11](../results/diffs/kit-v10-lint-rule-run-3/sqlglot-alter-options.diff) |
| [`hono-jwt-realm`](https://github.com/honojs/hono/pull/5141): a `realm` option for the jwt and jwk middleware, with quote escaping (TypeScript) | [+137 −2](../results/diffs/upstream-pr/hono-jwt-realm.diff) | 1.0 in 3.0 min, [+255 −2](../results/diffs/opus-5-5/hono-jwt-realm.diff) | 1.0 in 4.1 min (1.4x), [+143 −2](../results/diffs/kit-v10/hono-jwt-realm.diff) | 1.0 in 4.0 min (1.3x), [+91 −2](../results/diffs/kit-v10-low-thinking/hono-jwt-realm.diff) | 1.0 in 4.8 min (1.6x), [+99 −2](../results/diffs/kit-v10-lint-rule/hono-jwt-realm.diff) | 1.0 in 5.7 min (1.9x), [+135 −2](../results/diffs/kit-v10-lint-rule-run-2/hono-jwt-realm.diff) | 1.0 in 3.8 min (1.3x), [+131 −2](../results/diffs/kit-v10-lint-rule-run-3/hono-jwt-realm.diff) |
| [`hono-pretty-json-types`](https://github.com/honojs/hono/pull/5226): prettyJSON formats every JSON media type, and only those (TypeScript) | [+50 −1](../results/diffs/upstream-pr/hono-pretty-json-types.diff) | 1.0 in 2.0 min, [+78 −1](../results/diffs/opus-5-5/hono-pretty-json-types.diff) | 1.0 in 1.2 min (0.6x), [+50 −1](../results/diffs/kit-v10/hono-pretty-json-types.diff), fails prettier | 1.0 in 1.9 min (1.0x), [+62 −1](../results/diffs/kit-v10-low-thinking/hono-pretty-json-types.diff) | 1.0 in 2.9 min (1.5x), [+54 −1](../results/diffs/kit-v10-lint-rule/hono-pretty-json-types.diff) | 1.0 in 1.8 min (0.9x), [+74 −1](../results/diffs/kit-v10-lint-rule-run-2/hono-pretty-json-types.diff) | 1.0 in 1.4 min (0.7x), [+59 −1](../results/diffs/kit-v10-lint-rule-run-3/hono-pretty-json-types.diff) |
| [`attrs-ne-validator`](https://github.com/python-attrs/attrs/pull/1571): an `ne()` validator like `lt`, `le`, `ge` and `gt` (Python) | [+52 −13](../results/diffs/upstream-pr/attrs-ne-validator.diff) | 1.0 in 1.9 min, [+81 −5](../results/diffs/opus-5-5/attrs-ne-validator.diff) | – | – | 1.0 in 6.2 min (3.2x), [+111 −0](../results/diffs/kit-v10-lint-rule/attrs-ne-validator.diff) | 1.0 in 8.1 min (4.2x), [+125 −0](../results/diffs/kit-v10-lint-rule-run-2/attrs-ne-validator.diff) | 1.0 in 3.2 min (1.7x), [+88 −1](../results/diffs/kit-v10-lint-rule-run-3/attrs-ne-validator.diff) |
| [`click-envvar-hint`](https://github.com/pallets/click/pull/3884): env var hints for sequences, and an empty `envvar` treated like none (Python) | [+54 −10](../results/diffs/upstream-pr/click-envvar-hint.diff) | 1.0 in 1.9 min, [+151 −4](../results/diffs/opus-5-5/click-envvar-hint.diff) | – | – | 1.0 in 3.7 min (1.9x), [+139 −16](../results/diffs/kit-v10-lint-rule/click-envvar-hint.diff) | 1.0 in 4.2 min (2.2x), [+156 −17](../results/diffs/kit-v10-lint-rule-run-2/click-envvar-hint.diff) | 1.0 in 4.8 min (2.6x), [+163 −16](../results/diffs/kit-v10-lint-rule-run-3/click-envvar-hint.diff) |
| [`zod-size-bounds`](https://github.com/colinhacks/zod/pull/6652): array, set and map size bounds fail before any element is parsed, in the runtime and the compiled parser (TypeScript monorepo) | [+93 −0](../results/diffs/upstream-pr/zod-size-bounds.diff) | 1.0 in 30.6 min, [+244 −4](../results/diffs/opus-5-5/zod-size-bounds.diff) | – | – | 1.0 in 45.0 min (1.5x, stopped by the 45-minute limit), [+477 −0](../results/diffs/kit-v10-lint-rule/zod-size-bounds.diff) | 1.0 in 25.4 min (0.8x), [+310 −0](../results/diffs/kit-v10-lint-rule-run-2/zod-size-bounds.diff) | 0.8 in 45.0 min (1.5x, stopped by the 45-minute limit), [+470 −29](../results/diffs/kit-v10-lint-rule-run-3/zod-size-bounds.diff), fails biome |

Every change in the table except kit v10's prettyJSON passes the repository's own lint, format and type
gates on the files it touched. Each case was checked on the base commit (feature tests fail, regression
passes: 0.2) and with the upstream pull request applied (1.0). Raw data, with a note per run where one is
due: [`results/data/realrepo_runs.json`](../results/data/realrepo_runs.json). The last three cases were added
after the lint rule went live, so only Opus and the live kit ran them.

- **Every agent delivers a working feature, on all six cases and in every run.** Each change passes the
  pull request's hidden tests and the wider suite; all but one pass the agent's own tests too. The
  exception is the third Zod run, which the time limit stopped with 5 of its own new tests failing. In sqlglot all agents restructure the
  same `ALTER TABLE` loop the way upstream did (actions and table options alternate until neither parses);
  in Hono the jwt and jwk changes are close to line-for-line upstream; in attrs Opus's and both Qwen runs'
  `ne()` match upstream's, word for word in places. Opus differs in scope on the first
  three: it limits options-between-actions to dialects without a required action (MySQL, Doris,
  StarRocks), escapes backslashes as well as quotes in the realm (RFC 7230 quoted-string), and writes the
  most tests.
- **Where Qwen's changes differ from upstream, read the diff.** Probed directly:
  - Click: all three Qwen runs move the env var lookup into one helper used by the help screen and the error
    message. That also changes error messages for options with no `envvar` under `auto_envvar_prefix`:
    `Missing option '--units' (env var: 'APP_UNITS').`, where upstream and Opus leave
    `Missing option '--units'.` The request did not ask for it, and a project asserting its error text
    would see the change.
  - Zod: run 1 behaves exactly like upstream on decode, encode and combined min and max bounds. Run 2 and
    Opus also apply the early size check when encoding (an oversized array with a bad element reports
    `too_big`; upstream reports the element's `invalid_type`).
  - Changelogs: run 1 on attrs named its entry `1600.change.md` after a pull request number it made up
    ("Use a plausible issue number"), and run 2 on Click cites issue 3870, which appears nowhere in the
    repository, the brief or its tool output. Opus left the attrs entry out because it had no number.
  - Size: Qwen writes more tests than upstream and Opus (Zod: +385 and +244 test lines against
    upstream's +40 and Opus's +180).
- **The tests do not run the repository's lint and format gates, so these ran separately** on the files
  each agent changed: ruff for sqlglot, attrs and Click (counting only findings the base commit does not
  already have), eslint, prettier and `tsc -p tsconfig.spec.json` for Hono, and biome plus the
  stacked-comment check for Zod. Kit v10's prettyJSON change failed prettier: it finished in 70 s without
  running the repository's `format` script, which its `test` script does not call. Its helper also sat
  between `prettyJSON`'s doc comment and the function.
- **Kit change from this: a lint-and-format rule, now live.** `AGENTS.md` now says that in an existing
  repository the `lint` and `format` scripts (or `make style`, or the pre-commit hooks) are part of the
  check even when the test script skips them. Every real-repository run since passes every gate, except
  the third Zod run, stopped mid-change with unformatted test files.
- **Time: within twice Opus's total, not on every case.** Over the six cases the live kit took 75.4, 54.7
  and 64.0 minutes against Opus's 46.7 (1.6x, 1.2x and 1.4x). It is over 2x on attrs in runs 1 and 2
  (3.2x and 4.2x; run 3 1.7x) and on Click in runs 2 and 3 (2.2x and 2.6x): Opus finished those in under two minutes, and the Qwen runs took 3.7 to 8.1, with run 2 on
  attrs spending part of it installing attrs' mypy group and running its type tests. On Zod, the largest
  case, run 2 was faster than Opus (25.4 against 30.6 min). Run 1 was stopped by the 45-minute limit while
  benchmarking an optimisation, with its change already complete; Zod's `AGENTS.md` asks for bundle-size,
  memory and speed measurements, which took most of Opus's time too. Run 3 hit the limit again, this time
  before its own tests passed. Run-to-run spread is wide: sqlglot 5.7 to 12.8 min, Zod 25.4 to 45.0.

Three hidden-test problems were found and fixed on the way, and every affected run was rescored with the
fixed checks:
- The pytest check of two full-stack cases used a `${env:...}` reference the runner did not expand, so
  every agent failed it.
- The plant app's UI check picked the innermost element containing the plant's name. In a valid
  `<li><div>Basil</div><button>Water</button></li>` layout that element holds no button. The check also
  expected an ISO date where the README asks only for "the next watering date".
- The attrs regression check ran pytest with whatever plugins the workspace had. Run 2 installed attrs'
  own mypy group, which brought pytest-mypy-plugins and 87 YAML type tests that need mypy on `PATH`, so
  it first scored 0.8. The check now leaves that plugin out for every arm, keeping the base commit's test
  set. With mypy on `PATH`, the 87 tests pass on its change.

The Zod workspaces first shared the original checkout's `node_modules`, where `zod` is a link back to the
package. In that setup the compile-mode tests imported the shared checkout's source, not the agent's. Each
workspace now gets its own `node_modules` folder with one link per entry, so `zod` resolves inside the
workspace; the reference and every run were checked after the fix. Opus's Zod brief predates it: it asked
only that compile-mode's existing tests keep passing, not that the compiled parser agree, and Opus changed
the compiler anyway. For its measurements Opus downloaded esbuild into a folder outside its workspace.

## What moved the needle

1. **The harness has to make the model look at its own output.** Telling a model "check your page"
   in its rules does little: one run called the screenshot tool 0 times and shipped a blank page,
   another called it 19 times and ran out of time. Kit v3 moves that decision into the harness: an
   OpenCode plugin screenshots the page whenever the agent stops, a vision model critiques it, and
   the critique goes back as the next turn (3 rounds at most). No broken page has shipped since.
2. **The model needs eyes.** Qwen3-Coder-Next is text-only; it cannot use the loop and drew floating
   circles and blobs in every harness. Vision-capable Qwen3.8-27B and Qwen3.6-35B-A3B can.
3. **Speed decides whether the loop fits the budget.** Qwen3.8-27B (dense, 20 tok/s) produced real
   pixel art with kit v2 but hit the 45-minute limit every time; Qwen3.6-35B-A3B (3B active,
   134.8 tok/s) runs the same loop in 7 to 19 minutes.
4. **Best-of-N removes bad draws but does not raise the ceiling.** Three parallel attempts with the
   vision model picking the winner landed on the same 6.5 as the best single run.
5. **A "write less code" skill hurts visual work.** Ponytail tells the agent to build the smallest
   version that does the core job. On from-scratch pixel art that cut craft (stacked round pads, a
   flat slab pot) without saving time: 6.0 and 6.5 against kit v4's 7.0 and 7.0.
6. **Thinking at low effort beats thinking off.** Every Flash-Next run before kit v5 had thinking
   switched off. Across kits v5 to v7, thinking low averages 7.4 over twelve runs against 6.9 for
   thinking off over nine, never fell below 6.0 (thinking off produced a 3.5), and averaged 7.7 on
   the held-out windmill against 6.8. Medium effort was not better (7.1) and swung more.
7. **Give the agent tested building blocks, not more critique.** The critic kept naming the same
   unmet shapes (jagged rocks, breaking foam) and the model kept failing to draw them; shipping a
   small drawing library (kit v5) fixed those shapes at once.
8. **A small critic needs anchors.** Replaying saved screenshots showed the plain self-critic calling
   7/10 pages 8/10 and stopping the fix loop; three judge-scored example screenshots fixed that
   (Spearman 0.63 to 0.74). A binary checklist made it worse.
9. **Easy, well-scoped coding tasks do not separate anything.** Every model and harness passed five
   small agent tasks and a feature added to an existing codebase; on the eight-case hidden-test suite
   Opus and kit v8.5 both score 1.00. What separates them there is time (2.4x), see
   [Full-stack coding](#full-stack-coding-hidden-tests).
10. **More process is not more quality.** A requirements checklist step and a harness-run test loop
   (kit v9) slowed full-stack work by 30% without raising a single score.

![Decode speed](../results/charts/decode_speed.png)

## Harness versions

| Version | Adds |
|---|---|
| kit v1 | [`harness/AGENTS.md`](../harness/AGENTS.md) rules (done = a check passed, read before writing, check library versions, no summary files, git) and 17 on-demand skills |
| kit v2 | the `pixel-art`, `visual-check` and `dataviz` skills, the [`look`](../harness/tools/look) tool (screenshots + vision critique, round budget enforced), thinking off |
| kit v3 | the [`visual-supervisor`](../harness/plugins/visual-supervisor.js) OpenCode plugin: the harness runs `look` when the agent stops and sends the critique back, up to 3 rounds |
| best of 3 | three kit v3 sessions in parallel, [`pick`](../harness/tools/pick) chooses the winner with the vision model |
| kit v4 | score-driven supervision: the critic first lists the brief's requirements, scores 1 to 10 and names the unmet ones; the plugin keeps sending fixes until 8/10, 4 rounds or 25 minutes. The `pixel-art` skill gains a fill-the-screen rule |
| kit v4 + ponytail | kit v4 with the [ponytail](https://github.com/DietrichGebert/ponytail) "smallest change that works" skill as always-on instructions |
| kit v5 | the `pixel-art` skill ships [`pixel-kit.js`](../harness/skills/pixel-art/pixel-kit.js), a tested drawing library the agent copies into the project (full-screen integer scaling, shaded trunks and foliage pads, jagged faceted rocks, rolling sea and foam, beams, glows, particles, text-grid sprites, 16 colour ramps); the agent may read, never edit, the skills folder |
| kit v5.1 | kit v5 plus a wrap-up note: from minute 20 of a page-building session the supervisor appends "the harness checks the page when you stop; do not write your own check scripts; finish and stop" to tool results |
| kit v6 | kit v5.1 plus a calibrated critic (three judge-scored example screenshots from other briefs, see [Critic calibration](#critic-calibration)), measured page checks handed to the critic (blank page, share of pixels that move between frames, phone overflow), and keep-best: the project is snapshotted whenever a round beats the best score and restored when a later round scores lower |
| kit v7 | kit v6 plus one mid-course check: at minute 10 the supervisor looks at the page once and appends the critique to the agent's next tool result |
| kit v8 | kit v7 plus an art-direction step (`ART.md`) in the pixel-art skill and a supervisor target of 9 (keep-best makes extra rounds safe) |
| kit v8.1 | kit v8 plus drawing-library rendering fixes (banded glow, seam-only sky dither, banded beam) |
| kit v8.2 | kit v8.1 plus a windswept/pine tree and connected rock foam in the drawing library |
| kit v8.3 | kit v8.2 plus a plateau stop (two looks in a row without beating the best version, once the best is 7 or more), a critic that flags a cut-off or tiny main subject, condensed craft rules, and replayed reasoning across turns (`interleaved: reasoning_content`) |
| kit v8.4 | kit v8.3 plus a foam fix for cliffs |
| kit v8.5 | kit v8.4 plus phase-split reasoning: the plugin sets `reasoning_effort` per request, `xhigh` for the first request after the brief, `medium` for the first after each critique, `low` otherwise |
| kit v9 | kit v8.5 plus a `PLAN.md` step (requirements checklist, design, acceptance checks) and a check supervisor that runs the project's own checks when the agent stops and sends failures back |
| kit v10 (live 2026-10-11 to 2026-10-12) | kit v8.5 plus speed changes: a thinking-token budget (8192 on the first turn, 4096 after), `xhigh` effort only on the first request (no switch after a critique, which re-prefilled the whole context), a bash guard (bracketed `pkill -f` patterns, foreground servers moved to the background with a log, background jobs detached from the tool's output pipe), a non-blocking mid-course look, and autonomous-mode rules in `AGENTS.md` (batch independent tool calls, scratch files in `.scratch/`, no plan files, fast test suites). A first v10 with the check supervisor and a fresh-context [`spec-review`](../harness/tools/spec-review) on stop was parked: review found too many false requirements |
| kit v10 + lint rule (live 2026-10-12 to 2026-10-16) | kit v10 plus one `AGENTS.md` rule: in an existing repository, its `lint` and `format` scripts (or `make style`, or pre-commit hooks) are part of the check even when its test script skips them |
| kit v10.1 (live since 2026-10-16) | kit v10 + lint rule plus web search (a local SearXNG through `mcp-searxng`, from 2026-10-13), image input in the OpenCode config, `playwright-cli` for clicking through pages, and fixes from real use on a Windows laptop: `AGENTS.md` asks the agent to say how it checked (a text snapshot is not seeing the page), to install a missing check tool the project's way, to check bundler apps at their dev server URL, and never to pipe or capture a command that starts a server or browser; on Windows the plugin runs every command through a small runner, so a process the command leaves behind (a dev server, a browser daemon) can no longer hold the tool open. Linux runs are unchanged by the runner |

Third-party skills used (not redistributed here; install from their repos):
[obra/superpowers](https://github.com/obra/superpowers) (TDD, debugging, verification, plans),
[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (incremental work, source-driven development, security, API design),
[pbakaus/impeccable](https://github.com/pbakaus/impeccable),
[Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill),
[vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) (React, React Native, web design guidelines),
[microsoft/playwright-cli](https://github.com/microsoft/playwright-cli),
[VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md), and ui-ux-pro-max.

## Flash-Next configurations side by side

Mean judged score over the four briefs (bonsai, lighthouse, windmill, dashboard), one run per brief
unless noted. Opus 5.5 averages 9.1 on the same briefs.

| Configuration | Bonsai | Lighthouse | Windmill | Dashboard | Mean |
|---|---|---|---|---|---|
| kit v5 / v5.1, thinking off | 7.5 | 7.5 | 6.5 | 7.5, 8.0 | 7.3 |
| kit v5 / v5.1, thinking low | 7.0 | 7.5 | 8.0 | 6.0 | 7.1 |
| kit v6, thinking off | 7.0 | 3.5 | 7.0 | 7.5 | 6.3 |
| kit v6, thinking low | 7.5 | 7.0 | 8.0 | 8.0 | 7.6 |
| kit v7, thinking low | 7.5 | 7.5 | 7.0 | 7.5 | 7.4 |
| kit v7, thinking medium | 6.5 | 8.0 | 6.0 | 8.0 | 7.1 |
| kit v7, thinking low, best of 2 (calibrated critic picks) | 7.0 | 7.5 | 7.0 | 7.5 | 7.3 |
| kit v8, thinking low (2 runs on bonsai and lighthouse) | 7.5, 7.5 | 7.5, 6.5 | | | 7.3 (two briefs) |
| kit v8.1, thinking low | 7.5, 8.0 | 8.0, 7.5 | | | 7.8 (two briefs) |
| kit v8.2, thinking low | 7.5, 6.5 | 7.5, 8.0 | 7.0 | 8.0 | 7.4 |
| kit v8.3, thinking low | 6.5, 7.5 | 7.5, 7.5 | | | 7.3 (two briefs) |
| kit v8.4, thinking low | 7.5 | 7.5 | | | 7.5 (two briefs) |
| kit v8.5, phase-split thinking | 8.0, 7.5, 7.5 | 7.5, 7.5, 7.5 | | | 7.6 (two briefs) |
| kit v9 | 7.5 | 6.5 | 7.5 | 8.0 | 7.4 |
| kit v10, speed | 7.0 | 6.5 | | | 6.8 (two briefs, one run each) |
| kit v10 + lint rule (live) | 8.0, 7.0 | 7.0, 7.5 | 6.5 | 8.0 | 7.3 |

Single runs swing by a point or more (the same setup produced a 3.5 and a 7.5 lighthouse), so read
the means, not single cells. Thinking low wins on the windmill every time (8.0, 8.0 against 6.5, 7.0)
and has not produced a collapse; kit v6 with thinking low is the best configuration so far.

## Harness comparison (same kit, same supervisor, thinking low)

The kit's supervisor was ported to Qwen Code (command hooks), Pi and oh-my-pi (extensions) through one
shared script, [`harness/harnesses/supervise.py`](../harness/harnesses/supervise.py), so only the harness differs.

| Harness | Bonsai | Lighthouse | Windmill | Dashboard | Mean |
|---|---|---|---|---|---|
| OpenCode 1.18 (kit v7) | 7.5 | 7.5 | 7.0 | 7.5 | 7.4 |
| Qwen Code 0.25 | 6.5 | 6.5 | 8.0 | 8.0 | 7.3 |
| Pi 1.1 | 7.0 | 7.5 | 7.0 | 7.0 | 7.1 |
| oh-my-pi 18.8 | 6.0 | 7.5 | | | 6.8 |

No harness beats OpenCode, which also serves the HTTP API natively, so it stays the one harness.

## Critic calibration

The supervisor's critic is the local model judging its own page, and a lenient critic stops the fix
loop early. `harness/tools/critic_replay.py` replays the saved screenshots of all 35 judged runs
through four critic designs and compares them with the judge's scores (the judge is itself not
blind, so this measures agreement with the judge used everywhere in this repo):

| critic | Spearman vs judge | mean offset | MAE | pairwise agreement |
|---|---|---|---|---|
| absolute 1-10 (kit v4 and v5) | 0.63 | +0.12 | 0.93 | 0.90 |
| absolute + three judge-scored example screenshots from other briefs | 0.74 | -0.11 | 0.82 | 0.91 |
| binary checklist generated from the brief | 0.25 | +1.55 | 2.43 | 0.82 |
| direct pairwise, both orders must agree | | | | 0.88 |

The binary checklist, which several papers recommend for large judges, was the worst here: the
model passed almost every check, including 12 of 12 on a windmill page without lattice sails or tulip
rows. Anchoring with scored examples helped most where it matters for stopping: on pages the judge
gave 7.0, the plain critic said 8 (stop) on four of seven; the anchored critic never went above 7.
Full numbers: [`results/data/critic_replay.md`](../results/data/critic_replay.md).

## Harness traps found on the way

- Qwen Code 0.25 hides some tool schemas behind `tool_search`; Qwen3-Coder-Next then calls those
  tools with guessed arguments, and three bad calls in one turn stop the turn ("The model got stuck
  while using tools"). Fix: `tools.toolSearch.threshold: 20`.
- `opencode run` hangs if stdin stays open (pass `< /dev/null`), its SQLite database locks when
  several runs share it (set `XDG_DATA_HOME` per run), and it exits on idle before a plugin can act,
  so the supervisor only works in server mode.
- In server mode with nobody at the UI, three permission defaults block forever: `question`
  (the model asks the user something), `external_directory` (it opens a screenshot outside the
  project) and `doom_loop`. [`harness/opencode.json`](../harness/opencode.json) denies all three.
- Qwen3.8-27B with thinking on sometimes ends a turn with an announcement and no tool call; thinking
  off avoided it, and that choice was carried over to Flash-Next for too long. Flash-Next's chat
  template defaults to `reasoning_effort: xhigh` when thinking is on; `low` (set through
  `chat_template_kwargs`, or a top-level `reasoning_effort` on vLLM) is the kit default now. vLLM's `tool_choice: "required"` returned an empty tool-call list on the build used
  (`auto` works).
- Qwen3.8-Flash-Next takes nearly all of the Spark's memory; under four parallel agent sessions
  (each with a headless browser for screenshots) the recipe's memory watchdog stopped it twice. It
  now runs with a smaller KV cache and two sessions at a time.

## Early code checks

Before the full-stack suite: BigCodeBench-Hard (89 tasks, partial credit = share of unit tests
passed), five small agent tasks and a greenfield API, all scored by hidden tests.

| Check | Qwen3-Coder-Next | Qwen3.8-27B |
|---|---|---|
| BigCodeBench-Hard, bare / terse prompt | 0.579 / 0.608 | 0.633 / 0.582 |
| 5 agent tasks, OpenCode + kit (10 attempts) | 10/10 | 10/10 |
| Greenfield API, OpenCode + kit (mean of 3) | 0.57 | 0.60 |
| Greenfield API, OpenCode without rules or skills | 0.2 | |
| Greenfield API, Qwen Code 0.25 | 0.60 | |

Small samples (2 to 3 runs per cell); treat differences under about one point as noise.

## Status

- Done: Qwen3-Coder-Next, Qwen3.8-27B, Qwen3.6-35B-A3B on all briefs and harness versions above.
- Qwen3.8-Flash-Next with kit v3: bonsai 7.5 (10.9 and 21.7 min), lighthouse 7.0 (hit the 45 min cap), dashboard 8.5 (37.3 min, over its 23 min budget). Best quality so far, but slower than the budget on the larger briefs.
- Qwen3.8-Flash-Next with kit v4: bonsai 7.0 (15.8 min), lighthouse 7.0 (27.7 min, down from the 45 min cap with kit v3). The 25-minute supervision budget stopped the overrun; quality did not move (one run each, so within noise).
- Kit v4 plus the [ponytail](https://github.com/DietrichGebert/ponytail) skill (loaded as always-on instructions) on Flash-Next: bonsai 6.0 (30.1 min), lighthouse 6.5 (27.3 min). Lower on both briefs and no faster, so it stays out of the kit.
- Kit v4 on the new windmill brief: 5.0 (25.5 min). On the dashboard it wrote its own Playwright check script and verified for the whole 45 minutes, so the supervisor never got a turn: 7.0, timeout.
- Kit v5 (drawing library): bonsai 7.5 in 11.9 min, lighthouse 7.5 in 25.9 min, the best lighthouse and the fastest good bonsai so far. The critic scored both 8 or more on its first look, so no supervisor rounds ran.
- Kit v5 on the windmill brief: 6.5 in 30.9 min, up from kit v4's 5.0. The drawing library carried over to a scene it was not built for.
- Kit v5.1 on the dashboard (from minute 20, tool results carry a note to stop self-checking and finish): 8.0 in 26.7 min and 7.5 in 21.7 min. Both stopped on their own, against kit v4's 45-minute timeout.
- Kit v5 with thinking on at `reasoning_effort: low` (every earlier run had thinking off): windmill 8.0 in 17.8 min (from 6.5 in 30.9 min, with real lattice sails and tulip rows in perspective), bonsai 7.0 in 23.0 min (from 7.5 in 11.9 min). One run each; the windmill jump is the largest single gain so far, on the brief no harness change was tuned on.
- Thinking low on the other two briefs: lighthouse 7.5 in 20.7 min (same score, 5 min faster), dashboard 6.0 (the category donut rendered as an empty ring) against 8.0 and 7.5 with thinking off. Across the four briefs thinking low moved scores by +1.5, -0.5, 0 and about -1.75: not a consistent win on single runs, so the next rounds use two runs per cell.
- Critic calibration (offline, no new pages): every saved screenshot replayed through four critic designs and compared with the judge, see [Critic calibration](#critic-calibration).
- Kit v6, thinking off: bonsai 7.0, lighthouse 3.5 (the agent first stopped at minute 27, after the supervisor's budget, so no fix round ran), windmill 7.0, dashboard 7.5. Thinking low: 7.5, 7.0, 8.0, 8.0.
- Kit v7 (one mid-course critique at minute 10, folded into the agent's next tool result, so every run gets feedback even if it never stops), thinking low: bonsai 7.5, lighthouse 7.5, windmill 7.0, dashboard 7.5. Same mean as kit v6 within noise; no run below 7.
- Kit v7 with thinking medium: bonsai 6.5 (tree too small), lighthouse 8.0 in 15 min, windmill 6.0 (sails drawn as a dark disc), dashboard 8.0. Mean 7.1, against 7.4 for low: medium is not better and swings more.
- Best-of-2 with kit v7 and thinking low (two attempts per brief in parallel, the calibrated critic picks, `pick` breaks ties): 7.0, 7.5, 7.0, 7.5. No gain over single runs: the two drafts were usually close, and the critic picked the weaker windmill. Its wall clock is the slower draft plus selection, so the dashboard ran 5 minutes over budget.
- Kits v8 to v8.5 (art direction, drawing-library fixes, plateau stop, phase-split reasoning): bonsai
  and lighthouse between 6.5 and 8.0, best 8.0 on each; none reached the 8.5 goal on both. Phase-split
  reasoning (v8.5) was the fastest good configuration (22 to 27 min).
- Kit v9 on all four briefs: 7.5, 6.5 (lantern cut off by the top edge), 7.5 (best windmill since kit
  v6), 8.0. On the eight coding cases: 0.99, 78 min against kit v8.5's 1.00 in 60 min. Not shipped.
- Kit v10 on the full-stack suite, one session at a time: 0.96 mean score at 1.3 times Opus's time over
  the four original cases (v8.5: 0.97 at 1.8 times). Low thinking from the first request: 0.93 at 1.5
  times, so not adopted.
- Feature requests in six real repositories (sqlglot, Hono, attrs, Click, Zod): every Qwen run passes
  the pull request's hidden tests. One change failed the repository's formatter, which led to a
  lint-and-format rule in `AGENTS.md`. With it, every change also passes the repositories' lint, format
  and type gates. Over the six cases the live kit took 1.6 and 1.2 times Opus's time in two runs, and
  more than twice Opus's time on the two smallest cases. A third run, part of the full run of the live kit, matched it,
  except Zod, which the time limit stopped at 0.8.
- Full run of the live kit on every benchmark (2026-10-12): 16 of 17 coding cases at 1.0, Zod 0.8;
  pixel art 8.0, 7.0, 7.0, 7.5, 6.5, 8.0 (mean 7.3). The coding bar is met; 8 on every pixel-art brief
  is not, and no configuration has met it in 81 runs.
- DeepSeek Harness and thinking off after the plan (2026-10-12/13): neither beats the live kit; thinking off is fast in one run and 2.9 times Opus's time in the next, and lowers pixel art to a mean of 6.3. See [Two speed experiments](#two-speed-experiments-deepseek-harness-and-thinking-off-2026-10-1213).
- Web search added to the live kit (2026-10-13): the agent queries a local SearXNG through `mcp-searxng` (see `harness/opencode.json`). Quick check on four small coding cases: all 1.0 in 5.2 min, against 4.9 and 4.1 min in the two earlier live-kit runs. The benchmark runs above were made without it.
- Kit v10.1 (2026-10-16), a regression check after the new rules: four small coding cases all 1.0 in
  5.2 min (`ledger-cents`, `ringbuf-c`, `wordfreq-cli`, `duration-module`); bonsai 6.5 in 22.5 min and 7.5
  in 23.4 min, and one run that ended its turn after 4.4 minutes with no page, on a made-up
  "Discarded invalid parameters" warning. The supervisor acts only once a page exists, so nothing sent
  that run back. The full benchmark has not been rerun on v10.1.
- Bug fixes in public repositories (2026-11-27): kit v10.1 solved 15 of 30 FreshSWE tasks against 14 for a
  bash-only harness on the same model, in 8.3 against 23.0 minutes a task; neither solved a fix of 50 lines
  or more. One run each, not significant (sign test p = 1.0). See
  [Bug fixes in public repositories](#bug-fixes-in-public-repositories-kit-against-a-bash-only-harness-2026-11-27).
  Next: a candidate rule for issue fixes (list every behavior the issue asks for, a failing test first, a
  passing test per item before finishing), in a paired run against v10.1 on the same 30 tasks.
- This repository is updated as runs finish.
