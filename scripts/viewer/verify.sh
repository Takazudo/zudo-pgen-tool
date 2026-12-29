#!/usr/bin/env bash
set -euo pipefail

# Check the cf output after rehearsal and again before the credentialed step.
stage="${1:?expected the rehearsal directory}"
output="$stage/.cloudflare/output/v1"
worker="$output/workers/default"
test -z "$(find "$output" ! -type d ! -type f -print -quit)"
diff -qr --no-dereference packages/lab/dist "$worker/assets"
(
  cd "$worker/assets"
  find . -type f -printf '%P\0' | LC_ALL=C sort -z | xargs -0 sha256sum
) > "$stage/inventory"

node --input-type=module - "$output" "$stage/inventory" <<'JS'
import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const [, , output, inventory] = process.argv;
const worker = output + '/workers/default';
const json = path => JSON.parse(readFileSync(path));
assert.deepEqual(readdirSync(output).sort(), ['config.json', 'workers']);
assert.deepEqual(readdirSync(output + '/workers'), ['default']);
assert.deepEqual(readdirSync(worker).sort(), ['assets', 'worker.config.json']);
assert.deepEqual(json(output + '/config.json'), {
  producer: { name: 'cf', version: '1.4.0' },
  buildContext: { isPreview: false, mode: 'production' },
});
assert.deepEqual(json(worker + '/worker.config.json'), {
  name: 'zudo-pgen-tool', compatibilityDate: '2026-12-01',
  workersDev: false, previewUrls: false,
  assets: { notFoundHandling: 'none' },
});

const revisions = readFileSync('scripts/viewer/inventories.txt', 'utf8').trimEnd().split('\n');
assert.equal(revisions[0], '1 f1f4d9a7c388b47bfbbebfaafaa512a6269be9ea435056ab4e0b9100a67348f8');
for (const [i, line] of revisions.entries()) {
  assert.match(line, /^[1-9]\d* [a-f0-9]{64}$/);
  assert.equal(line.split(' ')[0], String(i + 1));
}
const digest = hash('sha256', readFileSync(inventory));
console.log('Viewer inventory', digest);
assert.equal(digest, revisions.at(-1).split(' ')[1], 'Viewer differs from the latest reviewed inventory');
JS
