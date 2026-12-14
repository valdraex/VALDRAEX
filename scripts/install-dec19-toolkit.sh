#!/usr/bin/env bash
set -euo pipefail
# Run manually from the actual frontend package directory after reviewing changes.
if [[ ! -f package.json ]]; then
  echo 'No package.json here. Change to the frontend package directory first.' >&2
  exit 1
fi
if [[ -f pnpm-lock.yaml ]]; then
  pm=pnpm
elif [[ -f yarn.lock ]]; then
  pm=yarn
elif [[ -f bun.lock || -f bun.lockb ]]; then
  pm=bun
else
  pm=npm
fi
if [[ "$pm" == npm ]]; then
  npm install motion lucide-react recharts zod
  npm install -D vitest
else
  "$pm" add motion lucide-react recharts zod
  "$pm" add -D vitest
fi
# Add lightweight-charts only if actual candle chart rendering is needed.
# Keep existing Supabase client and UI framework if already installed.
echo 'Review the manifest and lockfile diff, then run project tests and build. Do not deploy until verified.'
