import { mountFans } from "/js/cooling-fans.js?v=20261127-cooling1";
import { cabinet, equipment, metal, screw, vent } from "/js/rack-hardware.js?v=20261126-metal1";
import * as THREE from "/vendor/three/three.module.js";
import { mountRobots } from "/js/maintenance-robots.js?v=20261203-crew1";

const spacing = 5.65;
const colors = ["#9ee6cc", "#fec88d", "#a6d4ee", "#cfb8f3", "#e6d18f"];
function texture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
function faceTexture(name, type, accent, variant) {
  return texture(1024, 192, ctx => {
    metal(ctx, 0, 0, 1024, 192, "#7b898b", "#34464d");
    ctx.fillStyle = "#c4d1cb"; ctx.fillRect(7, 1, 1010, 2);
    ctx.fillStyle = "#142025"; ctx.fillRect(58, 10, 719, 102);
    metal(ctx, 61, 13, 714, 95, "#273a41", "#14262e");
    ctx.fillStyle = accent; ctx.fillRect(63, 14, 5, 92);
    ctx.font = "600 19px monospace"; ctx.fillText(type.toUpperCase(), 86, 40);
    ctx.fillStyle = "#f4f6ec";
    let size = 51;
    do { ctx.font = "600 " + size-- + "px Segoe UI, sans-serif"; }
    while (ctx.measureText(name).width > 674 && size > 28);
    ctx.fillText(name, 84, 92);
    equipment(ctx, 58, 118, 719, 64, variant % 3, variant);
    vent(ctx, 796, 13, 158, 101);
    metal(ctx, 795, 122, 160, 58, "#45565a", "#28393e");
    ctx.fillStyle = "#142226"; ctx.fillRect(805, 147, 138, 27);
    for (const x of [24, 999]) for (const y of [16, 174]) screw(ctx, x, y, 7);
  });
}

