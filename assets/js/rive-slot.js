/**
 * Rive slot.
 *
 * Rive animations are binary .riv files authored in the Rive editor, so this
 * integration is asset-driven: the runtime is fetched only when an element
 * actually points at a .riv file. Without one, the CSS fallback stays visible.
 *
 * To enable:
 *   1. Export a .riv from Rive and place it in assets/rive/.
 *   2. Add the Rive canvas runtime to assets/vendor/rive.js (+ rive.wasm).
 *   3. Give a canvas: data-rive-src="assets/rive/your-file.riv"
 *      and optionally data-rive-state-machine="State Machine 1".
 */
const RUNTIME_SRC = "assets/vendor/rive.js";
let runtimePromise = null;

function loadRuntime() {
  if (window.rive) return Promise.resolve(window.rive);
  if (!runtimePromise) {
    runtimePromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = RUNTIME_SRC;
      script.async = true;
      script.onload = () => resolve(window.rive);
      script.onerror = () => reject(new Error("Rive runtime failed to load"));
      document.head.append(script);
    });
  }
  return runtimePromise;
}

export function initRive() {
  const slots = [...document.querySelectorAll("[data-rive-src]")].filter(
    (node) => node.dataset.riveSrc,
  );
  if (!slots.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const start = async (node) => {
    try {
      const rive = await loadRuntime();
      if (!rive) return;
      const instance = new rive.Rive({
        src: node.dataset.riveSrc,
        canvas: node,
        autoplay: !reduceMotion,
        stateMachines: node.dataset.riveStateMachine || undefined,
        layout: new rive.Layout({
          fit: rive.Fit.Contain,
          alignment: rive.Alignment.Center,
        }),
        onLoad: () => {
          if (reduceMotion) instance.pause();
        },
      });
      node._skitiiRive = instance;
      node.classList.add("is-rive-ready");
    } catch {
      /* Keep the fallback. */
    }
  };

  if (!("IntersectionObserver" in window)) {
    slots.forEach(start);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        start(entry.target);
      });
    },
    { rootMargin: "200px" },
  );
  slots.forEach((slot) => observer.observe(slot));
}
