import { populateDrawer } from "/js/drawer-internals.js?v=20261127-chassis1";
import { mountFans } from "/js/cooling-fans.js?v=20261127-cooling1";
import { buildEntranceSwitch } from "/js/entrance-switch.js?v=20261126-switch1";
import { cabinet } from "/js/rack-hardware.js?v=20261126-metal1";
import * as THREE from "/vendor/three/three.module.js";

const bayNames = ["SOURCE CONTROL", "BUILD CLUSTER", "TRAFFIC SWITCH", "OBSERVABILITY", "RECOVERY"];
const bayColors = [0x82e0ee, 0xffc286, 0x83c1ff, 0x80e4c2, 0xd4afff];

const radius = 8;
const quarterTurn = radius * Math.PI / 2;
const rightStart = 9;
const rightEnd = rightStart + quarterTurn;
const leftStart = rightEnd + 12;
const leftEnd = leftStart + quarterTurn;
export const baySpacing = 14;

// Distance along the aisle is shared by the building, cables and camera.
function aisleHeading(distance) {
  const right = THREE.MathUtils.clamp((distance - rightStart) / radius, 0, Math.PI / 2);
  const left = THREE.MathUtils.clamp((distance - leftStart) / radius, 0, Math.PI / 2);
  return right - left;
}

export function aislePoint(distance, lateral = 0, height = 0, out = new THREE.Vector3()) {
  const heading = aisleHeading(distance);
  let x = 0, z = 4.5 - Math.min(distance, rightStart);
  if (distance > rightStart) {
    const angle = Math.min(distance - rightStart, quarterTurn) / radius;
    x += radius * (1 - Math.cos(angle));
    z -= radius * Math.sin(angle);
  }
  if (distance > rightEnd) x += Math.min(distance - rightEnd, leftStart - rightEnd);
  if (distance > leftStart) {
    const angle = Math.min(distance - leftStart, quarterTurn) / radius;
    x += radius * Math.sin(angle);
    z -= radius * (1 - Math.cos(angle));
  }
  if (distance > leftEnd) z -= distance - leftEnd;
  return out.set(x + lateral * Math.cos(heading), height, z + lateral * Math.sin(heading));
}

// Sweep the cross-section around the bends so there are no gaps at the corners.
function aisleSurface(scene, material, left, low, right, high) {
  const vertices = [], indices = [];
  for (let distance = -14, i = 0; distance <= 68; distance += .5, i++) {
    vertices.push(...aislePoint(distance,left,low).toArray(), ...aislePoint(distance,right,high).toArray());
    if (i) indices.push(2*i-2,2*i-1,2*i, 2*i,2*i-1,2*i+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo,material));
}

