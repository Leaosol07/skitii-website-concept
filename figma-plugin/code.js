// Skitii Consistency Audit
// Runs in the local Figma Plugin API (no MCP quota).
// Buttons: audit the current page, add Dev Mode annotations, link colour styles,
// optionally link text styles (can shift layout, so it is opt-in).

figma.showUI(__html__, { width: 440, height: 600, themeColors: true });

const PREFIX = 'Skitii /';

const hexOf = (c) =>
  '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

function annotationFor(name) {
  if (name.startsWith('Home / Hero · Desktop')) return 'Hero only · designed at 1440 · illustrative console, not clinical data.';
  if (name.startsWith('Home / Hero · Mobile')) return 'Hero only · 390 px mobile layout.';
  if (name.startsWith('How it works · Desktop')) return 'Sense → Adapt → Record tabs; Sense panel shown.';
  if (name.startsWith('How it works · Mobile')) return '390 px; tabs collapse into a horizontal stepper.';
  if (name.startsWith('Concept B / Hero · Desktop')) return 'Alternative hero composition, same identity and components.';
  if (name.startsWith('Concept B / Hero · Mobile')) return '390 px alternative hero.';
  if (name.startsWith('Homepage · Sections 01–05 · Desktop')) return 'In the room → founders → clinical → partners → FAQ → contact → footer. Native layers.';
  if (name.startsWith('Homepage · Sections 01–05 · Mobile')) return '390 px stack of the same sections.';
  if (name.startsWith('Capture / Homepage · Desktop')) return 'Exact render of the deployed site at 1440 (1425 content width).';
  if (name.startsWith('Capture / Homepage · Mobile')) return 'Exact render of the deployed site at 390 px.';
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

figma.ui.onmessage = async (msg) => {
  try {
    if (msg.type === 'audit') {
      figma.ui.postMessage({ type: 'result', action: 'audit', payload: await pageAudit() });
    } else if (msg.type === 'annotate') {
      figma.ui.postMessage({ type: 'result', action: 'annotate', payload: await addAnnotations() });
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
