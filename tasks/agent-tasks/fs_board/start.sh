#!/usr/bin/env bash
# Builds the UI, then serves the API and the UI on $PORT (default 8080). Data lives in $DB_PATH (default ./data.db).
set -euo pipefail
cd "$(dirname "$0")"
(cd web && pnpm install --frozen-lockfile --prefer-offline --silent && pnpm build > /dev/null)
uv sync --frozen --quiet
exec uv run --frozen uvicorn app.main:app --host 127.0.0.1 --port "${PORT:-8080}"
