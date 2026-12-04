(() => {
  const sheets = [...document.querySelectorAll("link[data-theme]")];
  const storageKey = "chord.exec.theme";
  let current = "original";

  function apply(value) {
    current = sheets.some(sheet => sheet.dataset.theme === value) ? value : "original";
    for (const sheet of sheets) {
      sheet.media = sheet.dataset.theme === current ? "all" : "not all";
    }
    const picker = document.getElementById("theme-picker");
    if (picker) {
      picker.dataset.selected = current;
      for (const option of picker.querySelectorAll("input")) {
        option.checked = option.value === current;
      }
    }
  }

  function restore() {
    try { apply(localStorage.getItem(storageKey)); }
    catch { apply(current); }
  }

  restore();
  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("theme-picker");
    apply(current);
    picker.addEventListener("change", event => {
      apply(event.target.value);
      try { localStorage.setItem(storageKey, current); }
      catch { /* The selection still applies for this page. */ }
    });
  });
  window.addEventListener("pageshow", restore);
  window.addEventListener("storage", event => {
    if (event.key === storageKey || event.key === null) restore();
  });
})();
