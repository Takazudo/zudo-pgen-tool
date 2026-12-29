# Release checks

Only `@takazudo/zudo-pgen-tool` goes to npm. The SDK ships in this package. Paper is an independent runtime dependency. The viewer is a separate static build.

The [repository MIT license](LICENSE) covers original Tool code. Keep `packages/tools/LICENSE` identical to it for direct npm packs and versioned releases. The viewer ships this notice as `LICENSE.txt` alongside the separate `paper/LICENSE.txt` and `zudo-patterns-LICENSE.txt` notices.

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

Pull requests run read-only checks and produce a `viewer-<run>-<attempt>` artifact and, when a release is due, the tested `release-<run>-<attempt>` tarball artifact. The viewer artifact contains only `packages/lab/dist`. [Viewer publication](#viewer-publication) runs independently of npm.

On a push to main, `release.yml` calls the same CI for that SHA. Manual runs default to dry run. Following [the collection release convention](https://github.com/Takazudo/zudo-patterns/blob/375e072de9ae1484a396b23ca2061ac5c149eae2/docs/releasing.md), only non-merge commits touching `packages/sdk` or `packages/tools` count. A conventional breaking change selects major, `feat` selects minor and `fix`, `perf` or `revert` selects patch. The largest change wins.

- The repository variable `RELEASE_ENABLED` must be `true` for a GitHub release. The job checks main, the tag and the asset against the tested SHA and pack. Only this job has repository write permission.
- Before enabling npm publication the package owner must verify registration, permission to publish, and [trusted publishing](https://docs.npmjs.com/trusted-publishers/) for `Takazudo/zudo-pgen-tool`, file `release.yml`, environment `npm-publish`, with direct publishing allowed. Restrict that environment to main. New package registration and [staging](https://docs.npmjs.com/staged-publishing/) have public effects. A registry 404 blocks publication. Never supply a token as a fallback.
- `NPM_PUBLISH_ENABLED` must also be `true` for the npm job. This job alone receives OIDC permission. It downloads the checked GitHub release asset and publishes only an absent version of a registered package. A disabled job, an unavailable registry and an already present version are distinct outcomes.

## Evidence and recovery

Each release job checks the CI receipt against this run, attempt and commit. The two artifact IDs and archive digests must match their GitHub records. The package is retrieved by immutable ID. The tag, release ID, asset ID, SHA-256 and npm SHA-512 must agree across jobs. If interrupted, inspect the current main and rerun **all jobs** on that same commit. Partial reruns with inherited outputs fail. Never move a tag or replace a published version.

Registry metadata alone establishes only presence. The workflow uses [GitHub CLI attestation verification](https://cli.github.com/manual/gh_attestation_verify) on npm's SLSA v1 bundle and the checked tarball. It checks the GitHub OIDC identity, hosted runner, repository IDs, workflow, main ref, commit, package, version and digest. A fresh publish requires the current signing attempt. Resuming an existing version also requires independently matching the original signed invocation to the completed GitHub run attempt for that commit. If that evidence is unavailable, stop for owner review.

The separate readback job repeats verification, checks a clean installation with [npm audit signatures](https://docs.npmjs.com/verifying-registry-signatures/) and exercises all 120 examples. Only after success does it upload `verified-<run>-<attempt>`. Check the current attempt's result, asset IDs and digests. The receipt distinguishes `published` from `resumed` and records both the signing and verification attempts. A dry run or skipped npm job produces no verification artifact.

## Viewer publication

[Tool viewer](.github/workflows/viewer.yml) updates only the static assets of the `zudo-pgen-tool` Worker. Every PR and a manual run with `deploy=false` rehearse without Cloudflare credentials. The repository variable `CLOUDFLARE_DEPLOY` must be exactly `on` for publication. Once enabled, a push to main or a manual run on main with `deploy=true` deploys the checked output. Deployments run one at a time. The job checks the prebuilt files and the current main SHA again before upload.

### First publication and recovery

1. The owner checks the intended account, Worker name and exclusive use of `zudo-pgen-tool.zudolab.dev`. Check DNS, existing origins, routes, sites and other publishers for conflicts. Stop on conflicts or split traffic. Create the initial static Worker from the reviewed build and attach that one domain separately with owner authorization. Keep workers.dev and preview URLs disabled. Confirm the binding and record the active Worker version before enabling updates.
2. Restrict `viewer-production` to main. Provide its `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` secrets only there. Scope the update credential to the intended account and the Workers Scripts permission needed for asset uploads. Keep domain, DNS and route management out of CI. The config omits both domains and routes. Do not add a custom domain to the CLI configuration because unattended deployment can replace an existing origin or DNS record. `--no-provision` concerns bindings and does not prove that a Worker exists.
3. After a successful rehearsal on reviewed main and verification of the existing Worker, the owner enables `CLOUDFLARE_DEPLOY=on`. Changing the variable alone does not trigger deployment. Use the next main push or an explicit manual deployment. If the Worker or domain changes or a deployment fails, disable updates, inspect the active version and public responses, then decide whether to retry or roll back.
4. Record the run and Worker version. The workflow compares eight public responses byte for byte. Check `https://zudo-pgen-tool.zudolab.dev/`, lazy previews, both languages, `/#/tools/tide` after reload and its source panel. Fragments stay in the browser. Serve ES modules as JavaScript and `/source/tide.txt` as plain text. Unknown files should return 404.

### Reviewing changes to the viewer inventory

Revision 1 comes from the [verified 0.1.0 run](https://github.com/Takazudo/zudo-pgen-tool/actions/runs/52240394095) and [viewer-52240394095-1](https://github.com/Takazudo/zudo-pgen-tool/actions/runs/52240394095/artifacts/18027462448), ZIP SHA-256 `e6f009d425653cd5a80681c3e8beb95a04a0e19e5b2cda243d71992a52c18422`. It covers all 653 files, including 120 source links. Viewer revision numbers are independent of package versions.

1. On Linux after the lab tests, run `bash scripts/viewer/rehearse.sh`. It installs cf 1.4.0 in a temporary directory and checks the production output. An unreviewed change prints the new digest and fails.
2. For an intentional change, extract the CI viewer artifact and generate a manifest from its root and from `packages/lab/dist` separately. Run `find . -type f -printf '%P\0' | LC_ALL=C sort -z | xargs -0 sha256sum` in each directory, saving the results outside both. Compare both manifests and review every difference from the previous approved build. Hash the matching manifest with `sha256sum`.
3. In the same PR append the next integer, a space and that digest to [inventories.txt](scripts/viewer/inventories.txt). Keep previous lines intact. Only the last line is accepted. Rerun the rehearsal and verify the final CI artifact on the reviewed head. CI never updates the digest.
