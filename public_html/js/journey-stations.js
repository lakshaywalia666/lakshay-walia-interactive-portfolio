import * as THREE from "/vendor/three/three.module.js";

const count = 5;
const stationGap = 24;
const stageColors = [0xe5b58b, 0xe4b985, 0x9cc7d5, 0x9fcab2, 0xb1abcb];
const stableColor = 0x75cbb1;
const candidateColor = 0x8ebdd4;
const failedColor = 0xe7736c;
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

export function buildStations(scene) {
  const aggregate = makeFinishTexture(false);
  const brushing = makeFinishTexture(true);
  const stone = surfaceMaterial(0x9a9386, .89, .015, aggregate, .53);
  const limestone = surfaceMaterial(0xb2a58f, .85, .025, aggregate, .5);
  const slate = surfaceMaterial(0x394146, .68, .22, brushing, .2);
  const steel = surfaceMaterial(0x63696a, .43, .65, brushing, .21);
  const copper = surfaceMaterial(0x966d55, .38, .59, brushing, .22);
  const inset = new THREE.MeshStandardMaterial({ color: 0x171e23, roughness: .73, metalness: .12 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x14262b, roughness: .24, metalness: .26 });
  const vent = new THREE.MeshStandardMaterial({ color: 0x5d6467, map: makeVentTexture(), roughness: .62, metalness: .32 });
  const lights = stageColors.map(color => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const stable = new THREE.MeshBasicMaterial({ color: stableColor, toneMapped: false });
  const candidate = new THREE.MeshBasicMaterial({ color: candidateColor, toneMapped: false });

  const stations = [];
  for (let index = 0; index < count; index++) {
    const group = new THREE.Group();
    group.position.z = -index * stationGap;
    scene.add(group);
    const boxes = boxBatch(group);
    const light = lights[index];
    boxes.add(slate, 4.3, -.49, -1.2, 12.72, .74, 12.94);
    boxes.add(steel, 4.3, -.23, -1.2, 12.93, .18, 13.10);
    boxes.add(limestone, 4.3, -.10, -1.2, 12.7, .20, 12.9);
    for (let seam = 0; seam < 5; seam++) {
      boxes.add(inset, 4.3, .006, -6.35 + seam * 2.26, 12.53, .015, .023);
    }
    for (const x of [1.25, 4.55, 7.85]) boxes.add(inset, x, .006, -1.2, .022, .015, 12.87);
    for (const x of [-1.68, 10.28]) {
      boxes.add(steel, x, .99, -.87, .062, .062, 10.8);
      boxes.add(steel, x, .47, -.87, .036, .036, 10.8);
      for (const z of [-6.14, -3.5, -.87, 1.77, 4.4]) {
        boxes.add(slate, x, .52, z, .085, 1.04, .085);
        boxes.add(steel, x, .035, z, .2, .04, .22);
      }
    }
    boxes.add(slate, 4.35, .023, 3.85, 7.1, .042, .24);
    for (let i = 0; i < 9; i++) boxes.add(light, 1.1 + i * .81, .048, 3.85, .11, .013, .028);
    if (index < count - 1) {
      for (let i = 0; i < 11; i++) {
        const z = -7.6 - i * 1.1;
        boxes.add(i % 4 ? stone : limestone, 4.3, -.17, z, 4.8, .34, 1.07);
        boxes.add(steel, 2.02, .046, z, .08, .08, 1.085);
        boxes.add(steel, 6.58, .046, z, .08, .08, 1.085);
        boxes.add(light, 4.30, .018, z, .04, .03, .21);
      }
    }
    addDeckShadows(group, index);
    stations.push({ group, boxes, light });
  }

  const [source, build, deploy, monitor, recover] = stations;
  for (const x of [1.0, 8.6]) {
    source.boxes.add(steel, x, .16, -1.95, 1.77, .30, 1.98);
    for (let row = 0; row < 6; row++) source.boxes.add(row % 3 ? limestone : stone, x, .71 + row * .85, -1.95, 1.5, .832, 1.72);
    source.boxes.add(copper, x, 2.88, -1.067, .052, 4.84, .043);
    for (const y of [.54, 2.68, 5.18]) source.boxes.add(steel, x, y, -1.036, .13, .13, .072);
  }
  source.boxes.add(limestone, 4.8, 5.67, -1.95, 9.12, .83, 1.75);
  source.boxes.add(steel, 4.8, 5.234, -1.95, 8.8, .055, 1.78);
  source.boxes.add(copper, 4.8, 5.46, -1.045, 8.57, .043, .05);
  source.boxes.add(slate, 4.8, .15, .26, 2.15, .28, 1.65);
  source.boxes.add(steel, 4.8, 1.28, .26, 1.68, 2.25, 1.12);
  source.boxes.add(inset, 4.8, 1.39, .845, 1.42, 1.83, .074);
  source.boxes.add(vent, 4.8, .87, .894, 1.22, .45, .026);
  source.boxes.add(steel, 4.8, 2.43, .26, 1.76, .066, 1.21);
  addSign(source.group, 4.8, 5.72, -1.056, 2.92, .43, "SOURCE", "COMMIT / MAIN", stageColors[0]);
  addSign(source.group, 4.8, 1.92, .903, 1.22, .41, "main", "RELEASE QUEUE", stageColors[0]);
  const commitLamp = new THREE.Mesh(new THREE.CylinderGeometry(.067, .093, .052, 8), new THREE.MeshStandardMaterial({ color: 0xc89250, emissive: 0xd49851 }));
  commitLamp.position.set(5.36, 2.49, .58);
  source.group.add(commitLamp);
  const commitLights = makeIndicators(source.group,
    Array.from({ length: 6 }, (_, index) => [4.32 + index * .19, 1.57, .91]), [.10, .045, .028]);

  const rackLights = [];
  for (let rack = 0; rack < 4; rack++) {
    const x = 1.55 + rack * 2.02;
    build.boxes.add(steel, x, 2.40, -1.4, 1.78, 4.68, 2.03);
    build.boxes.add(inset, x, 2.37, -.365, 1.61, 4.19, .07);
    build.boxes.add(slate, x, .18, -1.4, 1.87, .31, 2.11);
    for (const side of [-1, 1]) build.boxes.add(steel, x + side * .742, 2.42, -.286, .045, 4.14, .066);
    for (let row = 0; row < 10; row++) {
      const y = .55 + row * .397;
      build.boxes.add(row % 3 ? slate : steel, x, y, -.278, 1.35, .311, .138);
      build.boxes.add(vent, x - .13, y, -.198, .91, .208, .033);
      rackLights.push([x + .47, y, -.194]);
      build.boxes.add(steel, x + .563, y, -.194, .049, .11, .045);
    }
  }
  build.boxes.add(steel, 4.59, 4.84, -.62, 7.92, .29, .32);
  addSign(build.group, 4.59, 4.86, -.451, 3.88, .31, "BUILD & TEST", "ARTIFACT / CHECKS", stageColors[1]);
  const buildLights = makeIndicators(build.group, rackLights, [.075, .04, .041]);

  const banks = [];
  for (const [index, x] of [2.7, 7.05].entries()) {
    const bank = new THREE.Group();
    bank.position.set(x, .16, -.92);
    deploy.group.add(bank);
    const batch = boxBatch(bank);
    for (const sx of [-.92, .92]) {
      for (const z of [-.88, .88]) {
        batch.add(steel, sx, 1.89, z, 1.57, 3.7, 1.42);
        batch.add(inset, sx, 1.9, z + .74, 1.33, 3.20, .088);
        for (let i = 0; i < 5; i++) {
          const y = .61 + i * .59;
          batch.add(slate, sx, y, z + .812, 1.27, .42, .083);
          batch.add(vent, sx - .14, y, z + .861, .83, .29, .020);
          batch.add(index ? candidate : stable, sx + .42, y, z + .871, .052, .032, .026);
        }
      }
    }
    batch.add(slate, 0, 3.822, -.24, 3.49, .21, 1.45);
    batch.add(steel, 0, .12, 0, 3.52, .23, 3.47);
    batch.flush();
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.085, .128, .087, 12), (index ? candidate : stable).clone());
    beacon.position.set(1.5, 3.975, .65);
    bank.add(beacon);
    addSign(bank, 0, 3.64, 1.706, 2.35, .40, index ? "V2" : "V1", index ? "CANDIDATE" : "STABLE", index ? candidateColor : stableColor);
    banks.push(beacon);
  }
  const routes = routingPaths(deploy.group, 1.9, stable, candidate);

  monitor.boxes.add(limestone, 4.75, .18, -1.9, 7.8, .32, 2.8);
  for (const x of [1.37, 8.16]) monitor.boxes.add(steel, x, 2.29, -1.95, .32, 3.75, .52);
  monitor.boxes.add(steel, 4.75, 3.34, -1.98, 7.70, 4.08, .60);
  monitor.boxes.add(glass, 4.75, 3.34, -1.641, 7.32, 3.77, .08);
  for (let i = 0; i < 5; i++) monitor.boxes.add(slate, 4.75, 2.09 + i * .52, -1.57, 6.41, .025, .03);
  for (let i = 0; i < 9; i++) monitor.boxes.add(slate, 1.52 + i * .81, 3.10, -1.57, .025, 2.07, .03);
  addSign(monitor.group, 4.75, 5.02, -1.55, 4.18, .59, "HEALTH CHECK", "LIVE TELEMETRY", stageColors[3]);
  const sampleCount = 48;
  const chart = new THREE.BufferGeometry();
  chart.setAttribute("position", new THREE.BufferAttribute(new Float32Array(sampleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const chartLine = new THREE.Line(chart, new THREE.LineBasicMaterial({ color: stableColor, toneMapped: false }));
  chartLine.frustumCulled = false;
  monitor.group.add(chartLine);
  const healthLamp = new THREE.Mesh(boxGeometry, stable.clone());
  healthLamp.position.set(7.94, 4.9, -1.50);
  healthLamp.scale.set(.38, .16, .12);
  monitor.group.add(healthLamp);
  const chartMarker = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 6), stable.clone());
  monitor.group.add(chartMarker);

  for (const x of [1.55, 8.34]) {
    recover.boxes.add(slate, x, 1.91, -1.38, 2.42, 3.72, 2.03);
    recover.boxes.add(steel, x, .16, -1.38, 2.5, .29, 2.12);
    recover.boxes.add(steel, x, 3.81, -1.38, 2.47, .12, 2.07);
    recover.boxes.add(steel, x, 2.23, -.342, 2.09, 2.67, .07);
    recover.boxes.add(vent, x, 1.03, -.296, 1.76, .48, .024);
    recover.boxes.add(glass, x, 2.55, -.296, 1.70, 1.25, .04);
    recover.boxes.add(x < 5 ? stable : candidate, x, 2.25, -.262, .74, .049, .024);
    addSign(recover.group, x, 2.75, -.265, 1.42, .31, x < 5 ? "V1" : "V2", x < 5 ? "STABLE" : "CANDIDATE", x < 5 ? stableColor : candidateColor);
  }
  recover.boxes.add(steel, 4.95, 2.68, -1.45, 4.38, .41, .52);
  recover.boxes.add(slate, 4.95, 1.84, -1.38, 2.55, 2.74, 2.18);
  recover.boxes.add(glass, 4.95, 2.03, -.268, 2.26, 1.59, .060);
  addSign(recover.group, 4.95, 2.38, -.228, 2.06, .45, "RECOVERY", "ROUTE / RESTORE", stageColors[4]);
  const switchLamp = new THREE.Mesh(boxGeometry, stable.clone());
  switchLamp.position.set(4.95, 1.64, -.228);
  switchLamp.scale.set(.84, .041, .02);
  recover.group.add(switchLamp);
  const recoveryRoutes = routingPaths(recover.group, 2.18, stable, candidate);

  for (const station of stations) station.boxes.flush();
  let previousChapter = -1;
  let previousRelease;
  let chapterStarted = 0;
  let phaseStarted = 0;

  return {
    update(time, chapter, release) {
      if (chapter !== previousChapter) {
        chapterStarted = time;
        previousChapter = chapter;
        stations.forEach(({ group }, index) => { group.visible = Math.abs(index - chapter) <= 2; });
      }
      if (release !== previousRelease) {
        phaseStarted = time;
        previousRelease = release;
      }
      const shotTime = time - chapterStarted;
      const phaseTime = time - phaseStarted;

      if (source.group.visible) {
        const committing = release?.chapter === 0;
        commitLamp.material.emissiveIntensity = .52 + .43 * Math.sin(time * (committing ? 8 : 3));
        commitLights(Math.floor((committing ? phaseTime * 8 : shotTime * 4) % 6), 0xffd09e, 0x79543d);
      }
      if (build.group.visible) {
        const checks = release?.chapter === 1 ? Math.min(39, Math.floor(phaseTime * 17))
          : release?.chapter > 1 ? 40 : Math.floor((shotTime * 19) % 44);
        buildLights(checks, 0xffcf91, stableColor);
      }
      const route = release?.route ?? "stable";
      const fault = release?.check === "failed" && !release.recovered;
      if (deploy.group.visible) {
        banks[0].material.color.setHex(route === "stable" ? stableColor : 0x315856);
        banks[1].material.color.setHex(fault ? failedColor : route === "candidate" ? candidateColor : 0x355775);
        routes.update(time, route, fault);
      }
      if (monitor.group.visible) {
        const color = fault ? failedColor : release?.check === "pending" ? stageColors[1] : stableColor;
        chartLine.material.color.setHex(color);
        chartMarker.material.color.setHex(color);
        healthLamp.material.color.setHex(fault && Math.sin(time * 7) < 0 ? 0x6b322d : color);
        const positions = chart.attributes.position;
        for (let i = 0; i < sampleCount; i++) {
          const t = i / (sampleCount - 1);
          const sweep = t * 22 - time * 1.7;
          const wave = Math.sin(sweep) * .13 + Math.sin(sweep * 2.87) * .08;
          const spike = Math.exp(-140 * (t - .69) ** 2) * (fault ? 1.3 : .22);
          positions.setXYZ(i, 1.54 + t * 6.36, 2.97 + wave + spike, -1.52);
        }
        positions.needsUpdate = true;
        chartMarker.position.fromBufferAttribute(positions, sampleCount - 1);
      }
      if (recover.group.visible) {
        switchLamp.material.color.setHex(fault ? failedColor : release?.recovered ? stableColor : stageColors[4]);
        switchLamp.scale.x = release?.recovered ? .56 + .47 * Math.min(1, phaseTime * 2.7) : .67 + .17 * Math.sin(shotTime * 4.1);
        recoveryRoutes.update(time, route, fault);
      }
    }
  };
}

