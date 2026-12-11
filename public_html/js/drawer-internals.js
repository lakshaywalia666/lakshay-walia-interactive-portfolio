import * as THREE from "/vendor/three/three.module.js";
import { mountFans } from "/js/cooling-fans.js?v=20261127-cooling1";

function motherboardMap() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#194f41";
  ctx.fillRect(0,0,512,512);
  // Parallel signal traces bend together into the DIMM sockets and PCIe riser.
  for (const [x,y,dx,dy] of [[22,48,61,85],[166,50,54,65],[258,312,68,42],[72,380,88,-61],[343,31,41,34]]) {
    for (let lane=0;lane<14;lane++) {
      const start = x+lane*3;
      ctx.strokeStyle = lane%4 ? "#397663" : "#598a70";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(start,y); ctx.lineTo(start,y+dy);
      ctx.lineTo(start+dx,y+dy+dx); ctx.lineTo(start+dx,y+dy+dx+32); ctx.stroke();
      ctx.fillStyle = "#a5a485"; ctx.fillRect(start+dx-1,y+dy+dx+32,2.5,2.5);
    }
  }
  for (let row=0;row<9;row++) for (let col=0;col<13;col++) {
    const x=14+col*38+(row%3)*4, y=14+row*58;
    ctx.fillStyle="#a7b1a1";ctx.fillRect(x,y,8,3);
    ctx.fillStyle=(col+row)%3 ? "#58574b" : "#bc9d70";ctx.fillRect(x+2,y,4,3);
  }
  ctx.font="bold 10px monospace"; ctx.fillStyle="#cfdbca";
  ctx.fillText("CPU0",145,362);ctx.fillText("DIMM A1",15,142);ctx.fillText("PCIe",329,389);
  // Contact shadows sit underneath the socket, cooler and memory rails.
  ctx.shadowColor="#08251f";ctx.shadowBlur=8;ctx.fillStyle="#123d32";
  ctx.fillRect(95,199,132,119);ctx.fillRect(332,101,150,325);
  for(const x of [25,57,265,296]) ctx.fillRect(x,182,7,167);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function populateDrawer(tray, unit) {
  const board=new THREE.Mesh(new THREE.PlaneGeometry(1.24,1.34),
    new THREE.MeshStandardMaterial({map:motherboardMap(),roughness:.72,metalness:.12}));
  board.name="drawer-motherboard";
  board.rotation.x=-Math.PI/2;board.position.set(0,-.081,-.73);tray.add(board);

  // Batch the stationary hardware; the entire assembly travels with the chassis.
  const stamp=new THREE.Object3D();
  const batches=new Map();
  const polymer=new THREE.MeshStandardMaterial({roughness:.76,metalness:.08});
  const alloy=new THREE.MeshStandardMaterial({roughness:.40,metalness:.46});
  const cylinder=new THREE.CylinderGeometry(1,1,1,12);
  function piece(geometry,material,color,x,y,z,w,h,d) {
    stamp.position.set(x,y,z);stamp.scale.set(w,h,d);stamp.updateMatrix();
    if (!batches.has(material)) batches.set(material,new Map());
    const shapes=batches.get(material);
    if (!shapes.has(geometry)) shapes.set(geometry,[]);
    shapes.get(geometry).push({matrix:stamp.matrix.clone(),color});
  }
  function box(material,color,x,y,z,w,h,d) {
    piece(unit,material,color,x,y,z,w,h,d);
  }
  const ink=0x182128, silver=0xc0c9cb, copper=0xc67e47;
  // CPU package, retention frame, copper cold plate and exposed aluminum fins.
  box(polymer,ink,-.22,-.059,-.69,.36,.04,.39);
  box(alloy,silver,-.22,-.034,-.69,.34,.022,.36);
  box(alloy,copper,-.22,-.011,-.69,.305,.026,.31);
  for(let i=0;i<12;i++)
    box(alloy,i%3===0 ? 0xc8d2d5 : 0x97a8ad,-.355+i*.0245,.060,-.69,.012,.142,.30);
  for(const z of [-.80,-.59]) {
    box(alloy,copper,-.22,.115,z,.31,.027,.026);
    for(const x of [-.374,-.066]) box(alloy,copper,x,.056,z,.022,.13,.026);
  }
  for(const x of [-.38,-.06]) for(const z of [-.86,-.52])
    piece(cylinder,alloy,silver,x,-.016,z,.016,.018,.016);
  // Four upright ECC memory modules with chips on both faces and end latches.
  for(const x of [-.555,-.477,.025,.103]) {
    box(polymer,ink,x,-.053,-.68,.040,.045,.52);
    box(polymer,0x287648,x,.018,-.68,.016,.135,.45);
    for(const side of [-1,1]) for(let chip=0;chip<8;chip++)
      box(polymer,0x20292b,x+side*.012,.024,-.87+chip*.054,.009,.072,.040);
    for(const side of [-1,1])
      box(polymer,0xc4ccb9,x+side*.018,.015,-.66,.002,.048,.10);
    for(const z of [-.922,-.438]) box(polymer,0xd2d2bc,x,-.005,z,.047,.071,.032);
  }
  // A low-profile GPU lies parallel to the board on a right-angle PCIe riser.
  box(polymer,ink,.196,-.037,-.72,.048,.082,.62);
  box(polymer,0x305441,.39,.005,-.73,.39,.026,.89);
  box(alloy,0x49585d,.39,.039,-.73,.36,.052,.86);
  for(let i=0;i<20;i++) box(alloy,silver,.39,.052,-1.12+i*.041,.38,.047,.014);
  box(polymer,0x333f45,.39,.084,-.73,.34,.039,.83);
  for(const x of [.216,.567]) box(alloy,0x99a6aa,x,.088,-.73,.019,.052,.85);
  const fanDeck=new THREE.Group();
  fanDeck.name="drawer-gpu-cooler";
  fanDeck.rotation.x=-Math.PI/2;fanDeck.position.y=.105;tray.add(fanDeck);
  const spinGPU=mountFans(fanDeck,[-.54,-.92].map(z=>({x:.39,y:-z,z:0,size:.30})));

  // Power delivery along the back edge, a plugged power loom and front diagnostics.
  for(let i=0;i<6;i++) {
    const x=-.52+i*.115;
    box(polymer,0x474f50,x,-.051,-1.11,.073,.055,.083);
    piece(cylinder,alloy,0x647880,x,-.033,-1.21,.032,.090,.032);
    piece(cylinder,alloy,silver,x,.014,-1.21,.030,.006,.030);
  }
  for(const x of [-.568,.568]) for(const z of [-.12,-1.32])
    piece(cylinder,alloy,0xbda77a,x,-.071,z,.022,.016,.022);
  box(polymer,ink,.41,-.037,-1.27,.21,.08,.09);
  box(polymer,ink,.42,.071,-1.145,.16,.065,.065);
  const loomMaterial=new THREE.MeshStandardMaterial({color:0x302e29,roughness:.78});
  for(let i=0;i<3;i++) {
    const x=.374+i*.037;
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,-.008,-1.27),new THREE.Vector3(x+.019,.082,-1.31),
      new THREE.Vector3(x+.016,.115,-1.22),new THREE.Vector3(x,.092,-1.145)]);
    tray.add(new THREE.Mesh(new THREE.TubeGeometry(path,10,.011,6,false),loomMaterial));
  }
  const indicatorColors=[0x89efa4,0xffae4b,0x81ceef];
  const indicatorX=i=>-.22+i*.085;
  indicatorColors.forEach((_,i)=>box(polymer,ink,indicatorX(i),-.074,-.20,.054,.016,.045));
  for(const [material,shapes] of batches) for(const [geometry,parts] of shapes) {
    const mesh=new THREE.InstancedMesh(geometry,material,parts.length);
    parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(color));});
    tray.add(mesh);
  }
  const halo=document.createElement("canvas");halo.width=halo.height=64;
  const ctx=halo.getContext("2d"),gradient=ctx.createRadialGradient(32,32,1,32,32,32);
  gradient.addColorStop(0,"#ffffffe8");gradient.addColorStop(.28,"#ffffff64");gradient.addColorStop(1,"#ffffff00");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const glowMap=new THREE.CanvasTexture(halo);
  const lenses=indicatorColors.map((color,i)=>{
    const material=new THREE.MeshBasicMaterial({color,toneMapped:false});
    const mesh=new THREE.Mesh(unit,material);
    mesh.position.set(indicatorX(i),-.058,-.20);mesh.scale.set(.033,.021,.026);tray.add(mesh);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color,transparent:true,
      depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    glow.position.copy(mesh.position);glow.position.y+=.012;glow.scale.setScalar(.12);tray.add(glow);
    return {material,color:new THREE.Color(color),glow};
  });
  return (seconds,index) => {
    spinGPU(seconds,.65);
    lenses.forEach(({material,color,glow},i)=>{
      const level=i===0 ? 1 : i===1 ? ((seconds+index*.27)%1.8 < .22 ? 1 : .15)
        : .55+.45*Math.sin(seconds*2.8+index);
      material.color.copy(color).multiplyScalar(level);
      glow.material.opacity=.65*level;
    });
  };
}
