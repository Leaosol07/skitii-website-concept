// Skitii Consistency Audit
// Runs in the local Figma Plugin API (no MCP quota).
// Buttons: audit the current page, add Dev Mode annotations, link colour styles,
// optionally link text styles (can shift layout, so it is opt-in).

figma.showUI(__html__, { width: 440, height: 600, themeColors: true });

const PREFIX = 'Skitii /';

const hexOf = (c) =>
  '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

function annotationFor(name) {
  if (name.startsWith('Home / Hero · Desktop')) return 'Hero only · designed at 1440 · illustrative console, not clinical data. Console card colour #0E2338 is not a design token (nearest: ink-900 #0B1F33).';
  if (name.startsWith('Home / Hero · Mobile')) return 'Hero only · 390 px mobile layout. Console card colour #0E2338 is not a design token (nearest: ink-900 #0B1F33).';
  if (name.startsWith('How it works · Desktop')) return 'Sense → Adapt → Record tabs; only the Sense state is shown. Adapt and Record states live on the website (see the reference capture).';
  if (name.startsWith('How it works · Mobile')) return '390 px; tabs collapse into a stepper. Only the Sense state is shown; Adapt and Record states are on the website.';
  if (name.startsWith('Concept B / Hero · Desktop')) return 'Alternative hero composition, same identity and components.';
  if (name.startsWith('Concept B / Hero · Mobile')) return '390 px alternative hero. The lead copy is shortened in this frame; the website uses the full sentence.';
  if (name.startsWith('Homepage · Sections 01–05 · Desktop')) return 'In the room → founders → clinical → partners → FAQ → contact → footer. Native layers. FAQ answers are collapsed by default and contact success/error states are not shown; see the reference capture.';
  if (name.startsWith('Homepage · Sections 01–05 · Mobile')) return '390 px stack of the same sections. FAQ answers and contact states are not shown; see the reference capture.';
  if (name.startsWith('Capture / Homepage · Desktop')) return 'Exact render of the deployed site at 1440 (1425 content width). Authoritative for pixels.';
  if (name.startsWith('Capture / Homepage · Mobile')) return 'Exact render of the deployed site at 390 px. Authoritative for pixels.';
  if (name.startsWith('Capture / Concept B')) return 'Exact render of the concept B page.';
  if (name.startsWith('Capture / Website audit')) return 'The audit page itself; printable to PDF.';
  if (name.startsWith('Cover')) return 'Skitii Website Concept — UI/UX & frontend assessment, December 2026. Source of truth: the deployed website.';
  if (name.startsWith('Contents')) return 'Read this first: native frames are editable reconstructions; capture frames are exact renders.';
  return null;
}

async function pageAudit() {
  const paintStyles = await figma.getLocalPaintStylesAsync();
  const textStyles = await figma.getLocalTextStylesAsync();
  const colorByHex = {};
  for (const s of paintStyles) {
    const p = s.paints.find((x) => x.type === 'SOLID');
    if (p) colorByHex[hexOf(p.color)] = s.name;
  }

  const frames = figma.currentPage.children.filter(
    (n) => n.type === 'FRAME' || n.type === 'COMPONENT' || n.type === 'SECTION',
  );

  const rows = [];
  for (const f of frames) {
    const nodes = [f, ...f.findAll(() => true)];
    const texts = nodes.filter((n) => n.type === 'TEXT');
    const styled = texts.filter((t) => t.textStyleId && typeof t.textStyleId === 'string');
    const unlinked = {};
    let linked = 0;
    for (const n of nodes) {
      if (!('fills' in n) || !Array.isArray(n.fills)) continue;
      for (const p of n.fills) {
        if (p.type !== 'SOLID' || p.visible === false) continue;
        const k = hexOf(p.color);
        if (colorByHex[k]) linked += 1;
        else unlinked[k] = (unlinked[k] || 0) + 1;
      }
    }
    rows.push({
      id: f.id,
      name: f.name,
      type: f.type,
      size: [Math.round(f.width), Math.round(f.height)],
      text: { total: texts.length, styled: styled.length },
      colors: { linked, unlinked },
      annotationsSupported: 'annotations' in f,
      hasAnnotation: 'annotations' in f ? (f.annotations || []).length > 0 : false,
    });
  }

  const overlaps = [];
  const boxes = frames.map((f) => ({ name: f.name, b: f.absoluteBoundingBox })).filter((o) => o.b);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b;
      const c = boxes[j].b;
      const ix = Math.max(0, Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x));
      const iy = Math.max(0, Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y));
      if (ix > 0 && iy > 0) overlaps.push({ a: boxes[i].name, b: boxes[j].name, area: Math.round(ix * iy) });
    }
  }

  return {
    page: figma.currentPage.name,
    frames: rows.length,
    overlaps,
    paintStyles: paintStyles.length,
    textStyles: textStyles.length,
    rows,
  };
}

