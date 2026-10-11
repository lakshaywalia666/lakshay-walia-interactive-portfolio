(() => {
  "use strict";

  const visual = document.querySelector("[data-system-visual]");
  if (!visual) return;
  const captions = {
    cloud: "Resilient foundations. Infrastructure as code.",
    devops: "Repeatable releases. Observable by design.",
    ai: "Intelligent workflows. Evidence before automation."
  };
  const controls = [...visual.querySelectorAll("[data-system-select]")];
  const caption = visual.querySelector("[data-system-caption]");
  controls.forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.systemSelect;
      if (!Object.hasOwn(captions, mode)) return;
      visual.dataset.systemMode = mode;
      controls.forEach((control) => control.setAttribute("aria-pressed", String(control === button)));
      if (caption) caption.textContent = captions[mode];
    });
  });

  // Pointer depth is progressive enhancement; touch and reduced motion stay still.
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  let frame = 0;
  let offsetX = 0;
  let offsetY = 0;
  const paint = () => {
    frame = 0;
    visual.style.setProperty("--pointer-x", `${offsetX}px`);
    visual.style.setProperty("--pointer-y", `${offsetY}px`);
  };
  visual.addEventListener("pointermove", (event) => {
    if (motion.matches || !finePointer.matches) return;
    const bounds = visual.getBoundingClientRect();
    offsetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 14;
    offsetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 10;
    if (!frame) frame = requestAnimationFrame(paint);
  });
  const reset = () => {
    offsetX = offsetY = 0;
    if (!frame) frame = requestAnimationFrame(paint);
  };
  visual.addEventListener("pointerleave", reset);
  motion.addEventListener("change", reset);
})();
