import * as THREE from "/vendor/three/three.module.js";

// A bevel catches the room lights on the enamel shells, boots and visor.
function shellGeometry() {
  const geo = new THREE.BoxGeometry(1,1,1,4,4,4);
  const p = geo.attributes.position, normal = geo.attributes.normal;
  const v = new THREE.Vector3(), core = new THREE.Vector3();
  for (let i=0;i<p.count;i++) {
    v.fromBufferAttribute(p,i);
    core.copy(v).clampScalar(-.31,.31);
    v.sub(core).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
    v.multiplyScalar(.19).add(core);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  return geo;
}

// sample(index, routePosition, out) traces a floor route. Each worker owns its
// patrol clock so greeting one does not interrupt its neighbours.
export function mountRobots(scene, count, sample, workHeading) {
  const steel=0x344952, enamel=0xf4e8cc, glass=0x152d37, lamp=0xa4fff0;
  const accents=[0xf0a558,0x79bbba,0xe9b968,0x94b9cf];
  const parts=[], robots=[];
  function joint(parent,x,y,z) {
    const node=new THREE.Object3D();
    node.position.set(x,y,z);parent.add(node);
    return node;
  }
  function add(parent,color,x,y,z,w,h,d) {
    const node=joint(parent,x,y,z);
    node.scale.set(w,h,d);
    parts.push({node,color});
    return node;
  }
  for(let i=0;i<count;i++) {
    const root=new THREE.Object3D(), accent=accents[i%accents.length];
    const body=joint(root,0,.47,0);
    add(body,enamel,0,.04,0,.36,.29,.26);
    add(body,accent,0,.02,-.15,.28,.24,.12);
    add(body,steel,0,-.10,0,.28,.095,.22);
    add(body,accent,0,.035,.135,.24,.075,.024);
    const head=joint(body,0,.21,.005);
    add(head,enamel,0,.08,0,.43,.27,.32);
    add(head,glass,0,.085,.152,.37,.18,.045);
    for(const side of [-1,1]) {
      add(head,lamp,side*.085,.092,.18,.049,.064,.018);
      add(head,accent,side*.21,.06,-.01,.047,.115,.14);
    }
    add(head,steel,-.125,.25,-.05,.028,.11,.028);
    add(head,lamp,-.125,.308,-.05,.052,.048,.052);
    const legs=[], arms=[];
    for(const side of [-1,1]) {
      const hip=joint(root,side*.103,.36,0);
      add(hip,steel,0,-.075,0,.092,.17,.105);
      const knee=joint(hip,0,-.15,0);
      add(knee,enamel,0,-.075,0,.116,.16,.12);
      add(knee,steel,0,-.158,.037,.14,.09,.20);
      legs.push({hip,knee});
      const shoulder=joint(body,side*.211,.129,0);
      add(shoulder,accent,0,-.054,0,.118,.13,.13);
      const elbow=joint(shoulder,0,-.125,0);
      add(elbow,enamel,0,-.069,0,.093,.15,.108);
      add(elbow,steel,0,-.158,.01,.112,.092,.104);
      arms.push({shoulder,elbow});
    }
    const scanner=arms[0].elbow;
    add(scanner,accent,0,-.159,.076,.115,.075,.09);
    add(scanner,lamp,0,-.153,.125,.066,.03,.015);
    robots.push({root,body,head,legs,arms,position:.15+((i*.37+.27)% .72),
      direction:i%2 ? -1:1, stride:i*1.8, wait:0, wave:0, nextHi:5+Math.random()*12, yaw:null});
  }
  // All articulated parts share a single draw call, including moving limbs.
  const mesh=new THREE.InstancedMesh(shellGeometry(),new THREE.MeshStandardMaterial({
    roughness:.46,metalness:.27
  }),parts.length);
  mesh.name="maintenance-crew";mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const tint=new THREE.Color();
  parts.forEach(({color},i)=>mesh.setColorAt(i,tint.setHex(color)));
  scene.add(mesh);
  const shadowCanvas=document.createElement("canvas");
  shadowCanvas.width=shadowCanvas.height=32;
  const ctx=shadowCanvas.getContext("2d"), grad=ctx.createRadialGradient(16,16,1,16,16,16);
  grad.addColorStop(0,"rgba(0,0,0,.48)");grad.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=grad;ctx.fillRect(0,0,32,32);
  const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false
  }),count);
  shadows.frustumCulled=false;scene.add(shadows);
  const stamp=new THREE.Object3D();stamp.rotation.x=-Math.PI/2;stamp.scale.set(.77,.55,1);
  const ahead=new THREE.Vector3(), clip=new THREE.Frustum(), viewProjection=new THREE.Matrix4();
  const bounds=new THREE.Sphere(new THREE.Vector3(),.67);
  const owners=new Uint16Array(parts.length);
  const partsPerRobot=parts.length/count;
  function tick(dt,camera) {
    camera.updateMatrixWorld();
    clip.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let drawn=0,colorsChanged=false;
    for(const [i,r] of robots.entries()){
      if(r.wave>0)r.wave=Math.max(0,r.wave-dt);
      else if((r.nextHi-=dt)<=0){r.wave=1.8;r.nextHi=14+Math.random()*17;}
      else if(r.wait>0)r.wait=Math.max(0,r.wait-dt);
      else {
        r.position+=r.direction*dt*(.12+(i%3)*.012);
        r.stride+=dt*8;
        if(r.position>=1 || r.position<=0){
          r.position=THREE.MathUtils.clamp(r.position,0,1);
          r.direction*=-1;r.wait=2.1+(i%3)*.6;
        }
      }
      sample(i,r.position,r.root.position);
      sample(i,r.position+r.direction*.001,ahead);
      const pos=r.root.position;
      bounds.center.copy(pos);bounds.center.y+=.45;
      if(!clip.intersectsSphere(bounds) || camera.position.distanceToSquared(pos)>30*30)continue;
      const walkYaw=Math.atan2(ahead.x-pos.x,ahead.z-pos.z);
      const yaw=r.wave>0 ? Math.atan2(camera.position.x-pos.x,camera.position.z-pos.z)
        : r.wait>0 ? workHeading(i,r.position,walkYaw,r.direction) : walkYaw;
      const delta=yaw-(r.yaw??yaw);
      r.yaw=(r.yaw??yaw)+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*7));
      r.root.rotation.y=r.yaw;
      const step=r.wait>0||r.wave>0 ? 0:Math.sin(r.stride);
      const salute=Math.max(0,Math.min(1,r.wave*4,(1.8-r.wave)*5));
      r.body.position.y=.47+.025*Math.abs(step);
      r.head.rotation.x=r.wait>0 && !r.wave ? .17+.1*Math.sin(r.wait*4):-.06;
      for(let j=0;j<2;j++){
        const phase=step*(j?1:-1);
        r.legs[j].hip.rotation.x=.49*phase;
        r.legs[j].knee.rotation.x=.34*Math.max(0,-phase);
        r.arms[j].shoulder.rotation.x=-.38*phase;
        r.arms[j].shoulder.rotation.z=j ? .10+salute*(2.31+.28*Math.sin(r.wave*14)):-.10;
        r.arms[j].elbow.rotation.x=-.18-(j===0 && r.wait>0 && !r.wave ? 1+.24*Math.sin(r.wait*5):0);
      }
      r.root.updateMatrixWorld(true);
      for(let part=0;part<partsPerRobot;part++){
        const slot=drawn*partsPerRobot+part;
        const source=parts[i*partsPerRobot+part];
        mesh.setMatrixAt(slot,source.node.matrixWorld);
        if(owners[slot]!==i){
          mesh.setColorAt(slot,tint.setHex(source.color));
          colorsChanged=true;
        }
        owners[slot]=i;
      }
      stamp.position.set(pos.x,.033,pos.z);stamp.updateMatrix();shadows.setMatrixAt(drawn++,stamp.matrix);
    }
    mesh.count=drawn*partsPerRobot;shadows.count=drawn;
    if(colorsChanged)mesh.instanceColor.needsUpdate=true;
    mesh.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
    // Raycasting uses this world-space bound even when frustum culling is off.
    mesh.boundingSphere=null;
  }
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function greet(event,camera,canvas) {
    const rect=canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    if(Math.abs(pointer.x)>1 || Math.abs(pointer.y)>1)return false;
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObject(mesh,false)[0];
    if(!hit)return false;
    const r=robots[owners[hit.instanceId]];
    r.wave=1.8;r.nextHi=14+Math.random()*17;
    return true;
  }
  return {tick,greet};
}
