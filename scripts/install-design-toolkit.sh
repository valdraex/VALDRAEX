#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Use the existing project's pnpm package manager; preserve its lockfile.
pnpm add gsap@^3.13.0 @gsap/react@^2.1.0 @number-flow/react
pnpm add -D shadcn
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run build
# Registry components should be selected and added individually after inspecting existing UI.
