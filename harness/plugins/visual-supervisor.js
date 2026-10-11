// visual-supervisor: when a session goes idle after writing a web page, look at the page and
// send the critique back as the next turn, up to VISUAL_SUPERVISOR_ROUNDS times.
//
// Why a plugin and not a rule: models told "check your page with look" mostly do not (one run
// called look 0 times and shipped a blank page with a JS error, another called it 19 times and
// ran out of time). The harness decides when to look and how often; the model only fixes.
import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const MAX_ROUNDS = Number(process.env.VISUAL_SUPERVISOR_ROUNDS ?? 4);
// Keep polishing while the critic scores below this and time remains: a model that is "done" at
// minute 11 of a 28-minute budget leaves quality on the table.
const TARGET_SCORE = Number(process.env.VISUAL_SUPERVISOR_TARGET ?? 8);
const BUDGET_MIN = Number(process.env.VISUAL_SUPERVISOR_BUDGET_MIN ?? 25);
const PAGE = process.env.VISUAL_SUPERVISOR_PAGE ?? "index.html";
// From this minute on, tool results in a page-building session carry a wrap-up note (at most every
// NUDGE_EVERY_MIN). Without it a model verified its own dashboard with a self-written Playwright
// script for the whole 45 minutes and never stopped, so the supervisor never got a turn.
const WRAP_UP_MIN = Number(process.env.VISUAL_SUPERVISOR_WRAP_UP_MIN ?? 20);
const NUDGE_EVERY_MIN = Number(process.env.VISUAL_SUPERVISOR_NUDGE_EVERY_MIN ?? 3);
// One mid-course look. An agent that keeps building never goes idle, so the supervisor never got a
// turn: a lighthouse shipped as a tiny tower on an empty sea after 27 minutes without a stop. At this
// minute the harness looks once and puts the critique into the tool result the agent reads next.
// Set to "off" to disable.
const CHECKPOINT_MIN = Number(process.env.VISUAL_SUPERVISOR_CHECKPOINT_MIN ?? 10);
// Stop polishing after this many looks in a row that do not beat the best version, once the best is
// at least PLATEAU_FLOOR: past that point extra rounds mostly produce regressions that keep-best
// reverts (logged: 8, 8, 7 reverted, 7 reverted, ... until the budget ran out).
const PLATEAU = Number(process.env.VISUAL_SUPERVISOR_PLATEAU ?? 2);
const PLATEAU_FLOOR = Number(process.env.VISUAL_SUPERVISOR_PLATEAU_FLOOR ?? 7);
// Phase-split reasoning: think hard where it pays (planning the page) and briefly everywhere else.
// The first model request after the user's brief uses PLAN_EFFORT; later requests keep the model's
// configured effort. FIX_EFFORT (the first request after each harness critique) is off by default:
// the chat template writes the effort sentence at the top of the system prompt, so every switch
// re-prefills the whole conversation (50-78k tokens, about a minute, twice per critique).
const PLAN_EFFORT = process.env.VISUAL_SUPERVISOR_PLAN_EFFORT ?? "xhigh";
const FIX_EFFORT = process.env.VISUAL_SUPERVISOR_FIX_EFFORT ?? "";
// Hard cap on reasoning tokens per request (vLLM thinking_token_budget). Typical steps reason for
// under a hundred tokens; single runaway blocks of 5-13k tokens drove most of the run-to-run swings
// (one case took 70 s in one run and 481 s in the next). 0 disables the cap.
const PLAN_THINK_BUDGET = Number(process.env.VISUAL_SUPERVISOR_PLAN_THINK_BUDGET ?? 8192);
const THINK_BUDGET = Number(process.env.VISUAL_SUPERVISOR_THINK_BUDGET ?? 4096);
const seenUserMessages = new Map(); // sessionID -> Set of user message ids already planned for
// Keep the best round: models often make a page worse while "fixing" it (scores 8 then 7), so the
// harness snapshots the project after every critique that beats the best so far, restores that
// snapshot when a round scores lower, and leaves the best version on disk when supervision ends.
const SNAP = ".supervisor-best";
const SNAP_MAX_BYTES = 20 * 1024 * 1024;
const SKIP = new Set(["node_modules", "dist", "build"]);
const sessions = new Map(); // sessionID -> { started, rounds, done, nudged, best, bestCritique }
const LOG = process.env.VISUAL_SUPERVISOR_LOG;
function log(msg) {
  if (LOG) appendFileSync(LOG, `${new Date().toISOString()} ${msg}\n`);
}

