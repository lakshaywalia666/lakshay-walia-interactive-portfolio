(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const loader = document.querySelector("[data-site-loader]");
  const curtain = document.querySelector("[data-route-curtain]");
  let navigating = false;
  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    document.body.classList.add("is-intro-ready");
    if (!loader) return;
    loader.classList.add("is-exiting");loader.setAttribute("aria-hidden", "true");
    setTimeout(() => { loader.hidden = true; }, 650);
  }
  let first = true;
  try { first = !sessionStorage.getItem("lw-entry-v5");sessionStorage.setItem("lw-entry-v5", "1"); } catch {}
  if (reduced.matches || navigator.connection?.saveData || !first) {
    if (loader) loader.hidden = true;
    requestAnimationFrame(enter);
  } else {
    const started = performance.now();
    Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(resolve => setTimeout(resolve, 900))])
      .then(() => setTimeout(enter, Math.max(0, 420 - (performance.now() - started))));
    setTimeout(enter, 1400);
  }
  document.addEventListener("keydown", event => { if (event.key === "Escape") enter(); });
  const kinds = { work: "work", capabilities: "capabilities", about: "about", writing: "writing", contact: "contact" };
  Object.entries(kinds).forEach(([id, kind]) => {
    document.querySelectorAll(`#${id} [data-reveal]`).forEach(node => { node.dataset.entrance = kind; });
  });
  document.querySelectorAll(".project-card").forEach((card, index) => card.style.setProperty("--entrance-delay", `${(index % 2) * 90}ms`));
  document.addEventListener("click", event => {
    const link = event.target.closest?.("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    link.classList.add("is-pressed");setTimeout(() => link.classList.remove("is-pressed"), 350);
    if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
      const section = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (section && !reduced.matches) { section.classList.remove("section-flash");requestAnimationFrame(() => section.classList.add("section-flash")); }
      return;
    }
    if (link.target === "_blank" || !["http:", "https:"].includes(url.protocol) || reduced.matches || document.body.dataset.motion === "paused" || !curtain) return;
    if (url.origin !== location.origin && !link.hasAttribute("data-project-demo")) return;
    event.preventDefault();
    if (navigating) return;
    navigating = true;
    const title = link.closest(".project-card")?.querySelector("h3")?.textContent || link.textContent.trim().replace(/[↗→]/g, "").trim();
    curtain.querySelector("span").textContent = `Opening ${title || "page"}…`;
    curtain.classList.add("is-opening");curtain.setAttribute("aria-hidden", "false");
    setTimeout(() => location.assign(url.href), 180);
    setTimeout(() => { curtain.classList.remove("is-opening");curtain.setAttribute("aria-hidden", "true");navigating = false; }, 1800);
  });
  window.addEventListener("pageshow", () => {
    navigating = false;
    if (curtain) { curtain.classList.remove("is-opening");curtain.setAttribute("aria-hidden", "true"); }
  });
})();
