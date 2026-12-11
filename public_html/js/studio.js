const menu = document.querySelector("[data-studio-menu]");
if (menu) {
  const trigger = menu.querySelector("summary");
  document.addEventListener("click", event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      trigger.focus();
    }
  });
  menu.querySelector("nav").addEventListener("click", event => {
    if (event.target.closest("a")) menu.open = false;
  });
}

const preview = document.querySelector("[data-studio-preview]");
if (preview) {
  const panels = [...preview.querySelectorAll("[data-preview-panel]")];
  const index = preview.querySelector("[data-preview-index]");
  const controls = preview.querySelector("[data-preview-controls]");
  let current = 0;
  controls.hidden = false;
  controls.addEventListener("click", event => {
    const arrow = event.target.closest("[data-preview-direction]");
    if (!arrow) return;
    current = (current + Number(arrow.dataset.previewDirection) + panels.length) % panels.length;
    panels.forEach((panel, position) => { panel.hidden = position !== current; });
    index.textContent = `${current + 1} / ${panels.length}`;
  });
}

if ("serviceWorker" in navigator && location.protocol === "https:" && !document.querySelector("[data-contact-form]")) {
  navigator.serviceWorker.register("/sw.js?v=20261011-16", { updateViaCache: "none" }).catch(() => {});
}