function textOf(parts) {
  return (parts ?? []).filter((p) => p.type === "text").map((p) => p.text).join("\n");
}

async function firstUserRequest(client, id) {
  const res = await client.session.messages({ path: { id } });
  const msgs = res.data ?? res;
  const first = msgs.find((m) => m.info?.role === "user");
  return first ? textOf(first.parts) : "";
}

function session(id) {
  let s = sessions.get(id);
  if (!s) {
    s = { started: Date.now(), rounds: 0, done: false, nudged: 0 };
    sessions.set(id, s);
  }
  return s;
}

function projectEntries(directory) {
  return readdirSync(directory).filter((n) => !n.startsWith(".") && !SKIP.has(n));
}

function sizeOf(path) {
  const st = lstatSync(path);
  if (st.isSymbolicLink()) return 0;
  if (!st.isDirectory()) return st.size;
  return readdirSync(path).reduce((sum, n) => sum + sizeOf(join(path, n)), 0);
}

function snapshot(directory, name = SNAP) {
  const entries = projectEntries(directory);
  const bytes = entries.reduce((sum, n) => sum + sizeOf(join(directory, n)), 0);
  if (bytes > SNAP_MAX_BYTES) return false;
  const dst = join(directory, name);
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(dst, { recursive: true });
  for (const n of entries) cpSync(join(directory, n), join(dst, n), { recursive: true });
  return true;
}

// Makes the snapshot taken when the mid-course look started the best version.
function promote(directory) {
  const src = join(directory, SNAP + "-pending");
  if (!existsSync(src)) return false;
  const dst = join(directory, SNAP);
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
  return true;
}

// Overwrites the snapshotted files only; files created after the snapshot are left alone.
function restore(directory) {
  const src = join(directory, SNAP);
  if (!existsSync(src)) return false;
  for (const n of readdirSync(src)) cpSync(join(src, n), join(directory, n), { recursive: true, force: true });
  return true;
}

function wroteThePage(directory, s) {
  const page = join(directory, PAGE);
  // The kernel stamps files with a coarse clock that can trail Date.now() by a few ms.
  return existsSync(page) && statSync(page).mtimeMs >= s.started - 2000;
}

export const VisualSupervisor = async ({ client, $, directory }) => ({
  event: async ({ event }) => {
    try {
      await handle({ client, $, directory, event });
    } catch (err) {
      log(`error: ${err?.stack ?? err}`);
    }
  },
  "chat.params": async (input, output) => {
    try {
      effort(input, output);
    } catch (err) {
      log(`chat.params error: ${err?.stack ?? err}`);
    }
  },
  "tool.execute.before": async (input, output) => {
    try {
      guardBash(input, output);
    } catch (err) {
      log(`bash guard error: ${err?.stack ?? err}`);
    }
  },
  "tool.execute.after": async (input, output) => {
    try {
      await checkpoint({ client, $, directory }, input, output);
      nudge(directory, input, output);
    } catch (err) {
      log(`tool hook error: ${err?.stack ?? err}`);
    }
  },
});

function effort(input, output) {
  if (process.env.VISUAL_SUPERVISOR === "off") return;
  const kwargs = output.options?.chat_template_kwargs;
  if (!kwargs || kwargs.enable_thinking !== true) return; // thinking off stays off
  const msgId = input.message?.id;
  let seen = seenUserMessages.get(input.sessionID);
  if (!seen) {
    seen = new Set();
    seenUserMessages.set(input.sessionID, seen);
  }
  const fresh = Boolean(msgId) && !seen.has(msgId);
  const first = fresh && seen.size === 0;
  if (fresh) seen.add(msgId);
  const budget = first ? PLAN_THINK_BUDGET : THINK_BUDGET;
  if (budget > 0) output.options.thinking_token_budget = budget;
  if (!fresh) return;
  const level = first ? PLAN_EFFORT : FIX_EFFORT;
  if (!level) return;
  output.options.chat_template_kwargs = { ...kwargs, reasoning_effort: level };
  log(`effort ${level} for ${first ? "the brief" : "a follow-up"} in ${input.sessionID}`);
}

