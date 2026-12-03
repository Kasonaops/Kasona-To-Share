#!/usr/bin/env bash
# Scaffold a new cinematic deck project from the skill's template.
#   bash new_deck.sh <target-dir>
set -euo pipefail
SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
T="${1:?usage: new_deck.sh <target-dir>}"
mkdir -p "$T"
cp -r "$SKILL_DIR/template/." "$T/"
rm -rf "$T/node_modules" "$T/dist"
cd "$T"
npm install --silent --no-audit --no-fund
node build.mjs
echo "Scaffolded $T — edit src/deck.config.js and src/scenes/, then: node build.mjs"
