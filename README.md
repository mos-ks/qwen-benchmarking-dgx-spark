# Qwen benchmarking on DGX Spark

Can a local model on one NVIDIA DGX Spark, in the right agent harness, match Claude Opus 5.5 in at most
twice Opus's time?

**On coding, yes. On visual front-end craft, not yet.** Qwen3.8-Flash-Next in OpenCode with this
repository's kit passed 16 of 17 coding cases completely on hidden tests, at 1.4 to 1.6 times Opus's
time. On four pixel-art and dashboard briefs it averaged 7.3 against Opus's 9.1, scored by Opus 5.5 as a
judge that knew which model built each page (not blind).

**[Results site](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/)**: every run, with its page live.

## Results

Kit v10 + lint rule ran every benchmark once on 2026-10-12, one session at a time, offline, with the
config the Spark serves. This table is that one full run; the [results site](https://mos-ks.github.io/qwen-benchmarking-dgx-spark/)
shows the median of all 1 to 3 runs per case with the same kit, so its times differ a little.

| Benchmark | Qwen3.8-Flash-Next + kit | Opus 5.5 |
|---|---|---|
| 11 full-stack and small coding cases (hidden tests) | all 1.0, 98.0 min in total (1.6x) | all 1.0, 62.7 min |
| 6 feature requests in real repositories (the pull request's own tests) | five 1.0, Zod 0.8; 64.0 min (1.4x) | all 1.0, 46.7 min |
| Pixel-art bonsai with wind | 8.0 in 17.1 min, 7.0 in 22.7 min | 9.0 in 14 min |
| Pixel-art lighthouse at night (held out) | 7.0 in 23.8 min, 7.5 in 26.0 min | 9.0 in 24.5 min |
| Pixel-art windmill in a tulip field (held out) | 6.5 in 22.4 min | 9.0 in 17.7 min |
| Personal finance dashboard (held out) | 8.0 in 25.8 min (2.6 min over the budget) | 9.5 in 11.6 min |

- **Coding meets the bar.** Every case passes its hidden tests except Zod, which the 45-minute limit
  stopped mid-change with 5 of its own new tests failing. Three full-stack cases took more than twice
  Opus's time: `habits-api` and `garden-feature` 2.4x, `status-page` 2.8x.
- **Pixel art does not.** Two of six runs reach 8. In 81 earlier Flash-Next runs no configuration scored
  8 or more on all four briefs; the means of 23 kit and harness variants range from 6.25 to 7.75, and
  single runs swing by a point.
- **The misses are drawing faults that survive the critique rounds**: a boxy rock, a chimney-thin
  windmill tower, a tree with four small foliage pads.

**Bug fixes in public repositories (2026-11-27).** Same model, 30 held-out bug-fix tasks from FreshSWE
(issues in litestar, pydantic-settings, sqlite-utils and urllib3), graded by each task's own tests:

| Per task | Kit v10.1 | Bash-only harness |
|---|---|---|
| Solved | 15 of 30 | 14 of 30 |
| Minutes | 8.3 | 23.0 |
| Output tokens | 12k | 50k |
| Solved with a reference fix of 50+ lines | 0 of 7 | 0 of 7 |

One run of each arm: the solve counts are not significantly different (3 tasks only the kit solved, 2
only the bash harness, sign test p = 1.0). The kit is 2.8 times faster with a quarter of the tokens, and
neither handles large fixes. Method, sizes and what the failures were:
[`docs/HISTORY.md`](docs/HISTORY.md#bug-fixes-in-public-repositories-kit-against-a-bash-only-harness-2026-11-27).

| | Opus 5.5 | Qwen3.8-Flash-Next + kit v10 + lint rule |
|---|---|---|
| Bonsai (Opus 9.0, Qwen 8.0) | ![Opus bonsai](results/screenshots/bonsai/opus-5-5-claude-code-ref/desktop-1.png) | ![Qwen bonsai](results/screenshots/bonsai/qwen3-8-flash-next-kit-v10-lint-rule-1/desktop-1.png) |
| Lighthouse (Opus 9.0, Qwen 7.5) | ![Opus lighthouse](results/screenshots/lighthouse/opus-5-5-claude-code-ref/desktop-1.png) | ![Qwen lighthouse](results/screenshots/lighthouse/qwen3-8-flash-next-kit-v10-lint-rule-2/desktop-1.png) |

![Bonsai brief: every run, quality against time](results/charts/bonsai_quality_vs_time.png)

![Best run per brief](results/charts/best_per_brief.png)

Comparison sheets, Opus first: [bonsai](results/screenshots/sheet-bonsai.png) ·
[lighthouse](results/screenshots/sheet-lighthouse.png) · [dashboard](results/screenshots/sheet-dashboard.png) ·
[windmill](results/screenshots/sheet-windmill.png). Raw numbers: [`results/data/`](results/data/).
Every table, kit version and experiment: [`docs/HISTORY.md`](docs/HISTORY.md).

## The live setup

| | |
|---|---|
| Model | Qwen3.8-Flash-Next NVFP4 (125B, 6B active, vision), vLLM on one DGX Spark, served as `qwen3-coder`; settings in [`serving/`](serving/README.md) |
| Harness | [OpenCode](https://opencode.ai) 1.18.35 |
| Kit | [`harness/`](harness/): [`AGENTS.md`](harness/AGENTS.md) rules; the [`visual-supervisor`](harness/plugins/visual-supervisor.js) plugin, which screenshots the page when the agent stops, has a calibrated critic score it, sends the fixes back and keeps the best version; the [`look`](harness/tools/look) critic; skills, among them a tested pixel-art drawing library; web search through a local SearXNG; `playwright-cli`; image input |
| Version | kit v10.1, live since 2026-10-16 |
| On a laptop | [one-click installers](harness/installers/README.md) for Windows, Linux and macOS: the agent runs on the laptop, the model stays on the Spark |

Kit v10.1 is kit v10 + lint rule plus web search, image input, `playwright-cli`, four `AGENTS.md` rules
from real use, and a Windows command runner (a dev server or browser a command leaves running can no
longer hang the agent). The full benchmark above ran on kit v10 + lint rule. A regression check on v10.1:
four small coding cases all 1.0 in 5.2 min; bonsai 6.5 and 7.5; and one bonsai run that ended its turn
after 4.4 minutes with no page. The supervisor acts only once a page exists, so nothing sent that run
back.

## What mattered

1. **The harness, not the rules, has to make the model look at its output.** Rules alone gave runs with
   0 screenshots and a blank page. Since the plugin screenshots and critiques on every stop (kit v3), no
   broken page has shipped.
2. **The model needs eyes and speed.** Text-only Qwen3-Coder-Next cannot use the loop; dense Qwen3.8-27B
   (20 tokens a second) hit the 45-minute limit every time.
3. **Tested building blocks beat more critique.** A small drawing library (kit v5) fixed shapes the critic
   had named for rounds.
4. **A small critic needs anchors.** Three judge-scored example screenshots raised its agreement with the
   judge from 0.63 to 0.74 (Spearman); a binary checklist made it worse.
5. **More process is not more quality.** A requirements checklist and a harness-run test loop (kit v9)
   added 30% time and no score; best-of-N removed bad draws but did not raise the ceiling.
6. **Decoding is the bottleneck.** Tools took 6.6 of 64.7 minutes in one round; the rest is the model
   writing at about 42 tokens a second. Thinking at low effort after the first request beats thinking off,
   which swung from 1.0x to 2.9x Opus's time.

Tried and dropped: [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 0.2, thinking off
after the plan, low thinking from the first request, best of two drafts, and the same kit in Qwen Code,
Pi and oh-my-pi. Each is in [`docs/HISTORY.md`](docs/HISTORY.md).

## Method

- **Briefs** ([`tasks/`](tasks/)): one-shot prompts, the same for every model. The kit was tuned on the
  bonsai; the lighthouse and dashboard are held out, and the windmill was added later as a fresh held-out
  brief.
- **Visual scoring**: three desktop frames 1.5 s apart and one phone frame, judged 1 to 10 by Claude Opus
  5.5. **The judge is not blind**: it knew which model built each page and belongs to the reference's
  family. Every page and screenshot is published so you can judge for yourself.
- **Coding scoring**: deterministic [hidden tests](tasks/agent-tasks/hidden-tests/) the agent never sees.
  Full-stack cases start the app as its README says, call the API, restart it and drive the UI in a real
  browser. Real-repository cases use the merged pull request's own tests plus the wider suite, and the
  repository's lint, format and type gates run on the changed files; each change is in
  [`results/diffs/`](results/diffs/) next to the upstream one.
- **Timing**: wall clock until the session settles, capped at 45 minutes; the goal is at most 2x Opus's
  time. Opus 5.5 ran as a Claude Code subagent with the same brief and limit; Qwen ran alone on the
  Spark, one session at a time.
- **Samples are small**: one to three runs per cell. Read differences under a point, or under the 2x
  run-to-run time spread, as noise.

## Repository

| Path | Contents |
|---|---|
| [`harness/`](harness/) | The kit: `AGENTS.md`, `opencode.json`, the plugin, tools, the skills written for this project, the installers, and ports of the supervisor to other harnesses |
| [`serving/`](serving/README.md) | vLLM settings per model |
| [`tasks/`](tasks/) | Briefs, coding case files, scaffolds and hidden tests |
| [`scripts/`](scripts/) | Runners, screenshot capture, charts and sheets |
| [`results/`](results/) | Generated pages, screenshots, diffs, raw data and charts |
| [`docs/HISTORY.md`](docs/HISTORY.md) | Every kit version, experiment and full result table |
| [`index.html`](index.html) | The results site |

## Reproduce

1. Serve a model as in [`serving/README.md`](serving/README.md).
2. Install OpenCode and the kit with an [installer](harness/installers/README.md), or by hand: copy
   [`harness/opencode.json`](harness/opencode.json) and [`harness/AGENTS.md`](harness/AGENTS.md) to
   `~/.config/opencode/`, the plugin to `~/.config/opencode/plugins/`, and put
   [`harness/tools/look`](harness/tools/look) and [`pick`](harness/tools/pick) on `PATH` (they need
   [uv](https://docs.astral.sh/uv/) and Playwright's Chromium). Keep
   [`harness/tools/anchors/`](harness/tools/anchors/) next to `look` (link `look` rather than copying it):
   those are the critic's calibration screenshots.
3. Start `opencode serve --port 4096` and run a brief:
   `python scripts/run_server_agent.py http://127.0.0.1:4096 tasks/bonsai.txt out/bonsai-1`.
4. Screenshot it with `scripts/capture_simple.py out/bonsai-1`; charts come from
   `uv run --with matplotlib python scripts/make_charts.py`.

## License

MIT for everything in this repository (see [LICENSE](LICENSE)). The pages under `results/apps/` were
written by the models named in their folder names.
