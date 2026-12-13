# Submission notes

**Candidate concept for:** Mindful Gurukul Private Limited – Skitii
**Assessment:** UI/UX Designer & Frontend Website Developer
**Date:** December 2026

## Deliverables

| # | Requirement | Status / location |
| --- | --- | --- |
| 1 | Figma link with desktop and mobile designs | **Done:** [Skitii Website Concept](https://www.figma.com/design/a3NtD322koH98XPZVC8sX9) — native hero, How-it-works, homepage sections and concept B frames; a design system with variables, styles, components and a layout grid; assets; and full-page reference captures. |
| 2 | Working website preview link | **Live:** https://leaosol07.github.io/skitii-website-concept/ (GitHub Pages) |
| 3 | GitHub repository or source ZIP | **Done:** [Leaosol07/skitii-website-concept](https://github.com/Leaosol07/skitii-website-concept) (public) plus the source ZIP in `dist/`. |
| 4 | One-page website audit | `audit.html` – open in the preview and use **Print / save as PDF**. |
| 5 | Design and technical explanation | `docs/DESIGN-DECISIONS.md` |

## Pages

- `index.html` – primary concept (hero A + How it works + clinical approach + contact)
- `concept-b.html` – alternative hero layout
- `styleguide.html` – living design system
- `audit.html` – audit and handover plan

## Verification

- Lighthouse: 100 Accessibility / 100 Best Practices / 100 SEO on all four pages.
- Responsive: 390, 768, 1024 and 1440 px – no horizontal overflow.
- `node tools/check.mjs` – balanced tags, unique IDs, all local references resolve.

## Notes

- The contact form has no backend. It validates, then prepares an email to `hello@skitii.com` and states that clearly.
- All session figures are illustrative and contain no patient data.
- No changes were made to the live Skitii website.
