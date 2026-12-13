/**
 * Builds figma-plugin/import-screens/code.js from the extracted UI specs.
 * Usage: node tools/build-figma-import.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const specsDir = path.join(root, "design", "specs");
const template = fs.readFileSync(path.join(root, "figma-plugin", "import-screens", "template.js"), "utf8");

const screens = [
  ["home-desktop", "Homepage · Desktop"],
  ["home-mobile", "Homepage · Mobile"],
  ["concept-b-desktop", "Concept B · Desktop"],
  ["concept-b-mobile", "Concept B · Mobile"],
];

const specs = screens.map(([file, name]) => {
  const src = path.join(specsDir, file + ".json");
  const spec = JSON.parse(fs.readFileSync(src, "utf8"));
  return { name, width: spec.width, height: spec.height, ops: spec.ops };
});

const code = template.replace("/*__SPECS__*/[]", JSON.stringify(specs));
const out = path.join(root, "figma-plugin", "import-screens", "code.js");
fs.writeFileSync(out, code);
console.log(`Wrote ${out} (${Math.round(code.length / 1024)} KB, ${specs.reduce((n, s) => n + s.ops.length, 0)} ops)`);
