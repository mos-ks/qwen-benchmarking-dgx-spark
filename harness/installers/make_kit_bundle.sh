#!/usr/bin/env bash
# Build the laptop bundle and one-click installers that Caddy serves at
# http://your-server/kit/ (from ~/caddy/files/kit). Rerun after changing the kit.
set -euo pipefail
K="$HOME/local-coder-kit"
OUT="${KIT_OUT:-$HOME/caddy/files/kit}"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT

mkdir -p "$stage/kit-root/tools" "$OUT"
cp -R -- "$K/kit" "$stage/kit-root/kit"
cp -R -- "$K/tools/look" "$K/tools/pick" "$K/tools/anchors" "$stage/kit-root/tools/"
cp -- "$K/install.sh" "$K/install.ps1" "$K/README.md" "$stage/kit-root/"
find "$stage/kit-root" \( -name '__pycache__' -o -name '*.bak-*' -o -name '*.pyc' \) -prune -exec rm -rf {} +

(cd "$stage/kit-root" && tar -czf "$stage/local-coder-kit.tar.gz" . && zip -qr "$stage/local-coder-kit.zip" .)
cp -- "$stage/local-coder-kit.tar.gz" "$stage/local-coder-kit.zip" "$OUT/"
cp -- "$K/installers/install-linux.sh" "$K/installers/index.html" "$OUT/"
# cmd.exe wants CRLF line endings.
sed 's/$/\r/' "$K/installers/install-windows.cmd" > "$OUT/install-windows.cmd"
(cd "$OUT" && sha256sum local-coder-kit.tar.gz local-coder-kit.zip install-linux.sh \
  install-windows.cmd > SHA256SUMS)
ls -la -- "$OUT"