export function mountRack(stage, banks, changed) {
  const renderer = new THREE.WebGLRenderer({canvas:stage.querySelector("canvas"),antialias:true,powerPreference:"low-power"});
  renderer.setClearColor(0x1c2e33);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x22363a, .029);
  const reflection=texture(512,256,ctx=>{
    const g=ctx.createLinearGradient(0,0,0,256);
    for(const [stop,color] of [[0,"#b9cdcb"],[.35,"#5b787d"],[.52,"#17262e"],[.76,"#334b50"],[1,"#768580"]])g.addColorStop(stop,color);
    ctx.fillStyle=g;ctx.fillRect(0,0,512,256);
    ctx.fillStyle="#e6f4e9";for(const x of [20,190,382])ctx.fillRect(x,43,11,78);
    ctx.fillStyle="#d6b78c";ctx.fillRect(115,91,36,22);
  });
  reflection.mapping=THREE.EquirectangularReflectionMapping;scene.environment=reflection;
  scene.environmentIntensity=.56;
  const camera = new THREE.PerspectiveCamera(36,1,.15,80);
  const cube = new THREE.BoxGeometry();
  const plane = new THREE.PlaneGeometry();
  const mat = color => new THREE.MeshStandardMaterial({color,roughness:.52,metalness:.38});
  const graphite=mat(0x25363a), silver=mat(0x849696), dark=mat(0x101c21), steel=mat(0x465a5d);
  const ceiling=mat(0x536467), white=new THREE.MeshBasicMaterial({color:0xddece5});
  const geometry = new Map();
  const transform = new THREE.Object3D();
  // Batch fixed pieces by material so adding a cabinet doesn't multiply its draw calls.
  function part(parent, material, x,y,z,w,h,d) {
    if(!geometry.has(parent)) geometry.set(parent,new Map());
    const batches=geometry.get(parent);
    if(!batches.has(material)) batches.set(material,[]);
    transform.position.set(x,y,z); transform.scale.set(w,h,d); transform.updateMatrix();
    batches.get(material).push(transform.matrix.clone());
  }
  function panel(parent,map,x,y,z,w,h) {
    const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map}));
    mesh.position.set(x,y,z);mesh.scale.set(w,h,1);parent.add(mesh);
  }
  const world=new THREE.Group();
  scene.add(world);
  const center=(banks.length-1)*spacing/2;
  const length=(banks.length+5)*spacing;
  const floor=texture(256,256,ctx=>{
    ctx.fillStyle="#526268";ctx.fillRect(0,0,256,256);
    ctx.strokeStyle="#293b40";ctx.lineWidth=3;ctx.strokeRect(1,1,254,254);
    ctx.fillStyle="#758586";for(const x of [9,247])for(const y of [9,247])ctx.fillRect(x,y,2,2);
  });
  floor.wrapS=floor.wrapT=THREE.RepeatWrapping;floor.repeat.set(44,20);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(length,32),new THREE.MeshStandardMaterial({map:floor,roughness:.68}));
  ground.rotation.x=-Math.PI/2;ground.position.set(center,-.02,0);world.add(ground);
  part(world,ceiling,center,7.85,0,length,.22,32);
  part(world,graphite,center,3.8,-10,length,7.7,.3);
  for(const z of [-4,1.4,4.7]){
    part(world,dark,center,7.52,z,length,.31,.4);
    part(world,white,center,7.34,z,length,.045,.19);
  }
  for(let x=-10;x<length-5;x+=3.1)part(world,steel,x,7.52,0,.11,.31,28);
  for(const z of [1.7,2.05]) part(world,steel,center,.004,z,length,.012,.033);
  // Recess the aisle lights between the two metal floor strips.
  const routeMaterial = new THREE.ShaderMaterial({
    uniforms: {clock:{value:0}, rackX:{value:0}},
    vertexShader: `varying float aisleX;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        aisleX = world.x;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `varying float aisleX;
      uniform float clock, rackX;
      void main() {
        float distanceToRack = abs(aisleX - rackX);
        float gap = abs(fract(aisleX * 2.8) - .5);
        float tile = 1.0 - smoothstep(.33, .46, gap);
        float wave = .5 + .5 * cos(distanceToRack * 2.7 + clock * 2.4);
        float light = tile * (.12 + .76 * pow(wave, 5.0)) * exp(-.11 * distanceToRack);
        gl_FragColor = vec4(mix(vec3(.025,.049,.052), vec3(.32,.91,.75), light), 1.0);
        #include <colorspace_fragment>
      }`
  });
  const route = new THREE.Mesh(new THREE.PlaneGeometry(length,.14),routeMaterial);
  route.name="aisle-route-lights";
  route.rotation.x=-Math.PI/2;route.position.set(center,.014,1.875);world.add(route);
  // Equipment beyond the accessible row gives the aisle its depth.
  const rearPanel=texture(896,848,ctx=>{
    cabinet(ctx,448,848,0);
    ctx.translate(448,0); cabinet(ctx,448,848,3);
  });
  const rearMaterial=new THREE.MeshBasicMaterial({map:rearPanel});
  const lamps=[];
  const fanMounts=[];
  const green=new THREE.Color("#8aff92"), amber=new THREE.Color("#ffb153");
  function addLamp(x,y,z,size,color,steady,brightness,drawer=null){
    lamps.push({x,y,z,size,color,steady,brightness,drawer,
      period:1000+Math.random()*2800, phase:Math.random()*5200,
      pulse:330+Math.random()*370, burst:450+Math.random()*800});
  }
  const diffuser=new THREE.MeshBasicMaterial({color:0xa5dadb});
  const washMap=texture(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,12,1,64,12,86);
    g.addColorStop(0,"rgba(117,221,219,.28)");g.addColorStop(.45,"rgba(89,190,192,.11)");g.addColorStop(1,"rgba(89,190,192,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  });
  const washMaterial=new THREE.MeshBasicMaterial({map:washMap,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  for(let i=-3;i<banks.length+3;i++){
    const x=i*spacing+2.65;
    part(world,graphite,x,2.9,-6.8,4.8,5.85,2.1);
    part(world,dark,x,5.64,-5.72,3.88,.17,.14);
    part(world,diffuser,x,5.60,-5.64,3.50,.043,.04);
    const wash=new THREE.Mesh(plane,washMaterial);
    wash.position.set(x,4.46,-5.59);wash.scale.set(4.42,2.38,1);world.add(wash);
    for (let row=0; row<14; row+=2) {
      const y=2.98+(.5-(8+row*59+43)/848)*4.96;
      for (let half=0; half<2; half++) {
        for (let channel=0; channel<3; channel++) {
          const px=half*448+40+((i+3+row+channel*2)%7)*46;
          addLamp(x+(px/896-.5)*4.42,y,-5.55,.12,channel===2?amber:green,channel===0,.80);
        }
      }
    }
    for (const half of [-1,1]) {
      const center=x+half*1.1;
      part(world,dark,center,4.25,-5.59,1.91,.45,.08);
      for(const offset of [-.57,0,.57])fanMounts.push({x:center+offset,y:4.25,z:-5.54,size:.39});
    }
    const rear=new THREE.Mesh(plane,rearMaterial);rear.scale.set(4.42,4.96,1);rear.position.set(x,2.98,-5.62);world.add(rear);
    for(let j=0;j<12;j++) {
      part(world,dark,x,.45+j*.43,-5.7,4.45,.29,.08);
      part(world,silver,x-1.89,.45+j*.43,-5.63,.15,.045,.018);
    }
  }
  // Cable bundles dip between their supports along the rear service aisle.
  const cableColors=[0x253439,0x546d70,0x62584b];
  for(let strand=0;strand<cableColors.length;strand++){
    const points=[];
    for(let i=-3;i<=banks.length+2;i++){
      const x=i*spacing, y=6.92+strand*.075, z=-2.0-strand*.11;
      points.push(new THREE.Vector3(x,y,z),new THREE.Vector3(x+spacing*.53,y-.26,z-.13));
    }
    const path=new THREE.CatmullRomCurve3(points);
    world.add(new THREE.Mesh(new THREE.TubeGeometry(path,points.length*4,.045,5,false),mat(cableColors[strand])));
  }
  // One shared curved patch lead sits proud of the socket pair on each switch drawer.
  const facePoint=(u,v,z)=>new THREE.Vector3((u/1024-.5)*4.20,(.5-v/192)*.835,z);
  const leftPort=facePoint(58+719*74/400,118+64*26/48,1.075);
  const rightPort=facePoint(58+719*152/400,118+64*26/48,1.075);
  const leadPath=new THREE.CubicBezierCurve3(leftPort,
    leftPort.clone().add(new THREE.Vector3(0,-.10,.22)),
    rightPort.clone().add(new THREE.Vector3(0,-.10,.22)),rightPort);
  const jumperGeometry=new THREE.TubeGeometry(leadPath,16,.015,6,false);
  const jackets=[mat(0xb29257),mat(0x5993a0)];
  const bays=[];
  const barCount=16;
  const meters=new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial(),banks.length*barCount);
  meters.name="rack-activity-displays";
  meters.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  meters.frustumCulled=false;
  world.add(meters);
  banks.forEach((bank,i)=>{
    const x=i*spacing;
    part(world,dark,x,3.0,-.96,4.53,5.95,.15);
    part(world,graphite,x,.21,0,4.65,.42,2.4);
    part(world,steel,x,5.96,0,4.65,.18,2.4);
    for(const side of [-1,1]){
      part(world,graphite,x+side*2.22,3.05,0,.19,5.75,2.3);
      part(world,silver,x+side*2.21,3.04,1.16,.085,5.70,.11);
      for(let j=0;j<26;j++)part(world,dark,x+side*2.205,.45+j*.214,1.228,.034,.077,.012);
    }
    // Rack ears, cage nuts and a plinth keep the chassis distinct from the frame.
    for(const side of [-1,1]) {
      part(world,dark,x+side*2.12,3.04,1.11,.09,5.65,.14);
      part(world,steel,x+side*1.94,.12,1.15,.43,.12,.25);
      for(let n=0;n<13;n++)part(world,silver,x+side*2.12,.52+n*.39,1.20,.052,.048,.025);
    }
    const sign=texture(1024,128,ctx=>{
      metal(ctx,0,0,1024,128,"#42565b","#1d3035");vent(ctx,740,23,231,80);for(const sx of [13,1010])for(const sy of [14,114])screw(ctx,sx,sy,4);ctx.fillStyle=colors[i%colors.length];
      ctx.font="500 36px monospace";ctx.fillText("RACK "+String(i+1).padStart(2,"0"),30,79);
      ctx.fillStyle="#ecf0e5";ctx.font="600 55px Segoe UI, sans-serif";ctx.fillText(bank.dataset.label,250,85);
    });
    panel(world,sign,x,5.6,1.15,4.24,.53);
    for(let col=0;col<barCount;col++)meters.setColorAt(i*barCount+col,new THREE.Color(colors[i%colors.length]));
    const shadow=texture(96,96,ctx=>{const g=ctx.createRadialGradient(48,48,5,48,48,48);g.addColorStop(0,"#000e");g.addColorStop(.6,"#0009");g.addColorStop(1,"#0000");ctx.fillStyle=g;ctx.fillRect(0,0,96,96);});
    const shade=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;shade.scale.set(6.5,4.2,1);shade.position.set(x,.009,.5);world.add(shade);
    const drawers=bank.querySelectorAll(".rack-drawer");
    const pitch=4.70/drawers.length;
    drawers.forEach((drawer,j)=>{
      const bay=new THREE.Group(), y=5.27-(j+.5)*pitch;
      bay.scale.y=pitch/.94;
      bay.position.set(x,y,0);world.add(bay);
      part(bay,graphite,0,0,0,4.22,.83,2.07);
      panel(bay,faceTexture(drawer.querySelector("strong").textContent,drawer.querySelector(".unit-type").textContent,colors[i],i+j),0,0,1.055,4.20,.835);
      for(const side of [-1,1]) {
        part(bay,dark,side*1.99,0,1.081,.14,.65,.10);
        for(const dy of [-.22,.22])part(bay,silver,side*1.99,dy,1.20,.08,.07,.24);
        part(bay,silver,side*1.99,0,1.32,.075,.48,.06);
      }
      fanMounts.push({x:x+1.49,y:y+.135*bay.scale.y,z:1.066,size:.405,heightScale:bay.scale.y,drawer:bay});
      const profile=(i+j)%3;
      if(profile===1) {
        bay.add(new THREE.Mesh(jumperGeometry,jackets[(i+j)%2]));
        for(const port of [leftPort,rightPort])
          part(bay,steel,port.x,port.y,1.078,.075,.035,.045);
      } else if(profile===0) {
        for(let slot=0;slot<8;slot++) {
          if((slot+i+j)%7===5)continue;
          const latch=facePoint(58+(10+slot*46+32)*719/400,148,1.08);
          part(bay,silver,latch.x,latch.y,latch.z,.034,.105,.047);
          const lens=facePoint(58+(18+slot*46)*719/400,118+64*32/48,1.068);
          addLamp(x+lens.x,y+lens.y*bay.scale.y,lens.z,.085,green,false,.9,bay);
          lamps[lamps.length-1].driveSlot=slot;
        }
      }
      for(let n=-8;n<=8;n++)part(bay,steel,n*.19,.423,.19,.074,.03,.97);
      // Three lenses share the recessed panel below the cooling grille.
      for(let channel=0;channel<3;channel++){
        addLamp(x+1.29+channel*.18,y-.28*bay.scale.y,1.078,.24,
          channel===2?amber:green,channel===0,1,bay);
      }
      bays.push({mesh:bay,drawer,face:drawer.querySelector("summary"),bank:i});
    });
  });
  for(const [parent,groups] of geometry)for(const [material,matrices] of groups){
    const mesh=new THREE.InstancedMesh(cube,material,matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));parent.add(mesh);
  }
  // A single instanced layer supplies both the lens and its local halo.
  const lens=texture(64,64,ctx=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,"#fff");g.addColorStop(.19,"#fff");g.addColorStop(.26,"rgba(255,255,255,.82)");
    g.addColorStop(.33,"rgba(255,255,255,.29)");g.addColorStop(.60,"rgba(255,255,255,.08)");g.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  });
  const indicators=new THREE.InstancedMesh(plane,new THREE.MeshBasicMaterial({
    map:lens,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
  }),lamps.length);
  indicators.frustumCulled=false;
  indicators.renderOrder=2;
  world.add(indicators);
  const spinFans=mountFans(world,fanMounts);
  const crew=mountRobots(world,banks.length,(i,u,out)=>
    out.set(i*spacing+(u-.5)*4.4,.008,2.13+.18*Math.sin(Math.PI*u)),()=>Math.PI);
  const lampColor=new THREE.Color();
  function updateLamps(now){
    let moved=false;
    lamps.forEach((lamp,index)=>{
      const t=(now+lamp.phase)%lamp.period;
      let lit=lamp.steady || (t<lamp.burst && t%lamp.pulse<lamp.pulse*.46);
      if(lamp.driveSlot!==undefined) {
        const elapsed=now-(lamp.drawer.userData.openedAt ?? -10000);
        // Drawer selection starts a short read sweep, then the drives return to independent activity.
        if(elapsed>=0 && elapsed<1800)lit=((elapsed+1600-lamp.driveSlot*130)%1600)<360;
      }
      const age = now - (lamp.drawer?.userData.openedAt ?? -10000);
      const pulse = age >= 0 && age < 440 ? Math.sin(Math.PI*age/440) : 0;
      lampColor.copy(lamp.color).multiplyScalar(lamp.brightness*((lit?1:.035)+1.6*pulse));
      indicators.setColorAt(index,lampColor);
      const travel=lamp.drawer?.position.z??0;
      if(lamp.travel===travel && lamp.pulseScale===pulse)return;
      lamp.travel=travel;lamp.pulseScale=pulse;moved=true;
      transform.position.set(lamp.x,lamp.y,lamp.z+travel);
      transform.scale.set(lamp.size*(1+.5*pulse),lamp.size*(.8+.4*pulse),1);transform.updateMatrix();
      indicators.setMatrixAt(index,transform.matrix);
    });
    indicators.instanceColor.needsUpdate=true;
    if(moved)indicators.instanceMatrix.needsUpdate=true;
  }
  scene.add(new THREE.HemisphereLight(0xe2f0ed,0x758481,2.3));
  const light=new THREE.DirectionalLight(0xffead0,2.9);light.position.set(-6,9,7);scene.add(light);
  const fill=new THREE.DirectionalLight(0xc5eff2,1.7);fill.position.set(6,4,3);scene.add(fill);
  const exhibit=stage.parentElement, point=new THREE.Vector3();
  const locator=new THREE.Group();
  const locatorMaterial=new THREE.MeshBasicMaterial();
  for(const side of [-1,1]){
    const marker=new THREE.Mesh(cube,locatorMaterial);
    marker.position.set(side*2.20,0,1.25);marker.scale.set(.066,.39,.03);locator.add(marker);
  }
  locator.name="drawer-locator";locator.position.y=5.6;world.add(locator);
  let selected=0,x=0,aimX=0,width=0,height=0,distance=12,frame=0,last=0,hover,visible=true,disposed=false;
  let projectionDirty=true;
  let lampTimer=0;
  let crewTime=0;
  function schedule(){
    clearTimeout(lampTimer);
    if(!disposed&&!document.hidden&&visible&&!frame)frame=requestAnimationFrame(draw);
  }
  function project(bay,dx,dy) {
    point.set(bay.position.x+dx,bay.position.y+dy,bay.position.z+1.09).project(camera);
    return [(1+point.x)*width/2,(1-point.y)*height/2];
  }
  function draw(now){
    frame=0;
    const dt=last?Math.min((now-last)/1000,.08):.016;last=now;
    const blend=1-Math.exp(-dt*8);
    const target=selected*spacing;
    const previousX=x,previousAim=aimX;
    x+=(target-x)*blend;
    aimX=THREE.MathUtils.damp(aimX,target,10,dt);
    if(Math.abs(target-x)<.002)x=target;
    if(Math.abs(target-aimX)<.002)aimX=target;
    let moving=x!==target || aimX!==target;
    const reproject=projectionDirty || x!==previousX || aimX!==previousAim;
    projectionDirty=false;
    // The gaze leads the camera through a shallow arc, then settles squarely on the rack.
    const arc=Math.min(1,Math.abs(aimX-x)/spacing*3);
    camera.position.set(x+.72,3.3+.16*arc,distance+.72*arc);
    camera.lookAt(aimX,2.97,.32);camera.updateMatrixWorld();
    const openBay=bays.find(b=>b.drawer.open);
    const indicated=openBay || bays.find(b=>b.bank===selected && (b.drawer===hover || b.face===document.activeElement));
    const markerY=indicated?.mesh.position.y ?? 5.6;
    locator.position.x=x;
    locator.position.y=THREE.MathUtils.damp(locator.position.y,markerY,10,dt);
    if(Math.abs(markerY-locator.position.y)>.004)moving=true;

    routeMaterial.uniforms.clock.value=now/1000;
    routeMaterial.uniforms.rackX.value=x;
    for(let bank=0;bank<banks.length;bank++){
      for(let col=0;col<barCount;col++){
        const phase=now*.0022 + bank*2.3 + col*.34;
        const level=.5+.28*Math.sin(phase)+.22*Math.sin(phase*2.33);
        const h=.045+.21*level;
        transform.position.set(bank*spacing+1.00+col*.055,5.485+h/2,1.16);
        transform.scale.set(.039,h,1);transform.updateMatrix();
        meters.setMatrixAt(bank*barCount+col,transform.matrix);
      }
    }
    meters.instanceMatrix.needsUpdate=true;
    for(const b of bays){
      const goal=b.drawer.open ? .94 : hover===b.drawer ? .14 : 0;
      const previousZ=b.mesh.position.z;
      b.mesh.position.z+=(goal-b.mesh.position.z)*blend;
      if(Math.abs(goal-b.mesh.position.z)>.002)moving=true;
      else b.mesh.position.z=goal;
      if(!reproject && b.mesh.position.z===previousZ)continue;
      const [left,top]=project(b.mesh,-2.10,.415*b.mesh.scale.y),[right,bottom]=project(b.mesh,2.10,-.415*b.mesh.scale.y);
      const show=right>0 && left<width;
      b.face.style.visibility=show?"visible":"hidden";
      if(show){
        b.face.style.transform="translate("+left.toFixed(1)+"px,"+top.toFixed(1)+"px)";
        b.face.style.width=(right-left).toFixed(1)+"px";b.face.style.height=(bottom-top).toFixed(1)+"px";
      }
      b.face.tabIndex=b.bank===selected?0:-1;
    }
    spinFans(now/1000, openBay ? .75 : .12);
    updateLamps(now);
    crew.tick(crewTime ? Math.min((now-crewTime)/1000,.10):0,camera);
    crewTime=now;
    renderer.render(scene,camera);
    if(moving)schedule();
    else {last=0;lampTimer=setTimeout(schedule,42);}

  }
  function resize(){
    width=stage.clientWidth;height=stage.clientHeight;if(!width||!height)return;
    projectionDirty=true;
    camera.aspect=width/height;
    const tangent=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
    distance=1.15+Math.max(3.50/tangent,2.43/(camera.aspect*tangent));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65,Math.sqrt(1950000/(width*height))));
    renderer.setSize(width,height,false);schedule();
  }
  function select(index,immediate=false){
    selected=index;projectionDirty=true;
    locatorMaterial.color.set(colors[index%colors.length]);
    if(immediate)x=aimX=index*spacing;
    schedule();
  }
  const listeners=new AbortController(),options={signal:listeners.signal};
  let downX=0,downY=0;
  exhibit.addEventListener("pointerdown",event=>{
    downX=event.clientX;downY=event.clientY;
  },options);
  exhibit.addEventListener("click",event=>{
    if(!event.detail || Math.hypot(event.clientX-downX,event.clientY-downY)>12 ||
       event.target.closest("a,button,dialog,select,input,article"))return;
    if(crew.greet(event,camera,renderer.domElement)){
      event.preventDefault();event.stopPropagation();schedule();
    }
  },{...options,capture:true});
  bays.forEach(b=>{
    b.face.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"){hover=b.drawer;schedule();}},options);
    b.face.addEventListener("pointerleave",()=>{hover=null;schedule();},options);
    b.drawer.addEventListener("toggle",()=>{
      if(b.drawer.open)b.mesh.userData.openedAt=performance.now();
      schedule();
    },options);
  });
  document.addEventListener("visibilitychange",schedule,options);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});
  const resizer=new ResizeObserver(resize);
  stage.hidden=false;exhibit.classList.add("has-scene");
  observer.observe(stage);resizer.observe(stage);resize();
  function dispose(){
    if(disposed)return;disposed=true;
    clearTimeout(lampTimer);cancelAnimationFrame(frame);listeners.abort();observer.disconnect();resizer.disconnect();
    const materials=new Set(),geometries=new Set();
    scene.traverse(obj=>{if(obj.geometry)geometries.add(obj.geometry);if(obj.material)materials.add(obj.material);if(obj.isInstancedMesh)obj.dispose();});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>{m.map?.dispose();m.dispose();});reflection.dispose();renderer.dispose();
    for(const {face} of bays){face.removeAttribute("style");face.removeAttribute("tabindex");}
    stage.hidden=true;exhibit.classList.remove("has-scene");
  }
  renderer.domElement.addEventListener("webglcontextlost",()=>{dispose();changed();},{once:true,signal:listeners.signal});
  return {select,dispose};
}
