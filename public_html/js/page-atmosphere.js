const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const background = document.body.style;
let frame = 0;
let x = 0;
let y = 0;

function moveClouds() {
  frame = 0;
  background.setProperty("--cloud-x", `${x}px`);
  background.setProperty("--cloud-y", `${y}px`);
}

window.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || motionPreference.matches) return;
  x = (0.5 - event.clientX / innerWidth) * 40;
  y = (0.5 - event.clientY / innerHeight) * 26;
  if (!frame) frame = requestAnimationFrame(moveClouds);
}, { passive: true });

function resetClouds() {
  if (frame) cancelAnimationFrame(frame);
  x = y = 0;
  moveClouds();
}

document.documentElement.addEventListener("pointerleave", resetClouds);
motionPreference.addEventListener("change", resetClouds);