function makeIndicators(group, positions, size) {
  const material = new THREE.MeshBasicMaterial({ toneMapped: false });
  const mesh = new THREE.InstancedMesh(boxGeometry, material, positions.length);
  const matrix = new THREE.Matrix4().makeScale(...size);
  const color = new THREE.Color();
  positions.forEach(([x, y, z], index) => {
    mesh.setMatrixAt(index, matrix.setPosition(x, y, z));
    mesh.setColorAt(index, color.setHex(0x33404a));
  });
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.computeBoundingSphere();
  group.add(mesh);
  let lastIndex = -1;
  return (activeIndex, active, complete) => {
    if (activeIndex === lastIndex) return;
    lastIndex = activeIndex;
    positions.forEach((_, index) => {
      mesh.setColorAt(index, color.setHex(index === activeIndex ? active : index < activeIndex ? complete : 0x33404a));
    });
    mesh.instanceColor.needsUpdate = true;
  };
}

function surfaceMaterial(color, roughness, metalness, finish, scale) {
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  material.onBeforeCompile = shader => {
    shader.uniforms.uFinish = { value: finish };
    shader.uniforms.uFinishScale = { value: scale };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFinishPoint, vFinishNormal;")
      .replace("#include <begin_vertex>", `
        #include <begin_vertex>
        vec4 finishPosition = vec4(transformed, 1.0);
        vec3 finishNormal = normal;
        #ifdef USE_INSTANCING
          finishPosition = instanceMatrix * finishPosition;
          finishNormal = mat3(instanceMatrix) * finishNormal;
        #endif
        vFinishPoint = (modelMatrix * finishPosition).xyz;
        vFinishNormal = normalize(mat3(modelMatrix) * finishNormal);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D uFinish;
        uniform float uFinishScale;
        varying vec3 vFinishPoint, vFinishNormal;`)
      .replace("#include <map_fragment>", `
        #include <map_fragment>
        vec3 side = abs(vFinishNormal);
        vec3 point = vFinishPoint * uFinishScale;
        vec2 finishUv = side.y >= max(side.x, side.z) ? point.xz : side.x > side.z ? point.zy : point.xy;
        vec2 grain = texture2D(uFinish, finishUv).rg;
        diffuseColor.rgb *= mix(0.51, 1.36, grain.r);
      `)
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (grain.g - 0.52) * 0.3, 0.18, 1.0);
      `);
  };
  return material;
}

function makeFinishTexture(brushed) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  const image = context.createImageData(size, size);
  let seed = brushed ? 7142 : 4199;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  }
  const layers = [4, 11, 31].map(cells => ({ cells, values: Float32Array.from({ length: cells ** 2 }, random) }));
  const brushLines = Float32Array.from({ length: size }, random);
  for (let y = 0; y < size; y++) {
    const brush = brushLines[y] * 25;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const medium = seamlessNoise(layers[1], u, v);
      const noise = random();
      const fleck = noise < -.445 ? -27 : noise > .445 ? 21 : 0;
      const variation = brushed ? brush + medium * 16 + noise * 19
        : seamlessNoise(layers[0], u, v) * 55 + medium * 34 + seamlessNoise(layers[2], u, v) * 29 + noise * 42 + fleck;
      const offset = (y * size + x) * 4;
      image.data[offset] = 149 + variation;
      image.data[offset + 1] = 132 + variation * .72;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function seamlessNoise({ cells, values }, u, v) {
  const x = u * cells;
  const y = v * cells;
  const column = Math.floor(x);
  const row = Math.floor(y);
  const nextColumn = (column + 1) % cells;
  const nextRow = (row + 1) % cells;
  const tx = THREE.MathUtils.smoothstep(x - column, 0, 1);
  const ty = THREE.MathUtils.smoothstep(y - row, 0, 1);
  const top = THREE.MathUtils.lerp(values[row * cells + column], values[row * cells + nextColumn], tx);
  const bottom = THREE.MathUtils.lerp(values[nextRow * cells + column], values[nextRow * cells + nextColumn], tx);
  return THREE.MathUtils.lerp(top, bottom, ty);
}

function makeVentTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  const light = context.createLinearGradient(0, 0, 0, 64);
  light.addColorStop(0, "#a7aaac");
  light.addColorStop(.45, "#676e72");
  light.addColorStop(1, "#8c9195");
  context.fillStyle = light;
  context.fillRect(0, 0, 192, 64);
  context.fillStyle = "#242a2e";
  for (let row = 0; row < 6; row++) {
    for (let x = 8; x < 180; x += 11) context.fillRect(x + (row % 2) * 4, 6 + row * 9, 5, 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addDeckShadows(group, station) {
  const footprints = [
    [[1, -1.95, 1.2, 1.3], [8.6, -1.95, 1.2, 1.3], [4.8, .26, 1.48, 1.13]],
    [[4.58, -1.4, 4.73, 1.64]],
    [[2.7, -.92, 2.2, 2.34], [7.05, -.92, 2.2, 2.34]],
    [[4.75, -1.94, 4.48, 1.89]],
    [[1.55, -1.38, 1.68, 1.51], [4.95, -1.38, 1.8, 1.55], [8.34, -1.38, 1.68, 1.51]]
  ];
  const size = 320;
  const width = 12.7;
  const depth = 12.9;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  for (const [x, z, spreadX, spreadZ] of footprints[station]) {
    context.save();
    context.translate((x + 2.05) * size / width, (z + 7.65) * size / depth);
    context.scale(spreadX * size / width, spreadZ * size / depth);
    const shade = context.createRadialGradient(0, 0, .12, -.22, -.11, 1.35);
    shade.addColorStop(0, "#101825bb");
    shade.addColorStop(.53, "#17253375");
    shade.addColorStop(1, "#17253300");
    context.fillStyle = shade;
    context.fillRect(-1.62, -1.52, 3, 3);
    context.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(4.30, .016, -1.20);
  group.add(shadow);
}

function boxBatch(group) {
  const pieces = new Map();
  return {
    add(material, x, y, z, width, height, depth) {
      if (!pieces.has(material)) pieces.set(material, []);
      pieces.get(material).push([x, y, z, width, height, depth]);
    },
    flush() {
      const matrix = new THREE.Matrix4();
      for (const [material, placements] of pieces) {
        const mesh = new THREE.InstancedMesh(boxGeometry, material, placements.length);
        placements.forEach(([x, y, z, width, height, depth], i) => {
          matrix.makeScale(width, height, depth).setPosition(x, y, z);
          mesh.setMatrixAt(i, matrix);
        });
        mesh.computeBoundingSphere();
        group.add(mesh);
      }
      pieces.clear();
    }
  };
}

function addSign(group, x, y, z, width, height, title, subtitle, color) {
  const panel = document.createElement("canvas");
  panel.width = 512;
  panel.height = Math.round(512 * height / width);
  const ctx = panel.getContext("2d");
  ctx.fillStyle = "#102331";
  ctx.fillRect(0, 0, panel.width, panel.height);
  ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
  ctx.fillRect(5, 5, 3, panel.height - 10);
  ctx.strokeStyle = "#648091";
  ctx.strokeRect(1, 1, panel.width - 2, panel.height - 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(panel.height * .34)}px monospace`;
  ctx.fillText(title, panel.width / 2, panel.height * .37);
  ctx.fillStyle = "#e4edf0";
  ctx.font = `${Math.round(panel.height * .17)}px monospace`;
  ctx.fillText(subtitle, panel.width / 2, panel.height * .72);
  const texture = new THREE.CanvasTexture(panel);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  sign.position.set(x, y, z);
  group.add(sign);
}

