/**
 * Reveal-on-scroll. Only registered when motion is welcome, and the CSS is
 * gated behind the `.js` class so content is never hidden without JS.
 */
export function initReveal() {
  const items = [...document.querySelectorAll(".reveal")];
  if (!items.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );

  items.forEach((item) => observer.observe(item));
}
