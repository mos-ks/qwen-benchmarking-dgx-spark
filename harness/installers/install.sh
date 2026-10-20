#!/usr/bin/env bash
# Install the local-coder kit for OpenCode and the Kilo Code VS Code extension.
# Writes ~/.config/opencode/{opencode.json,AGENTS.md,plugins/visual-supervisor.js},
# ~/.config/kilo/{opencode.json,AGENTS.md}, ~/.agents/skills/ (read by both) and links look and pick
# into ~/.local/bin (they need uv and Playwright's Chromium), plus the spark-code launcher. Existing files are moved to *.bak-<timestamp>, never
# overwritten in place.
#
#   ./install.sh                          # laptop on the server's network (http://your-server:8000/v1)
#   ENDPOINT=http://127.0.0.1:8000/v1 SEARXNG_URL=http://127.0.0.1:8080 ./install.sh   # on the Spark itself
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
. "$here/kit/model.env"
ENDPOINT="${ENDPOINT:-http://your-server:8000/v1}"
# Web search for the agent: the Spark's SearXNG, through the searxng MCP server (needs npx).
SEARXNG_URL="${SEARXNG_URL:-http://your-server:8080}"
oc_dir="$HOME/.config/opencode"
kilo_dir="$HOME/.config/kilo"
skills_dir="$HOME/.agents/skills"
stamp=$(date +%Y%m%d-%H%M%S)

backup() {
  if [ -e "$1" ]; then
    mv "$1" "$1.bak-$stamp"
    echo "backed up $1 -> $(basename "$1").bak-$stamp"
  fi
}

mkdir -p "$oc_dir" "$kilo_dir" "$(dirname "$skills_dir")"
config=$(sed -e "s#{{ENDPOINT}}#$ENDPOINT#" -e "s#{{SEARXNG_URL}}#$SEARXNG_URL#" -e "s#{{CONTEXT}}#$CONTEXT#" \
  -e "s#{{TEMPERATURE}}#$TEMPERATURE#" -e "s#{{TOP_P}}#$TOP_P#" "$here/kit/opencode.json.template")
