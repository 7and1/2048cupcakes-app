#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

node --check app.js
node --check service-worker.js
for script in assets/app.*.js assets/*/app.*.js; do
  if [ -f "$script" ]; then node --check "$script"; fi
done
python3 -m json.tool manifest.webmanifest >/dev/null

list_validation_files() {
  python3 - "$1" <<'PY'
import os
import sys

source_suffixes = ('.html', '.css', '.js', '.md', '.webmanifest', '.yaml', '.yml')
source_scan = sys.argv[1] == 'source'


def regular_files(directory):
    with os.scandir(directory) as entries:
        for entry in entries:
            if entry.path == './.git':
                continue
            if entry.is_dir(follow_symlinks=False):
                yield from regular_files(entry.path)
            elif entry.is_file(follow_symlinks=False):
                yield entry


for entry in regular_files('.'):
    name = entry.name
    if source_scan:
        if name.endswith(source_suffixes):
            sys.stdout.buffer.write(os.fsencode(entry.path) + b'\0')
    elif (name.startswith('.env') or name.endswith(('.pem', '.p12'))
          or any(word in name.lower() for word in ('secret', 'credential', 'key'))):
        sys.stdout.buffer.write(os.fsencode(entry.path) + b'\n')
PY
}

legacy_matches="$(
  list_validation_files source | xargs -0 grep -nE "hero-card|mini-board|game-layout|#ffadc7|#fff8fb|2048cupcakes-static-v4|font-size:.*vw|letter-spacing: -" || true
)"

if [ -n "$legacy_matches" ]; then
  printf '%s\n' "$legacy_matches" >&2
  echo "Unexpected legacy UI pattern found." >&2
  exit 1
fi

secret_like_files="$(
  list_validation_files secret
)"

if [ -n "$secret_like_files" ]; then
  printf '%s\n' "$secret_like_files" >&2
  echo "Potential secret-like file found." >&2
  exit 1
fi

git diff --check
