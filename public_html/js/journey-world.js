import * as THREE from "/vendor/three/three.module.js";
import { mountRobots } from "/js/maintenance-robots.js?v=20261203-crew1";
import { buildServerRoom, aislePoint, baySpacing } from "/js/server-room.js?v=20261127-chassis1";

export function buildJourney(canvas, onLost, onRestored, onSceneRendered, presentDrawer) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x152737);
  scene.fog = new THREE.FogExp2(0x203646, .028);
  const camera = new THREE.PerspectiveCamera(57, 1, .085, 96);
  const destination = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const destinationTarget = new THREE.Vector3();
  const drawerFocus = new THREE.Vector3();
  const animateRoom = buildServerRoom(scene);
  const crew=mountRobots(scene,10,(i,u,out)=>{
    const bay=Math.floor(i/2), side=bay%2 ? 1:-1;
    const rear=i%2;
    const start=rear ? (bay===4 ? 8.2:13.1):7.8;
    return aislePoint(bay*baySpacing+start+u*(rear ? 3:2.1),
      side*(rear ? .9-2.2*u:1.75+.50*u),.004,out);
  },(i,u,walkYaw,direction)=>{
    const side=(Math.floor(i/2)%2 ? 1:-1)*(i%2 ? -1:1);
    return walkYaw+(direction<0 ? Math.PI:0)-side*Math.PI/2;
  });
  scene.add(new THREE.HemisphereLight(0xd7f5ff, 0x8a969d, 1.8));
  const key = new THREE.DirectionalLight(0xc9f0ff, 2.1);
  key.position.set(-3, 7, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc084, 1.1);
  rim.position.set(5, 2, -9);
  scene.add(rim);
  const rendered = new Set();
  let frame = 0;
  let lastFrame = 0;
  let elapsed = 0;
  let progress = 0;
  let cameraDistance = 0;
  let chapterProgress = 0;
  let opening = 0;
  let entranceMix = 0;
  let exitTime = null;
  let exitStart = 0;
  let initialized = false;
  let pointer = { x: 0, y: 0 };
  let motion = true;
  let welcome = false;
  let lost = false;
  let compact = false;
  let release;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let sampling = 0;
  let totalFrameTime = 0;

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    width = clientWidth;
    height = clientHeight;
    compact = width <= 720;
    camera.aspect = width / height;
    camera.fov = compact ? 68 : 57;
    camera.updateProjectionMatrix();
    frameChapter();

    pixelRatio = Math.min(devicePixelRatio || 1, compact ? 1.2 : 1.45, Math.sqrt(2100000 / (width * height)));
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    sampling = totalFrameTime = 0;
    requestRender();
  }

  const entrancePosition = new THREE.Vector3();
  const entranceTarget = new THREE.Vector3();
  function frameChapter() {
    const stage = cameraDistance / baySpacing;
    aislePoint(cameraDistance, .36 * Math.sin(stage*1.5), 1.83 + .09*Math.sin(stage*2), destination);
    aislePoint(cameraDistance + 5.6, compact ? .12 : .45, 2.14, destinationTarget);
    entrancePosition.set(compact ? 1.85 : 1.78, compact ? 2.37 : 2.66, compact ? 9.64 : 10.14);
    const pullback = 1 - THREE.MathUtils.smootherstep(elapsed, .15, 3.2);
    entrancePosition.x += pullback * .16;
    entrancePosition.z -= pullback * .12;
    entranceTarget.set((compact ? 2.94 : 2.72) + pointer.x*.045, (compact ? 2.31 : 2.47) + pointer.y*.035, compact ? 8.96 : 8.54);
    destination.lerp(entrancePosition, entranceMix);
    destinationTarget.lerp(entranceTarget, entranceMix);
  }

  function adaptResolution(delta) {
    if (!lastFrame || delta > 150) return;
    totalFrameTime += delta;
    if (++sampling < 48) return;
    if (totalFrameTime / sampling > 24 && pixelRatio > .73) {
      pixelRatio = Math.max(.72, pixelRatio * .83);
      renderer.setPixelRatio(pixelRatio);
    }
    sampling = totalFrameTime = 0;
  }

  function draw(now) {
    frame = 0;
    if (lost || !motion || document.hidden) return;
    const delta = lastFrame ? now - lastFrame : 1000 / 60;
    adaptResolution(delta);
    lastFrame = now;
    const seconds = Math.min(delta, 55) / 1000;
    elapsed += seconds;
    const blend = initialized ? 1 - Math.exp(-Math.min(delta,150)*.006) : 1;
    initialized = true;
    // Follow the scroll even on a fast swipe. Ease along the aisle itself so a
    // chapter jump follows the bends instead of cutting through a cabinet.
    chapterProgress = THREE.MathUtils.damp(chapterProgress,progress,12,Math.min(delta,150)/1000);
    const chapter = Math.min(4, Math.round(chapterProgress));
    // Slow down near each rack while retaining at least 45% of cruising speed.
    const cycle = 2*Math.PI;
    const travel = chapterProgress - .55*Math.sin(cycle*chapterProgress)/cycle;
    if (exitTime === null) cameraDistance = travel*baySpacing + 2.5;
    else cameraDistance = THREE.MathUtils.lerp(exitStart,70.4,THREE.MathUtils.smootherstep(exitTime,0,1));
    entranceMix += ((welcome ? 1 : 0)-entranceMix)*blend;
    opening = THREE.MathUtils.clamp(opening + (welcome || exitTime !== null ? -1 : 1)*seconds/1.8,0,1);
    const distance = Math.abs(chapterProgress-chapter);
    const sequence = Math.min(opening,1-THREE.MathUtils.smoothstep(distance,.085,.45));
    const extension = THREE.MathUtils.smoothstep(sequence,.07,.57);
    const reveal = THREE.MathUtils.smoothstep(sequence,.59,1);
    const framing = (1-THREE.MathUtils.smootherstep(distance,.17,.47))*(1-entranceMix)
      * (1-THREE.MathUtils.smoothstep(exitTime ?? 0,0,.35));
    frameChapter();
    const pin = animateRoom(elapsed, release, cameraDistance / baySpacing, exitTime ?? 0, entranceMix, chapter, extension, drawerFocus);
    // Frame a fixed point between the socket and the extended handle. Tracking
    // the moving handle would cancel much of its visible travel on screen.
    destination.y += 1.06*framing;
    destinationTarget.lerp(drawerFocus,framing*(compact ? .98 : .66));
    destinationTarget.y -= framing*(compact ? .96 : .42);
    camera.position.copy(destination);
    lookTarget.copy(destinationTarget);
    camera.lookAt(lookTarget);
    crew.tick(seconds,camera);
    renderer.render(scene, camera);
    pin.project(camera);
    presentDrawer(chapter, reveal, (pin.x+1)*width/2, (1-pin.y)*height/2, width, height);
    markRendered(welcome ? "network" : "journey");
    requestRender();
  }

  function markRendered(name) {
    if (rendered.has(name)) return;
    rendered.add(name);
    onSceneRendered(name);
  }

  function requestRender() {
    if (!frame && !lost && motion && !document.hidden) frame = requestAnimationFrame(draw);
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    lost = true;
    rendered.clear();
    onLost();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    resize();
    onRestored();
  });
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener("click",event=>{
    if (!motion || welcome || lost || exitTime!==null || !event.detail ||
        event.target.closest("a,button,summary,dialog,input,select,textarea,.chapter-copy,.featured-work,.journey-footer") ||
        document.body.classList.contains("reading-feature")) return;
    crew.greet(event,camera,canvas);
  });
  document.addEventListener("visibilitychange", () => {
    lastFrame = 0;
    requestRender();
  });
  resize();

  return {
    get available() { return !lost; },
    setWelcome(open) {
      welcome = open;
      requestRender();
    },
    setMotion(enabled) {
      motion = enabled;
      lastFrame = 0;
      requestRender();
    },
    setRelease(step) {
      release = step;
      requestRender();
    },
    setExit(value) {
      if (exitTime === null && value !== null) exitStart = cameraDistance;
      exitTime = value;
      requestRender();
    },
    setProgress(value) {
      progress = THREE.MathUtils.clamp(value, 0, 4.5);
      requestRender();
    },
    setPointer(cursor) {
      pointer = cursor;
      requestRender();
    }
  };
}

