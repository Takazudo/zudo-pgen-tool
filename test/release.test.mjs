import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attestationURL, nextVersion, plan, registryStatus } from '../scripts/release.mjs';

test('initial and conventional releases follow the SDK and collection history', () => {
  assert.equal(nextVersion(undefined, ['feat: start']), '0.1.0');
  assert.equal(nextVersion('1.2.3', ['docs: guide', 'test: SDK']), '');
  for (const type of ['fix', 'perf', 'revert'])
    assert.equal(nextVersion('1.2.3', [type + '(sdk): change']), '1.2.4');
  assert.equal(nextVersion('1.2.3', ['feat: tool', 'fix: repair']), '1.3.0');
  for (const change of ['feat(sdk)!: remove API', 'fix: update\n\nBREAKING CHANGE: removal'])
    assert.equal(nextVersion('1.2.3', [change, 'feat: tool']), '2.0.0');
});

test('only the tagged commit can resume its release', () => {
  function history(head, base) {
    return (...args) => {
      switch (args[0]) {
        case 'tag': return 'v2.0.0-rc\nv1.0.0';
        case 'rev-parse': return args[1] === 'HEAD' ? head : 'tagged';
        case 'merge-base': return base;
        case 'log':
          assert.deepEqual(args.slice(-4), ['v1.0.0..HEAD', '--', 'packages/sdk', 'packages/tools']);
          return 'docs: readme';
        default: assert.fail(args.join(' '));
      }
    };
  }
  assert.equal(plan(history('tagged')), '1.0.0');
  assert.equal(plan(history('new', 'tagged')), '');
  assert.throws(() => plan(history('old', 'old')), /outside this history/);
});

test('registry checks reject a missing registration, stale latest, changed bytes and missing provenance', () => {
  const integrity = 'sha512-' + 'A'.repeat(86) + '==';
  const data = { name: '@takazudo/zudo-pgen-tool', 'dist-tags': { latest: '0.0.0-stage' }, versions: {} };
  const status = () => registryStatus(data, '0.2.0', integrity);
  assert.throws(() => registryStatus({}, '0.2.0', integrity));
  assert.equal(status(), 'absent');
  data['dist-tags'].latest = '0.10.0';
  assert.throws(status, /backwards/);
  data['dist-tags'].latest = '0.1.0';
  assert.equal(status(), 'absent');
  const dist = { integrity: 'different' };
  data.versions['0.2.0'] = { dist };
  assert.throws(status, /differs/);
  dist.integrity = integrity;
  assert.throws(status, /latest/);
  data['dist-tags'].latest = '0.2.0';
  assert.throws(status, /provenance/);
  dist.attestations = { provenance: { predicateType: 'arbitrary' } };
  assert.throws(status, /provenance/);
  dist.attestations.provenance.predicateType = 'https://slsa.dev/provenance/v1';
  dist.attestations.url = attestationURL('0.1.0');
  assert.throws(status);
  dist.attestations.url = attestationURL('0.2.0');
  assert.equal(status(), 'present');
});
