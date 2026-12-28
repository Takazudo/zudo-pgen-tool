#!/usr/bin/env bash
set -euo pipefail

# Run from the repository root after the lab tests. Only the product dist is public.
assets="$PWD/packages/lab/dist"
stage="$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/tool-viewer-XXXXXX")"
cp scripts/viewer/cloudflare.config.ts "$stage/"
cd "$stage"
npm install --ignore-scripts --no-audit --no-fund --no-save --package-lock=false cf@1.4.0
env -i HOME="$stage" PATH="$PATH" CF_SEND_TELEMETRY=false CI=true \
  node_modules/.bin/cf deploy "$assets" --mode production --no-provision --dry-run

worker=.cloudflare/output/v1/workers/default
node --input-type=module - "$worker" <<'JS'
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const config = JSON.parse(readFileSync(process.argv[2] + '/worker.config.json'));
assert.deepEqual(config, {
  name: 'zudo-pgen-tool', compatibilityDate: '2026-12-01',
  domains: ['zudo-pgen-tool.zudolab.dev'], workersDev: false, previewUrls: false,
  assets: { notFoundHandling: 'none' },
});
JS

diff -qr --no-dereference "$assets" "$worker/assets"
(
  cd "$worker/assets"
  test -z "$(find . ! -type d ! -type f -print -quit)"
  # Sorted relative paths and bytes of the reviewed v0.1.0 viewer (see RELEASE.md).
  find . -type f -printf '%P\0' | LC_ALL=C sort -z | xargs -0 sha256sum > "$stage/inventory"
  sha256sum "$stage/inventory"
  echo "f1f4d9a7c388b47bfbbebfaafaa512a6269be9ea435056ab4e0b9100a67348f8  $stage/inventory" | sha256sum --check
)
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "stage=$stage" >> "$GITHUB_OUTPUT"
fi
