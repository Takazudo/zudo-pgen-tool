# @takazudo/zudo-pgen-tool

An ESM drawing collection using `@takazudo/zudo-pgen-paper`. The first development build provides the contract with an empty catalog. Tools are registered as their category modules land.

```ts
import { run, toDrawing } from '@takazudo/zudo-pgen-tool';
import { catalog } from '@takazudo/zudo-pgen-tool/catalog';
import { loadTool } from '@takazudo/zudo-pgen-tool/loaders';

export async function drawExample(id: string) {
  if (!catalog.some(row => row.id === id)) throw new Error('Unknown tool');
  const tool = await loadTool(id);
  const { layers, call } = await tool.loadExample();
  const group = run(tool, layers, call);
  return toDrawing(group);
}
```

The catalog contains metadata only. For a known ID, import the named `tool` from `@takazudo/zudo-pgen-tool/tools/<id>`. The named `example()` from `@takazudo/zudo-pgen-tool/examples/<id>` creates fresh sample data independently of the implementation.

Use `suggestRefs(manifest, layers)` to propose IDs and `defaultParams(manifest)` to initialize controls. Supply the confirmed IDs and current normalized layers to `run`. The caller owns selection, display, storage and history. See the [execution contract](https://github.com/Takazudo/zudo-pgen-tool/blob/main/CONTRACT.md).
