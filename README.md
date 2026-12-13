# Skitii website concept

A responsive redesign of the Skitii homepage hero and **How Skitii works** section, built for the UI/UX Designer & Frontend Website Developer assessment. The concept keeps the existing brand identity while giving the product a clearer, calmer medical-technology presentation.

**Preview:** `npm run dev` → <http://127.0.0.1:4173> (zero dependencies, Node 18+)
Or run `node serve.mjs` directly.

**Figma:** [Skitii Website Concept](https://www.figma.com/design/a3NtD322koH98XPZVC8sX9) — native desktop and mobile screens, homepage sections, concept B, a design system (variables, styles, components, grid) and brand assets.

**GitHub:** [Leaosol07/skitii-website-concept](https://github.com/Leaosol07/skitii-website-concept) (public repository)

**Live site:** https://leaosol07.github.io/skitii-website-concept/ (GitHub Pages)

---

## What is in the box

| File | Purpose |
| --- | --- |
| `index.html` | Primary deliverable: hero concept A, Sense → Adapt → Record, clinical approach, contact form |
| `concept-b.html` | Alternative hero composition using the same identity and components |
| `styleguide.html` | Living design system: colour, type, spacing, components, motion and clinical language |
| `audit.html` | One-page website audit and handover plan (printable to PDF) |
| `assets/css/styles.css` | Design tokens and all components, organised in 17 documented sections |
| `assets/js/` | Six small ES modules: header, hero console, tabs, reveal, contact form, entry point |
| `docs/DESIGN-DECISIONS.md` | The reasoning behind the design and technical choices |
| `docs/SUBMISSION.md` | Deliverables checklist and notes |

## Assessment deliverables

| Requirement | Where it is |
| --- | --- |
| Task 1 – homepage hero, How Skitii works, mobile experience | `index.html` + `concept-b.html` |
| Task 2 – working responsive build | This repository; run the preview server |
| Task 3 – existing website audit | `audit.html` (5 UX, 3 technical, takeover, operations, consistency) |
| 1. Figma link | [Skitii Website Concept](https://www.figma.com/design/a3NtD322koH98XPZVC8sX9) — native screens, design system and assets |
| 2. Working website preview link | **Live:** https://leaosol07.github.io/skitii-website-concept/ · local: `http://127.0.0.1:4173` |
| 3. GitHub repository or source ZIP | [github.com/Leaosol07/skitii-website-concept](https://github.com/Leaosol07/skitii-website-concept) (private) and the source ZIP in `dist/` |
| 4. One-page website audit | `audit.html` |
| 5. Design and technical explanation | `docs/DESIGN-DECISIONS.md` |

## Design direction

- **Positioning:** clinical, evidence-conscious and empathetic. Not a spa or meditation brand.
- **Palette:** deep navy `#142C46`, Skitii teal `#17A9A0`, soft aqua `#E8F7F5`, white and slate `#536477`, following the candidate brand guide. The official logo keeps its own artwork colours.
- **Typography:** Manrope for display, Inter for reading, self-hosted as variable fonts.
- **Hero A (primary):** a split layout with a clear value proposition, one primary CTA for hospitals, and an illustrative "session console" showing the HRV signal, adaptive score and the loop.
- **Hero B (alternative):** a centred editorial composition with a wide signal ribbon, for campaign or investor moments.
- **How Skitii works:** an accessible three-tab explanation of **Sense → Adapt → Record**, each with clinician-first copy, a small interface illustration and a clinical note.
- **Motion:** hand-authored Lottie animations (the hero signal ribbon and the adaptive loop) are lazy-loaded with the lightweight Lottie player. A Rive slot (`assets/js/rive-slot.js` + `assets/rive/README.md`) is wired and activates as soon as an authored `.riv` is supplied.
- **Imagery:** approved public Skitii photography (the clinical consultation and the founders) and the official device-set image, rather than stock or invented hardware. HRV/data visuals stay restrained, consistent with the brand guidance.

## Technical approach

- **Stack:** semantic HTML, modern CSS (custom properties, grid, `clamp()`), native ES modules. No framework, no build step, no runtime dependencies.
- **Weight:** ~47 KB CSS, ~11 KB JS and ~71 KB of fonts (uncompressed). No hero images or video. Icons and charts are inline SVG. Zero third-party requests.
- **Responsive:** fluid from 360 px to ultrawide. Verified at 390, 768, 1024 and 1440 px with no horizontal overflow. Mobile gets a disclosure menu and stacked cards; desktop uses a 12-column-feeling editorial grid.
- **Performance:** self-hosted subset fonts with `font-display: swap` and preload, no render-blocking JS, deferred module scripts, CSS-only animation, and an IntersectionObserver that pauses the hero console when it leaves the viewport.
- **Accessibility:** landmarks, skip link, visible focus, 44 px targets, AA contrast, ARIA tabs with arrow-key support, form labels and inline errors with `aria-invalid`, `prefers-reduced-motion`, and content that works without JavaScript.
- **SEO:** unique titles and descriptions, canonical URL, Open Graph/Twitter card with a generated 1200×630 image, JSON-LD (`Organization`, `WebSite`, `MedicalWebPage`, `MedicalDevice`), `robots.txt` and `sitemap.xml`.

## QA summary

- **Lighthouse (Chromium):** 100 Accessibility, 100 Best Practices, 100 SEO on all four pages.
- **Responsive:** no horizontal overflow at 390, 768, 1024 or 1440 px.
- **Interactions tested:** mobile menu open/close (including Escape), tab switching and keyboard pattern, required-field validation, success state and prepared `mailto:` hand-off.
- **Static checks:** `node tools/check.mjs` verifies balanced block tags, unique IDs and that every local asset reference resolves.

## Project structure

```text
.
├─ index.html                 # primary concept
├─ concept-b.html             # alternate hero
├─ styleguide.html            # living design system
├─ audit.html                 # website audit
├─ robots.txt / sitemap.xml
├─ serve.mjs                  # zero-dependency preview server
├─ package.json
├─ assets/
│  ├─ css/styles.css
│  ├─ js/{main,header,hero-console,how-it-works,reveal,contact}.js
│  ├─ fonts/                  # Inter + Manrope variable subsets
│  └─ img/                    # official logo, favicon, OG card
├─ docs/
│  ├─ DESIGN-DECISIONS.md
│  └─ SUBMISSION.md
└─ tools/
   ├─ check.mjs               # static sanity checks
   └─ make-og.ps1             # regenerates the social card
```

## Scope notes

- There is **no backend**: the contact form validates, then prepares an email to `hello@skitii.com` and says so plainly in the success state. It does not pretend a request was sent.
- All session values and interface figures are **illustrative**, labelled as such, and contain no patient data.
- The copy uses investigational, evidence-conscious language. HRV is presented as a physiological signal used for adaptation, not a diagnosis of emotion.
- The official logo and favicon belong to Mindful Gurukul Private Limited and are used here for the assessment only.
- The Figma file lives in your Figma account. The public deployment and GitHub remote still require your accounts; the repository is ready to push and the site is ready to deploy to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages).

## Credits

Typefaces: Inter and Manrope (SIL Open Font License). Built as an assessment concept for Mindful Gurukul Private Limited.
