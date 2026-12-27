import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { hash } from 'node:crypto';

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const name = '@takazudo/zudo-pgen-tool';
export const repo = 'Takazudo/zudo-pgen-tool';
export const workflow = '.github/workflows/release.yml';
export const predicate = 'https://slsa.dev/provenance/v1';
const positive = /^[1-9]\d*$/;
const sri = /^sha512-[A-Za-z0-9+/]{86}==$/;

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

export function receipt(env) {
  const artifact = (id, digest) => {
    assert.match(id, positive);
    assert.match(digest, /^[a-f0-9]{64}$/);
    return { id, digest };
  };
  assert.match(env.GITHUB_RUN_ID, positive);
  assert.match(env.GITHUB_RUN_ATTEMPT, positive);
  assert.match(env.GITHUB_SHA, /^[a-f0-9]{40}$/);
  assert.match(env.VERSION, stable);
  assert.match(env.INTEGRITY, sri);
  assert.notEqual(env.ARTIFACT_ID, env.VIEWER_ID);
  return {
    run: env.GITHUB_RUN_ID, attempt: env.GITHUB_RUN_ATTEMPT, sha: env.GITHUB_SHA,
    version: env.VERSION, integrity: env.INTEGRITY,
    artifact: artifact(env.ARTIFACT_ID, env.ARTIFACT_DIGEST),
    viewer: artifact(env.VIEWER_ID, env.VIEWER_DIGEST),
  };
}

// Partial reruns inherit successful job outputs from older attempts. Reject them.
export function checkReceipt(env) {
  const record = JSON.parse(env.RECEIPT);
  assert.equal(env.GITHUB_REPOSITORY, repo);
  assert.equal(env.GITHUB_REF, 'refs/heads/main');
  assert.equal(env.GITHUB_WORKFLOW_REF, repo + '/' + workflow + '@refs/heads/main');
  assert.equal(env.GITHUB_WORKFLOW_SHA, env.GITHUB_SHA);
  assert.deepEqual(record, receipt({
    ...env, ARTIFACT_ID: record.artifact.id, ARTIFACT_DIGEST: record.artifact.digest,
    VIEWER_ID: record.viewer.id, VIEWER_DIGEST: record.viewer.digest,
  }), 'CI receipt does not match this run and attempt');
  return record;
}

export function releaseAsset(record, release, bytes, expected) {
  const filename = 'takazudo-zudo-pgen-tool-' + record.version + '.tgz';
  assert.equal(release.tag_name, 'v' + record.version);
  assert.equal(release.draft, false);
  assert.equal(release.prerelease, false);
  const matches = release.assets.filter(a => a.name === filename);
  assert.equal(matches.length, 1);
  const [asset] = matches;
  assert.equal(asset.state, 'uploaded');
  assert.equal(asset.size, bytes.length);
  assert.equal('sha512-' + hash('sha512', bytes, 'base64'), record.integrity);
  const digest = 'sha256:' + hash('sha256', bytes);
  assert.equal(asset.digest, digest);
  for (const id of [release.id, asset.id]) assert(Number.isSafeInteger(id) && id > 0);
  const result = { ...record, releaseId: release.id, assetId: asset.id, digest };
  if (expected !== undefined) assert.deepEqual(result, expected, 'Release asset identity changed');
  return result;
}

export function checkArtifact(record, kind, data, repositoryId) {
  const expected = kind === 'viewer' ? record.viewer : record.artifact;
  assert.equal(String(data.id), expected.id);
  assert.equal(data.digest, 'sha256:' + expected.digest);
  assert.equal(data.expired, false);
  assert.equal(data.name, [kind, record.run, record.attempt].join('-'));
  assert.equal(String(data.workflow_run.repository_id), repositoryId);
  assert.equal(String(data.workflow_run.head_repository_id), repositoryId);
  assert.equal(String(data.workflow_run.id), record.run);
  assert.equal(data.workflow_run.head_sha, record.sha);
  assert.equal(data.workflow_run.head_branch, 'main');
}

export async function readJSON(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' });
  assert(response.ok, 'Public lookup failed for ' + url + ', HTTP ' + response.status);
  return response.json();
}

export const attestationURL = version =>
  'https://registry.npmjs.org/-/npm/v1/attestations/@takazudo%2fzudo-pgen-tool@' + version;

// Presence is only a publication decision. It cannot establish a verified release.
export function registryStatus(data, version, integrity) {
  assert.match(version, stable);
  assert.match(integrity, sri);
  assert.equal(data.name, name);
  const latest = data['dist-tags']?.latest;
  if (latest !== '0.0.0-stage') {
    assert.match(latest, stable);
    assert(latest.localeCompare(version, 'en', { numeric: true }) <= 0, 'Refusing to move latest backwards');
  }
  assert(data.versions && typeof data.versions === 'object' && !Array.isArray(data.versions));
  if (!Object.hasOwn(data.versions, version)) {
    assert.notEqual(latest, version);
    return 'absent';
  }
  const { dist } = data.versions[version];
  assert.equal(dist.integrity, integrity, 'npm differs from the GitHub release');
  assert.equal(latest, version, 'Check the latest dist-tag');
  assert.equal(dist.attestations?.provenance?.predicateType, predicate, 'Check npm provenance');
  assert.equal(dist.attestations.url, attestationURL(version));
  return 'present';
}

export function output(key, value) {
  const line = key + '=' + (typeof value === 'string' ? value : JSON.stringify(value));
  console.log(line);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, line + '\n');
}

if (import.meta.main) {
  const [mode, file] = process.argv.slice(2);
  const env = process.env;
  if (mode === 'plan') {
    output('version', plan((...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()));
  } else if (mode === 'receipt') {
    output('receipt', receipt(env));
  } else if (mode === 'check') {
    const record = checkReceipt(env);
    for (const [kind, { id }] of [['release', record.artifact], ['viewer', record.viewer]]) {
      const data = await readJSON('https://api.github.com/repos/' + repo + '/actions/artifacts/' + id);
      checkArtifact(record, kind, data, env.GITHUB_REPOSITORY_ID);
    }
  } else if (mode === 'asset') {
    const record = checkReceipt(env);
    const api = 'https://api.github.com/repos/' + repo;
    const tag = 'v' + record.version;
    assert.equal((await readJSON(api + '/commits/' + tag)).sha, record.sha);
    const info = await readJSON(api + '/releases/tags/' + tag);
    const expected = env.EXPECTED_ASSET === undefined ? undefined : JSON.parse(env.EXPECTED_ASSET);
    output('asset', releaseAsset(record, info, readFileSync(file), expected));
  } else {
    assert.equal(mode, 'registry');
    const record = checkReceipt(env);
    const data = await readJSON('https://registry.npmjs.org/@takazudo%2fzudo-pgen-tool');
    output('status', registryStatus(data, record.version, record.integrity));
  }
}
