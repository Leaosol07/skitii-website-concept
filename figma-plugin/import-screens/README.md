# Skitii editable screens importer

This plugin rebuilds the website screens inside Figma as **native, editable layers**
(text, rectangles, images) instead of screenshots. It is generated from the UI specs
extracted from the running site.

## Run it

1. Open the Skitii file in the Figma desktop app.
2. Make sure the `01 · Final screens` page exists (the plugin writes there).
3. Menu → **Plugins → Development → Import plugin from manifest…**
4. Select `figma-plugin/import-screens/manifest.json`.
5. Run **Plugins → Development → Skitii Editable Screens**.

It creates four frames in a row:

| Frame | Size |
| --- | --- |
| `FINAL · EDITABLE · Homepage · Desktop` | 1425 × 7467 |
| `FINAL · EDITABLE · Homepage · Mobile` | 390 × 10555 |
| `FINAL · EDITABLE · Concept B · Desktop` | 1425 × 2543 |
| `FINAL · EDITABLE · Concept B · Mobile` | 390 × 3193 |

Every text block is a real Figma text layer, every card/button/divider is a rectangle,
and photos are image fills. You can edit, restyle and inspect them like any design.

## Regenerate

After changing the website or the extractor:

```bash
node serve.mjs                       # in one terminal
# in the browser console on http://127.0.0.1:4173:
#   load design/extract.js, call __extractSpec(), POST it to /__save-spec?name=...
node tools/build-figma-import.mjs     # rebuilds code.js from design/specs/*.json
```

The specs are stored in `design/specs/` and the extractor is `design/extract.js`.

## Known approximations

The importer is a flattening of the rendered DOM, so:

- gradients are approximated by their average colour,
- CSS pseudo-elements are skipped,
- SVG icons are rasterised at 2×,
- overflow clipping is only applied at the frame level.

The `REFERENCE` captures on page 03 remain the pixel-exact baseline for comparison.