function routingPaths(group, spread, stable, candidate) {
  const packetGeometry = new THREE.SphereGeometry(.11, 10, 7);
  const matrix = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const packetCount = 3;
  const paths = [-1, 1].map((side, index) => {
    const color = (index ? candidate : stable).clone();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.9, .055, 4.35),
      new THREE.Vector3(4.9 + side * spread * .72, .055, 3.17),
      new THREE.Vector3(4.9 + side * spread, .055, 2.1),
      new THREE.Vector3(4.9 + side * spread, .055, .83)
    ]);
    const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, .028, 5, false), color);
    const packets = new THREE.InstancedMesh(packetGeometry, color, packetCount);
    packets.frustumCulled = false;
    packets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(line, packets);
    return { curve, color, packets };
  });
  return {
    update(time, route, fault) {
      paths.forEach(({ curve, color, packets }, index) => {
        const active = route === (index ? "candidate" : "stable");
        color.color.setHex(active ? (fault ? failedColor : index ? candidateColor : stableColor) : 0x496579);
        packets.visible = active;
        if (!active) return;
        for (let packet = 0; packet < packetCount; packet++) {
          curve.getPointAt((time * .75 + packet / packetCount) % 1, point);
          point.y += .06;
          packets.setMatrixAt(packet, matrix.setPosition(point));
        }
        packets.instanceMatrix.needsUpdate = true;
      });
    }
  };
}