backup "$oc_dir/opencode.json"; printf '%s\n' "$config" > "$oc_dir/opencode.json"
backup "$kilo_dir/opencode.json"; printf '%s\n' "$config" > "$kilo_dir/opencode.json"
backup "$oc_dir/AGENTS.md"; cp "$here/kit/AGENTS.md" "$oc_dir/AGENTS.md"
backup "$kilo_dir/AGENTS.md"; cp "$here/kit/AGENTS.md" "$kilo_dir/AGENTS.md"
mkdir -p "$skills_dir"
# Replaced skills go to a sibling directory: a backup left inside skills/ would load as a
# second skill with the same name.
skills_backup="$(dirname "$skills_dir")/skills-backup-$stamp"
for skill in "$here"/kit/skills/*/; do
  name=$(basename "$skill")
  if [ -e "$skills_dir/$name" ]; then
    mkdir -p "$skills_backup"
    mv "$skills_dir/$name" "$skills_backup/$name"
    echo "backed up $skills_dir/$name -> $skills_backup/$name"
  fi
  cp -R "$skill" "$skills_dir/$name"
done
grep -rl '{{SKILLS_DIR}}' "$skills_dir" | while read -r f; do
  sed -i.tmp "s#{{SKILLS_DIR}}#$skills_dir#g" "$f" && rm -f "$f.tmp"
done
# The visual supervisor (OpenCode plugin) and the tools it calls. look finds its calibration
# anchors next to its real path, so it is linked, not copied.
mkdir -p "$oc_dir/plugins" "$HOME/.local/bin"
backup "$oc_dir/plugins/visual-supervisor.js"
cp "$here/kit/plugins/visual-supervisor.js" "$oc_dir/plugins/visual-supervisor.js"
for tool in look pick; do
  ln -sfn -- "$here/tools/$tool" "$HOME/.local/bin/$tool"
done
# spark-code: OpenCode with the environment the Spark's agent server (your-server) runs with, so
# the kit behaves here exactly as it was benchmarked there. Without it OpenCode also loads Claude Code's
# rules and skills, the pixel-art critic stops polishing at 8 instead of 9, and look and pick (the
# screenshot critic) look for the model on this machine instead of the Spark.
backup "$HOME/.local/bin/spark-code"
cat > "$HOME/.local/bin/spark-code" <<WRAPPER
#!/usr/bin/env bash
export OPENCODE_DISABLE_CLAUDE_CODE=1 VISUAL_SUPERVISOR_TARGET=9 VISUAL_SUPERVISOR_PLAN_EFFORT=xhigh
export LOOK_ENDPOINT="\${LOOK_ENDPOINT:-$ENDPOINT}"
# playwright-cli opens Google Chrome by default, which the installers do not install (and which has no
# Linux arm64 build); its own Chromium is installed instead.
export PLAYWRIGHT_MCP_BROWSER="\${PLAYWRIGHT_MCP_BROWSER:-chromium}"
command -v opencode >/dev/null || export PATH="\$HOME/.local/bin:\$HOME/.local/node-global/bin:\$HOME/.local/node/bin:\$PATH"
exec opencode "\$@"
WRAPPER
chmod +x "$HOME/.local/bin/spark-code"

# VS Code: the opencode extension starts \`opencode --port N\` in an integrated terminal, so those
# terminals get the same environment (and PATH, for a user-local Node) through the user settings.
if command -v code >/dev/null && command -v node >/dev/null; then
  code --install-extension sst-dev.opencode --force >/dev/null 2>&1 && echo "VS Code: opencode extension installed"
  settings="$HOME/.config/Code/User/settings.json"
  [ "$(uname)" = Darwin ] && settings="$HOME/Library/Application Support/Code/User/settings.json"
  envkey="terminal.integrated.env.linux"; [ "$(uname)" = Darwin ] && envkey="terminal.integrated.env.osx"
  mkdir -p "$(dirname "$settings")"
  # shellcheck disable=SC2016  # JavaScript, and ${env:...} is VS Code's syntax, not the shell's
  node -e '
    const fs = require("fs");
    const [file, key, endpoint] = process.argv.slice(1);
    const env = { OPENCODE_DISABLE_CLAUDE_CODE: "1", VISUAL_SUPERVISOR_TARGET: "9",
      VISUAL_SUPERVISOR_PLAN_EFFORT: "xhigh", LOOK_ENDPOINT: endpoint, PLAYWRIGHT_MCP_BROWSER: "chromium",
      PATH: "${env:HOME}/.local/bin:${env:HOME}/.local/node/bin:${env:PATH}" };
    let s = {};
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8").trim()) {
      try { s = JSON.parse(fs.readFileSync(file, "utf8")); }
      catch { console.log("VS Code: " + file + " has comments, so it was left alone; add to it:\n  \"" + key + "\": " + JSON.stringify(env)); process.exit(0); }
      fs.copyFileSync(file, file + ".bak-" + Date.now());
    }
    s[key] = { ...(s[key] || {}), ...env };
    fs.writeFileSync(file, JSON.stringify(s, null, 4) + "\n");
    console.log("VS Code: terminal settings written to " + file);
  ' "$settings" "$envkey" "$ENDPOINT"
fi

echo "installed: $oc_dir, $kilo_dir, $(find "$here/kit/skills" -mindepth 1 -maxdepth 1 -type d | wc -l | tr -d ' ') skills in $skills_dir, endpoint $ENDPOINT"
if curl -sf -m 5 "$ENDPOINT/models" >/dev/null; then
  echo "endpoint reachable: $(curl -s -m 5 "$ENDPOINT/models" | grep -o '"root":"[^"]*"' | head -1)"
else
  echo "WARNING: $ENDPOINT/models did not answer. Is the server reachable and vLLM running?"
fi
# Fetch the search server once now: a first download inside OpenCode can outlast its MCP start timeout.
if command -v npx >/dev/null; then
  timeout 180 npx -y mcp-searxng@2.5.1 < /dev/null > /dev/null 2>&1 && echo "web search: mcp-searxng ready, SearXNG at $SEARXNG_URL" \
    || echo "WARNING: could not fetch mcp-searxng; web search will start on first use"
else
  echo "next: install Node.js (npx) for web search"
fi
command -v opencode >/dev/null || echo "next: npm install -g opencode-ai   (then run spark-code in a project; the Kilo Code extension does not need it)"
command -v playwright-cli >/dev/null || echo "next: npm install -g @playwright/cli@0.1.22 && playwright-cli install-browser chromium   (used by the playwright-cli skill)"