async function runLook({ client, $, directory }, id) {
  const request = (await firstUserRequest(client, id)).slice(0, 1500);
  const goal = request || "the page the user asked for";
  const out = await $`look ${PAGE} --goal ${goal}`
    .cwd(directory)
    .env({ ...process.env, LOOK_MAX_ROUNDS: "1000" })
    .quiet()
    .nothrow()
    .text();
  log(`look returned ${out.length} chars: ${out.slice(0, 160).replace(/\n/g, " ")}`);
  const score = Number((out.match(/SCORE:\s*(\d+(?:\.\d+)?)/i) || [])[1] ?? NaN);
  // look's own "Round 4 of 1000" lines describe the budget the harness lifted; the harness says which
  // round this is itself.
  const critique = out
    .replace(/^screenshots:.*$/m, "")
    .replace(/^\s*(This was round|Round) \d+ of \d+\b.*$/gim, "")
    .trim();
  return { out, score, critique };
}

// The look runs in the background: awaiting it here stalled the agent for 35-50 s, and the request
// after the stall re-prefilled the whole conversation. Its critique rides on the first tool result
// that finishes after it is ready. The project is snapshotted when the look starts, so keep-best
// stores the version that was scored, not whatever the agent wrote while the critic was thinking.
async function checkpoint(ctx, input, output) {
  if (!(CHECKPOINT_MIN >= 0) || process.env.VISUAL_SUPERVISOR === "off" || typeof output?.output !== "string") return;
  const s = session(input.sessionID);
  const pending = s.pendingLook;
  if (pending) {
    if (!pending.done) return;
    s.pendingLook = null;
    if (pending.text) output.output += pending.text;
    return;
  }
  if (s.checkpointed || s.done || s.rounds > 0) return;
  const elapsedMin = (Date.now() - s.started) / 60000;
  if (elapsedMin < CHECKPOINT_MIN || !wroteThePage(ctx.directory, s)) return;
  s.checkpointed = true;
  const look = { done: false, text: "" };
  s.pendingLook = look;
  const scored = snapshot(ctx.directory, SNAP + "-pending");
  runLook(ctx, input.sessionID)
    .then(({ out, score, critique }) => {
      log(`checkpoint ${input.sessionID} score=${score} at ${elapsedMin.toFixed(1)}min`);
      if (!/VERDICT:/i.test(out)) return;
      // Snapshot only: restoring files under an agent that is mid-edit would only confuse it.
      if (scored && Number.isFinite(score) && (s.best === undefined || score > s.best) && promote(ctx.directory)) {
        s.best = score;
        s.bestCritique = critique;
      }
      look.text =
        `\n\n[mid-course visual check by the harness at minute ${Math.round(elapsedMin)}, not part of the tool output] ` +
        `A vision model looked at ${PAGE} as it was then:\n\n${critique}\n\n` +
        `Fold the unmet requirements and top fixes into the work you are doing now. If the page is still unfinished, finish it first. ` +
        `Do not run look yourself; the harness checks again when you stop.`;
    })
    .catch((err) => log(`checkpoint error: ${err?.stack ?? err}`))
    .finally(() => {
      look.done = true;
      rmSync(join(ctx.directory, SNAP + "-pending"), { recursive: true, force: true });
    });
}

// Bash guard. Two patterns cost full-stack runs minutes: `pkill -f <pattern>` matches its own shell
// (whose command line contains the pattern) and kills the tool call; a server started in the
// foreground blocks the tool until its 120 s timeout. The guard rewrites both before they run.
const CH = String.raw`[^\s;&|<>]`;
const ENV = String.raw`(?:[A-Z_][A-Z0-9_]*=${CH}+\s+)*`;
const SERVER_FILE = String.raw`(?!${CH}*test)${CH}*(?:server|app|main|manage)${CH}*`;
const LAUNCHER = new RegExp(
  String.raw`^${ENV}(?:python3?\s+(?:-m\s+(?:http\.server|uvicorn|flask)|${SERVER_FILE}\.py)` +
    String.raw`|(?:\.\/|bash\s+|sh\s+)start\.sh|node\s+(?:--${CH}+\s+)*${SERVER_FILE}\.(?:m?js|ts)` +
    String.raw`|npm\s+(?:run\s+)?(?:dev|start|serve)|uvicorn|flask\s+run)(?:\s+${CH}+)*\s*$`,
);

function fixPkill(command) {
  return command.replace(
    /\b(pkill|pgrep)((?:\s+-[A-Za-z0-9]+)*?\s+-f(?:\s+-[A-Za-z0-9]+)*\s+)(?:'([^']*)'|"([^"]*)"|([^\s;&|'"]+))/g,
    (all, tool, flags, sq, dq, bare) => {
      const pattern = sq ?? dq ?? bare;
      if (!pattern || !/^[A-Za-z0-9]/.test(pattern)) return all;
      const q = dq !== undefined ? '"' : "'";
      return `${tool}${flags}${q}[${pattern[0]}]${pattern.slice(1)}${q}`;
    },
  );
}