function panelTexture(draw, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// The five bays have local instrument screens. Only the nearest two refresh.
function instrumentScreens(scene) {
  const screens = bayNames.map((name, i) => {
    const texture = panelTexture(() => {},512,256);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(2.0,1.0), new THREE.MeshBasicMaterial({map:texture}));
    const distance = i*baySpacing+3.7;
    aislePoint(distance,2.82,2.35,display.position);
    display.rotation.y = -.95-aisleHeading(distance);
    scene.add(display);
    return {texture, ctx:texture.image.getContext("2d"), name, last:-Infinity};
  });
  return (time,progress,release) => screens.forEach(({texture,ctx,name,last},i) => {
    if (Math.abs(i-progress)>1.5 && last!==-Infinity || time-last<.16) return;
    screens[i].last=time;
    const accent = release?.check==="failed" && i===3 ? "#ff9e84" : "#"+bayColors[i].toString(16);
    ctx.fillStyle="#111e29";ctx.fillRect(0,0,512,256);
    ctx.strokeStyle="#537382";ctx.lineWidth=3;ctx.strokeRect(3,3,506,250);
    ctx.fillStyle=accent;ctx.font="bold 23px monospace";ctx.fillText(name,23,39);
    ctx.fillStyle="#8da4b2";ctx.font="15px monospace";
    ctx.fillText(["MAIN / COMMIT HISTORY","WORKER POOL","UPSTREAM / ROUTING","SERVICE HEALTH","RESTORE POINTS"][i],24,67);
    ctx.lineWidth=2;
    if(i===0 || i===2){
      const split=i===0?137:202;
      for(const [lane,color] of [[-1,accent],[1,"#86d1bb"]]){
        const routed = i === 0 || (release?.route === "candidate" ? lane === 1 : lane === -1);
        ctx.globalAlpha = routed ? 1 : .32;
        ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(32,158);ctx.lineTo(split,158);ctx.lineTo(split+62,158+lane*36);ctx.lineTo(471,158+lane*36);ctx.stroke();
        if (!routed) continue;
        const x=34+((time*53+lane*80+1000)%436);
        const y=158+lane*36*THREE.MathUtils.clamp((x-split)/62,0,1);
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
      if(i===2) {
        ctx.font="14px monospace";ctx.fillStyle="#d4e5e8";
        ctx.fillText("v1 / stable",350,110);ctx.fillText("v2 / candidate",350,219);
      }
    }else if(i===3){
      ctx.strokeStyle="#29404c";for(let y=100;y<230;y+=28){ctx.beginPath();ctx.moveTo(25,y);ctx.lineTo(484,y);ctx.stroke();}
      ctx.strokeStyle=accent;ctx.beginPath();
      for(let x=26;x<484;x+=3){const t=x*.045+time*2;const y=172-19*Math.sin(t)-28*Math.pow(Math.max(0,Math.sin(t*.68)),9);if(x===26)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.stroke();
    }else{
      const columns=i===1?12:4;
      for(let row=0;row<3;row++)for(let col=0;col<columns;col++){
        ctx.fillStyle=(col+row+Math.floor(time*2))%(columns+1)<columns*.76?accent:"#344c59";
        ctx.fillRect(26+col*(458/columns),99+row*39,458/columns-6,22);
      }
    }
    texture.needsUpdate=true;
  });
}

function cableTraffic(scene, racks, box, activity) {
  const links = [];
  const jacket = new THREE.MeshStandardMaterial({color:0x248082,roughness:.52});
  const standby = new THREE.MeshStandardMaterial({color:0x826b4b,roughness:.53});
  const socket = new THREE.MeshStandardMaterial({color:0x0b151e});
  const plug = new THREE.MeshStandardMaterial({color:0xb7c9cb,metalness:.35});
  const pulse = new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const packets = new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5),pulse,50);
  packets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  packets.frustumCulled = false;
  scene.add(packets);
  const marker = new THREE.Object3D();
  const color = new THREE.Color();
  const cursor = new THREE.Vector3();
  const lampPosition = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3(0,0,1);

  function endpoint(side, distance, height) {
    const row = racks[side === 1 ? 1 : 0];
    const rack = row.reduce((best,d) => Math.abs(d-distance)<Math.abs(best-distance)?d:best,row[0]);
    box(socket,side*3.055,height,rack,.09,.19,.34);
    box(plug,side*2.96,height,rack,.15,.09,.15);
    return rack;
  }
  for (let bay = 0; bay < 5; bay++) {
    for (let lane = 0; lane < 2; lane++) {
      const sourceSide = lane ? -1 : 1;
      const distance = bay * baySpacing;
      const startY = 2.65 + lane * .42;
      const endY = 2.24 + lane * .37;
      const start = endpoint(sourceSide,distance+1.3,startY);
      const end = endpoint(-sourceSide,distance+7.6+lane*1.8,endY);
      const side = sourceSide;
      const tray = 2.18 + lane * .25;
      const top = 4.4 + lane * .13;
      const mid = (start + end) / 2;
      const points = [
        aislePoint(start,side*2.90,startY), aislePoint(start+.15,side*2.63,startY-.05),
        aislePoint(start+.55,side*2.55,startY+.25), aislePoint(start+.8,side*2.52,top-.24),
        aislePoint(start+1.2,side*tray,top)
      ];
      for(let d=start+1.8;d<mid-.3;d+=.7) points.push(aislePoint(d,side*tray,top));
      points.push(aislePoint(mid,side*(tray-.18),top),aislePoint(mid+.5,0,top-.13),aislePoint(mid+.9,-side*(tray-.18),top));
      for(let d=mid+1.2;d<end-.9;d+=.7) points.push(aislePoint(d,-side*tray,top));
      points.push(aislePoint(end-.66,-side*2.53,top-.15),aislePoint(end-.4,-side*2.59,endY+.24),
        aislePoint(end-.15,-side*2.65,endY-.04),aislePoint(end,-side*2.90,endY));
      const curve = new THREE.CatmullRomCurve3(points);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve,86,.037,6,false),lane?standby:jacket));
      links.push({curve,bay,lane,sourceSide,sourceRack:start,targetRack:end,length:curve.getLength(),start:points[0],end:points.at(-1)});
    }
  }
  function light(i, point, strength, tint, tangent) {
    marker.position.copy(point);
    if (tangent) {
      marker.quaternion.setFromUnitVectors(forward,tangent);
      marker.scale.set(strength,strength,strength*3.7);
    } else {
      marker.quaternion.identity();
      marker.scale.set(strength,strength*.65,strength);
    }
    marker.updateMatrix();
    packets.setMatrixAt(i,marker.matrix);
    packets.setColorAt(i,color.setHex(tint));
  }
  let previousTime = 0;
  // Keep packets already on a wire at their original speed when routing changes.
  const flows = links.map((link,i)=>({
    phase:(i*.39) % (link.length / 4.6), transit:link.length/4.6, pause:link.lane ? 4.9 : .75, failed:false
  }));
  return (time,release) => {
    const dt = Math.min(.15,time-previousTime);
    previousTime = time;
    links.forEach(({curve,bay,lane,length,start,end},i)=>{
      const candidate = release?.route === "candidate";
      const active = lane === (candidate ? 1 : 0);
      const checking = bay === release?.chapter;
      const failed = candidate && lane === 1 && release?.check === "failed";
      const flow = flows[i];
      flow.phase += dt;
      const cycle = 2*flow.transit + flow.pause;
      if (flow.phase >= cycle) {
        flow.phase -= cycle;
        flow.transit = length / (checking ? 6.8 : 4.6);
        flow.pause = (active ? .75 : 4.9) + (i%3)*.2;
        flow.failed = failed;
      }
      const {phase,transit} = flow;
      const arrived = phase-transit;
      const link = links[i];
      const tx = activity[link.sourceSide === 1 ? 1 : 0], rx = activity[link.sourceSide === 1 ? 0 : 1];
      if (phase < .20 || (!flow.failed && phase >= 2*transit+.24 && phase < 2*transit+.46))
        tx.set(link.sourceRack,time+.33);
      if (arrived >= 0 && arrived < .25) rx.set(link.targetRack,time+.40);
      const tint = failed ? 0xff936b : lane ? 0xffc888 : 0x71edff;
      for (let n=0;n<3;n++) {
        const ack = n===2;
        const flight = ack ? arrived-.24 : phase-n*.13;
        const visible = flight>=0 && flight<transit && !(ack && flow.failed);
        if (visible) {
          const fraction = ack ? 1-flight/transit : flight/transit;
          curve.getPointAt(fraction,cursor);
          curve.getTangentAt(fraction,direction);
        }
        light(5*i+n,cursor,visible ? (ack ? .046 : .057) : 0,ack?0xb3f5bc:tint,direction);
      }
      lampPosition.copy(start); lampPosition.y+=.13;
      light(5*i+3,lampPosition,phase<.42 || (phase>2*transit && phase<2*transit+.4) ? .050:.030,tint);
      lampPosition.copy(end); lampPosition.y+=.13;
      light(5*i+4,lampPosition,arrived>=0 && arrived<.53 ? .056:.028,failed?0xff755d:0x89f2ba);
    });
    packets.instanceMatrix.needsUpdate=true;
    packets.instanceColor.needsUpdate=true;
  };
}

