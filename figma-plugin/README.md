# Skitii consistency plugin (runs locally, no MCP quota)

The Figma MCP server has a plan quota, but the **Figma Plugin API does not**.
This plugin runs inside your Figma file and can do the same audit and clean-up
work directly.

## Use it

1. Open the Skitii Figma file in the **Figma desktop app** (or a browser that
   supports development plugins).
2. Menu → **Plugins → Development → Import plugin from manifest…**
3. Select `figma-plugin/manifest.json` from this repository.
4. Run **Plugins → Development → Skitii Consistency Audit**.
5. In the panel:
   - **Run audit** – lists every top-level frame with its text-style and colour-style
     coverage, plus any overlapping frames. Read-only.
   - **Add annotations** – attaches Dev Mode annotations to the cover, contents,
     screens, capture frames, design-system and asset pages.
   - **Link colour styles** – binds single solid fills to the matching
     `Skitii / …` paint style.
   - **Link text styles** – binds text to the closest Skitii text style. This can
     shift layout, so it is opt-in; re-run the audit afterwards.

## Notes

- The plugin is idempotent: running an action twice does not duplicate anything.
- No network access is used; the plugin has no `networkAccess` entry.
- The annotation text lives in `code.js` (`annotationFor`) and mirrors
  `docs/FIGMA-CONSISTENCY.md`.
