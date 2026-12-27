import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { test } from 'node:test';
import { checkArtifact, checkReceipt, receipt, releaseAsset } from '../scripts/release.mjs';
import { checkIdentity, checkOrigin } from '../scripts/provenance.mjs';

const repo = 'Takazudo/zudo-pgen-tool';
const repository = 'https://github.com/' + repo;
const path = '.github/workflows/release.yml';
const ref = 'refs/heads/main';
const sha = 'a'.repeat(40);
const bytes = Buffer.from('synthetic tarball');
const env = {
  GITHUB_RUN_ID: '300', GITHUB_RUN_ATTEMPT: '2', GITHUB_SHA: sha,
  GITHUB_REPOSITORY: repo, GITHUB_REPOSITORY_ID: '42', GITHUB_REPOSITORY_OWNER_ID: '7',
  GITHUB_REF: ref, GITHUB_WORKFLOW_REF: repo + '/' + path + '@' + ref, GITHUB_WORKFLOW_SHA: sha,
  VERSION: '0.1.0', INTEGRITY: 'sha512-' + hash('sha512', bytes, 'base64'),
  ARTIFACT_ID: '1', ARTIFACT_DIGEST: 'b'.repeat(64), VIEWER_ID: '2', VIEWER_DIGEST: 'c'.repeat(64),
};
const ci = receipt(env);
env.RECEIPT = JSON.stringify(ci);
const uri = repository + '/actions/runs/300/attempts/2';

test('only a full current attempt can supply the CI and artifact receipts', () => {
  assert.deepEqual(checkReceipt(env), ci);
  for (const key of ['GITHUB_RUN_ID', 'GITHUB_RUN_ATTEMPT', 'GITHUB_SHA', 'GITHUB_WORKFLOW_REF',
    'GITHUB_WORKFLOW_SHA', 'GITHUB_REPOSITORY', 'GITHUB_REF', 'VERSION', 'INTEGRITY'])
    assert.throws(() => checkReceipt({ ...env, [key]: env[key] + '1' }), key);
  const artifact = {
    id: 1, name: 'release-300-2', digest: 'sha256:' + ci.artifact.digest, expired: false,
    workflow_run: { id: 300, head_branch: 'main', head_sha: sha, repository_id: 42, head_repository_id: 42 },
  };
  const check = changes => checkArtifact(ci, 'release', { ...artifact, ...changes }, '42');
  check({});
  for (const wrong of [{ id: 2 }, { name: 'release-300-1' }, { expired: true }, { digest: 'stale' },
    { workflow_run: { ...artifact.workflow_run, head_sha: 'b'.repeat(40) } }]) assert.throws(() => check(wrong));
});

test('the exact released asset must still have the checked bytes and digest', () => {
  const asset = {
    id: 100, name: 'takazudo-zudo-pgen-tool-0.1.0.tgz', size: bytes.length,
    state: 'uploaded', digest: 'sha256:' + hash('sha256', bytes),
  };
  const release = { id: 50, tag_name: 'v0.1.0', assets: [asset], draft: false, prerelease: false };
  const result = releaseAsset(ci, release, bytes);
  assert.equal(result.assetId, 100);
  assert.deepEqual(releaseAsset(ci, release, bytes, result), result);
  for (const stale of [{ assetId: 101 }, { releaseId: 51 }, { run: '299' }, { attempt: '1' }])
    assert.throws(() => releaseAsset(ci, release, bytes, { ...result, ...stale }), /identity changed/);
  assert.throws(() => releaseAsset(ci, release, Buffer.alloc(bytes.length)));
  assert.throws(() => releaseAsset(ci, { ...release, assets: [asset, asset] }, bytes));
  assert.throws(() => releaseAsset(ci, { ...release, draft: true }, bytes));
  assert.throws(() => releaseAsset(ci, { ...release, assets: [{ ...asset, digest: 'other' }] }, bytes));
});

