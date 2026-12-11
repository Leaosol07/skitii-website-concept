/**
 * Generates the two Lottie animations used on the site.
 * Run: node tools/make-lottie.mjs
 *
 * They are intentionally built from simple shape layers (no expressions),
 * so the lightweight lottie_light player can render them.
 */
import fs from "node:fs";

const FPS = 30;
const DURATION = 120; // 4 seconds

const hexToRgba = (hex, alpha = 1) => {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
    alpha,
  ];
};

const linear = { x: [0.25], y: [0.1] };
const easeInOut = { x: [0.42], y: [1] };

const anim = (frames, ix = 1) => ({ a: 1, k: frames, ix });
const still = (value, ix = 1) => ({ a: 0, k: value, ix });

const key = (t, start, end, easing = easeInOut) => ({
  t,
  s: Array.isArray(start) ? start : [start],
  e: Array.isArray(end) ? end : [end],
  i: { x: easing.x, y: easing.y },
  o: { x: easing.x, y: easing.y },
});

const transform = () => ({
  ty: "tr",
  p: still([0, 0], 2),
  a: still([0, 0], 1),
  s: still([100, 100], 3),
  r: still(0, 6),
  o: still(100, 7),
  sk: still(0, 4),
  sa: still(0, 5),
  nm: "Transform",
});

const ellipse = (size) => ({
  ty: "el",
  d: 1,
  s: still([size, size], 2),
  p: still([0, 0], 3),
  nm: "Ellipse",
  hd: false,
});

const stroke = (hex, width, opacity = 100, dash = null) => {
  const item = {
    ty: "st",
    c: still(hexToRgba(hex), 3),
    o: still(opacity, 4),
    w: still(width, 5),
    lc: 2,
    lj: 2,
    ml: 4,
    bm: 0,
    hd: false,
    nm: "Stroke",
  };
  if (dash) {
    item.d = [
      { n: "d", nm: "dash", v: still(dash[0]) },
      { n: "g", nm: "gap", v: still(dash[1]) },
    ];
  }
  return item;
};

const fill = (hex, opacity = 100) => ({
  ty: "fl",
  c: still(hexToRgba(hex), 4),
  o: still(opacity, 5),
  r: 1,
  bm: 0,
  hd: false,
  nm: "Fill",
});

const trim = (start, end) => ({
  ty: "tm",
  s: start,
  e: end,
  o: still(0, 3),
  m: 1,
  ix: 2,
  nm: "Trim",
  hd: false,
});

const group = (items, name) => ({
  ty: "gr",
  it: [...items, transform()],
  nm: name,
  np: items.length + 1,
  cix: 2,
  bm: 0,
  ix: 1,
  hd: false,
});

const shapeLayer = ({ ind, name, shapes, position = [0, 0], opacity = 100, inPoint = 0, outPoint = DURATION }) => ({
  ddd: 0,
  ind,
  ty: 4,
  nm: name,
  sr: 1,
  ks: {
    o: typeof opacity === "object" ? opacity : still(opacity, 11),
    r: still(0, 10),
    p: still([position[0], position[1], 0], 2),
    a: still([0, 0, 0], 1),
    s: still([100, 100, 100], 6),
  },
  ao: 0,
  shapes,
  ip: inPoint,
  op: outPoint,
  st: 0,
  bm: 0,
});

const solidLayer = ({ ind, name, color, width, height, position = [0, 0], opacity = 100 }) => ({
  ddd: 0,
  ind,
  ty: 1,
  nm: name,
  sr: 1,
  ks: {
    o: still(opacity, 11),
    r: still(0, 10),
    p: still([position[0], position[1], 0], 2),
    a: still([0, 0, 0], 1),
    s: still([100, 100, 100], 6),
  },
  ao: 0,
  sw: width,
  sh: height,
  sc: color,
  ip: 0,
  op: DURATION,
  st: 0,
  bm: 0,
});

const composition = (name, width, height, layers) => ({
  v: "5.12.2",
  fr: FPS,
  ip: 0,
  op: DURATION,
  w: width,
  h: height,
  nm: name,
  ddd: 0,
  assets: [],
  layers,
  markers: [],
});

/* --------------------------------------------------------------------------
   1. Adaptive loop: an orbiting ring with three pulsing nodes and a core.
   -------------------------------------------------------------------------- */
