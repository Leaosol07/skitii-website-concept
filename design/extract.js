/**
 * Skitii UI extractor.
 *
 * Runs inside the rendered page and flattens the DOM into paint operations
 * that the Figma import plugin can recreate as native layers:
 *   { t: 'rect' | 'text' | 'img', x, y, w, h, ... }
 *
 * It is intentionally approximate: gradients become their average colour,
 * pseudo-elements are skipped, and SVG icons are rasterised.
 */
(() => {
  const SKIP = new Set(["SCRIPT", "STYLE", "LINK", "META", "NOSCRIPT", "TEMPLATE", "HEAD"]);
  const round = (v) => Math.round(v * 100) / 100;

  const parseColor = (str) => {
    if (!str) return null;
    const m = str.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const parts = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    const [r, g, b] = parts;
    const a = parts.length > 3 ? parts[3] : 1;
    if (a === 0) return null;
    return { r: r / 255, g: g / 255, b: b / 255, a };
  };

  const averageGradient = (bgImage) => {
    const colors = [...bgImage.matchAll(/rgba?\([^)]+\)/g)].map((m) => parseColor(m[0])).filter(Boolean);
    if (!colors.length) return null;
    const n = colors.length;
    return {
      r: colors.reduce((s, c) => s + c.r, 0) / n,
      g: colors.reduce((s, c) => s + c.g, 0) / n,
      b: colors.reduce((s, c) => s + c.b, 0) / n,
      a: 1,
    };
  };

  const parseShadow = (str) => {
    if (!str || str === "none") return null;
    const first = str.split(/,(?![^(]*\))/)[0];
    const color = parseColor(first) || { r: 0, g: 0, b: 0, a: 0.15 };
    const nums = (first.match(/-?\d+(\.\d+)?px/g) || []).map(parseFloat);
    if (nums.length < 3) return null;
    return { x: nums[0], y: nums[1], blur: nums[2], spread: nums[3] || 0, color };
  };

  const loadImage = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const rasteriseSvg = async (svgEl, color) => {
    const rect = svgEl.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const scale = 2;
    const w = Math.max(1, Math.round(rect.width * scale));
    const h = Math.max(1, Math.round(rect.height * scale));
    let svgMarkup;
    const use = svgEl.querySelector("use");
    const href = use && (use.getAttribute("href") || use.getAttribute("xlink:href"));
    const symbol = href ? document.querySelector(href) : null;
    if (symbol) {
      svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${symbol.getAttribute("viewBox") || "0 0 24 24"}" fill="none" style="color:${color}">${symbol.innerHTML}</svg>`;
    } else {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", w);
      clone.setAttribute("height", h);
      clone.style.color = color;
      svgMarkup = new XMLSerializer().serializeToString(clone);
    }
    try {
      const img = await loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgMarkup));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      return canvas.toDataURL("image/webp", 0.9);
    } catch {
      return null;
    }
  };

  const rasteriseImg = async (img) => {
    const src = img.currentSrc || img.src;
    if (!src) return null;
    if (src.startsWith("data:")) return src;
    try {
      const el = await loadImage(src);
      const max = 1600;
      const ratio = Math.min(1, max / Math.max(el.naturalWidth, el.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(el.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(el.naturalHeight * ratio));
      canvas.getContext("2d").drawImage(el, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.85);
    } catch {
      return null;
    }
  };

  const isInline = (el) => {
    const d = getComputedStyle(el).display;
    return d.startsWith("inline") || d === "contents";
  };

  window.__extractSpec = async () => {
    // Make every revealed section visible and load all lazy images first,
    // otherwise mid-page content is captured at opacity 0.
    document.documentElement.classList.add("reveal-fallback");
    for (const el of document.querySelectorAll(".reveal")) {
      el.style.transition = "none";
      el.style.opacity = "1";
      el.style.transform = "none";
    }
    for (const img of document.images) img.loading = "eager";
    await new Promise((r) => setTimeout(r, 400));
    await Promise.all(
      [...document.images].map(
        (img) => img.complete ? null : new Promise((res) => { img.onload = img.onerror = res; }),
      ),
    );

    const ops = [];
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const walk = async (el) => {
      if (SKIP.has(el.tagName)) return;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const opacity = parseFloat(cs.opacity);
      if (opacity === 0) return;
      const rect = el.getBoundingClientRect();
      const x = round(rect.left + scrollX);
      const y = round(rect.top + scrollY);
      const w = round(rect.width);
      const h = round(rect.height);
      if (w < 0.5 || h < 0.5) return;

      const bg = parseColor(cs.backgroundColor) || (cs.backgroundImage !== "none" && !cs.backgroundImage.includes("url(") ? averageGradient(cs.backgroundImage) : null);
      const borderW = parseFloat(cs.borderTopWidth) || 0;
      const border = borderW > 0 && cs.borderTopStyle !== "none" ? parseColor(cs.borderTopColor) : null;
      const shadow = parseShadow(cs.boxShadow);
      const radius = parseFloat(cs.borderTopLeftRadius) || 0;

      if (bg || border || shadow) {
        const fill = bg ? { ...bg, a: bg.a * opacity } : null;
        ops.push({
          t: "rect", x, y, w, h,
          fill,
          stroke: border ? { ...border, a: border.a * opacity } : null,
          sw: borderW,
          radius,
          shadow: shadow ? { ...shadow, color: { ...shadow.color, a: shadow.color.a * opacity } } : null,
        });
      }

      if (el.tagName === "IMG") {
        const src = await rasteriseImg(el);
        if (src) ops.push({ t: "img", x, y, w, h, src });
        return;
      }

      if (el.tagName.toLowerCase() === "svg") {
        const src = await rasteriseSvg(el, cs.color);
        if (src) ops.push({ t: "img", x, y, w, h, src });
        return;
      }

      const blockChild = [...el.children].some((c) => !isInline(c));
      if (!blockChild && el.innerText && el.innerText.trim()) {
        const padL = parseFloat(cs.paddingLeft) + borderW;
        const padR = parseFloat(cs.paddingRight) + borderW;
        const padT = parseFloat(cs.paddingTop) + borderW;
        const padB = parseFloat(cs.paddingBottom) + borderW;
        let text = el.innerText.replace(/\u00a0/g, " ");
        if (cs.textTransform === "uppercase") text = text.toUpperCase();
        if (cs.textTransform === "lowercase") text = text.toLowerCase();
        const color = parseColor(cs.color) || { r: 0, g: 0, b: 0, a: 1 };
        const lh = cs.lineHeight === "normal" ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight);
        ops.push({
          t: "text", x: round(x + padL), y: round(y + padT),
          w: Math.max(1, round(w - padL - padR)), h: Math.max(1, round(h - padT - padB)),
          s: text,
          family: cs.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
          weight: cs.fontWeight,
          italic: cs.fontStyle === "italic",
          size: parseFloat(cs.fontSize),
          lh,
          ls: parseFloat(cs.letterSpacing) || 0,
          align: cs.textAlign,
          valign: cs.display.includes("flex") && cs.alignItems === "center" ? "center" : "top",
          color: { ...color, a: color.a * opacity },
          decoration: cs.textDecorationLine.includes("underline") ? "underline" : "none",
        });
      }

      for (const child of el.children) {
        if (SKIP.has(child.tagName)) continue;
        if (!blockChild && isInline(child) && child.tagName.toLowerCase() !== "svg" && child.tagName !== "IMG") continue;
        await walk(child);
      }

      // Overlay differing inline emphasis (e.g. the teal word in the hero).
      if (!blockChild) {
        const base = parseColor(cs.color);
        for (const child of el.children) {
          if (!isInline(child) || child.tagName.toLowerCase() === "svg" || child.tagName === "IMG") continue;
          const ccs = getComputedStyle(child);
          const cc = parseColor(ccs.color);
          if (!cc || !child.innerText.trim() || child.innerText.length > 80) continue;
          if (base && Math.abs(cc.r - base.r) + Math.abs(cc.g - base.g) + Math.abs(cc.b - base.b) < 0.08) continue;
          const cr = child.getBoundingClientRect();
          if (cr.width < 1 || cr.height < 1) continue;
          ops.push({
            t: "text", x: round(cr.left + scrollX), y: round(cr.top + scrollY),
            w: round(cr.width), h: round(cr.height),
            s: child.innerText.replace(/\u00a0/g, " ").trim(),
            family: ccs.fontFamily.split(",")[0].replace(/["']/g, "").trim(),
            weight: ccs.fontWeight,
            italic: ccs.fontStyle === "italic",
            size: parseFloat(ccs.fontSize),
            lh: ccs.lineHeight === "normal" ? parseFloat(ccs.fontSize) * 1.2 : parseFloat(ccs.lineHeight),
            ls: parseFloat(ccs.letterSpacing) || 0,
            align: ccs.textAlign,
            valign: "top",
            color: { ...cc, a: cc.a * opacity },
            decoration: ccs.textDecorationLine.includes("underline") ? "underline" : "none",
          });
        }
      }
    };

    await walk(document.body);
    return { width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight, ops };
  };
})();