// Synthetic representation of the output of gh attestation verify, never sent to a provider.
function result() {
  return {
    signature: { certificate: {
      issuer: 'https://token.actions.githubusercontent.com', subjectAlternativeName: repository + '/' + path + '@' + ref,
      buildSignerDigest: sha, sourceRepositoryURI: repository, sourceRepositoryDigest: sha, sourceRepositoryRef: ref,
      sourceRepositoryIdentifier: '42', sourceRepositoryOwnerIdentifier: '7', runnerEnvironment: 'github-hosted',
      buildTrigger: 'push', runInvocationURI: uri,
    } },
    verifiedTimestamps: [{ type: 'Tlog' }],
    statement: {
      _type: 'https://in-toto.io/Statement/v1', predicateType: 'https://slsa.dev/provenance/v1',
      subject: [{ name: 'pkg:npm/%40takazudo/zudo-pgen-tool@0.1.0', digest: { sha512: hash('sha512', bytes) } }],
      predicate: {
        buildDefinition: {
          buildType: 'https://slsa-framework.github.io/github-actions-buildtypes/workflow/v1',
          externalParameters: { workflow: { path, ref, repository } },
          internalParameters: { github: { event_name: 'push', repository_id: '42', repository_owner_id: '7' } },
          resolvedDependencies: [{ uri: 'git+' + repository + '@' + ref, digest: { gitCommit: sha } }],
        },
        runDetails: {
          builder: { id: 'https://github.com/actions/runner/github-hosted' }, metadata: { invocationId: uri },
        },
      },
    },
  };
}

test('reject ambiguous, unsigned, wrong-source or wrong-package evidence', () => {
  const check = verificationResult => checkIdentity([{ verificationResult }], ci, env);
  assert.equal(check(result()).runInvocationURI, uri);
  assert.throws(() => checkIdentity([], ci, env));
  assert.throws(() => checkIdentity([{ verificationResult: result() }, { verificationResult: result() }], ci, env));
  for (const key of ['issuer', 'subjectAlternativeName', 'buildSignerDigest', 'sourceRepositoryURI',
    'sourceRepositoryDigest', 'sourceRepositoryRef', 'sourceRepositoryIdentifier', 'sourceRepositoryOwnerIdentifier',
    'runnerEnvironment', 'buildTrigger', 'runInvocationURI']) {
    const wrong = result();
    wrong.signature.certificate[key] = 'unrelated';
    assert.throws(() => check(wrong), key);
  }
  for (const mutate of [
    r => { r.verifiedTimestamps = []; },
    r => { r.statement.predicateType = 'arbitrary'; },
    r => { r.statement.subject[0].name += '1'; },
    r => { r.statement.subject[0].digest.sha512 = '0'.repeat(128); },
    r => { r.statement.predicate.buildDefinition.externalParameters.workflow.path = 'other.yml'; },
    r => { r.statement.predicate.buildDefinition.resolvedDependencies[0].digest.gitCommit = 'b'.repeat(40); },
    r => { r.statement.predicate.runDetails.metadata.invocationId = uri.slice(0, -1) + '1'; },
  ]) {
    const wrong = result();
    mutate(wrong);
    assert.throws(() => check(wrong));
  }
});

test('fresh evidence must match this attempt, a resume must match a separate original signing attempt', () => {
  const current = result().signature.certificate;
  const old = { ...current, runInvocationURI: uri.slice(0, -1) + '1' };
  const prior = {
    id: 300, run_attempt: 1, status: 'completed', event: 'push', path, head_sha: sha, head_branch: 'main',
    repository: { full_name: repo, id: 42 }, head_repository: { id: 42 },
  };
  checkOrigin(ci, current, 'absent');
  checkOrigin(ci, old, 'present', prior);
  assert.throws(() => checkOrigin(ci, current, 'present', prior));
  assert.throws(() => checkOrigin(ci, old, 'absent'));
  assert.throws(() => checkOrigin(ci, old, 'skipped', prior));
  for (const key of Object.keys(prior))
    assert.throws(() => checkOrigin(ci, old, 'present', { ...prior, [key]: 'wrong' }), key);
});
