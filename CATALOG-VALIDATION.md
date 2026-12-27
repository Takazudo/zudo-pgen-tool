# Checking the initial collection

Use Node 26.15.0 and pnpm 12.29.0 from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm check
node --test test/catalog.test.mjs
node scripts/validate-catalog.mjs
```

The existing CI test glob includes the synthetic catalog tests. They exercise metadata errors, ordering, thumbnail coverage and sample failures without adding tools to the package. The final command separately requires the freshly built **complete** catalog. It fails on empty and partial builds. Run it on the integrated head after all ten categories land and add it to required CI during integration. Rebuild before checking a changed tree.

## Initial baseline

The expected counts are Brush 15, Contours 12, Fluid 11, Growth 11, Harmonics 12, Offset 14, Projection 10, Spatial 14, Tiling 10 and Voronoi 11. The 120 IDs are unique. Both dates start at 2026-12-26, the first recorded inclusion in this collection in Japan. This date makes no claim about when an artist created a work. Later updates require an intentional baseline review.

The checks use independent SHA-256 fingerprints of UTF-8 JSON.stringify data in category then ID order. The four inputs are the list of category/ID pairs, the tuples in `definition`, the triples of preview background, call and resolved slot geometry with recursively sorted object keys, and the list of lowercase SHA-256 hex strings of complete reference path groups. Array order matters throughout. Compare failures with the original reference locally. Do not refresh expected values from a failing build.

Only selected bounds and contours exposed to the tool by the resolver enter the geometry comparison. Unselected scene data is ignored. Each sample loads twice, runs through the SDK and converts to a Paper drawing. A missing example, empty output, execution error, unstable result or mismatch fails the check. The fingerprints cover the initial canonical cases. Category tests still need to exercise other seeds, parameters and references.

## Viewer integration

After T12 and all categories integrate, rerun the commands above. In the viewer tests, compare all five modes against `sorted` from `scripts/validate-catalog.mjs` using canonical input for every sort. Include the mixed dates in `test/catalog.test.mjs`. Year zero, invalid calendar dates and unknown legacy values sort last even in descending order. Equal dates retain canonical order. New manifests must always have valid ordered calendar dates.

Visit every gallery entry, including those loaded on scroll. Pass the catalog and IDs of successfully painted, nonempty previews to `checkThumbnails` once per gallery run. Include each displayed card once and exclude placeholders and error states. Check the rendered previews visually and exercise English and Japanese titles, descriptions and keyword searches. The standalone command checks preview inputs and drawing data only. Script checks cannot establish translation quality, search behavior or actual browser rendering.
