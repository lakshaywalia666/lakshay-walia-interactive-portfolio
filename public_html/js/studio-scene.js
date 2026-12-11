const stage = document.querySelector("[data-studio-scene]");
const pauseControl = document.querySelector("[data-studio-motion]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

if (stage) {
  const canvas = stage.querySelector("canvas");
  const supported = window.WebGL2RenderingContext && canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (supported) {
    import("/vendor/three/three.module.js")
      .then(THREE => startScene(THREE, canvas, supported))
      .catch(() => { stage.removeAttribute("data-rendered"); });
  }
}

function makeContour(THREE) {
  const positions = [];
  const indices = [];
  const length = 144;
  const sides = 36;
  for (let index = 0; index <= length; index++) {
    const angle = index * Math.PI * 2 / length;
    const outside = 2.82 + .42 * Math.cos(angle * 3) - .10 * Math.cos(angle * 6);
    const bore = .89 + .13 * Math.cos(angle * 3 + .62);
    for (let section = 0; section <= sides; section++) {
      const profile = section * Math.PI * 2 / sides;
      const radius = (outside + bore) / 2 + (outside - bore) / 2 * Math.cos(profile);
      const depth = (.43 + .09 * Math.cos(angle * 3 - .4)) * Math.sin(profile);
      positions.push(radius * Math.cos(angle), radius * Math.sin(angle), depth);
      if (index < length && section < sides) {
        const first = index * (sides + 1) + section;
        const next = first + sides + 1;
        indices.push(first, next, first + 1, next, next + 1, first + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const normals = geometry.attributes.normal;
  const blend = (first, second) => {
    const a = new THREE.Vector3().fromBufferAttribute(normals, first);
    a.add(new THREE.Vector3().fromBufferAttribute(normals, second)).normalize();
    normals.setXYZ(first, a.x, a.y, a.z);
    normals.setXYZ(second, a.x, a.y, a.z);
  };
  for (let index = 0; index <= length; index++) blend(index * (sides + 1), index * (sides + 1) + sides);
  for (let index = 0; index <= sides; index++) blend(index, length * (sides + 1) + index);
  return geometry;
}

function makeLighting(THREE) {
  const image = document.createElement("canvas");
  image.width = 512;
  image.height = 256;
  const brush = image.getContext("2d");
  brush.fillStyle = "#151515";
  brush.fillRect(0, 0, image.width, image.height);

  brush.shadowColor = "white";
  brush.shadowBlur = 14;
  brush.fillStyle = "#efefff";
  brush.fillRect(48, 36, 84, 35);
  brush.fillStyle = "#d5daec";
  brush.fillRect(250, 110, 17, 94);
  brush.fillStyle = "#b6b6be";
  brush.fillRect(372, 56, 98, 20);
  brush.fillStyle = "#868999";
  brush.fillRect(20, 169, 142, 13);

  const texture = new THREE.CanvasTexture(image);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function startScene(THREE, canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.26;
  const scene = new THREE.Scene();
  scene.environment = makeLighting(THREE);
  scene.add(new THREE.HemisphereLight(0xeeeeff, 0x343444, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-3, 5, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb7c4f7, 2.7);
  rim.position.set(4, -3, -5);
  scene.add(rim);
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, .1, 70);
  camera.position.z = 20;

  const finish = new THREE.MeshPhysicalMaterial({
    color: 0x232327,
    metalness: .81,
    roughness: .22,
    clearcoat: .83,
    clearcoatRoughness: .13,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide
  });
  const contour = makeContour(THREE);
  const center = new THREE.Mesh(contour, finish);
  const upperLeft = new THREE.Mesh(contour, finish);
  const upperRight = new THREE.Mesh(contour, finish);
  scene.add(center, upperLeft, upperRight);

  let ticker = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let pointerX = 0;
  let pointerY = 0;
  let paused = false;
  let visible = true;
  let lost = false;
  let compact = false;

  function render(now) {
    ticker = 0;
    if (!visible || lost || document.hidden) return;
    const animate = !paused && !reduceMotion.matches;
    if (animate && lastFrame) elapsed += Math.min(now - lastFrame, 50) * .001;
    lastFrame = now;
    const moveX = animate ? pointerX : 0;
    const moveY = animate ? pointerY : 0;
    center.rotation.set(-.34 + Math.sin(elapsed * .55) * .24 + moveY * .18,
      -.31 + Math.sin(elapsed * .39 + .4) * .36 + moveX * .22, -.28 + Math.sin(elapsed * .52) * .43);
    center.position.y = (compact ? -.62 : .49) + Math.sin(elapsed * .71) * .14;
    upperLeft.rotation.set(.65, -.39 + Math.sin(elapsed * .69) * .58, .19 + elapsed * .18);
    upperRight.rotation.set(-.32 + Math.cos(elapsed * .59) * .47, .34, -.18 - elapsed * .2);
    renderer.render(scene, camera);
    stage.setAttribute("data-rendered", "");
    if (pauseControl) pauseControl.hidden = reduceMotion.matches;
    if (animate) requestRender();
  }

  function requestRender() {
    if (!ticker && visible && !lost && !document.hidden) ticker = requestAnimationFrame(render);
  }

  function size() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    compact = width <= 650;
    const halfHeight = compact ? 4.55 : 5.15;
    const halfWidth = width * halfHeight / height;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    center.scale.setScalar(compact ? .9 : 1);
    upperLeft.scale.setScalar(compact ? .17 : .24);
    upperRight.scale.setScalar(compact ? .26 : .56);
    upperLeft.position.set(-halfWidth * .7, compact ? 2.20 : 3.38, -1.3);
    upperRight.position.set(halfWidth * .78, compact ? 2.32 : 2.77, -1.9);
    renderer.setSize(width, height, false);
    requestRender();
  }

  function updateLighting() {
    const lightMode = document.documentElement.dataset.theme === "light";
    finish.color.setHex(lightMode ? 0xa4a4a4 : 0x222226);
    finish.roughness = lightMode ? .27 : .22;
    requestRender();
  }

  pauseControl?.addEventListener("click", () => {
    paused = !paused;
    pauseControl.textContent = paused ? "Resume animation" : "Pause animation";
    pauseControl.setAttribute("aria-pressed", String(paused));
    lastFrame = 0;
    requestRender();
  });

  stage.parentElement.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse") return;
    const bounds = stage.getBoundingClientRect();
    pointerX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    pointerY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
  }, { passive: true });
  stage.parentElement.addEventListener("pointerleave", () => { pointerX = pointerY = 0; });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    lost = true;
    stage.removeAttribute("data-rendered");
    if (pauseControl) pauseControl.hidden = true;
  });
  canvas.addEventListener("webglcontextrestored", () => { lost = false; size(); });
  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastFrame = 0;
    requestRender();
  }).observe(stage);
  new MutationObserver(updateLighting).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  reduceMotion.addEventListener("change", requestRender);
  document.addEventListener("visibilitychange", () => { lastFrame = 0; requestRender(); });
  updateLighting();
  size();
}
