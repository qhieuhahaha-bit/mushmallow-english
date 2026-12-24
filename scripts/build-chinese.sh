#!/usr/bin/env bash
# Builds Mushmallow Chinese as static files into public/chinese, so this site
# serves it under /chinese. Runs before every `next build`.
set -euo pipefail
cd "$(dirname "$0")/../mushmallow-chinese"

# Installed only when missing or out of date.
if ! cmp -s package-lock.json node_modules/.installed-lock; then
  npm ci --include=dev --no-audit --no-fund
  cp package-lock.json node_modules/.installed-lock
fi

# The host's adapter is meant for the main app only.
env -u NEXT_ADAPTER_PATH BASE_PATH=/chinese npm run build

rm -rf ../public/chinese
cp -R out ../public/chinese
