import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const name = '@takazudo/zudo-pgen-tool';

export function nextVersion(last, messages) {
  if (last) assert.match(last, stable);
  let level = 3;
  for (const body of messages) {
    const match = /^(\w+)(?:\([^)]*\))?(!)?: /.exec(body);
    if (!match) continue;
    if (match[2] || /^BREAKING[ -]CHANGE: /m.test(body)) level = 0;
    if (match[1] === 'feat') level = Math.min(level, 1);
    if (['fix', 'perf', 'revert'].includes(match[1])) level = Math.min(level, 2);
  }
  if (level === 3) return '';
  if (!last) return '0.1.0';
  return last.split('.').map((n, i) => i < level ? n : i === level ? Number(n) + 1 : 0).join('.');
}

export function plan(git) {
  const tag = git('tag', '--list', 'v*', '--sort=-version:refname').split('\n')
    .find(ref => stable.test(ref.slice(1)));
  if (tag) {
    const commit = git('rev-parse', tag + '^{commit}');
    if (commit === git('rev-parse', 'HEAD')) return tag.slice(1);
    assert.equal(git('merge-base', commit, 'HEAD'), commit, 'Latest release is outside this history');
  }
  const messages = git('log', '--no-merges', '--full-history', '--format=%B%x00',
    tag ? tag + '..HEAD' : 'HEAD', '--', 'packages/sdk', 'packages/tools')
    .split('\0').map(message => message.trim());
  return nextVersion(tag?.slice(1), messages);
}

// A missing package, a conflicting version or a newer latest tag must stop the job.
export function registryStatus(data, version, integrity) {
  assert.match(version, stable);
  assert.match(integrity, /^sha512-[A-Za-z0-9+/]{86}==$/);
  assert.equal(data.name, name);
  const latest = data['dist-tags']?.latest;
  if (latest !== '0.0.0-stage') {
    assert.match(latest, stable);
    assert(latest.localeCompare(version, 'en', { numeric: true }) <= 0, 'Refusing to move latest backwards');
  }
  const existing = data.versions[version];
  if (!existing) {
    assert.notEqual(latest, version);
    return 'absent';
  }
  assert.equal(existing.dist.integrity, integrity, 'npm differs from the GitHub release');
  assert.equal(latest, version, 'Check the latest dist-tag');
  assert(existing.dist.attestations?.provenance?.predicateType, 'Check npm provenance');
  return 'verified';
}

if (import.meta.main) {
  const [mode, version, integrity] = process.argv.slice(2);
  const output = (key, value) => {
    console.log(key + '=' + value);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, key + '=' + value + '\n');
  };
  if (mode === 'plan') {
    output('version', plan((...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()));
  } else {
    assert.equal(mode, 'registry');
    const response = await fetch('https://registry.npmjs.org/@takazudo%2fzudo-pgen-tool',
      { signal: AbortSignal.timeout(15000) });
    assert(response.ok, 'Check npm registration and availability, HTTP ' + response.status);
    output('status', registryStatus(await response.json(), version, integrity));
  }
}
