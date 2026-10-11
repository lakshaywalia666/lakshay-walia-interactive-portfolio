import * as THREE from "/demos/aimforge-3d-trainer/vendor/three/three.module.js";

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const coarse = matchMedia("(pointer: coarse)");
const views = [];
let paused = motion.matches;
let frame = 0;
let last = 0;
let sceneTime = 0;
let tickAt = 0;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const lerp = (a, b, t) => a + (b - a) * t;
const pauseButton = document.querySelector("[data-motion-toggle]");

const vertex = `
attribute vec3 shapeFlow;
attribute vec3 shapeMind;
attribute float seed;
uniform float clockTime;
uniform float shapeMode;
uniform float scrollPhase;
uniform float pixelRatio;
varying float brightness;
void main() {
  vec3 point = mix(position, shapeFlow, clamp(shapeMode, 0.0, 1.0));
  point = mix(point, shapeMind, clamp(shapeMode - 1.0, 0.0, 1.0));
  point += normalize(point + vec3(0.01)) * sin(clockTime * 0.85 + seed * 28.0) * 0.038;
  point.x += sin(point.y * 3.0 + clockTime * 0.3) * scrollPhase * 0.2;
  brightness = 0.45 + 0.55 * sin(seed * 49.0 + clockTime * 1.5) * sin(seed * 49.0 + clockTime * 1.5);
  vec4 eye = modelViewMatrix * vec4(point, 1.0);
  gl_Position = projectionMatrix * eye;
  gl_PointSize = min(7.0, (2.0 + brightness * 1.8) * pixelRatio * (5.0 / -eye.z));
}`;
const fragment = `
uniform vec3 ink;
varying float brightness;
void main() {
  float radius = length(gl_PointCoord - vec2(0.5));
  if (radius > 0.5) discard;
  float alpha = smoothstep(0.5, 0.1, radius) * brightness;
  gl_FragColor = vec4(ink, alpha);
}`;

function constellation(count) {
  const cloud = new Float32Array(count * 3);
  const flow = new Float32Array(count * 3);
  const mind = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count;
    const y = 1 - f * 2;
    const radius = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    cloud.set([Math.cos(angle) * radius * 1.8, y * 1.8, Math.sin(angle) * radius * 1.8], i * 3);
    const turn = f * Math.PI * 14 + (i % 2) * Math.PI;
    const band = 0.75 + Math.sin(i * 3.17) * 0.12;
    flow.set([Math.cos(turn) * band, (f - 0.5) * 3.7, Math.sin(turn) * band], i * 3);
    const a = f * Math.PI * 2;
    const b = i * 2.399;
    const torus = 1.25 + Math.cos(b) * 0.48;
    mind.set([Math.cos(a) * torus, Math.sin(b) * 0.48, Math.sin(a) * torus], i * 3);
    seeds[i] = f;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(cloud, 3));
  geometry.setAttribute("shapeFlow", new THREE.BufferAttribute(flow, 3));
  geometry.setAttribute("shapeMind", new THREE.BufferAttribute(mind, 3));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

function createView(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !coarse.matches, powerPreference: "default" });
  } catch {
    canvas.dataset.webglState = "fallback";
    return;
  }
  const stage = canvas.parentElement;
  const isHero = canvas.dataset.webgl === "hero";
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  camera.position.set(0, 0, 7.4);
  const root = new THREE.Group();
  scene.add(root);
  const ratio = Math.min(devicePixelRatio || 1, coarse.matches ? 1.25 : 1.75);
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0x000000, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { clockTime: { value: 0 }, shapeMode: { value: 0 }, scrollPhase: { value: 0 }, pixelRatio: { value: ratio }, ink: { value: new THREE.Color("#c4f76b") } },
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false
  });
  const particles = new THREE.Points(constellation(coarse.matches ? 650 : 1250), material);
  root.add(particles);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const points = [];
    for (let j = 0; j <= 160; j++) {
      const a = j / 160 * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(a) * (2.0 + i * 0.13), 0, Math.sin(a) * (2.0 + i * 0.13)));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: "#c4f76b", transparent: true, opacity: 0.22 }));
    line.rotation.set(0.45 + i * 0.5, 0.15 * i, 0.25 + i * 0.55);
    root.add(line);rings.push(line);
  }
  const nodes = [];
  if (!isHero) {
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.38, 0.38, 0.38));
    for (let i = 0; i < 9; i++) {
      const node = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: "#c4f76b", transparent: true, opacity: 0.7 }));
      root.add(node);nodes.push(node);
    }
  }
  const view = { renderer, scene, camera, root, material, rings, nodes, canvas, stage, isHero, visible: true, mode: 0, pointer: new THREE.Vector2(), smoothPointer: new THREE.Vector2() };
  canvas.dataset.webglState = "ready";
  stage.classList.add("webgl-active");
  const resize = () => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;camera.updateProjectionMatrix();
    if (paused) draw(view, performance.now(), true);
  };
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(entries => { view.visible = entries[0].isIntersecting; }, { rootMargin: "120px" }).observe(stage);
  stage.addEventListener("pointermove", event => {
    if (paused || coarse.matches) return;
    const box = stage.getBoundingClientRect();
    view.pointer.set((event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5);
  }, { passive: true });
  stage.addEventListener("pointerleave", () => view.pointer.set(0, 0));
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault(); view.visible = false;stage.classList.remove("webgl-active");canvas.dataset.webglState = "fallback";
  });
  canvas.addEventListener("webglcontextrestored", () => { view.visible = true;stage.classList.add("webgl-active");canvas.dataset.webglState = "ready"; });
  views.push(view);resize();
}

