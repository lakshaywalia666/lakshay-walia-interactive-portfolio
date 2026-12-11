import * as THREE from "/vendor/three/three.module.js";
import { metal, screw, vent } from "/js/rack-hardware.js?v=20261126-metal1";

const width = 1.57, height = .62;
const portX = port => 228 + port * 52 + Math.floor(port / 4) * 12;
const portY = row => 64 + row * 184;
const point = (x, y, z) => new THREE.Vector3((x / 1024 - .5) * width, (.5 - y / 384) * height, z);
const connections = [[0, 3, 0x498b94], [3, 5, 0xc09854], [6, 8, 0x528899], [9, 10, 0x6a8091]];

function fascia() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 384;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#11191d"; ctx.fillRect(0, 0, 1024, 384);
  for (let row = 0; row < 2; row++) {
    const y = 6 + row * 184;
    metal(ctx, 0, y, 1024, 175, "#8f9c9d", "#42545b");
    ctx.fillStyle = "#bbc3bc"; ctx.fillRect(8, y + 1, 1008, 2);
    metal(ctx, 16, y + 10, 178, 144, "#253b43", "#14252e");
    ctx.fillStyle = "#dce7df"; ctx.font = "600 24px monospace"; ctx.fillText(row ? "SW / 02" : "SW / 01", 34, y + 47);
    ctx.fillStyle = "#0a171a"; ctx.fillRect(33, y + 60, 140, 32);
    vent(ctx, 34, y + 99, 140, 32);
    for (let p = 0; p < 12; p++) {
      const x = portX(p), py = portY(row);
      metal(ctx, x - 3, py - 4, 48, 47, "#c7cfca", "#58676a");
      ctx.fillStyle = "#101b20"; ctx.fillRect(x, py, 42, 30); ctx.fillRect(x + 12, py + 28, 18, 10);
      ctx.fillStyle = "#bd9e67";
      for (let pin = 0; pin < 8; pin++) ctx.fillRect(x + 4 + pin * 4.6, py + 2, 2, 10);
      ctx.fillStyle = "#27393f"; ctx.font = "bold 15px monospace"; ctx.fillText(String(p + 1).padStart(2, "0"), x + 10, py + 64);
      ctx.fillRect(x + 12, py - 18, 14, 6);
    }
    vent(ctx, 895, y + 28, 86, 104);
    for (const x of [8, 1009]) for (const dy of [15, 154]) screw(ctx, x, y + dy, 4);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

export function buildEntranceSwitch(scene, position) {
  const unit = new THREE.Group();
  unit.name = "entrance-switch";
  unit.position.copy(position);
  unit.rotation.y = -Math.PI / 2;
  scene.add(unit);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width + .025, height + .025, .19),
    new THREE.MeshStandardMaterial({color:0x29373d, roughness:.62, metalness:.24}));
  chassis.position.z = -.094; unit.add(chassis);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({map:fascia(), roughness:.55, metalness:.14}));
  panel.position.z = .004; unit.add(panel);

  const plugs = new THREE.InstancedMesh(new THREE.BoxGeometry(.053,.042,.063),
    new THREE.MeshStandardMaterial({color:0xb6c7c1, roughness:.35, metalness:.23}), connections.length * 2);
  const stamp = new THREE.Object3D();
  connections.forEach(([top, bottom, tint], i) => {
    const a = point(portX(top) + 21, portY(0) + 19, .048);
    const b = point(portX(bottom) + 21, portY(1) + 19, .048);
    for (const [index, end] of [a, b].entries()) {
      stamp.position.copy(end); stamp.position.z -= .016; stamp.updateMatrix();
      plugs.setMatrixAt(i * 2 + index, stamp.matrix);
    }
    const reach = .16 + .034 * i;
    const path = new THREE.CatmullRomCurve3([
      a, a.clone().add(new THREE.Vector3(0,-.011,.07)),
      a.clone().lerp(b,.46).add(new THREE.Vector3(.014,-.09,reach)),
      b.clone().add(new THREE.Vector3(.018,-.052,.12)),
      b.clone().add(new THREE.Vector3(0,-.008,.055)), b
    ]);
    unit.add(new THREE.Mesh(new THREE.TubeGeometry(path,26,.014,8,false),
      new THREE.MeshStandardMaterial({color:tint,roughness:.4,metalness:.03})));
  });
  unit.add(plugs);

  // A segmented readout on each switch shows its power-on check and then link activity.
  const segments = 14;
  const meters = new THREE.InstancedMesh(new THREE.PlaneGeometry(.010,.026),
    new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}), segments*2);
  for (let i=0; i<meters.count; i++) {
    stamp.position.copy(point(42+(i%segments)*9.2,82+184*Math.floor(i/segments),.008));
    stamp.updateMatrix(); meters.setMatrixAt(i,stamp.matrix);
  }
  unit.add(meters);

  const leds = new THREE.InstancedMesh(new THREE.PlaneGeometry(.029,.013),
    new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),24);
  leds.name = "switch-link-lights";
  const active = new Set(connections.flatMap(([a,b]) => [a, b+12]));
  for (let i = 0; i < 24; i++) {
    stamp.position.copy(point(portX(i % 12) + 19, portY(Math.floor(i/12)) - 15, .008));
    stamp.updateMatrix(); leds.setMatrixAt(i, stamp.matrix);
  }
  unit.add(leds);
  const dark = new THREE.Color("#253c3b"), green = new THREE.Color("#90f1b7"), amber = new THREE.Color("#f2bb74");
  return (time, inView) => {
    unit.visible = inView;
    if (!inView) return;
    for (let i = 0; i < leds.count; i++) {
      const age = time - (i % 12) * .095 - Math.floor(i/12) * .32;
      const linked = active.has(i);
      const traffic = Math.sin(time * (2.6 + i % 3) + i * 1.7) > .68;
      leds.setColorAt(i, age < 0 ? dark : age < .36 ? amber : linked && !traffic ? green : dark);
    }
    for (let row=0; row<2; row++) {
      const load = 8 + 3*Math.sin(time*1.6+row*1.4) + 2*Math.sin(time*.9-row);
      const level = time<2.4 ? Math.max(0,(time-row*.2)*segments/2.2) : load;
      for (let bar=0; bar<segments; bar++)
        meters.setColorAt(row*segments+bar,bar<level ? (bar>10 ? amber : green) : dark);
    }
    meters.instanceColor.needsUpdate = true;
    leds.instanceColor.needsUpdate = true;
  };
}