function aisleRackLights(scene, racks, activity) {
  const cabinets = racks.flatMap((row, index) => row.filter(d => d >= -1).map(d => ({d, side:index*2-1})));
  // Bake the diffuser and its spill into one surface so every cabinet can be lit in two draw calls.
  const washMap = panelTexture(ctx => {
    const top = ctx.createLinearGradient(0,0,0,420);
    top.addColorStop(0,"rgba(199,242,253,.52)");
    top.addColorStop(.16,"rgba(158,220,235,.29)");
    top.addColorStop(.62,"rgba(117,193,215,.08)");
    top.addColorStop(1,"rgba(117,193,215,0)");
    ctx.fillStyle=top; ctx.fillRect(0,0,256,420);
    for (const x of [8,248]) {
      const edge=ctx.createLinearGradient(x,0,x+(x<128?54:-54),0);
      edge.addColorStop(0,"rgba(155,224,241,.24)"); edge.addColorStop(1,"rgba(120,198,220,0)");
      ctx.fillStyle=edge; ctx.fillRect(x<128?x:x-54,12,54,480);
      const rail=ctx.createLinearGradient(0,12,0,492);
      rail.addColorStop(0,"rgba(202,249,255,.95)"); rail.addColorStop(.65,"rgba(164,232,247,.70)");
      rail.addColorStop(1,"rgba(164,232,247,.13)");
      ctx.fillStyle=rail; ctx.fillRect(x-1.5,12,3,480);
    }
  },256,512);
  const lensMap=panelTexture(ctx=>{
    const gradient=ctx.createRadialGradient(32,32,0,32,32,31);
    gradient.addColorStop(0,"#fff"); gradient.addColorStop(.23,"#fff");
    gradient.addColorStop(.38,"rgba(255,255,255,.74)");
    gradient.addColorStop(.62,"rgba(255,255,255,.18)"); gradient.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  },64,64);
  function layer(name,map,count) {
    const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
    }),count);
    mesh.name=name; mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage); scene.add(mesh);
    return mesh;
  }
  const rows=7, perRack=rows*3;
  const wash=layer("aisle-cabinet-light",washMap,cabinets.length);
  const leds=layer("aisle-hardware-leds",lensMap,cabinets.length*perRack);
  const position=new THREE.Object3D(),offset=new THREE.Vector3();
  const rackCenter=new THREE.Vector3(),color=new THREE.Color();
  const green=new THREE.Color("#8ae9ad"), amber=new THREE.Color("#ffc27b"), aqua=new THREE.Color("#83e4fa");
  const lenses=[];
  cabinets.forEach(({d,side},bank)=>{
    aislePoint(d,side*3.071,2.14,rackCenter);
    position.rotation.set(0,-side*Math.PI/2-aisleHeading(d),0);
    position.position.copy(rackCenter);position.scale.set(1.53,3.69,1);position.updateMatrix();
    wash.setMatrixAt(bank,position.matrix);
    for (let row=0;row<rows;row++) for(let channel=0;channel<3;channel++) {
      const i=bank*perRack+row*3+channel;
      const shelf=(bank%2)+row*2;
      const y=(.5-(8+shelf*59+48)/848)*3.69;
      const x = channel === 0 ? .61 : -.55 + ((bank+row)%4)*.14 + (channel-1)*.11;
      offset.set(x,y,.007).applyQuaternion(position.quaternion);
      position.position.copy(rackCenter).add(offset);position.scale.set(.135,.100,1);position.updateMatrix();
      leds.setMatrixAt(i,position.matrix);
      lenses.push({tint:channel===0?aqua:channel===2&&row%4===0?amber:green,
        steady:channel===0,period:1.3+((i*17)%37)*.054,phase:((i*23)%67)*.061});
    }
  });
  let previous=-1;
  return (time,distance)=>{
    if(time-previous<.095)return;
    previous=time;
    cabinets.forEach(({d,side},index)=>{
      // Lead the camera a little so the next cabinets glow before either turn.
      const near=1-THREE.MathUtils.smoothstep(Math.abs(d-distance-3),2,12);
      wash.setColorAt(index,color.setScalar(.42+near*.62));
      const receiving = (activity[side === 1 ? 1 : 0].get(d) ?? -1) > time;
      for(let n=0;n<perRack;n++){
        const i=index*perRack+n,lamp=lenses[i];
        const phase=(time+lamp.phase)%lamp.period;
        const active = phase < .27 || (phase > .55 && phase < .77);
        const linkPulse = receiving && n%3===2;
        const level = lamp.steady ? .88 : (linkPulse ? 1.65 : active ? 1.05 : .14);
        leds.setColorAt(i,color.copy(lamp.tint).multiplyScalar(level*(.68+.32*near)));
      }
    });
    wash.instanceColor.needsUpdate=true;leds.instanceColor.needsUpdate=true;
  };
}

