(() => {
  const header = document.querySelector("header");
  const button = header.querySelector(".menu-toggle");
  const panel = header.querySelector(".header-menu");
  const compact = matchMedia("(max-width: 1060px)");
  const phone = matchMedia("(max-width: 640px)");
  let anchor = window.scrollY;

  function setOpen(open) {
    button.setAttribute("aria-expanded", String(open));
    header.classList.remove("header-away");
    anchor = window.scrollY;
  }

  function isOpen() {
    return button.getAttribute("aria-expanded") === "true";
  }

  button.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("pointerdown", event => {
    if (isOpen() && !panel.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  document.addEventListener("focusin", event => {
    if (isOpen() && !panel.contains(event.target) && event.target !== button) setOpen(false);
    if (header.contains(event.target)) header.classList.remove("header-away");
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });
  window.addEventListener("scroll", () => {
    if (!phone.matches || isOpen()) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.max(0, Math.min(window.scrollY, max));
    if (y <= header.offsetHeight) {
      header.classList.remove("header-away");
      anchor = y;
    } else if (Math.abs(y - anchor) >= 10) {
      header.classList.toggle("header-away", y > anchor);
      anchor = y;
    }
  }, { passive: true });
  for (const media of [compact, phone]) media.addEventListener("change", () => setOpen(false));
  window.addEventListener("pageshow", () => setOpen(false));
  header.classList.add("compact-ready");
})();