// A background job only lets the tool return if it does not hold the tool's output pipe. `x &` without
// redirects holds it, and so does `a && x > log 2>&1 &`: the `&` backgrounds the whole && list, whose
// subshell keeps the pipe open while it waits for x. Both blocked full-stack runs for 120 s. This gives
// every top-level background job its own redirects and runs a backgrounded && tail in its own subshell.
function topLevel(cmd) {
  const bg = [];
  const seps = [];
  const ands = [];
  let quote = null;
  let depth = 0;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === "\\" && quote === '"') i++;
      continue;
    }
    if (c === "'" || c === '"') quote = c;
    else if (c === "\\") i++;
    else if (c === "(" || c === "{") depth++;
    else if (c === ")" || c === "}") depth--;
    else if (depth === 0 && (c === ";" || c === "\n")) seps.push(i);
    else if (depth === 0 && c === "&") {
      if (cmd[i + 1] === "&") {
        ands.push(i);
        i++;
      } else if (cmd[i - 1] !== ">" && cmd[i + 1] !== ">" && cmd[i - 1] !== "|") bg.push(i);
    }
  }
  return { bg, seps, ands };
}

function detachBackground(cmd) {
  const { bg, seps, ands } = topLevel(cmd);
  if (!bg.length || /(^|[;&|\n]\s*)wait\b/.test(cmd)) return cmd;
  let out = cmd;
  let changed = false;
  for (const at of [...bg].reverse()) {
    const start = Math.max(-1, ...seps.filter((i) => i < at), ...bg.filter((i) => i < at)) + 1;
    const lastAnd = Math.max(-1, ...ands.filter((i) => i > start && i < at));
    const head = lastAnd >= 0 ? cmd.slice(start, lastAnd + 2) : cmd.slice(start, start);
    const job = cmd.slice(lastAnd >= 0 ? lastAnd + 2 : start, at).trim();
    const hasOut = /(^|[^0-9&>])>{1,2}\s*\S|&>/.test(job);
    const hasErr = /2>|&>/.test(job);
    if (lastAnd < 0 && hasOut && hasErr) continue;
    const redirected = `${job}${hasOut ? "" : " > .bg.log"}${hasErr ? "" : " 2>&1"}${/<\s*\S/.test(job) ? "" : " < /dev/null"}`;
    // The && head stays inside a subshell, as it was when the whole list ran in the background.
    const replacement = lastAnd >= 0 ? ` ( ${head.trim()} ( ${redirected} & ) ) ;` : `${cmd.slice(start, at).match(/^\s*/)[0]}${redirected} &`;
    out = out.slice(0, start) + replacement + out.slice(at + 1);
    changed = true;
  }
  return changed ? `${out}\necho "[harness] background jobs were detached from this tool; output without its own log goes to .bg.log"` : out;
}