// All five bays have a socket. Only the tray traveling into the aisle needs moving geometry.
function chapterDrawers(scene, racks, box, unit, steel, dark, casework, lamps) {
  const bays = bayNames.map((_, index) => {
    const side = index % 2 ? 1 : -1;
    const desired = index * baySpacing + 6.6;
    const row = racks[side === 1 ? 1 : 0];
    const distance = row.reduce((best, d) => Math.abs(d-desired) < Math.abs(best-desired) ? d : best);
    const y = 1.52;
    const rotation = -side * Math.PI / 2;
    box(steel, side*3, y, distance, 1.5, .42, .12, rotation);
    box(dark, side*2.92, y, distance, 1.42, .32, .09, rotation);
    box(lamps[index], side*2.86, y+.17, distance, 1.3, .025, .05, rotation);
    return {side, position:aislePoint(distance, side*2.86, y), yaw:rotation-aisleHeading(distance)};
  });
  const socket = new THREE.Group();
  const tray = new THREE.Group();
  tray.name = "chapter-drawer";
  socket.add(tray);
  scene.add(socket);
  function part(material, x, y, z, w, h, depth) {
    const mesh = new THREE.Mesh(unit,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,depth);
    tray.add(mesh);
    return mesh;
  }
  part(steel,0,-.116,-.72,1.33,.036,1.47);
  for (const x of [-.65,.65]) part(casework,x,-.018,-.72,.034,.16,1.46);
  part(casework,0,-.02,-1.435,1.30,.16,.035);
  const animateInternals = populateDrawer(tray,unit);
  const trackLights = [];
  for (const x of [-.67,.67]) {
    part(steel,x,-.075,-.70,.032,.065,1.48);
    trackLights.push(part(lamps[0],x,.084,-.70,.026,.027,1.38));
  }
  part(dark,0,0,.01,1.39,.29,.08);
  for (const x of [-.59,.59]) {
    part(steel,x,0,.075,.09,.18,.08);
    part(steel,x,-.008,.122,.12,.043,.04);
  }
  const beacon = part(lamps[0],0,.095,.058,.94,.022,.02);
  const anchor = new THREE.Vector3();
  return (index, extension, focus, time) => {
    const bay = bays[index];
    socket.position.copy(bay.position);
    socket.rotation.y = bay.yaw;
    socket.visible = extension > .001;
    if (socket.visible) animateInternals(time,index);
    tray.position.z = extension * 1.42;
    beacon.material = lamps[index];
    for (const light of trackLights) light.material = lamps[index];
    socket.localToWorld(focus.set(0,.12,.74));
    anchor.set(0,.12,.07);
    tray.localToWorld(anchor);
    return anchor;
  };
}

