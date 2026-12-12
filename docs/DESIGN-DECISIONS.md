# Design & technical decisions

This document explains the thinking behind the Skitii homepage hero and **How Skitii works** redesign. It is written for the reviewer who wants to know what changed, why, and what I would do next.

---

## 1. Reading the brief

The assessment asks for a redesign of a section of a medical-technology website, not a new brand. The constraints that drove most decisions were:

1. **Preserve the identity.** Official logo, teal/navy character, premium medical feel.
2. **Communicate to four audiences at once** – oncologists, hospital administrators, researchers and investors – without over-claiming.
3. **Use investigational language.** No FDA/CE claims, no guaranteed anxiety reduction, no "reads emotions".
4. **Deliver mobile, tablet and desktop** – mobile-first, accessible, fast.
5. **Limit scope.** Hero + How it works, with reusable components for future pages.

The existing site's strongest asset is the human mission. Its weakest points are structure and delivery: the same long landing page appears on every route, the desktop layout is pinned to a 1440 px canvas with duplicated mobile/desktop DOM, and two autoplaying hero videos dominate first load. The redesign therefore focuses on **clarity, restraint and a maintainable system**, not on adding more marketing.

## 2. Brand and visual direction

**Palette.** I used the candidate brand guide's working palette: deep navy `#142C46`, Skitii teal `#17A9A0`, soft aqua `#E8F7F5`, white and slate `#536477`. The official logo keeps its own artwork colours and is never recoloured. Teal is reserved for actions, emphasis and data; on white it is used at a darker value (`#0B756E`) so body-size text stays AA-readable.

**Typography.** Manrope carries the display voice – geometric, modern and medical without feeling cold. Inter carries the reading voice. Both are self-hosted variable fonts (latin subset) with a system fallback. The existing site mixes Times New Roman with Inter in the hero; normalising that is one of the simplest visual upgrades.

**Visual language.** The brand guide warns against distressing patient photography, exaggerated AI imagery, invented hardware and wellness clichés. I used **Skitii's own approved public photography** for the clinical context and the founders, rather than stock imagery, and built no hardware renders. The product visual is a restrained, clearly labelled interface illustration: HRV trace, adaptive score, RMSSD, and the Sense/Adapt/Record loop. This is honest, lightweight, and consistent with "restrained HRV/data visualisations".

**Layout.** Generous white space, a 1200 px content measure, large but controlled display type, hairline borders, one soft shadow for cards, and a subtle dot grid/radial glow in the hero instead of a busy image.

## 3. Information architecture of the deliverable

The redesigned homepage is a single coherent page with eight zones:

1. **Hero** – what Skitii is, who it is for, and one clear action.
2. **The system** – the sensor, adaptive score and session record, with the official device-set image.
3. **The Skitii loop** – Sense, Adapt, Record.
4. **A founders' statement** – the human reason behind the product.
5. **Clinical approach** – three principles that show how the product thinks about care.
6. **Work with us** – separate paths for oncologists, hospital teams and research/investment.
7. **Questions** – the five answers a clinician or partner asks first.
8. **Contact** – hospital/clinical collaboration CTA and a short form.

The navigation is intentionally small (How it works, Clinical approach, For hospitals) plus a persistent "Book a demo". In production I would split these into real pages with unique content, as recommended in the audit.

## 4. Hero concept A (primary)

`index.html`

**Message hierarchy.** One `h1` – *"Music that listens to the body."* – followed by a single-sentence descriptor and one primary CTA. The phrase "listens" is the only teal word, so the eye lands on the human idea before the product category. The supporting line names the mechanism (HRV) and the context (cancer treatment) without making an outcome claim.

**CTA strategy.** *Book a clinical demonstration* is the primary action for hospitals; *See how it works* is the low-commitment secondary action for clinicians and researchers. A tertiary audience line and a trust row (ISO 13485 quality management, CDSCO Class B in progress, clinical evaluation ongoing) answer the next questions without clutter.

