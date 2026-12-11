const figure = document.querySelector("[data-system-scene]");

if (figure) {
  const artboard = figure.querySelector(".system-artboard");
  const canvas = figure.querySelector("canvas");
  const buttons = [...figure.querySelectorAll("[data-scene-mode]")];
  const panels = [...figure.querySelectorAll("[data-stage]")];
  const controls = figure.querySelector("[data-scene-controls]");
  const stageNumber = figure.querySelector("[data-stage-number]");
  const indicator = figure.querySelector("[data-system-indicator]");
  const pause = figure.querySelector("[data-scene-motion]");
  const restore = figure.querySelector("[data-recover-service]");
  const recoveryStatus = figure.querySelector("[data-recovery-status]");
  const animatedDisplay = matchMedia("(min-width: 761px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const stages = {
    build: { name: "Application + data", shift: [0, 0, 0, 0], spread: 1, yaw: -.10 },
    deploy: { name: "Build → Check → Release → Observe", shift: [-.35, -.28, .18, .58], spread: 1.14, yaw: -.27 },
    recover: { name: "Service offline", shift: [0, -.44, .37, .83], spread: 1.05, yaw: .13 }
  };
  let current = "build";
  let restored = false;
  let paused = false;
  let initialized;
  let refresh = () => {};

  function selectStage(stage) {
    current = stage;
    figure.dataset.mode = stage;
    stageNumber.textContent = `0${Object.keys(stages).indexOf(stage) + 1} / 03`;
    indicator.textContent = stage === "recover" && restored ? "Service restored" : stages[stage].name;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.sceneMode === stage));
    for (const panel of panels) panel.hidden = panel.dataset.stage !== stage;
    refresh();
  }

  for (const button of buttons) button.addEventListener("click", () => selectStage(button.dataset.sceneMode));
  controls.hidden = false;

  document.querySelector("[data-explore-system]")?.addEventListener("click", () => {
    requestAnimationFrame(() => buttons.find(button => button.dataset.sceneMode === current)?.focus({ preventScroll: true }));
  });

  restore.addEventListener("click", () => {
    restored = !restored;
    figure.toggleAttribute("data-recovered", restored);
    indicator.textContent = restored ? "Service restored" : stages.recover.name;
    recoveryStatus.textContent = restored ? "Service restored. The health check passed." : "Simulated outage. A service is offline.";
    restore.textContent = restored ? "Reset simulation" : "Simulate restore";
    refresh();
  });

  pause.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-pressed", String(paused));
    pause.textContent = paused ? "Resume motion" : "Pause motion";
    refresh();
  });

  function initializeWhenSupported() {
    if (!animatedDisplay.matches) {
      figure.removeAttribute("data-rendered");
      pause.hidden = true;
      return;
    }
    initialized ??= initialize().catch(() => {
      figure.removeAttribute("data-rendered");
      pause.hidden = true;
    });
    refresh();
  }

  animatedDisplay.addEventListener("change", initializeWhenSupported);
  initializeWhenSupported();

  async function initialize() {
    const THREE = await import("/demos/aimforge-3d-trainer/vendor/three/three.module.js");
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-4, 4, 3.25, -3.25, .1, 45);
    camera.position.set(7.2, 5.9, 9.5);
    camera.lookAt(.22, -.05, 0);
    const model = new THREE.Group();
    scene.add(model, new THREE.HemisphereLight(0xfff5d9, 0x60705a, 2.3));

    const light = new THREE.DirectionalLight(0xf8eddc, 3.4);
    light.position.set(-4, 7, 4);
    scene.add(light);
    const fill = new THREE.DirectionalLight(0xc9fb8b, 2.5);
    fill.position.set(5, 2.2, -6);
    scene.add(fill);

    const layers = buildModel(THREE, model);
    const heights = [-1.18, -.49, .21, .98];
    const release = buildReleasePath(THREE);
    model.add(release.group);
    const healthMaterial = new THREE.MeshBasicMaterial({ color: 0xff7045 });
    const health = new THREE.Mesh(new THREE.BoxGeometry(.64, .055, .065), healthMaterial);
    health.position.set(.04, .13, 1.65);
    layers[1].add(health);

    let frame = 0;
    let visible = true;
    let contextLost = false;
    let pointerX = 0;
    let pointerY = 0;
    let previous = 0;
    let pulseTime = 0;
    let spread = 1;
    let yaw = stages.build.yaw;
    let pitch = 0;

    function draw(now) {
      frame = 0;
      if (contextLost || !visible || document.hidden || !animatedDisplay.matches) return;

      const stage = stages[current];
      const delta = Math.min(previous ? now - previous : 16, 52);
      const factor = paused ? 1 : 1 - Math.exp(-delta / 100);
      const targetYaw = stage.yaw + (paused ? 0 : pointerX * .16);
      const targetPitch = paused ? 0 : pointerY * .08;
      spread = THREE.MathUtils.lerp(spread, stage.spread, factor);
      yaw = THREE.MathUtils.lerp(yaw, targetYaw, factor);
      pitch = THREE.MathUtils.lerp(pitch, targetPitch, factor);
      model.rotation.set(pitch, yaw, 0);

      let difference = Math.abs(spread - stage.spread) + Math.abs(yaw - targetYaw) + Math.abs(pitch - targetPitch);
      layers.forEach((layer, index) => {
        const targetX = current === "recover" && restored ? 0 : stage.shift[index];
        layer.position.x = THREE.MathUtils.lerp(layer.position.x, targetX, factor);
        layer.position.y = heights[index] * spread;
        difference += Math.abs(targetX - layer.position.x);
      });

      release.group.visible = current !== "build";
      release.pulse.visible = current === "deploy" || restored;
      health.visible = current === "recover";
      healthMaterial.color.setHex(restored ? 0xc7f675 : 0xff7045);
      release.pulse.material.color.setHex(current === "recover" ? 0xd2ff8d : 0xffa33f);
      if (!paused) pulseTime += delta;
      release.curve.getPointAt(paused ? .55 : (pulseTime % 1950) / 1950, release.pulse.position);

      renderer.render(scene, camera);
      figure.setAttribute("data-rendered", "");
      pause.hidden = false;
      previous = now;
      if (!paused && (difference > .0025 || (release.group.visible && release.pulse.visible))) refresh();
    }

    refresh = () => {
      if (!frame && visible && !document.hidden && animatedDisplay.matches) frame = requestAnimationFrame(draw);
    };

    function resize() {
      const { clientWidth: width, clientHeight: height } = artboard;
      if (!width || !height) return;
      const aspect = width / height;
      const halfHeight = Math.max(3.09, 3.65 / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      refresh();
    }

    new ResizeObserver(resize).observe(artboard);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) refresh();
    }).observe(artboard);
    document.addEventListener("visibilitychange", refresh);
    artboard.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || paused) return;
      const bounds = artboard.getBoundingClientRect();
      pointerX = ((event.clientX - bounds.left) / bounds.width - .5) * 2;
      pointerY = ((event.clientY - bounds.top) / bounds.height - .5) * 2;
      refresh();
    });
    artboard.addEventListener("pointerleave", () => {
      pointerX = pointerY = 0;
      refresh();
    });
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      contextLost = true;
      figure.removeAttribute("data-rendered");
      pause.hidden = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      contextLost = false;
      resize();
    });
    resize();
  }
}

