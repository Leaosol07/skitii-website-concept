/**
 * Lazy Lottie loader.
 *
 * - The player (~168 KB) and the animation JSON are fetched only when a
 *   [data-lottie] element approaches the viewport.
 * - Motion is disabled under prefers-reduced-motion: the first frame renders.
 * - If anything fails, the static SVG fallback already in the element remains.
 */
const PLAYER_SRC = "assets/vendor/lottie_light.min.js";
let playerPromise = null;

function loadPlayer() {
  if (window.lottie) return Promise.resolve(window.lottie);
  if (!playerPromise) {
    playerPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = PLAYER_SRC;
      script.async = true;
      script.onload = () => resolve(window.lottie);
      script.onerror = () => reject(new Error("Lottie player failed to load"));
      document.head.append(script);
    });
  }
  return playerPromise;
}

export function initLottie() {
  const nodes = [...document.querySelectorAll("[data-lottie]")];
  if (!nodes.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const start = async (node) => {
    const src = node.dataset.lottie;
    if (!src) return;
    try {
      const [lottie, response] = await Promise.all([loadPlayer(), fetch(src)]);
      if (!lottie || !response.ok) return;
      const animationData = await response.json();
      node.innerHTML = "";
      const animation = lottie.loadAnimation({
        container: node,
        renderer: "svg",
        loop: true,
        autoplay: !reduceMotion,
        animationData,
      });
      if (reduceMotion) {
        animation.addEventListener("DOMLoaded", () => animation.goToAndStop(0, true));
      }
      node._skitiiLottie = animation;
    } catch {
      /* Keep the static fallback. */
    }
  };

  if (!("IntersectionObserver" in window)) {
    nodes.forEach(start);
    return;
  }

  const loader = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        loader.unobserve(entry.target);
        start(entry.target);
      });
    },
    { rootMargin: "200px" },
  );

  const player = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const animation = entry.target._skitiiLottie;
        if (!animation || reduceMotion) return;
        if (entry.isIntersecting) animation.play();
        else animation.pause();
      });
    },
    { threshold: 0.01 },
  );

  nodes.forEach((node) => {
    loader.observe(node);
    player.observe(node);
  });
}
