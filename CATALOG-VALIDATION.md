# Checking the initial collection

Use Node 26.15.0 and pnpm 12.29.0 from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm check
node --test test/catalog.test.mjs
node scripts/validate-catalog.mjs
```

The existing CI test glob runs the strict catalog check, viewer model checks and synthetic failure cases. Empty and partial builds fail. The final two commands rerun the focused tests and the standalone validator against the latest build. Rebuild before checking a changed tree.

## Initial baseline

The expected counts are Brush 15, Contours 12, Fluid 11, Growth 11, Harmonics 12, Offset 14, Projection 10, Spatial 14, Tiling 10 and Voronoi 11. The 120 IDs are unique. Both dates start at 2026-12-26, the first recorded inclusion in this collection in Japan. This date makes no claim about when an artist created a work. Later updates require an intentional baseline review.

The checks use independent SHA-256 fingerprints of UTF-8 JSON.stringify data in category then ID order. The four inputs are the list of category/ID pairs, the tuples in `definition`, the triples of preview background, call and resolved slot geometry with recursively sorted object keys, and the list of lowercase SHA-256 hex strings of complete reference path groups. Array order matters throughout. Compare failures with the original reference locally. Do not refresh expected values from a failing build.

Only selected bounds and contours exposed to the tool by the resolver enter the geometry comparison. Unselected scene data is ignored. Each sample loads twice, runs through the SDK and converts to a Paper drawing. A missing example, empty output, execution error, unstable result or mismatch fails the check. The fingerprints cover the initial canonical cases. Category tests still need to exercise other seeds, parameters and references.

## Viewer integration

The focused tests compare all five viewer modes with the reader oracle on mixed dates and the complete catalog. Year zero, invalid calendar dates and unknown legacy values sort last even in descending order. Equal dates retain canonical order. New manifests must always have valid ordered calendar dates. The tests also exercise search by ID, both names, both descriptions and each keyword within the category.

Run the [lab checks](packages/lab/README.md#verification) for actual previews, details and source panels. The browser test uses Python Playwright and Chromium.

```sh
pnpm -C packages/lab test
python3 packages/lab/test/browser.py
```

Confirm coverage of 120 previews, including cards loaded on scroll. The synthetic thumbnail check rejects missing or repeated IDs. Review rendered previews and translation quality separately. The standalone validator checks drawing data and preview inputs only.
