#!/usr/bin/env bash
# Run the claude-wrapped scan (pinned version, see UPSTREAM.md) and write its JSON into <project>/data.
#   bash scan.sh ~/ai-work-wrapped [--year 2026]
# Reads only this computer (~/.claude). Nothing is uploaded. Needs git and Node 18+.
set -euo pipefail
PROJECT="${1:-.}"; shift || true
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
UP="$SKILL/.upstream/claude-wrapped"
PIN=83ac1a55bb032adff4013f70aed72f4f346928f4
if [ ! -f "$UP/scripts/wrapped.mjs" ]; then
  git clone -q https://github.com/nateherkai/claude-wrapped "$UP"
  git -C "$UP" checkout -q "$PIN"
fi
mkdir -p "$PROJECT/data"
node "$UP/scripts/wrapped.mjs" --no-open --out "$PROJECT/data" "$@"
# The scan's own HTML shows your first prompt and project folder names. It stays in data/ and is never shared.
