#!/usr/bin/env bash
# One-command install of the Spark's local coder (Qwen3.8-Flash-Next + OpenCode + the local-coder kit)
# on a Linux or macOS machine on the server's private network. Download it from http://your-server/kit/
# and run it:
#
#   curl -fsSLO http://your-server/kit/install-linux.sh && bash install-linux.sh
#
# Installs, all user-local and without sudo: Node.js (if missing or older than 20), uv, OpenCode (the
# version the Spark serves), the kit (rules, skills, plugin, web search, the spark-code launcher),
# Chromium for the screenshot critic, and the opencode VS Code extension with its terminal settings.
# Rerunning it updates everything; replaced files are kept as *.bak-<timestamp>.
set -euo pipefail

BASE="${KIT_BASE:-http://your-server/kit}"
ENDPOINT="${ENDPOINT:-http://your-server:8000/v1}"
SEARXNG_URL="${SEARXNG_URL:-http://your-server:8080}"
OPENCODE_VERSION=1.18.35
PLAYWRIGHT_CLI_VERSION=0.1.22
NODE_VERSION=v24.21.0
KIT="$HOME/local-coder-kit"
BIN="$HOME/.local/bin"
stamp=$(date +%Y%m%d-%H%M%S)
step() { printf '\n\033[36m== %s\033[0m\n' "$*"; }
fail() { printf '\n\033[31m%s\033[0m\n' "$*" >&2; exit 1; }
sha256() { sha256sum "$1" 2>/dev/null | cut -d' ' -f1 || shasum -a 256 "$1" | cut -d' ' -f1; }

step "checking the Spark"
curl -fsS -m 5 "$ENDPOINT/models" >/dev/null \
  || fail "The Spark's model did not answer at $ENDPOINT. Check the connection to the server and run this again."
curl -fsS -m 5 -o /dev/null "$BASE/SHA256SUMS" || fail "Cannot reach $BASE. Is the server reachable?"

mkdir -p "$BIN"
export PATH="$BIN:$HOME/.local/node/bin:$PATH"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

node_major() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
if ! command -v node >/dev/null || [ "$(node_major)" -lt 20 ]; then
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) plat=linux-x64 ;;
    Linux-aarch64) plat=linux-arm64 ;;
    Darwin-x86_64) plat=darwin-x64 ;;
    Darwin-arm64) plat=darwin-arm64 ;;
    *) fail "No Node.js build for $(uname -s) $(uname -m); install Node.js 20 or newer and rerun." ;;
  esac
  step "installing Node.js $NODE_VERSION into ~/.local/node"
  file="node-$NODE_VERSION-$plat.tar.gz"
  curl -fsSL "https://nodejs.org/dist/$NODE_VERSION/$file" -o "$tmp/$file"
  curl -fsSL "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  [ "$(grep " $file\$" "$tmp/SHASUMS256.txt" | cut -d' ' -f1)" = "$(sha256 "$tmp/$file")" ] \
    || fail "The Node.js download failed its checksum; run this again."
  rm -rf "$HOME/.local/node"
  mkdir -p "$HOME/.local/node"
  tar -xzf "$tmp/$file" -C "$HOME/.local/node" --strip-components=1
fi
echo "Node.js $(node -v)"

if ! command -v uv >/dev/null; then
  step "installing uv"
  curl -fsSL https://astral.sh/uv/install.sh -o "$tmp/uv-install.sh"
  env UV_INSTALL_DIR="$BIN" UV_NO_MODIFY_PATH=1 sh "$tmp/uv-install.sh" >/dev/null
fi
uv --version

step "installing OpenCode $OPENCODE_VERSION"
npm install -g --prefix "$HOME/.local" "opencode-ai@$OPENCODE_VERSION" --no-fund --no-audit --loglevel=error
echo "OpenCode $(opencode --version)"
# The agent clicks through apps with playwright-cli (the playwright-cli skill); without it, it skipped
# looking at the app it was asked to check.
npm install -g --prefix "$HOME/.local" "@playwright/cli@$PLAYWRIGHT_CLI_VERSION" --no-fund --no-audit --loglevel=error
echo "playwright-cli $(playwright-cli --version)"

step "downloading the kit"
curl -fsSL "$BASE/local-coder-kit.tar.gz" -o "$tmp/kit.tar.gz"
curl -fsSL "$BASE/SHA256SUMS" -o "$tmp/SHA256SUMS"
[ "$(grep ' local-coder-kit.tar.gz$' "$tmp/SHA256SUMS" | cut -d' ' -f1)" = "$(sha256 "$tmp/kit.tar.gz")" ] \
  || fail "The kit download is incomplete (checksum mismatch); run this again."
if [ -d "$KIT" ]; then
  mv "$KIT" "$KIT.bak-$stamp"
  echo "previous kit kept as $KIT.bak-$stamp"
fi
mkdir -p "$KIT"
tar -xzf "$tmp/kit.tar.gz" -C "$KIT"

step "installing the kit"
ENDPOINT="$ENDPOINT" SEARXNG_URL="$SEARXNG_URL" "$KIT/install.sh"

step "installing Chromium for the screenshot critic"
if uv run --quiet --with playwright==1.62.0 playwright install chromium >/dev/null 2>&1 \
  && playwright-cli install-browser chromium >/dev/null 2>&1; then
  echo "Chromium ready"
else
  echo "Chromium could not be installed, so the screenshot critic stays off until it is. If system"
  echo "libraries are missing: sudo npx playwright@1.62.0 install-deps chromium"
fi

# New shells find spark-code, opencode and node.
for rc in "$HOME/.bashrc" "$HOME/.zshrc" "$HOME/.profile"; do
  [ -e "$rc" ] || [ "$rc" = "$HOME/.profile" ] || continue
  grep -q 'local-coder-kit PATH' "$rc" 2>/dev/null && continue
  # shellcheck disable=SC2016  # the rc file expands $HOME and $PATH when the shell starts
  printf '\n# local-coder-kit PATH\nexport PATH="$HOME/.local/bin:$HOME/.local/node/bin:$PATH"\n' >> "$rc"
done

step "checking the agent"
answer=$(cd "$tmp" && timeout 180 spark-code run "Reply with the single word: ready" 2>/dev/null | tr -d '\r' | grep -v '^\s*$' | tail -1 || true)
echo "agent says: ${answer:-no answer yet (open a new terminal and run spark-code)}"

cat <<'DONE'

Done. Open a new terminal, go to a project folder and run:  spark-code
In VS Code: open the folder, press Ctrl+Esc (Cmd+Esc on macOS); Ctrl+Alt+K adds the current file.
DONE
