# Figma consistency & annotations plan

Status: **Figma canvas edits are currently blocked** by the Starter-plan Figma MCP call limit.
The REST API is read-only for canvas content, so the cleanup is packaged as a one-click
action in the local plugin (`figma-plugin/`): **Organise for handoff**.

## Handoff structure (definition of final)

| Label | Meaning |
| --- | --- |
| `FINAL · …` | Editable design source: native frames with layers, text, components. Use for dev specs. |
| `REFERENCE · …` | Exact renders of the deployed website. Locked. Visual comparison only. |
| `Skitii · Design system` | Tokens, styles, variables, grid and components. |
| `Skitii · Assets` | Official logo, device image, founder portraits, social card. |

The plugin applies this structure automatically: it prefixes names, locks the capture
frames, moves `Concept B / Hero · Mobile` back to the Screens page, moves `Chip / Status`
inside the design-system frame, and adds a `File map · legend` text block.

A pinned comment with the same file map was posted on the Cover frame (via REST).

## Audit findings (REST, read-only)

- `Concept B / Hero · Mobile` was on the **Design system** page, not the Screens page.
- `Chip / Status` overlapped the `Skitii · Design system` root frame.
- Five full-page captures sat beside partial native frames with no final/reference distinction.
- Frame widths mixed 1440 (native), 1425 (captures, browser scrollbar) and 390 (mobile).

---

## 1. Canonical UI spec (from `assets/css/styles.css`)

### Colour tokens
| Token | Hex | Use |
| --- | --- | --- |
| `--ink-950` | `#071624` | Hero, footer, statement |
| `--ink-900` | `#0B1F33` | CTA / contact band |
| `--ink-800` | `#142C46` | Headings, nav |
| `--ink-700` | `#1D3A57` | Strong body |
| `--ink-600` | `#2A4A68` | Body on dark |
| `--teal-700` | `#0B756E` | Text links, small accent text |
| `--teal-600` | `#17A9A0` | Primary actions, emphasis |
| `--teal-500` | `#2FC0B6` | Accent on dark |
| `--teal-200` | `#9FE0DA` | Eyebrows on dark |
| `--teal-100` | `#C9EFE9` | Tints |
| `--aqua-100` | `#D7F2EE` | Borders on aqua |
| `--aqua-50` | `#E8F7F5` | Quiet section background |
| `--white` | `#FFFFFF` | Primary background |
| `--slate-600` | `#536477` | Secondary text |
| `--slate-500` | `#5C6E80` | Muted text |
| `--slate-400` | `#637588` | Captions |
| `--line` | `#DDE8E7` | Borders, dividers |
| `--line-strong` | `#C9D9D7` | Strong borders |

The Figma paint styles currently cover 8 of these. The missing tokens above should
be added before any raw hex is replaced with a style.

### Typography
- Display: **Manrope** (Bold / SemiBold). Body: **Inter** (Regular / Medium / Semi Bold).
- Scale follows `clamp()` on the website. Figma frames use fixed desktop/mobile sizes,
  which is acceptable for static frames but must be named in a text style.

### Shape & spacing
- Radii: 6 / 10 / 16 / 22 / 30 / 999 px.
- Container 1200 px, gutter `clamp(20px, 5vw, 64px)`.
- Section padding `clamp(72px, 10vw, 128px)`.

---

## 2. Known inconsistencies to fix in Figma

| # | Inconsistency | Fix |
| --- | --- | --- |
| 1 | Native desktop frames are **1440 px** wide; reference captures are **1425 px** (browser scrollbar). | Keep both but annotate: "designed at 1440, captured at 1425". Or re-capture at 1440 with hidden scrollbar. |
| 2 | Native hero frames are 940–980 px tall snippets; captures are full pages. | Annotate native frames as "hero only" and captures as "full page reference". |
| 3 | Hand-built native text uses raw hex fills instead of the Skitii paint styles. | Bind all text fills to the matching paint style / colour variable. |
| 4 | Hand-built native text uses inline font sizes instead of the Skitii text styles. | Apply the matching text style to every text node where one exists. |
| 3–4 check | Run the audit script in §5 to get exact counts before/after. | Must reach `withTextStyle === textNodes` and `unlinkedColors === {}` for native frames. |
| 5 | Button variants were stacked at (0,0) after `combineAsVariants`. | Already fixed: variants laid out horizontally (205 / 205 / 207 px, 46–48 px tall). |
| 6 | Sensor icon glyph `♥` was not optically centred. | Already fixed: vector heartbeat icon, 18 px in a 34 px circle (8 px offset). |
| 7 | The founders section originally used a waveform graphic. | Already fixed: real founder portraits in native frames and captures. |
| 8 | Capture and native frames could drift apart after each site change. | Re-capture after every site change (procedure in §6). |
| 9 | Mobile frames are 390 px; tablet is represented only in the website. | Annotate: "mobile = 390; tablet behaviour documented in the website (768–1080 breakpoints)". |