export function buildServerRoom(scene) {
  const batches = new Map();
  const unit = new THREE.BoxGeometry();
  const transform = new THREE.Object3D();
  function box(material,x,y,distance,w,h,depth,rotation=0,along=0) {
    aislePoint(distance,x,y,transform.position);
    // "along" stays rigid relative to this rack, even on the inside of a bend.
    const heading = aisleHeading(distance);
    transform.position.x += along * Math.sin(heading);
    transform.position.z -= along * Math.cos(heading);
    transform.scale.set(w,h,depth);
    transform.rotation.set(0,rotation-heading,0);
    transform.updateMatrix();
    if (!batches.has(material)) batches.set(material,[]);
    batches.get(material).push(transform.matrix.clone());
  }
  const metal = color => new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.22,side:THREE.DoubleSide});
  const lamp = color => new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide});
  const steel=metal(0x627580), casework=metal(0x293d4a), dark=metal(0x132531), floor=metal(0x40515b);
  const white=lamp(0xd5f3ff), amber=lamp(0xffbd75);
  const faces = [0, 2, 4].map(variant => new THREE.MeshStandardMaterial({
    map: panelTexture(ctx => cabinet(ctx, 448, 848, variant), 448, 848),
    roughness: .53, metalness: .15
  }));
  const zoneLights=bayColors.map(lamp);
  aisleSurface(scene,floor,-5.85,0,5.85,0);
  aisleSurface(scene,dark,5.85,5.65,-5.85,5.65);
  const racks=[[],[]];
  const fanMounts=[];
  for (const side of [-1,1]) {
    aisleSurface(scene,casework,side*5.8,0,side*5.8,5.65);
    aisleSurface(scene,steel,side*2.85,5.1,side*2.52,5.1);
    aisleSurface(scene,white,side*2.68,5.09,side*2.61,5.09);
    aisleSurface(scene,steel,side*2.61,.014,side*2.49,.014);
    aisleSurface(scene,white,side*2.575,.025,side*2.54,.025);
    // Lay out rigid racks at equal physical intervals on each side of each bend.
    let previous=aislePoint(-13,side*4.03), spacing=2.1;
    for (let d=-13;d<67;d+=.08) {
      const center=aislePoint(d,side*4.03);
      spacing+=center.distanceTo(previous);
      previous=center;
      if (spacing<2.1) continue;
      spacing-=2.1;
      racks[side===1?1:0].push(d);
      const zone=THREE.MathUtils.clamp(Math.round(d/baySpacing),0,4);
      box(casework,side*4.03,2.12,d,1.82,4.12,1.70);
      box(faces[(racks[side===1?1:0].length+zone)%faces.length],side*3.10,2.14,d,1.53,3.69,.045,-side*Math.PI/2);
      // Three impellers share a recessed service tray between the drive shelves.
      const trayY = 3.35 - (racks[side===1?1:0].length%3)*.51;
      const yaw = -side*Math.PI/2 - aisleHeading(d);
      box(dark,side*3.047,trayY,d,1.44,.37,.09,-side*Math.PI/2);
      const front = aislePoint(d,side*2.997,trayY);
      for (const offset of [-.42,0,.42])
        fanMounts.push({x:front.x+offset*Math.cos(yaw),y:trayY,z:front.z-offset*Math.sin(yaw),yaw,size:.31});
      for (const edge of [-.79, .79]) {
        box(steel,side*3.06,2.13,d,.085,3.91,.045,0,edge);
      }
      // A handle stands off the door; its two feet cast a dark reveal behind it.
      box(dark,side*3.045,2.25,d,.09,.49,.095,0,.71);
      for (const y of [2.05, 2.45]) box(steel,side*2.985,y,d,.13,.046,.052,0,.71);
      box(steel,side*2.92,2.25,d,.045,.44,.052,0,.71);
      box(dark,side*3.10,.22,d,.09,.19,1.55);
      box(zoneLights[zone],side*3.055,3.98,d,.028,.035,1.44);
    }
  }
  for(let d=-12;d<68;d+=1.85) box(dark,0,.009,d,11.6,.015,.018);
  for(let d=-12;d<68;d+=5.55) {
    box(steel,0,5.29,d,11.6,.21,.37);
    box(white,0,5.16,d,2.55,.035,.16);
  }
  for (let i=0;i<5;i++) {
    const distance=5.5+i*baySpacing;
    const tint=zoneLights[i];
    for(const side of [-1,1]) {
      box(steel,side*2.88,2.5,distance,.24,5,.39);
      box(tint,side*2.74,2.52,distance,.03,4.96,.09);
    }
    box(casework,0,4.83,distance,5.87,.52,.44);
    box(tint,0,4.54,distance,5.77,.038,.12);
    const sign=panelTexture(ctx=>{
      ctx.fillStyle="#172633";ctx.fillRect(0,0,768,64);
      ctx.fillStyle="#e8f4ee";ctx.font="500 33px monospace";ctx.textAlign="center";
      ctx.fillText("0"+(i+1)+"    /    "+bayNames[i],384,43);
    },768,64);
    box(new THREE.MeshBasicMaterial({map:sign}),0,4.82,distance-.24,3.5,.32,.02);
  }
  // A physical opening lets the camera pass between the two sliding leaves.
  const doorLeaves = [];
  for (const side of [-1,1]) {
    box(steel,side*3.76,2.78,67.8,4.08,5.56,.36);
    box(amber,side*1.74,2.02,67.56,.055,4.04,.07);
    const leaf = new THREE.Group();
    leaf.name = side < 0 ? "projects-door-left" : "projects-door-right";
    aislePoint(68,side*.86,0,leaf.position);
    scene.add(leaf);
    const panel = new THREE.Mesh(unit,dark);
    panel.position.y = 2.02;
    panel.scale.set(1.72,4.04,.18);
    leaf.add(panel);
    const windowStrip = new THREE.Mesh(unit,white);
    windowStrip.position.set(0,3,.103);
    windowStrip.scale.set(1.18,.065,.025);
    leaf.add(windowStrip);
    doorLeaves.push({leaf,side,closedX:leaf.position.x});
  }
  box(steel,0,4.85,67.8,3.46,1.62,.36);
  box(amber,0,4.05,67.56,3.53,.055,.07);
  const daylight = new THREE.MeshBasicMaterial({color:0xfff3db, toneMapped:false, fog:false});
  box(daylight,0,2.4,71.8,12,9,.15);
  const spill = new THREE.PointLight(0xffdcab,0,14,2);
  spill.name = "projects-door-light";
  aislePoint(67.2,0,2.8,spill.position);
  scene.add(spill);
  const activity=[new Map(),new Map()];
  const spinFans=mountFans(scene,fanMounts);
  const animateLights=aisleRackLights(scene,racks,activity);
  const animateTraffic=cableTraffic(scene,racks,box,activity);
  const moveDrawer=chapterDrawers(scene,racks,box,unit,steel,dark,casework,zoneLights);
  for (const [material,matrices] of batches) {
    const mesh=new THREE.InstancedMesh(unit,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    scene.add(mesh);
  }
  const entranceRack = racks[1].reduce((a,b) => Math.abs(a+4) < Math.abs(b+4) ? a : b);
  const animateSwitch = buildEntranceSwitch(scene, aislePoint(entranceRack,2.98,2.53));
  const updateDisplays=instrumentScreens(scene);
  return (time,release,progress,exitTime,entranceMix,chapter,extension,drawerFocus) => {
    const opening = THREE.MathUtils.smoothstep(exitTime,.16,.64);
    for (const {leaf,side,closedX} of doorLeaves) {
      leaf.position.x = closedX + side * 1.78 * opening;
    }
    spill.intensity = 85 * opening;
    updateDisplays(time,progress,release);
    animateSwitch(time, entranceMix > .001);
    animateTraffic(time,release);
    animateLights(time,progress*baySpacing);
    spinFans(time,release?.route==="candidate" ? 1 : .12);
    return moveDrawer(chapter,extension,drawerFocus,time);
  };
}