function draw(view, now, still = false) {
  const { root, material, isHero, rings, nodes, stage } = view;
  const seconds = still ? (view.seconds || 0) : now / 1000;
  view.seconds = seconds;
  const story = document.querySelector("[data-story-visual]");
  const ratio = isHero ? clamp(scrollY / Math.max(1, innerHeight)) : clamp(parseFloat(story?.style.getPropertyValue("--story-ratio")) || 0);
  const selected = document.querySelector("[data-system-visual]")?.dataset.systemMode || "cloud";
  const target = isHero ? ({ cloud: 0, devops: 1, ai: 2 }[selected]) : ratio * 2;
  view.mode = still ? target : lerp(view.mode, target, 0.045);
  material.uniforms.shapeMode.value = view.mode;
  material.uniforms.scrollPhase.value = ratio;
  material.uniforms.clockTime.value = seconds;
  view.smoothPointer.lerp(view.pointer, 0.055);
  root.rotation.y = seconds * 0.095 + view.smoothPointer.x * 0.7 + ratio * 1.1;
  root.rotation.x = -0.15 + view.smoothPointer.y * 0.4 + ratio * 0.2;
  root.rotation.z = Math.sin(seconds * 0.18) * 0.045;
  root.scale.setScalar(isHero ? 1 - ratio * 0.12 : 0.85);
  rings.forEach((ring, i) => { ring.rotation.y = seconds * (0.13 + i * 0.04);ring.rotation.z = 0.25 + i * 0.55 + ratio * (i + 1) * 0.3; });
  nodes.forEach((node, i) => {
    const a = i / nodes.length * Math.PI * 2 + seconds * 0.13;
    const settle = clamp((ratio - 0.35) * 2.4);
    node.position.set(lerp(Math.cos(a) * 2.2, (i % 3 - 1) * 0.68, settle), lerp(Math.sin(a) * 2.2, (Math.floor(i / 3) - 1) * 0.68, settle), lerp(Math.sin(a * 2) * 0.5, 0.9, settle));
    node.rotation.set(seconds * 0.12 * (1 - settle), seconds * 0.2 * (1 - settle), 0);
  });
  view.renderer.render(view.scene, view.camera);
  view.canvas.dataset.webglState = paused ? "paused" : "rendering";
}

function palette() {
  const light = document.documentElement.dataset.theme === "light";
  const mode = document.querySelector("[data-system-visual]")?.dataset.systemMode || "cloud";
  const color = ({ cloud: light ? "#47711b" : "#c4f76b", devops: light ? "#2d68a3" : "#91c5f9", ai: light ? "#7452ad" : "#c2abfa" })[mode];
  views.forEach(view => {
    view.material.uniforms.ink.value.set(color);
    view.rings.forEach(ring => ring.material.color.set(color));
    view.nodes.forEach(node => node.material.color.set(color));
    if (paused) draw(view, performance.now(), true);
  });
}

function tick(now) {
  frame = 0;
  if (paused || document.hidden) return;
  sceneTime += tickAt ? Math.min((now - tickAt) / 1000, 0.05) : 0;
  tickAt = now;
  if (now - last > (coarse.matches ? 32 : 15)) {
    views.forEach(view => { if (view.visible) draw(view, sceneTime * 1000); });last = now;
  }
  frame = requestAnimationFrame(tick);
}
function syncMotion() {
  document.body.dataset.motion = paused ? "paused" : "active";
  if (pauseButton) { pauseButton.textContent = paused ? "Resume animation" : "Pause animation";pauseButton.setAttribute("aria-pressed", String(paused)); }
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  tickAt = 0;
  if (paused) views.forEach(view => draw(view, performance.now(), true));
  else if (!document.hidden && views.length) frame = requestAnimationFrame(tick);
}
document.querySelectorAll("[data-webgl]").forEach(createView);
palette();syncMotion();
pauseButton?.addEventListener("click", () => { paused = !paused;syncMotion(); });
motion.addEventListener("change", () => { paused = motion.matches;syncMotion(); });
new MutationObserver(palette).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
const visual = document.querySelector("[data-system-visual]");
if (visual) new MutationObserver(palette).observe(visual, { attributes: true, attributeFilter: ["data-system-mode"] });
document.addEventListener("visibilitychange", syncMotion);

let scrollFrame = 0;
function scrollUpdate() {
  const progress = clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
  document.documentElement.style.setProperty("--page-progress", progress);
  const readout = document.querySelector("[data-scroll-readout]");
  if (readout) readout.textContent = `SCROLL / ${String(Math.round(progress * 100)).padStart(2, "0")}%`;
  const hero = document.querySelector(".future-hero");
  if (hero && !paused) hero.style.setProperty("--hero-depth", clamp(scrollY / Math.max(1, hero.offsetHeight)));
  scrollFrame = 0;
}
window.addEventListener("scroll", () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(scrollUpdate); }, { passive: true });
scrollUpdate();
document.querySelectorAll(".project-card").forEach(card => {
  card.addEventListener("pointermove", event => {
    if (paused || coarse.matches) return;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--tilt-x", `${(0.5 - y) * 4}deg`);
    card.style.setProperty("--tilt-y", `${(x - 0.5) * 4}deg`);
    card.style.setProperty("--spot-x", `${x * 100}%`);card.style.setProperty("--spot-y", `${y * 100}%`);
  }, { passive: true });
  card.addEventListener("pointerleave", () => { card.style.setProperty("--tilt-x", "0deg");card.style.setProperty("--tilt-y", "0deg"); });
});