async function addAnnotations() {
  const done = [];
  const skipped = [];
  for (const n of figma.currentPage.children) {
    const label = annotationFor(n.name);
    if (!label) { skipped.push(n.name); continue; }
    if (!('annotations' in n)) { skipped.push(n.name + ' (annotations unsupported)'); continue; }
    try {
      n.annotations = [{ label }];
      done.push(n.name);
    } catch (e) {
      skipped.push(n.name + ' (' + e.message + ')');
    }
  }
  return { done, skipped };
}

async function linkColorStyles() {
  const paintStyles = await figma.getLocalPaintStylesAsync();
  const byHex = {};
  for (const s of paintStyles) {
    const p = s.paints.find((x) => x.type === 'SOLID');
    if (p) byHex[hexOf(p.color)] = s;
  }
  let linked = 0;
  let missed = 0;
  for (const n of figma.currentPage.children) {
    for (const node of [n, ...n.findAll(() => true)]) {
      if (!('fills' in node) || !Array.isArray(node.fills)) continue;
      if (node.fills.length !== 1 || node.fills[0].type !== 'SOLID') continue;
      const style = byHex[hexOf(node.fills[0].color)];
      if (!style) { missed += 1; continue; }
      try {
        if (typeof node.setFillStyleIdAsync === 'function') await node.setFillStyleIdAsync(style.id);
        else node.fillStyleId = style.id;
        linked += 1;
      } catch (e) {
        missed += 1;
      }
    }
  }
  return { linked, missed };
}

async function linkTextStyles() {
  const textStyles = await figma.getLocalTextStylesAsync();
  let linked = 0;
  let missed = 0;
  for (const n of figma.currentPage.children) {
    for (const node of [n, ...n.findAll(() => true)]) {
      if (node.type !== 'TEXT') continue;
      if (node.textStyleId && typeof node.textStyleId === 'string') continue;
      if (node.fontName === figma.mixed) { missed += 1; continue; }
      const match = textStyles.find(
        (s) => s.fontName.family === node.fontName.family && s.fontName.style === node.fontName.style && s.fontSize === node.fontSize,
      );
      if (!match) { missed += 1; continue; }
      try {
        if (typeof node.setTextStyleIdAsync === 'function') await node.setTextStyleIdAsync(match.id);
        else node.textStyleId = match.id;
        linked += 1;
      } catch (e) {
        missed += 1;
      }
    }
  }
  return { linked, missed };
}

