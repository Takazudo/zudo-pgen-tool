# zudo-pgen-tool

A collection of deterministic drawing tools for [zudo-pgen-paper](https://github.com/Takazudo/zudo-pgen-paper). A pointer, a script or an agent can supply the same versioned invocation. Execution needs no network, AI service, DOM or canvas.

The first implementation establishes the SDK and package. The catalog starts empty. Category changes add the 120 tools to one collection. See [the execution contract](CONTRACT.md) and [the package entry points](packages/tools/README.md).

## Development

Use Node 26.15.0 and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm check
```

| Command | Work |
| --- | --- |
| `pnpm gen`, `pnpm check:gen` | Discover tools, then verify the generated files |
| `pnpm typecheck` | Generate and check strict TypeScript without a DOM dependency |
| `pnpm build` | Regenerate and compile ESM and declarations |
| `pnpm test` | Build and check the contract and two isolated synthetic modules |
| `pnpm pack:check` | Install the built tarball into a clean npm project and verify actual imports, samples and types |
| `pnpm check` | Run the tests, generated file comparison and packed consumer checks |

The pack tests use npm to install the published Paper dependency. Synthetic tools live only in a temporary test workspace.

## Ownership

| Path | Responsibility |
| --- | --- |
| `packages/sdk/src` | Shared execution, data types, limits and validation |
| `packages/tools/src/categories/<category>/<id>` | One directory per tool, owned by its category |
| `packages/lab` | Private viewer workspace |
| `scripts` | Generation, distribution and collection-wide checks |

This workspace follows [zudo-patterns](https://github.com/Takazudo/zudo-patterns) for separate SDK, collection and lab development. The Tool SDK compiles into the single collection package so consumers only need one install. Catalog and loader sources are generated locally and in CI. This lets categories land independently without changing a shared index. CI runs read-only checks on pull requests. Site previews, deployment and release belong to the viewer and integration milestones.
