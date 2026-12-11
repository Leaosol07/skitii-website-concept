/**
 * Lightweight static checks for the concept pages:
 * balanced block tags, duplicate ids, and local asset references.
 * Usage: node tools/check.mjs
 */
import fs from "node:fs";

const pages = ["index.html", "concept-b.html", "styleguide.html", "audit.html"];
const watched = [
  "div", "section", "article", "form", "ul", "li", "p", "span", "a", "button", "svg", "symbol",
  "header", "footer", "main", "nav", "h1", "h2", "h3", "h4", "label", "select", "textarea",
  "table", "thead", "tbody", "tr", "th", "td", "blockquote", "ol", "figure", "dl", "dt", "dd",
];

let failed = false;

for (const page of pages) {
  const html = fs.readFileSync(page, "utf8");
  const issues = [];

  for (const tag of watched) {
    const open = (html.match(new RegExp(`<${tag}(\\s|>)`, "g")) || []).length;
    const close = (html.match(new RegExp(`</${tag}>`, "g")) || []).length;
    if (open !== close) issues.push(`${tag}: ${open} open / ${close} close`);
  }

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const duplicates = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  if (duplicates.length) issues.push(`duplicate ids: ${duplicates.join(", ")}`);

  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)]
    .map((m) => m[1])
    .filter((url) => !url.startsWith("mailto") && !url.startsWith("http") && !url.startsWith("tel"));
  const missing = [...new Set(refs)].filter((url) => !fs.existsSync(url.split("?")[0]));
  if (missing.length) issues.push(`missing refs: ${missing.join(", ")}`);

  if (issues.length) {
    failed = true;
    console.log(`✗ ${page}`);
    for (const issue of issues) console.log(`   ${issue}`);
  } else {
    console.log(`✓ ${page} — tags balanced, ids unique, local refs resolve`);
  }
}

process.exit(failed ? 1 : 0);