async function organiseForHandoff() {
  const log = { renamed: [], moved: [], locked: [], skipped: [], errors: [] };
  const FINAL = "FINAL";
  const REF = "REFERENCE";

  const pageByName = (prefix) => figma.root.children.find((p) => p.name.startsWith(prefix));

  const rename = (node, prefix) => {
    if (!node) return;
    if (node.name.startsWith(prefix + " · ")) {
      log.skipped.push(node.name);
      return;
    }
    const base = node.name.replace(/^(FINAL|REFERENCE) · /, "");
    node.name = prefix + " · " + base;
    log.renamed.push(node.name);
  };

  // Load one page at a time: with documentAccess "dynamic-page" only the
  // current page's children can be read.
  let ds = pageByName("02");
  let screens = pageByName("01");
  if (!screens) return { error: "Screens page not found" };

  let cbMobileId = null;
  let chipId = null;
  let rootId = null;

  if (ds) {
    try {
      await figma.setCurrentPageAsync(ds);
      const children = figma.currentPage.children;
      const cbMobile = children.find((n) => n.name.includes("Concept B / Hero · Mobile"));
      const chip = children.find((n) => n.name === "Chip / Status");
      const root = children.find((n) => n.name.startsWith("Skitii · Design system"));
      cbMobileId = cbMobile ? cbMobile.id : null;
      chipId = chip ? chip.id : null;
      rootId = root ? root.id : null;
    } catch (e) {
      log.errors.push("read design system page: " + e.message);
    }
  }

  // Move Concept B mobile to the Screens page.
  if (cbMobileId) {
    try {
      await figma.setCurrentPageAsync(screens);
      const node = await figma.getNodeByIdAsync(cbMobileId);
      if (node && node.parent !== screens) {
        screens.appendChild(node);
        node.x = 1560;
        node.y = 4460;
        log.moved.push("Concept B / Hero · Mobile → 01 · Screens");
      } else {
        log.skipped.push("Concept B / Hero · Mobile already on Screens");
      }
    } catch (e) {
      log.errors.push("move Concept B mobile: " + e.message);
    }
  }

  // Put the Chip inside the design-system root frame.
  if (ds && chipId && rootId) {
    try {
      await figma.setCurrentPageAsync(ds);
      const chip = await figma.getNodeByIdAsync(chipId);
      const root = await figma.getNodeByIdAsync(rootId);
      if (chip && root && chip.parent !== root) {
        root.appendChild(chip);
        chip.x = 80;
        chip.y = 1480;
        log.moved.push("Chip / Status → inside design-system frame");
      } else if (chip && root) {
        log.skipped.push("Chip already inside design-system frame");
      }
    } catch (e) {
      log.errors.push("move chip: " + e.message);
    }
  }

  // Rename FINAL screens and lock REFERENCE captures.
  try {
    await figma.setCurrentPageAsync(screens);
    const finalNames = ["Home / Hero · Desktop", "Home / Hero · Mobile", "How it works · Desktop", "How it works · Mobile", "Concept B / Hero · Desktop", "Concept B / Hero · Mobile", "Homepage · Sections 01–05 · Desktop", "Homepage · Sections 01–05 · Mobile"];
    for (const n of [...figma.currentPage.children]) {
      const base = n.name.replace(/^(FINAL|REFERENCE) · /, "");
      try {
        if (finalNames.includes(base)) rename(n, FINAL);
        else if (base.startsWith("Capture /")) {
          rename(n, REF);
          if (!n.locked) {
            n.locked = true;
            log.locked.push(n.name);
          }
        } else if (n.type === "TEXT") {
          if (/^(HOMEPAGE|CONCEPT B|WEBSITE AUDIT)/.test(n.name)) n.name = n.name.replace(/^(HOMEPAGE|CONCEPT B|WEBSITE AUDIT)/, "REFERENCE · $1");
          if (n.name === "Reference captures") n.name = "REFERENCE CAPTURES · exact website renders (locked)";
        }
      } catch (e) {
        log.errors.push("rename " + n.name + ": " + e.message);
      }
    }

    // File-map legend, created once.
    if (!figma.currentPage.children.some((n) => n.name === "File map · legend")) {
      await figma.loadFontAsync({ family: "Inter", style: "Regular" });
      const legend = figma.createText();
      legend.fontName = { family: "Inter", style: "Regular" };
      legend.fontSize = 12;
      legend.characters = "FILE MAP\n\nFINAL - editable design source (dev specs, layers, components).\nREFERENCE - exact renders of the deployed website, locked for comparison only.\n\nLive site: https://leaosol07.github.io/skitii-website-concept/";
      legend.fills = [{ type: "SOLID", color: { r: 0.32, g: 0.39, b: 0.47 } }];
      legend.name = "File map · legend";
      figma.currentPage.appendChild(legend);
      legend.x = 1560;
      legend.y = 700;
      log.moved.push("File map · legend added");
    }
  } catch (e) {
    log.errors.push("screens cleanup: " + e.message);
  }

  return log;
}