**The session console.** The right side is a deliberately illustrative product interface rather than a decorative photo. It shows:
- an RMSSD value and delta,
- an HRV trace that cross-fades between the three loop states,
- an adaptive score with BPM,
- the active step in the loop.

It cycles Sense → Adapt → Record every 4.2 s, pauses when off-screen, and stops completely under `prefers-reduced-motion`. Every figure is labelled "Illustrative interface · Not clinical data".

**Why a dark hero?** Navy creates the premium, clinical contrast that the current white/photo hero lacks, lets the teal signal glow, and makes the product console legible. The rest of the page returns to white/aqua so the long-form content stays readable.

## 5. Hero concept B (alternative)

`concept-b.html`

Same identity, same components, different composition: centred copy, a three-node loop strip, and a full-width signal ribbon. It is intended for a campaign or investor landing moment where the narrative leads and the product detail follows. Keeping both demonstrates that the system works beyond a single layout rather than being a one-off page.

## 6. How Skitii works

The brief names the three steps **Sense → Adapt → Record**, which I kept exactly, even though the live site uses *Read → Understand → Respond*. The new labels are shorter, more accurate to the closed loop, and easier for a clinician to scan.

**Pattern.** Three tabs with numbers, labels and short descriptors; an animated underline; one panel at a time. The tabs follow the WAI-ARIA tabs pattern with arrow keys, Home/End, roving tabindex, and `aria-selected`/`hidden` management. The panels are focusable so keyboard users can reach the content.

**Copy.** Each step answers three questions:
- *Sense:* what is measured? (beat-to-beat intervals → HRV/RMSSD)
- *Adapt:* what changes? (tempo, texture, dynamics – not a playlist)
- *Record:* what does the care team get? (a session timeline and summary)

**Clinical notes.** Each panel carries a short note: HRV is not a diagnosis of emotion; the goal is comfort, not stimulation; Skitii does not treat cancer. The section footnote repeats the investigational status. These are deliberately adjacent to the claims rather than buried in a footer.

**Illustrations.** Each panel has a small interface card – signal input, adaptive score, session record – with illustrative values and a caption. No patient imagery, no implied clinical data.

## 7. Motion and interaction

Motion is used to explain, not to decorate:
- the hero trace cross-fade shows the loop states,
- equaliser bars suggest adaptive music,
- a pulse dot marks the live signal,
- tabs animate their indicator,
- sections reveal once on scroll.

Every animation is disabled or simplified under `prefers-reduced-motion`, and the reveal styles are gated behind a `.js` class so content is never hidden when JavaScript fails.

**Lottie.** Two animations are authored as plain shape-layer JSON by `tools/make-lottie.mjs`: the hero signal ribbon and the Sense → Adapt → Record loop. The 168 KB Lottie player and the JSON are fetched only when an animation approaches the viewport, and animations pause when off-screen. Under reduced motion the first frame renders and nothing plays. This keeps the motion rich without putting it on the critical path.

**Rive.** Rive scenes are binary `.riv` files made in the Rive editor, so they cannot be generated from code. The integration is therefore asset-driven: `assets/js/rive-slot.js` loads the runtime only when a `[data-rive-src]` element points at a real `.riv`, and `assets/rive/README.md` documents the drop-in steps. Nothing is loaded while the slot is empty, so the page stays fast and no fake animation is shipped.

## 8. Responsive strategy

Mobile-first, with content-driven breakpoints:
- **640 px** – tighter header, full-width hero buttons, stacked form rows, simplified console labels.
- **900 px** – navigation collapses to an accessible disclosure menu; footer becomes two columns.
- **1080 px** – hero becomes a single column; the console moves below the copy; How-it-works panels stack.
- **1440 px+** – the editorial grid stays capped at 1200 px, with generous gutters.

Tested at 390, 768, 1024 and 1440 px: no horizontal overflow at any width. Text uses `clamp()` rather than fixed sizes, so intermediate widths (e.g. 1000 px, 1280 px) interpolate cleanly.

