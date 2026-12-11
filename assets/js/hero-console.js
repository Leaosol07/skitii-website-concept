/**
 * Illustrative session console.
 * Cycles Sense -> Adapt -> Record, cross-fading pre-computed HRV traces.
 * Purely decorative; all numbers are illustrative and labelled as such.
 */
const STATES = {
  sense: {
    rmssd: 38,
    bpm: 60,
    delta: 4,
    values: [30, 42, 35, 50, 38, 55, 44, 60, 48, 62, 52, 66, 55, 68, 58, 72, 62, 74, 66, 76],
  },
  adapt: {
    rmssd: 42,
    bpm: 58,
    delta: 6,
    values: [55, 58, 54, 60, 58, 63, 60, 66, 63, 68, 66, 70, 68, 72, 70, 74, 72, 76, 74, 78],
  },
  record: {
    rmssd: 46,
    bpm: 56,
    delta: 8,
    values: [78, 79, 78, 80, 79, 80, 80, 81, 80, 81, 81, 82, 81, 82, 82, 83, 82, 83, 83, 84],
  },
};

const ORDER = ["sense", "adapt", "record"];
const WIDTH = 480;
const HEIGHT = 150;

function smoothPath(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function toPoints(values) {
  const step = WIDTH / (values.length - 1);
  return values.map((value, index) => [
    index * step,
    HEIGHT - 18 - (value / 100) * (HEIGHT - 40),
  ]);
}

export function initHeroConsole() {
  const consoleEl = document.querySelector("[data-console]");
  if (!consoleEl) return;

  Object.entries(STATES).forEach(([name, state]) => {
    const group = consoleEl.querySelector(`.console__state[data-state="${name}"]`);
    if (!group) return;
    const points = toPoints(state.values);
    const line = smoothPath(points);
    group.querySelector(".chart-line")?.setAttribute("d", line);
    group.querySelector(".chart-area")?.setAttribute("d", `${line} L ${WIDTH} ${HEIGHT} L 0 ${HEIGHT} Z`);
  });

  const rmssdEl = consoleEl.querySelector("[data-rmssd]");
  const bpmEl = consoleEl.querySelector("[data-bpm]");
  const deltaEl = consoleEl.querySelector(".chip--teal");
  const minis = [...consoleEl.querySelectorAll("[data-mini]")];
  let index = 0;
  let timer = null;

  const setStep = (name) => {
    const state = STATES[name];
    consoleEl.dataset.step = name;
    if (rmssdEl) rmssdEl.textContent = String(state.rmssd);
    if (bpmEl) bpmEl.textContent = String(state.bpm);
    if (deltaEl) deltaEl.textContent = `▲ ${state.delta} ms`;
    minis.forEach((mini) => mini.classList.toggle("is-active", mini.dataset.mini === name));
  };

  const stop = () => {
    if (timer) window.clearInterval(timer);
    timer = null;
  };

  const start = () => {
    stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = window.setInterval(() => {
      index = (index + 1) % ORDER.length;
      setStep(ORDER[index]);
    }, 4200);
  };

  setStep("sense");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? start() : stop()));
      },
      { threshold: 0.2 },
    );
    observer.observe(consoleEl);
  } else {
    start();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
}