async function makeSubmissionPage() {
  const log = { moved: [], pages: [], selected: [], errors: [] };
  const pageByName = (prefix) => figma.root.children.find((p) => p.name.startsWith(prefix));
  const screens = pageByName("01");
  const assets = pageByName("03");
  if (!screens || !assets) return { error: "Pages 01 and 03 are required" };

  try {
    // Read the reference nodes while the Screens page is current.
    await figma.setCurrentPageAsync(screens);
    const children = [...figma.currentPage.children];
    const refIds = children.filter((n) => n.name.startsWith("REFERENCE · ") || n.name.startsWith("REFERENCE CAPTURES")).map((n) => n.id);

    // Move them to the assets page, in a single row, labels above each capture.
    await figma.setCurrentPageAsync(assets);
    const target = figma.currentPage;
    target.name = "03 · Assets & reference";
    log.pages.push(target.name);

    let x = 0;
    let pendingLabel = null;
    for (const id of refIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (!node) continue;
      target.appendChild(node);
      if (node.type === "TEXT") {
        if (node.name.startsWith("REFERENCE CAPTURES")) {
          node.x = 0;
          node.y = 1080;
          pendingLabel = null;
        } else {
          pendingLabel = node;
        }
        continue;
      }
      node.x = x;
      node.y = 1160;
      if (pendingLabel) {
        pendingLabel.x = x;
        pendingLabel.y = 1120;
        pendingLabel = null;
      }
      x += node.width + 80;
      log.moved.push(node.name);
    }

    // Screens page becomes the submission page.
    await figma.setCurrentPageAsync(screens);
    figma.currentPage.name = "01 · Final screens";
    log.pages.push(figma.currentPage.name);
    const finals = figma.currentPage.children.filter((n) => n.name.startsWith("FINAL · "));
    figma.currentPage.selection = finals;
    log.selected = finals.map((n) => n.name);
  } catch (e) {
    log.errors.push(e.message);
  }
  return log;
}

async function useCapturesAsFinal() {
  const log = { renamed: [], moved: [], errors: [] };
  const pageByName = (prefix) => figma.root.children.find((p) => p.name.startsWith(prefix));
  const screens = pageByName("01");
  const assets = pageByName("03");
  if (!screens || !assets) return { error: "Pages 01 and 03 are required" };

  try {
    // Collect the target nodes from wherever they currently live.
    const captureIds = [];
    const labelIds = [];
    const headingIds = [];
    const codeIds = [];
    for (const page of figma.root.children) {
      await figma.setCurrentPageAsync(page);
      for (const n of figma.currentPage.children) {
        if (n.type === "FRAME" && n.name.includes("Capture / ")) captureIds.push(n.id);
        else if (n.type === "TEXT" && !n.name.startsWith("FINAL · ") && /^(REFERENCE · )?(HOMEPAGE|CONCEPT B|WEBSITE AUDIT)/.test(n.name)) labelIds.push(n.id);
        else if (n.type === "TEXT" && n.name.includes("REFERENCE CAPTURES")) headingIds.push(n.id);
        else if (n.type === "CODE_INSTANCE" && page.id === screens.id) codeIds.push(n.id);
      }
    }

    // Move captures and their labels onto the final page.
    await figma.setCurrentPageAsync(screens);
    const finalPage = figma.currentPage;
    let x = 2000;
    for (const id of captureIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (!node) continue;
      if (node.locked) node.locked = false;
      finalPage.appendChild(node);
      const base = node.name.replace(/^(FINAL|REFERENCE) · /, "").replace("Capture / ", "").trim();
      const isAudit = /audit/i.test(base);
      node.name = "FINAL · " + base + (isAudit ? " (document)" : " (exact)");
      node.x = x;
      node.y = 120;
      node.locked = true;
      x += node.width + 200;
      log.renamed.push(node.name);
    }
    for (const id of labelIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (!node) continue;
      finalPage.appendChild(node);
      node.name = "FINAL · " + node.name.replace(/^(REFERENCE|FINAL) · /, "");
      node.x = 2000;
      node.y = 80;
      log.renamed.push(node.name);
    }
    for (const id of headingIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (!node) continue;
      finalPage.appendChild(node);
      node.name = "FINAL SCREENS · exact website renders (locked)";
      node.x = 2000;
      node.y = 40;
      log.renamed.push(node.name);
    }

    // The blank code layer belongs in the working area, not on the final page.
    if (codeIds.length) {
      await figma.setCurrentPageAsync(assets);
      const workPage = figma.currentPage;
      let y = workPage.children.reduce((max, n) => Math.max(max, n.y + n.height), 1200) + 100;
      for (const id of codeIds) {
        const node = await figma.getNodeByIdAsync(id);
        if (!node) continue;
        workPage.appendChild(node);
        node.name = "WORKING · " + node.name;
        node.x = 0;
        node.y = y;
        y += node.height + 100;
        log.moved.push(node.name);
      }
    }

    // Update the page names and the legend.
    await figma.setCurrentPageAsync(screens);
    finalPage.name = "01 · Final screens";
    assets.name = "03 · Assets & working specs";
    const legend = finalPage.children.find((n) => n.type === "TEXT" && n.name === "File map · legend");
    if (legend) {
      legend.characters = "FILE MAP\n\nFINAL - exact renders of the deployed website (this page).\nWORKING - editable reconstructions of the UI (page 03), useful for specs but partial.\nDESIGN SYSTEM - tokens, styles, components (page 02).\n\nLive site: https://leaosol07.github.io/skitii-website-concept/";
    }
  } catch (e) {
    log.errors.push(e.message);
  }
  return log;
}