## 9. Performance decisions

| Decision | Effect |
| --- | --- |
| No framework or build step | ~11 KB of JS total, no hydration cost |
| Self-hosted font subsets | ~71 KB for two families, no third-party connection |
| Inline SVG icons and charts | Zero image requests for the interface |
| No hero image/video | The LCP element is text, not a 900 KB video |
| CSS-only animation | No animation library |
| IntersectionObserver | The hero loop stops when off-screen; Lottie loads only when visible |
| `font-display: swap` + preload | Text is readable immediately |

Measured source weight: ~47 KB CSS, ~11 KB JS, ~71 KB fonts. A production deployment would add Brotli compression (CSS and JS should land around 10–15 KB combined) and long-lived immutable caching for fonts.

## 10. Accessibility decisions

- Skip link, one `main`, proper landmarks and heading order.
- Visible 3 px focus ring with offset on every interactive element.
- Minimum 44 px targets for navigation and buttons; 52 px primary buttons.
- AA contrast for body text, buttons, chips and footer microcopy (verified with Lighthouse: 100 on all pages).
- Tabs implement the full keyboard pattern; the mobile menu is a disclosure with `aria-expanded`, Escape to close, and focus return.
- Form inputs have real labels, `required`, `aria-describedby`, inline error text and `aria-invalid`; the first invalid field receives focus on submit.
- The illustrative console is `aria-hidden` and has a visible caption; decorative SVGs are hidden; informative icons are paired with text.
- `prefers-reduced-motion` is respected globally.
- No colour-only meaning: errors have text, states have labels.

## 11. Clinical and regulatory language

The copy follows the brand guide:
- "Investigational medical device", "designed to support anxiety management", "in oncology care".
- HRV is a physiological signal used to guide adaptation – **not** a diagnosis of emotion.
- No claim of FDA approval, CE certification, proven anxiety reduction or zero side effects.
- Regulatory status is phrased as "CDSCO Class B in progress" and "clinical evaluation ongoing".
- The footer carries the full investigational disclaimer and notes that the interface content is illustrative.
- The redesigned site is explicitly an assessment concept, not the live Skitii site.

## 12. Design system and maintainability

- **Tokens** in `:root` for colour, type, spacing, radius, shadow, motion and header height.
- **BEM-ish component names** (`hero__grid`, `console__chart`, `how__tab`, `viz__stats`) with utilities for container, section and buttons.
- **Reusable components:** buttons (4 variants + small), chips, cards, tabs, trust row, clinical note, metric grid, form fields, footer.
- **Living style guide** (`styleguide.html`) documents colour, type, spacing, components, motion and language do/don't.
- **Modular JS:** each behaviour is a small module with a no-op guard, imported by `main.js`.
- **No build magic:** any developer can edit a file and refresh. If the site grows, the same tokens/components port cleanly to Astro or a similar static framework.

## 13. What I intentionally did not do

- I did not copy the live site's full content into the redesign; the brief is limited to hero + How it works.
- I did not invent hardware renders, patient photography or clinical data; the photography is Skitii's own public imagery.
- I did not add a full animation framework: Lottie is lazy-loaded from a local player, and the Rive runtime loads only when a real `.riv` asset exists.
- I did not make unverified medical claims to make the page sound stronger.
- I did not modify the live website.

## 14. What I would validate next

1. **Clinician comprehension test:** show the How-it-works section to 3–5 oncologists/oncology nurses and ask them to explain the loop back.
2. **Hero message test:** compare "Music that listens to the body" with a more literal descriptor for hospital administrators.
3. **Accessibility testing with real assistive technology** (NVDA/VoiceOver) beyond automated checks.
4. **Performance field data** after deployment (Core Web Vitals) on hospital networks and older tablets.
5. **Content and regulatory review** of every claim with the Skitii medical team before publication.
6. **Figma library + page templates** for future pages, keeping tokens in sync with this style guide.
