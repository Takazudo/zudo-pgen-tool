#!/usr/bin/env bash
set -euo pipefail

# Run from the repository root after the lab tests. Only the product dist is public.
assets="$PWD/packages/lab/dist"
stage="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/tool-viewer-XXXXXX")"
cp scripts/viewer/cloudflare.config.ts "$stage/"
(
  cd "$stage"
  npm install --ignore-scripts --no-audit --no-fund --no-save --package-lock=false cf@1.4.0
  env -i HOME="$stage" PATH="$PATH" CF_SEND_TELEMETRY=false CI=true \
    node_modules/.bin/cf deploy "$assets" --mode production --no-provision --dry-run
)
bash scripts/viewer/verify.sh "$stage"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "stage=$stage" >> "$GITHUB_OUTPUT"
fi
