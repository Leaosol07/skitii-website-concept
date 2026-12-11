/**
 * Accessible tabs for the "Sense / Adapt / Record" explanation.
 * Follows the WAI-ARIA tabs pattern with manual selection and arrow-key support.
 */
export function initTabs() {
  const root = document.querySelector("[data-tabs]");
  if (!root) return;

  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const indicator = root.querySelector("[data-tab-indicator]");
  const panels = tabs
    .map((tab) => document.getElementById(tab.getAttribute("aria-controls")))
    .filter(Boolean);

  if (!tabs.length) return;

  const select = (tab, { focus = false } = {}) => {
    const index = tabs.indexOf(tab);
    tabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel) => {
      const selected = panel.id === tab.getAttribute("aria-controls");
      panel.hidden = !selected;
      panel.classList.toggle("is-active", selected);
    });
    if (indicator) indicator.style.transform = `translateX(${index * 100}%)`;
    if (focus) tab.focus();
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      const index = tabs.indexOf(tab);
      let target = null;
      if (event.key === "ArrowRight") target = tabs[(index + 1) % tabs.length];
      else if (event.key === "ArrowLeft") target = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (event.key === "Home") target = tabs[0];
      else if (event.key === "End") target = tabs[tabs.length - 1];
      if (target) {
        event.preventDefault();
        select(target, { focus: true });
      }
    });
  });
}