function rewriteBash(command) {
  const detached = detachBackground(fixPkill(command));
  if (detached !== fixPkill(command)) return detached;
  const cmd = detached;
  const m = /^(\s*cd\s+[^\s;&|]+\s*&&\s*)?([^\n]+)$/.exec(cmd);
  if (!m) return cmd;
  const body = m[2].trim();
  if (/\b(nohup|setsid|timeout)\b/.test(body) || !LAUNCHER.test(body)) return cmd;
  const program = body.replace(new RegExp(`^${ENV}`), "").replace(/['"]/g, "");
  return (
    `${m[1] ?? ""}{ setsid nohup ${body} > .server.log 2>&1 < /dev/null & } ; sleep 3; tail -n 20 .server.log; ` +
    `echo "[harness] started in the background (in the foreground it would block this tool for 120 s). ` +
    `Log: .server.log. Stop it with: pkill -f '[${program[0]}]${program.slice(1)}'"`
  );
}

function guardBash(input, output) {
  if (input.tool !== "bash" || process.env.BASH_GUARD === "off" || typeof output?.args?.command !== "string") return;
  const before = output.args.command;
  const after = rewriteBash(before);
  if (after !== before) {
    output.args.command = after;
    log(`bash guard ${input.sessionID}: ${before.slice(0, 120)} -> ${after.slice(0, 160)}`);
  }
}

function nudge(directory, input, output) {
  if (!WRAP_UP_MIN || process.env.VISUAL_SUPERVISOR === "off" || typeof output?.output !== "string") return;
  const s = session(input.sessionID);
  const elapsedMin = (Date.now() - s.started) / 60000;
  if (elapsedMin < WRAP_UP_MIN || (Date.now() - s.nudged) / 60000 < NUDGE_EVERY_MIN) return;
  if (!wroteThePage(directory, s)) return;
  s.nudged = Date.now();
  const used = Math.round(elapsedMin);
  const note =
    used >= BUDGET_MIN
      ? `${used} minutes used, the budget was about ${BUDGET_MIN}. Stop now: no more checks or polish.`
      : `${used} of about ${BUDGET_MIN} minutes used. The harness screenshots and critiques ${PAGE} every time you stop, ` +
        `so do not write your own check scripts or verification loops. Finish the change you are making, then stop.`;
  output.output += `\n\n[note from the harness, not from the tool] ${note}`;
  log(`nudge ${input.sessionID} tool=${input.tool} at ${elapsedMin.toFixed(1)}min`);
}

async function handle({ client, $, directory, event }) {
  {
    const id = event.properties?.sessionID;
    if (!id || process.env.VISUAL_SUPERVISOR === "off") return;
    const s = session(id);
    if (event.type !== "session.idle" || s.done) return;

    s.pendingLook = null; // a mid-course critique that has not been delivered is superseded by this look
    const page = join(directory, PAGE);
    log(`idle ${id} page=${existsSync(page)} rounds=${s.rounds}`);
    // Only sessions that wrote or changed the page in this session: everything else is not UI work.
    if (!wroteThePage(directory, s)) return;
    // After the last fix round there is one more look, so a final regression is still reverted.
    const lastLook = s.rounds >= MAX_ROUNDS;

    const { out, score, critique } = await runLook({ client, $, directory }, id);
    const elapsedMin = (Date.now() - s.started) / 60000;
    log(`score=${score} elapsed=${elapsedMin.toFixed(1)}min`);
    let regressed = false;
    if (Number.isFinite(score)) {
      if (s.best === undefined || score > s.best) {
        s.noGain = 0;
        if (snapshot(directory)) {
          s.best = score;
          s.bestCritique = critique;
          log(`best=${score} snapshot saved`);
        }
      } else {
        s.noGain = (s.noGain ?? 0) + 1;
        if (score < s.best && restore(directory)) {
          regressed = true;
          log(`score ${score} < best ${s.best}: restored the best version`);
        }
      }
    }
    const plateaued = PLATEAU > 0 && (s.noGain ?? 0) >= PLATEAU && (s.best ?? 0) >= PLATEAU_FLOOR;
    if (plateaued) log(`plateau: ${s.noGain} looks without beating ${s.best}, stopping`);
    const finished =
      (Number.isFinite(score) ? score >= TARGET_SCORE : /VERDICT:\s*GOOD/i.test(out)) || elapsedMin >= BUDGET_MIN || plateaued;
    if (finished || lastLook || !/VERDICT:/i.test(out)) {
      // Done, or look could not render or reach the model: stop, and leave the best version on disk.
      s.done = true;
      return;
    }
    log(`verdict not good, round ${s.rounds + 1}`);
    s.rounds += 1;
    const head = `Automatic visual check, round ${s.rounds} of ${MAX_ROUNDS} (sent by the harness, not the user). The target is ${TARGET_SCORE}/10 and there is time left to reach it. `;
    const text = regressed
      ? head +
        `Your last changes made the page worse (${score}/10, below the best version so far at ${s.best}/10), so the harness restored the best version on disk. ` +
        `This was the critique of that best version:\n\n${s.bestCritique}\n\n` +
        `Make one different, smaller fix for the most important unmet requirement. Re-read the files first: they changed. ` +
        `Do not run look yourself; the harness checks again when you stop.`
      : head +
        `A vision model looked at ${PAGE} in a browser:\n\n${critique}\n\n` +
        `Fix the console errors first, then the unmet requirements, then the top fixes. Keep what already works. ` +
        `Do not run look yourself; the harness checks again when you stop.`;
    // Not awaited: the follow-up turn ends in its own session.idle, which re-enters this handler.
    client.session.prompt({ path: { id }, body: { parts: [{ type: "text", text }] } }).catch(() => {});
  }
}