function buildReleasePath(THREE) {
  const group = new THREE.Group();
  const curve = new THREE.CurvePath();
  const points = [[-3.25, 1.12], [-2.37, 1.12], [-2.37, 2.19], [1.17, 2.19], [1.17, 1.74], [3.02, 1.74], [3.02, -1.65]]
    .map(([x, z]) => new THREE.Vector3(x, -1.58, z));
  const trace = new THREE.MeshStandardMaterial({ color: 0xab6539, emissive: 0x6a280d, emissiveIntensity: .82, roughness: .4 });
  const nodeGeometry = new THREE.BoxGeometry(.24, .17, .24);
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1];
    const end = points[index];
    curve.add(new THREE.LineCurve3(start, end));
    const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(start.x - end.x) || .065, .04, Math.abs(start.z - end.z) || .065), trace);
    rail.position.copy(start).lerp(end, .5);
    group.add(rail);
    const node = new THREE.Mesh(nodeGeometry, trace);
    node.position.copy(end);
    group.add(node);
  }
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 12), new THREE.MeshBasicMaterial());
  group.add(pulse);
  return { group, curve, pulse };
}

function buildModel(THREE, model) {
  const metal = (color, metalness = .34, roughness = .38) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const graphite = metal(0x32382f);
  const dark = metal(0x20241f, .12);
  const olive = metal(0x59684c, .43);
  const lime = metal(0xbce472, .38);
  const copper = metal(0xd3a468, .38);
  const nickel = metal(0xc6c7b4, .39);
  const slate = metal(0x4c5848, .16);
  const ceramic = metal(0x393c32, .1, .62);
  const anodized = metal(0x87987b, .46, .3);

  const layer = () => {
    const group = new THREE.Group();
    model.add(group);
    return group;
  };

  function mesh(group, geometry, material, x, y, z) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    group.add(item);
    return item;
  }

  function plate(group, w, d, h, y, material, x = 0, z = 0) {
    const b = .035;
    const shape = new THREE.Shape();
    const a = w / 2 - b, c = d / 2 - b, r = .13;
    shape.moveTo(-a + r, -c);
    shape.lineTo(a - r, -c);
    shape.quadraticCurveTo(a, -c, a, -c + r);
    shape.lineTo(a, c - r);
    shape.quadraticCurveTo(a, c, a - r, c);
    shape.lineTo(-a + r, c);
    shape.quadraticCurveTo(-a, c, -a, c - r);
    shape.lineTo(-a, -c + r);
    shape.quadraticCurveTo(-a, -c, -a + r, -c);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, h - b * 2), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 });
    geometry.rotateX(-Math.PI / 2);
    return mesh(group, geometry, material, x, y - h / 2 + b, z);
  }

  const box = (group, w, h, d, material, x, y, z) =>
    mesh(group, new THREE.BoxGeometry(w, h, d), material, x, y, z);

  function mounts(group, x, z, y, material) {
    const washer = new THREE.CylinderGeometry(.105, .105, .035, 16);
    const screw = new THREE.CylinderGeometry(.052, .052, .041, 8);
    for (const directionX of [-1, 1]) {
      for (const directionZ of [-1, 1]) {
        mesh(group, washer, material, x * directionX, y, z * directionZ);
        mesh(group, screw, dark, x * directionX, y + .016, z * directionZ);
      }
    }
  }

  const base = layer();
  plate(base, 4.58, 3.47, .27, 0, graphite);
  plate(base, 4.37, 3.27, .085, .16, slate);
  plate(base, 3.98, 2.91, .15, -.17, dark);
  for (let index = 0; index < 11; index++) {
    box(base, .2, .043, .04, index === 0 ? lime : dark, -1.58 + index * .235, .009, 1.728);
  }
  mounts(base, 1.95, 1.36, .23, nickel);

  const distribution = layer();
  plate(distribution, 4.33, 3.29, .14, 0, olive);
  plate(distribution, 4.14, 3.11, .082, -.068, lime);
  for (let index = 0; index < 13; index++) {
    const x = -1.63 + index * .271;
    box(distribution, .036, .013, 1.16 + (index % 3) * .28, lime, x, .086, .5 - (index % 3) * .05);
    box(distribution, .14, .021, .19, dark, x, .09, 1.39);
  }
  plate(distribution, 2.17, 1.36, .12, .12, slate, .13, -.28);
  mounts(distribution, 1.9, 1.36, .11, lime);

  const board = layer();
  plate(board, 4.05, 3.02, .16, 0, slate);
  plate(board, 3.87, 2.83, .078, -.075, graphite);
  plate(board, 1.54, 1.51, .16, .13, dark, .03, 0);
  plate(board, 1.17, 1.15, .14, .25, olive, .03, 0);
  for (let index = 0; index < 10; index++) {
    const z = -.89 + index * .197;
    box(board, .94 - (index % 4) * .08, .012, .026, copper, -1.24, .088, z);
    box(board, .76 + (index % 3) * .12, .012, .026, lime, 1.27, .088, z);
  }
  for (const x of [-1.18, 1.2]) {
    for (const z of [-.94, .96]) {
      plate(board, .38, .44, .12, .136, ceramic, x, z);
      box(board, .28, .013, .04, nickel, x, .202, z);
    }
  }
  mounts(board, 1.78, 1.2, .11, nickel);

  const cover = layer();
  plate(cover, 3.46, 2.53, .2, 0, anodized);
  plate(cover, 3.36, 2.42, .105, .109, nickel);
  plate(cover, 2.37, 1.58, .089, .181, olive, 0, -.02);
  plate(cover, 2.22, 1.43, .074, .246, anodized, 0, -.02);
  for (let index = 0; index < 8; index++) {
    box(cover, 1.78, .009, .018, index % 3 === 0 ? lime : olive, 0, .294, -.49 + index * .134);
  }
  mounts(cover, 1.48, 1.02, .184, copper);

  return [base, distribution, board, cover];
}
