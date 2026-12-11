import * as THREE from "/vendor/three/three.module.js";

// A swept, pitched blade changes its highlight as it turns under the room lights.
function impeller() {
  const vertices = [], indices = [];
  for (let blade = 0; blade < 7; blade++) {
    const start = vertices.length / 3;
    for (let ring = 0; ring <= 4; ring++) {
      const u = ring / 4, radius = .10 + .34 * u;
      for (let edge = 0; edge <= 2; edge++) {
        const v = edge / 2;
        const angle = blade * Math.PI * 2 / 7 + .63*u + (.44+.24*u)*v;
        const depth = .055 + .047*(v-.5)*(1-.4*u) + .018*Math.sin(v*Math.PI);
        vertices.push(Math.cos(angle)*radius, Math.sin(angle)*radius, depth);
        if (ring < 4 && edge < 2) {
          const a = start + ring*3 + edge;
          indices.push(a,a+3,a+1, a+3,a+4,a+1);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

function guardTexture() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d");
  const metal=ctx.createLinearGradient(0,0,180,256);
  metal.addColorStop(0,"#a2acab");metal.addColorStop(.18,"#637174");metal.addColorStop(.7,"#303d43");metal.addColorStop(1,"#87938f");
  ctx.fillStyle=metal;ctx.fillRect(0,0,256,256);
  ctx.globalCompositeOperation="destination-out";
  ctx.beginPath();ctx.arc(128,128,115,0,Math.PI*2);ctx.fill();
  ctx.globalCompositeOperation="source-over";
  for(const r of [34,58,83,108,115]){
    ctx.beginPath();ctx.arc(128,129,r,0,Math.PI*2);ctx.strokeStyle="#172126";ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();ctx.arc(128,127,r,0,Math.PI*2);ctx.strokeStyle=metal;ctx.lineWidth=2.6;ctx.stroke();
  }
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.45;
    ctx.strokeStyle="#4b565a";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(128,128);
    ctx.lineTo(128+Math.cos(a)*115,128+Math.sin(a)*115);ctx.stroke();
  }
  const hub=ctx.createRadialGradient(121,118,3,128,128,29);
  hub.addColorStop(0,"#727e7e");hub.addColorStop(.74,"#465359");hub.addColorStop(1,"#202c30");
  ctx.fillStyle=hub;ctx.beginPath();ctx.arc(128,128,28,0,Math.PI*2);ctx.fill();
  for(const x of [16,240])for(const y of [16,240]){
    ctx.fillStyle="#192025";ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#a2abad";ctx.fillRect(x-4,y-1,8,2);
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function mountFans(parent, mounts) {
  const phase = {value:0};
  const geometry=impeller();
  const variation=new Float32Array(mounts.length*2);
  mounts.forEach((m,i)=>{
    variation[i*2]=.84+((i*17)%19)*.023;
    variation[i*2+1]=i*2.39996;
  });
  geometry.setAttribute("fanMotion",new THREE.InstancedBufferAttribute(variation,2));
  const blades=new THREE.MeshStandardMaterial({color:0x57666a,roughness:.42,metalness:.36,side:THREE.DoubleSide});
  blades.onBeforeCompile=shader=>{
    shader.uniforms.fanPhase=phase;
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nuniform float fanPhase; attribute vec2 fanMotion;")
      .replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        float a=fanPhase*fanMotion.x+fanMotion.y;
        mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
        objectNormal.xy=spin*objectNormal.xy;`)
      .replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed.xy=spin*transformed.xy;");
  };
  const plane=new THREE.PlaneGeometry();
  const bezel=new THREE.MeshStandardMaterial({map:guardTexture(),alphaTest:.3,roughness:.53,metalness:.20});
  const layers=[
    [new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial({color:0x101a20}),mounts.length),0],
    [new THREE.InstancedMesh(geometry,blades,mounts.length),.006],
    [new THREE.InstancedMesh(plane,bezel,mounts.length),.102]
  ];
  layers[1][0].name="cooling-impellers";
  const stamp=new THREE.Object3D();
  function place(m,i,travel){
    stamp.rotation.set(0,m.yaw || 0,0);
    stamp.scale.set(m.size,m.size*(m.heightScale || 1),m.size);
    for(const [mesh,depth] of layers){
      stamp.position.set(m.x,m.y,m.z+travel);
      stamp.translateZ(depth*m.size);stamp.updateMatrix();
      mesh.setMatrixAt(i,stamp.matrix);
    }
  }
  mounts.forEach((m,i)=>place(m,i,0));
  for(const [mesh] of layers){
    mesh.computeBoundingSphere();
    // A project drawer travels less than one world unit beyond its closed bounds.
    mesh.boundingSphere.radius+=1;parent.add(mesh);
  }
  const moving=mounts.map((mount,index)=>({mount,index,last:0})).filter(row=>row.mount.drawer);
  let last=0, speed=2.5;
  return (seconds,load=0)=>{
    const dt=Math.min(.16,Math.max(0,seconds-last));last=seconds;
    speed+=(2.5+1.8*load-speed)*(1-Math.exp(-dt*1.7));
    phase.value+=dt*speed;
    let changed=false;
    for(const row of moving){
      const z=row.mount.drawer.position.z;
      if(z!==row.last){place(row.mount,row.index,z);row.last=z;changed=true;}
    }
    if(changed)for(const [mesh] of layers)mesh.instanceMatrix.needsUpdate=true;
  };
}