---

## 3. Annotations to add (Figma Dev Mode annotations or note layers)

Use Figma's node annotations where available (`node.annotations`), otherwise a small
label frame above each frame.

### Cover / contents
- "Skitii Website Concept — UI/UX & frontend assessment, December 2026."
- "Native frames are editable reconstructions. Capture frames are exact renders of the deployed website."
- "Source of truth: https://leaosol07.github.io/skitii-website-concept/"

### Screens page
| Frame | Annotation |
| --- | --- |
| `Home / Hero · Desktop` | "Hero only · designed at 1440 · illustrative console, not clinical data." |
| `Home / Hero · Mobile` | "Hero only · 390 px mobile layout." |
| `How it works · Desktop` | "Sense → Adapt → Record tabs; Sense panel shown." |
| `How it works · Mobile` | "390 px; tabs collapse into a horizontal stepper." |
| `Concept B / Hero · Desktop` | "Alternative hero composition, same identity and components." |
| `Concept B / Hero · Mobile` | "390 px alternative hero." |
| `Homepage · Sections 01–05 · Desktop` | "In the room → founders → clinical → partners → FAQ → contact → footer. Native layers." |
| `Homepage · Sections 01–05 · Mobile` | "390 px stack of the same sections." |
| `Capture / Homepage · Desktop` | "Exact render of the deployed site at 1440 (1425 content width)." |
| `Capture / Homepage · Mobile` | "Exact render at 390 px." |
| `Capture / Concept B …` | "Exact render." |
| `Capture / Website audit …` | "The audit page itself; printable to PDF." |

### Design system page
- "Colour and text styles are the canonical tokens; components reference them."
- "Button set: Primary / Secondary / Ghost, 46–48 px tall."
- "Grid: 12 columns · 84 px · 12 px gutter · 1200 px content."

### Assets page
- "Official logo and product imagery belong to Mindful Gurukul Private Limited; used for this assessment."
- "Motion assets are Lottie JSON; the Rive slot awaits an authored `.riv`."

---

## 4. Consistency checklist (definition of done)

- [ ] Every native text node has a Skitii text style (or is documented as an exception).
- [ ] Every native fill/stroke uses a Skitii paint style or colour variable.
- [ ] All colours in Figma exist in §1 (no orphan hex values).
- [ ] Frame names follow `Page / Section · Breakpoint`.
- [ ] No top-level frame overlaps (verified programmatically).
- [ ] No text-box overlaps above 5 % in any frame.
- [ ] Every screen frame has an annotation explaining what it is.
- [ ] Reference captures match the deployed site's current commit.
- [ ] Mobile frames are 390 px wide; desktop native frames 1440 px.

---

## 5. Audit script (run with `use_figma` when access returns)

```js
const hex = (c) => '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const paintStyles = await figma.getLocalPaintStylesAsync();
const textStyles = await figma.getLocalTextStylesAsync();
const styleColorByHex = {};
for (const s of paintStyles) {
  const p = s.paints.find(x => x.type === 'SOLID');
  if (p) styleColorByHex[hex(p.color)] = s.name;
}
const report = [];
for (const id of ['4:2','4:75','7:2','7:68','19:2','19:43','21:2','30:22','5:3','8:3','3:2','23:2']) {
  const f = await figma.getNodeByIdAsync(id);
  if (!f) { report.push({ id, missing: true }); continue; }
  const texts = f.findAll(n => n.type === 'TEXT');
  const unlinked = {};
  for (const n of f.findAll(n => 'fills' in n && Array.isArray(n.fills))) {
    for (const p of n.fills) {
      if (p.type === 'SOLID' && p.visible !== false && !styleColorByHex[hex(p.color)]) unlinked[hex(p.color)] = (unlinked[hex(p.color)] || 0) + 1;
    }
  }
  report.push({
    id, name: f.name,
    textNodes: texts.length,
    withTextStyle: texts.filter(t => t.textStyleId && typeof t.textStyleId === 'string').length,
    unlinkedColors: unlinked,
    annotationsSupported: 'annotations' in f
  });
}
return report;
```

---

## 6. Re-capture procedure (after any website change)

1. `node serve.mjs` in the project root.
2. Emulate reduced motion, scroll to the bottom, back to the top.
3. Full-page screenshot at 1440×900 (desktop) and 390×844 (mobile).
4. Resize the matching Figma capture frame to the new pixel height.
5. `upload_assets` with the frame IDs and `scaleMode: "FIT"`, then POST the PNG to each URL.
