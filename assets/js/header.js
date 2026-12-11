/**
 * Fixed header behaviour and the mobile navigation disclosure.
 * Everything is progressive: without JS the header simply stays transparent.
 */
export function initHeader() {
  const header = document.querySelector("[data-header]");
  if (!header) return;

  const menuButton = header.querySelector("[data-menu-button]");
  const menu = header.querySelector("[data-menu]");
  let isOpen = false;

  const setOpen = (next) => {
    if (!menuButton || !menu) return;
    isOpen = next;
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    header.dataset.menuOpen = String(isOpen);
    document.body.classList.toggle("menu-open", isOpen);
    menu.hidden = !isOpen;
  };

  menuButton?.addEventListener("click", () => setOpen(!isOpen));

  menu?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen) {
      setOpen(false);
      menuButton?.focus();
    }
  });

  const desktop = window.matchMedia("(min-width: 901px)");
  desktop.addEventListener("change", (event) => {
    if (event.matches && isOpen) setOpen(false);
  });

  const onScroll = () => {
    header.dataset.scrolled = String(window.scrollY > 12);
    const progress = header.querySelector("[data-progress]");
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      progress.style.setProperty("--progress", ratio.toFixed(4));
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
}