async function verifyHandoff() {
  const pageByName = (prefix) => figma.root.children.find((p) => p.name.startsWith(prefix));
  const ds = pageByName("02");
  const screens = pageByName("01");
  const assets = pageByName("03");
  const report = { pages: figma.root.children.map((p) => p.name), screens: {}, designSystem: {}, assets: {} };
  if (screens) {
    await figma.setCurrentPageAsync(screens);
    const children = figma.currentPage.children;
    report.screens.final = children.filter((n) => n.name.startsWith("FINAL · ")).map((n) => n.name);
    report.screens.reference = children.filter((n) => n.name.startsWith("REFERENCE · ")).map((n) => ({ name: n.name, locked: n.locked }));
    report.screens.legend = children.some((n) => n.name === "File map · legend");
    report.screens.conceptBMobile = children.some((n) => n.name.includes("Concept B / Hero · Mobile"));
  }
  if (ds) {
    await figma.setCurrentPageAsync(ds);
    const children = figma.currentPage.children;
    const root = children.find((n) => n.name.startsWith("Skitii · Design system"));
    report.designSystem.topLevel = children.map((n) => n.name);
    report.designSystem.chipInsideRoot = !!(root && root.findAll((n) => n.name === "Chip / Status").length);
  }
  if (assets) {
    await figma.setCurrentPageAsync(assets);
    report.assets.referenceCount = figma.currentPage.children.filter((n) => n.name.startsWith("REFERENCE · ")).length;
  }
  return report;
}

figma.ui.onmessage = async (msg) => {
  try {
    if (msg.type === 'audit') {
      figma.ui.postMessage({ type: 'result', action: 'audit', payload: await pageAudit() });
    } else if (msg.type === 'annotate') {
      figma.ui.postMessage({ type: 'result', action: 'annotate', payload: await addAnnotations() });
    } else if (msg.type === 'organise') {
      figma.ui.postMessage({ type: 'result', action: 'organise', payload: await organiseForHandoff() });
    } else if (msg.type === 'submission') {
      figma.ui.postMessage({ type: 'result', action: 'submission', payload: await makeSubmissionPage() });
    } else if (msg.type === 'captures-final') {
      figma.ui.postMessage({ type: 'result', action: 'captures-final', payload: await useCapturesAsFinal() });
    } else if (msg.type === 'verify') {
      figma.ui.postMessage({ type: 'result', action: 'verify', payload: await verifyHandoff() });
    } else if (msg.type === 'link-color') {
      figma.ui.postMessage({ type: 'result', action: 'link-color', payload: await linkColorStyles() });
    } else if (msg.type === 'link-text') {
      figma.ui.postMessage({ type: 'result', action: 'link-text', payload: await linkTextStyles() });
    } else if (msg.type === 'close') {
      figma.closePlugin();
    }
  } catch (e) {
    figma.ui.postMessage({ type: 'result', action: msg.type, payload: { error: e.message } });
  }
};
