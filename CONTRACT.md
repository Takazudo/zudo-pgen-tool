# Tool execution API 1

## Add an entry

Create `packages/tools/src/categories/<lowercase-category>/<stable-id>/`. Each directory has the following files.

| File | Content |
| --- | --- |
| `manifest.json` | One [ToolManifest](packages/sdk/src/types.ts) |
| `example.json` | One self-contained ToolExample with a preview background, normalized layers and a complete call |
| `run.ts` | A named synchronous `run` function typed as `Run` |

Use the original stable ID, tool version, category, gesture, slots, parameter definitions, seed flag and inclusion dates. Preserve the invocation and layer geometry used by the example. Store only the normalized geometry it needs. Keep preview colors separate from execution. Never include application documents, scripts, generated demos or snapshots of a whole collection.

The catalog sorts by category directory and then ID. IDs must be unique across the collection. Use the same files for every entry. A generator writes the catalog, one static import per manifest, one lazy loader per implementation and separate sample factories under `packages/tools/src/generated`. Leave the generated directory and `dist` out of commits.

### Example file shapes

These examples illustrate the contract and are outside the collection.

```json
{
  "api": 1, "id": "sample", "version": "1.0.0", "category": "Fixture",
  "title": "Sample", "ja": "見本",
  "description": "二点の間に線を引く。", "descriptionEn": "Draw a line between two points.",
  "keywords": ["line", "線"], "createdDate": "2026-01-01", "updatedDate": "2026-01-01",
  "gesture": "drag", "inputs": [], "params": [], "seeded": false, "output": "path-group"
}
```

```json
{
  "background": "#eeeeee", "layers": [],
  "call": {
    "api": 1, "tool": "sample", "version": "1.0.0", "frame": [128, 128],
    "seed": 0, "ink": ["#123456"], "gesture": [[10, 10], [70, 70]], "refs": {}, "params": {}
  }
}
```

```ts
import type { Run } from '../../../sdk.js';

export const run: Run = (ctx, draw) => {
  draw.line(ctx.gesture);
};
```

Use the public Paper dependency for geometry operations. Shared category helpers can live in `packages/tools/src/shared/<category>/`. Keep them independent of other tools and index files. Run `pnpm check` and compare each example twice with its expected path order, style, counts and geometry. Include parameter extremes and alternate seeds in category tests.

## Invocation

The manifest declares the execution API and a separate three-part tool version. Both must match the call. Dates are real ISO calendar days in YYYY-MM-DD order with creation no later than update. Supply Japanese and English names and descriptions, a category, nonempty search keywords, and the seed flag. Field labels use `label` in Japanese and optional `labelEn` in English.

- Coordinates are [x, y] in drawing units, measured rightward and downward from the top left. The frame contains integer width and height from 64 to 4096. Gesture points include the edges. A run has zero points, a point has one, a drag has two and a stroke has 2–256.
- Supply an unsigned 32-bit seed, including zero, and one to eight six-digit hex ink colors. The seed is present even for tools that ignore randomness. Each call gets a fresh Paper random stream.
- Supply exactly the declared parameter IDs. Numeric values must be finite and fall on a step from the minimum within the inclusive range. Booleans and enum strings are checked without coercion. Use `defaultParams` for initial values.
- The host passes plain normalized overlay data. A layer has one unique ID and type. Text and image layers can supply bounds. Paths and groups can also supply contours. Bounds are [left, top, right, bottom]. Coordinates must be finite with absolute value at most 1,000,000. Open contours require at least two points and closed ones require at least three.
- Slot IDs name roles such as `source`, `from`, `to` and `avoid`. A slot has a geometry, selection rule and minimum and maximum layer counts between 0 and 24, with maximum at least 1. Bounds expose only a box. Paths expose contours. Closed slots expose only closed contours. An avoid slot requires bounds and a nonnegative numeric `gap` parameter.
- `suggestRefs` walks slots and layers in order. It reserves each selected ID once, respects the maximum and applies `none`, `first`, `pair`, `text` or `all`. A proposal can be incomplete. The host confirms IDs and includes every slot, using an empty array where appropriate.
- `resolve` and `run` recheck those exact IDs against the current scene. Hidden, transparent, unsupported, missing, deleted, duplicate and incompatible references fail. Selection rules never override confirmed choices. At most 100,000 input vertices reach a tool. No background pixels, pattern internals, canvas or unrelated layers are passed to it.

## Drawing and errors

Only audited synchronous modules run in the host. Never run user code here. The context provides the frame, copied inputs and parameters, gesture, seed, random stream, palette length and `clear` for segment clearance. The drawing methods are `line`, `loop` and `fill`. Ink indices wrap through the palette. Strokes have a default width of 2 and a maximum of 128.

Paper clips strokes to the frame and around avoidance boxes. Clearance includes half the stroke width and 0.01 drawing units. Fills whose bounds intersect exclusions or cross the inset frame are discarded. Coordinates round to 0.001 units and consecutive duplicates collapse. Paths that become degenerate are omitted. Preserve paint order and the loop seam when splitting strokes.

A successful call returns one `path-group` with at most 1,800 paths and 90,000 vertices. `toDrawing` converts it to a validated Paper drawing with round caps and joins. Filled paths use no stroke. Store the invocation separately if replay is needed.

Invalid calls raise `ToolError` with a stable `code`. Reference failures distinguish duplicate IDs, missing layers, unsuitable layers and invalid counts. Paper errors and exceptions from a trusted module propagate to the caller. Failure returns no partial result. The caller controls error presentation and retries.
