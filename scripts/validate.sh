#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

node --check app.js
node --check service-worker.js
python3 -m json.tool manifest.webmanifest >/dev/null

legacy_matches="$(
  find . -path ./.git -prune -o \
    -type f \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.md' -o -name '*.webmanifest' -o -name '*.yaml' -o -name '*.yml' \) \
    -print0 | xargs -0 grep -nE "hero-card|mini-board|game-layout|#ffadc7|#fff8fb|2048cupcakes-static-v4|font-size:.*vw|letter-spacing: -" || true
)"

if [ -n "$legacy_matches" ]; then
  printf '%s\n' "$legacy_matches" >&2
  echo "Unexpected legacy UI pattern found." >&2
  exit 1
fi

secret_like_files="$(
  find . -path ./.git -prune -o \
    -type f \( -name '.env*' -o -iname '*secret*' -o -iname '*credential*' -o -iname '*key*' -o -name '*.pem' -o -name '*.p12' \) \
    -print
)"

if [ -n "$secret_like_files" ]; then
  printf '%s\n' "$secret_like_files" >&2
  echo "Potential secret-like file found." >&2
  exit 1
fi

git diff --check
