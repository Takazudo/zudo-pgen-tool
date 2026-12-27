# zudo-pgen-tool lab

A static bilingual viewer for the current workspace collection. Run from the repository root with Node 26.15.0 and pnpm 12.29.0.

```sh
pnpm install --frozen-lockfile
pnpm -C packages/lab build
python3 -m http.server 4173 --bind 127.0.0.1 --directory packages/lab/dist
```

Open http://127.0.0.1:4173/ and press `/` to search. English and Japanese names, descriptions, keywords, categories and gestures work in either locale. The standard order comes from the generated catalog. Creation and update sorts keep equal dates in that order and put missing or invalid dates last.

A card loads the actual tool and example. The lab runs it through the SDK and renders the result with Paper. Preview colors and optional dashed guides are display only. The detail page shows the tool's TypeScript entry point, a runnable package invocation and the complete downloadable path group. Opening a source panel never executes its text.

Use the canvas to place a point, drag between endpoints or draw a stroke. For keyboard input, expand Enter coordinates. Enter one `x, y` pair per line, then choose Apply coordinates. A point takes one pair, a drag takes two, and a stroke takes 2–256. Drafts and invalid entries leave the current drawing and link unchanged. Run repeats the current call. To change paired references, deselect each occupied role before assigning it elsewhere. Create example layers replaces the scene with two closed paths and a text box. Reset example restores the original scene, parameters, seed and gesture.

Copy link captures the last valid settings in a versioned URL fragment under `#/tools/<id>`. Reopening uses the same catalog version, example and synthetic shape generator. A link carries only control values and layer IDs. Invalid settings fall back to the original example with a warning.

## Verification

```sh
pnpm check
pnpm -C packages/lab test
python3 packages/lab/test/browser.py
```

The final command uses Python Playwright with Chromium and starts temporary loopback servers. It checks the fixture interactions and visits every available product preview, detail and source. Run it again on the integrated collection. An empty catalog explicitly displays an empty state. The separate `pnpm -C packages/lab fixtures` build writes four synthetic tools to `fixture-dist` for local interaction tests. Neither build directory belongs in Git.

The layout follows [zudo-patterns](https://zudo-patterns.zudolab.dev/) and its [workbench](https://github.com/Takazudo/zudo-patterns/tree/375e072de9ae1484a396b23ca2061ac5c149eae2/packages/lab/workbench). The shared neutral palette, type and sizing tokens in `web/tokens.css` retain the upstream [MIT notice](web/zudo-patterns-LICENSE.txt). The static build includes Paper's license alongside its modules.