function adaptiveLoop() {
  const size = 600;
  const cx = size / 2;
  const cy = size / 2;
  const layers = [];

  // Slowly rotating dashed outer ring
  layers.push(
    shapeLayer({
      ind: 1,
      name: "Orbit",
      position: [cx, cy],
      shapes: [
        group(
          [ellipse(392), stroke("#17A9A0", 1.4, 42, [2, 14]), trim(still(0), still(100))],
          "Orbit ring",
        ),
      ],
    }),
  );

  // Static inner ring
  layers.push(
    shapeLayer({
      ind: 2,
      name: "Inner ring",
      position: [cx, cy],
      shapes: [group([ellipse(248), stroke("#9FE0DA", 1, 26)], "Inner ring")],
    }),
  );

  // Three pulsing nodes, 120 degrees apart
  const radius = 196;
  [0, 1, 2].forEach((index) => {
    const angle = (-90 + index * 120) * (Math.PI / 180);
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const offset = index * 20;
    const opacity = anim([
      key(offset, 22, 100, easeInOut),
      key(40 + offset, 100, 22, easeInOut),
      { t: 80 + offset, s: [22] },
    ]);
    layers.push(
      shapeLayer({
        ind: 3 + index,
        name: `Node ${index + 1}`,
        position: [x, y],
        opacity,
        shapes: [
          group([ellipse(34), fill("#E8F7F5", 10)], "Halo"),
          group([ellipse(10), fill("#2FC0B6", 100)], "Dot"),
        ],
      }),
    );
  });

  // Core pulse
  layers.push(
    shapeLayer({
      ind: 6,
      name: "Core pulse",
      position: [cx, cy],
      opacity: anim([key(0, 45, 0), key(60, 45, 0), { t: 120, s: [0] }]),
      shapes: [
        group([ellipse(52), stroke("#2FC0B6", 1.2)], "Pulse ring 1"),
      ],
    }),
  );

  layers.push(
    shapeLayer({
      ind: 7,
      name: "Core",
      position: [cx, cy],
      shapes: [
        group([ellipse(14), fill("#2FC0B6", 100)], "Core dot"),
        group([ellipse(28), stroke("#9FE0DA", 1, 55)], "Core ring"),
      ],
    }),
  );

  // Rotate the orbit group via the layer's transform rotation.
  layers[0].ks.r = anim([
    { t: 0, s: [0], e: [360], i: { x: [0], y: [1] }, o: { x: [1], y: [0] } },
    { t: 120, s: [360] },
  ]);

  return composition("Skitii adaptive loop", size, size, layers.reverse().map((l, i) => ({ ...l, ind: i + 1 })));
}

/* --------------------------------------------------------------------------
   2. Signal ribbon: a periodic HRV-like wave scrolling seamlessly.
   -------------------------------------------------------------------------- */
function signalRibbon() {
  const width = 800;
  const height = 260;
  const tile = 800;
  const points = [];
  const total = tile * 2;
  for (let x = 0; x <= total; x += 10) {
    const y =
      height / 2 +
      16 * Math.sin((2 * Math.PI * x) / 400) +
      7 * Math.sin((2 * Math.PI * x) / 100) +
      3 * Math.sin((2 * Math.PI * x) / 50);
    points.push([x, y]);
  }

  const smooth = (pts) => {
    const v = [];
    const i = [];
    const o = [];
    for (let index = 0; index < pts.length; index += 1) {
      const p0 = pts[index - 1] || pts[index];
      const p1 = pts[index];
      const p2 = pts[index + 1] || p1;
      v.push([p1[0], p1[1]]);
      o.push([(p2[0] - p0[0]) / 6, (p2[1] - p0[1]) / 6]);
      i.push([-(p2[0] - p0[0]) / 6, -(p2[1] - p0[1]) / 6]);
    }
    return { i, o, v, c: false };
  };

  const path = {
    ty: "sh",
    ks: still(smooth(points), 1),
    nm: "Wave",
    hd: false,
  };

  const waveGroup = (color, strokeWidth, opacity) =>
    group([path, stroke(color, strokeWidth, opacity)], "Wave");

  const layers = [
    shapeLayer({
      ind: 1,
      name: "Wave glow",
      position: [0, 0],
      opacity: 45,
      shapes: [waveGroup("#17A9A0", 7, 18)],
    }),
    shapeLayer({
      ind: 2,
      name: "Wave",
      position: [0, 0],
      shapes: [waveGroup("#2FC0B6", 1.8, 65)],
    }),
  ];

  // Seamless scroll: move left by exactly one tile over the loop.
  layers.forEach((layer) => {
    layer.ks.p = anim([
      { t: 0, s: [0, 0, 0], e: [-tile, 0, 0], i: { x: [0], y: [0] }, o: { x: [1], y: [1] } },
      { t: 120, s: [-tile, 0, 0] },
    ], 2);
  });

  return composition("Skitii signal ribbon", width, height, layers);
}

fs.mkdirSync("assets/lottie", { recursive: true });
fs.writeFileSync("assets/lottie/adaptive-loop.json", JSON.stringify(adaptiveLoop()));
fs.writeFileSync("assets/lottie/signal-ribbon.json", JSON.stringify(signalRibbon()));
console.log("Wrote assets/lottie/adaptive-loop.json");
console.log("Wrote assets/lottie/signal-ribbon.json");
