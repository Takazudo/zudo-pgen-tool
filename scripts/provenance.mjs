import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { attestationURL, checkReceipt, name, output, predicate, readJSON, repo, workflow } from './release.mjs';

const repository = 'https://github.com/' + repo;
const ref = 'refs/heads/main';
const signer = repository + '/' + workflow + '@' + ref;
const issuer = 'https://token.actions.githubusercontent.com';
const runs = repository + '/actions/runs/';
const invocation = ({ run, attempt }) => runs + run + '/attempts/' + attempt;

// Only consume the official verifier's result, never a decoded, unverified DSSE payload.
export function checkIdentity(results, record, env) {
  assert.equal(results.length, 1);
  const { signature, verifiedTimestamps, statement } = results[0].verificationResult;
  assert(verifiedTimestamps.length > 0);
  const cert = signature.certificate;
  assert.equal(cert.issuer, issuer);
  assert.equal(cert.subjectAlternativeName, signer);
  assert.equal(cert.buildSignerDigest, record.sha);
  assert.equal(cert.sourceRepositoryURI, repository);
  assert.equal(cert.sourceRepositoryDigest, record.sha);
  assert.equal(cert.sourceRepositoryRef, ref);
  assert.match(env.GITHUB_REPOSITORY_ID, /^[1-9]\d*$/);
  assert.match(env.GITHUB_REPOSITORY_OWNER_ID, /^[1-9]\d*$/);
  assert.equal(cert.sourceRepositoryIdentifier, env.GITHUB_REPOSITORY_ID);
  assert.equal(cert.sourceRepositoryOwnerIdentifier, env.GITHUB_REPOSITORY_OWNER_ID);
  assert.equal(cert.runnerEnvironment, 'github-hosted');
  assert(['push', 'workflow_dispatch'].includes(cert.buildTrigger));
  assert.equal(statement._type, 'https://in-toto.io/Statement/v1');
  assert.equal(statement.predicateType, predicate);
  assert.deepEqual(statement.subject, [{
    name: 'pkg:npm/' + name.replace('@', '%40') + '@' + record.version,
    digest: { sha512: Buffer.from(record.integrity.slice(7), 'base64').toString('hex') },
  }]);
  const { buildDefinition: build, runDetails } = statement.predicate;
  assert.equal(build.buildType, 'https://slsa-framework.github.io/github-actions-buildtypes/workflow/v1');
  assert.deepEqual(build.externalParameters.workflow, { repository, ref, path: workflow });
  assert.deepEqual(build.resolvedDependencies, [{
    uri: 'git+' + repository + '@' + ref, digest: { gitCommit: record.sha },
  }]);
  const github = build.internalParameters.github;
  assert.equal(github.repository_id, cert.sourceRepositoryIdentifier);
  assert.equal(github.repository_owner_id, cert.sourceRepositoryOwnerIdentifier);
  assert.equal(github.event_name, cert.buildTrigger);
  assert.equal(runDetails.builder.id, 'https://github.com/actions/runner/github-hosted');
  assert.equal(runDetails.metadata.invocationId, cert.runInvocationURI);
  assert(cert.runInvocationURI.startsWith(runs));
  assert.match(cert.runInvocationURI.slice(runs.length), /^[1-9]\d*\/attempts\/[1-9]\d*$/);
  return cert;
}

// A fresh publication must be signed by this exact attempt. A resume identifies
// the original signing attempt independently, even if its readback job failed.
export function checkOrigin(record, cert, status, prior) {
  const current = invocation(record);
  if (status === 'absent') {
    assert.equal(cert.runInvocationURI, current, 'Stale publication proof');
    return;
  }
  assert.equal(status, 'present');
  assert.notEqual(cert.runInvocationURI, current);
  if (String(prior.id) === record.run) assert(prior.run_attempt < Number(record.attempt));
  assert.equal(invocation({ run: prior.id, attempt: prior.run_attempt }), cert.runInvocationURI);
  assert.equal(prior.status, 'completed');
  assert.equal(prior.event, cert.buildTrigger);
  assert.equal(prior.path, workflow);
  assert.equal(prior.head_sha, record.sha);
  assert.equal(prior.head_branch, 'main');
  assert.equal(String(prior.repository.id), cert.sourceRepositoryIdentifier);
  assert.equal(String(prior.head_repository.id), cert.sourceRepositoryIdentifier);
  assert.equal(prior.repository.full_name, repo);
}

export async function verify(file, record, env) {
  const data = await readJSON(attestationURL(record.version));
  const proofs = data.attestations.filter(a => a.predicateType === predicate);
  assert.equal(proofs.length, 1, 'Expected one npm SLSA provenance bundle');
  const bundle = join(env.RUNNER_TEMP, 'provenance.json');
  writeFileSync(bundle, JSON.stringify(proofs[0].bundle), { flag: 'wx' });
  const result = execFileSync('gh', [
    'attestation', 'verify', file, '--bundle', bundle, '--digest-alg', 'sha512',
    '--repo', repo, '--source-ref', ref, '--source-digest', record.sha,
    '--signer-digest', record.sha, '--cert-identity', signer, '--cert-oidc-issuer', issuer,
    '--deny-self-hosted-runners', '--predicate-type', predicate, '--format', 'json',
  ], { encoding: 'utf8' });
  const cert = checkIdentity(JSON.parse(result), record, env);
  if (env.STATUS === 'absent') assert.equal(cert.buildTrigger, env.GITHUB_EVENT_NAME);
  const prior = env.STATUS === 'present'
    ? await readJSON('https://api.github.com/repos/' + repo + '/actions/runs/' + cert.runInvocationURI.slice(runs.length))
    : undefined;
  checkOrigin(record, cert, env.STATUS, prior);
  return cert.runInvocationURI;
}

if (import.meta.main) {
  const [mode, file] = process.argv.slice(2);
  const env = process.env;
  const record = checkReceipt(env);
  const publisher = await verify(file, record, env);
  if (mode === 'resume') {
    assert.equal(env.STATUS, 'present');
    output('publisher', publisher);
  } else {
    assert.equal(mode, 'readback');
    if (env.STATUS === 'present') assert.equal(publisher, env.PUBLISHER);
    const asset = JSON.parse(env.EXPECTED_ASSET);
    assert.deepEqual(asset, { ...asset, ...record });
    const evidence = {
      ...asset, package: name, workflow: signer, verifiedBy: invocation(record), publisher,
      result: env.STATUS === 'present' ? 'resumed' : 'published',
    };
    writeFileSync(join(env.RUNNER_TEMP, 'verified.json'), JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
  }
}
