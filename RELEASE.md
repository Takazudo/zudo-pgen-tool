# Release checks

Only `@takazudo/zudo-pgen-tool` goes to npm. The SDK ships in this package. Paper is an independent runtime dependency. The viewer is a separate static build.

## Rehearsal

Use Node 26.15.0, pnpm 12.29.0 and a checkout with complete history and tags. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm -C packages/lab test
python3 packages/lab/test/browser.py
pnpm benchmark
node scripts/release.mjs plan
```

The benchmark warms each example twice, then rotates the start index over seven passes. It checks repeated output and measures the synchronous SDK call including input resolution. Imports, example loading, hashing and drawing conversion are outside the timer. The summary reports the median and nearest-rank p95 across 120 tool medians. It measures two separate cases at the 4096 frame limit, a 256-point stroke and a pair of paths with 100,000 total vertices and 24 avoidance boxes. It also checks rejection just above both input limits. Heap and resident memory are sampled after explicit GC. Peak resident memory covers the whole process. Use these observations for comparisons on the same machine.

The first planned version is 0.1.0. For a local rehearsal use the planned version and an empty destination.

```sh
node scripts/pack-check.mjs --version 0.1.0 --out "$(mktemp -d)"
```

The packer writes the version to a temporary copy, checks tarball contents and integrity, installs into a fresh project with lifecycle scripts disabled and checks runtime and TypeScript imports. Only the checked tarball is copied out. The source version stays at 0.0.0.

## CI and release

Pull requests run read-only checks and produce a `viewer` artifact and, when a release is due, the tested `release` tarball. The viewer artifact contains only `packages/lab/dist`. Publication is a separate owner operation. Verify the public root, a detail link, lazy previews and source files against the same build before recording deployment success.

On a push to main, `release.yml` calls the same CI for that SHA. Manual runs default to dry run. Following [the collection release convention](https://github.com/Takazudo/zudo-patterns/blob/375e072de9ae1484a396b23ca2061ac5c149eae2/docs/releasing.md), only non-merge commits touching `packages/sdk` or `packages/tools` count. A conventional breaking change selects major, `feat` selects minor and `fix`, `perf` or `revert` selects patch. The largest change wins.

- The repository variable `RELEASE_ENABLED` must be `true` for a GitHub release. The job checks main, the tag and the asset against the tested SHA and pack. Only this job has repository write permission.
- Before enabling npm publication the package owner must verify registration, permission to publish, and [trusted publishing](https://docs.npmjs.com/trusted-publishers/) for `Takazudo/zudo-pgen-tool`, file `release.yml`, environment `npm-publish`, with direct publishing allowed. Restrict that environment to main. New package registration and [staging](https://docs.npmjs.com/staged-publishing/) have public effects. A registry 404 blocks publication. Never supply a token as a fallback.
- `NPM_PUBLISH_ENABLED` must also be `true` for the npm job. This job alone receives OIDC permission. It downloads the checked GitHub release asset, verifies its SHA-512 and publishes only an absent version. A separate read-only job checks public integrity, latest and the presence of provenance metadata, then installs the exact version from npm and exercises all 120 examples. Independently confirm the provenance points to the expected workflow and commit.

If a run stops, inspect the tag, release asset, registry and current main first. A rerun on the same tagged main SHA can resume with matching bytes. A different SHA, a conflicting artifact, a newer latest tag or missing provenance needs owner review. Never move a tag or replace a published version.
