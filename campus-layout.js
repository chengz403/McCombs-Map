// All levels share the Level 4 plan's orientation, shafts and atrium footprint.
const STORY = 4.6;
const elevation = level => (level - 4) * STORY;
const insideRect = ([x,z], [left,north,right,south], margin=0) =>
  x >= left-margin && x <= right+margin && z >= north-margin && z <= south+margin;
const meters = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

function axisAlignment(anchors) {
  anchors.sort((a,b)=>a[0]-b[0]);
  function project(value, axis) {
    let i=1;
    while(i<anchors.length-1 && value>anchors[i][axis]) i++;
    const a=anchors[i-1],b=anchors[i],other=1-axis;
    if(value<anchors[0][axis] || value>anchors.at(-1)[axis]){
      const edge=value<anchors[0][axis]?anchors[0]:anchors.at(-1);
      return edge[other]+(value-edge[axis]);
    }
    return a[other]+(value-a[axis])*(b[other]-a[other])/(b[axis]-a[axis]);
  }
  return {world:x=>project(x,0),local:x=>project(x,1)};
}

function cutOpening(mesh, shape, [west,north,east,south]) {
  const hole=new THREE.Path();
  hole.moveTo(west,-north);
  hole.lineTo(east,-north);
  hole.lineTo(east,-south);
  hole.lineTo(west,-south);
  hole.closePath();
  shape.holes.push(hole);
  mesh.geometry.dispose();
  mesh.geometry=new THREE.ShapeGeometry(shape);
  mesh.geometry.rotateX(-Math.PI/2);
}

function registerLevel(model, level, reference) {
  const {atrium,gsb}=reference;
  const identity={world:x=>x,local:x=>x};
  let x=identity,z=identity;
  if(level!==4) {
    const a=model.atrium,s=model.gsb;
    const eastAnchor=level===5?[model.cbaDoor[0],reference.cba[2]+4.4]:null;
    model.floor.material=reference.floor.material;
    x=axisAlignment([[a[0],atrium[0]],[a[2],atrium[2]],[s[0],gsb[0]],[s[2],gsb[2]],...(eastAnchor?[eastAnchor]:[])]);
    z=axisAlignment([[s[1],gsb[1]],[s[3],gsb[3]],[a[1],atrium[1]],[a[3],atrium[3]]]);
    const localOpening=reference.cba.map((n,i)=>(i%2?z:x).local(n));
    cutOpening(model.floor,model.floorShape,localOpening);
    cutOpening(model.ceiling,model.ceilingShape,localOpening);
  }
  const toWorld=([a,b])=>[x.world(a),z.world(b)];
  const toLocal=([a,b])=>[x.local(a),z.local(b)];
  const plan=p=>toWorld(model.point(p));
  const y=elevation(level);
  const lightSpots=[];
  const sourceLights=[];
  model.scene.updateMatrixWorld(true);
  const before=new THREE.Vector3(),after=new THREE.Vector3(),inverse=new THREE.Matrix4();
  model.scene.traverse(object=>{
    if(object.isLight){
      sourceLights.push(object);
      if(object.isPointLight && object.intensity>.1){
        const p=object.getWorldPosition(before);
        lightSpots.push({pos:[x.world(p.x),p.y+y,z.world(p.z)],color:object.color.clone(),intensity:object.intensity,range:object.distance});
      }
    }
    if(level===4 || !object.isMesh) return;
    const geom=object.geometry.clone(),pos=geom.attributes.position;
    inverse.copy(object.matrixWorld).invert();
    for(let i=0;i<pos.count;i++){
      before.fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld);
      after.set(x.world(before.x),before.y,z.world(before.z)).applyMatrix4(inverse);
      pos.setXYZ(i,after.x,after.y,after.z);
    }
    geom.computeVertexNormals();
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    object.geometry=geom;
  });
  for(const light of sourceLights)light.parent.remove(light);
  model.scene.position.y=y;
  model.scene.name='Level '+level;
  const boxes=model.colliders.map(c=>({
    minX:x.world(c.minX),maxX:x.world(c.maxX),minZ:z.world(c.minZ),maxZ:z.world(c.maxZ),
  }));
  const walls=model.segs.map(s=>({
    a:toWorld([s.ax,s.az]),b:toWorld([s.bx,s.bz]),h:s.h,
  }));
  const rooms=new Map();
  for(const [key,r] of Object.entries(model.ROOM_DB)){
    if(!r?.dest&&!r?.destW)continue;
    const dest=r.destW?toWorld(r.destW):plan(r.dest);
    rooms.set(key,{...r,key,level,dest,beacon:r.beacon?plan(r.beacon):dest});
  }
  for(const [alias,id] of Object.entries(model.ALIAS||{})){
    if(rooms.has(id))rooms.set(alias,rooms.get(id));
  }
  return {level,y,model,boxes,walls,rooms,lightSpots,toLocal,toWorld,plan,root:model.scene,cam:model.camBlockers,
    bounds:model.bounds.map(toWorld),footprint:model.footprint?.map(poly=>poly.map(toWorld)),
    nodes:model.NODES.map(toWorld),
    entrances:model.ENTRANCES.map(o=>({...o,pos:plan(o.pos),look:plan(o.look)})),
    zoneAt:p=>model.zoneAt(toLocal(p)), extensions:[],
  };
}

const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.83,...extra});
const plaster=material(0xe5dccf), trim=material(0x323537), orangePier=material(0x995023);
const darkSteel=material(0x3b4143,{metalness:.36,roughness:.52});
const metal=material(0xabb2ad,{metalness:.36,roughness:.48});
const glass=material(0xbeccd0,{side:THREE.DoubleSide,transparent:true,opacity:.15,depthWrite:false,roughness:.21});
const windowLight=material(0xd1bc94,{emissive:0x706544,emissiveIntensity:.58});
const coolWindow=material(0x6f8994,{emissive:0x455661,emissiveIntensity:.35});
const lightPanelMat=new THREE.MeshBasicMaterial({color:0xffeed6});
const yellow=material(0xd8b32a);
const floorFinish=material(0xa29686);
function box3(group,w,h,d,x,y,z,mat) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z);
  group.add(mesh);
  return mesh;
}
function addWall(f,a,b,height=2.9,mat=plaster) {
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const mesh=box3(f.root,w,height,.14,(a[0]+b[0])/2,height/2,(a[1]+b[1])/2,mat);
  mesh.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  f.walls.push({a,b,h:.07});f.cam.push(mesh);
  return mesh;
}
function floorRect(f,rect,finish=floorFinish) {
  const [a,b,c,d]=rect;
  box3(f.root,c-a,.13,d-b,(a+c)/2,-.064,(b+d)/2,finish);
  f.extensions.push(rect);
}
function addSign(group,text,x,y,z,angle=0) {
  const c=document.createElement('canvas');c.width=768;c.height=112;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#29211b';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle='#e9dfcd';ctx.font='600 47px Rubik,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width-32);
  const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.55,.38),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
  sign.position.set(x,y,z);sign.rotation.y=angle;group.add(sign);
}

function addCbaLanding(f,shaft) {
  const [w,n,e,s]=shaft;
  if(f.level===4){
    f.nodes.push([w-.77,n-1.61],[e+.75,n-1.61],[e+.80,n-0.42]);
    return;
  }
  const [doorX,doorZ]=f.toWorld(f.model.cbaDoor);
  // Bring the shaft into the modeled CBA corridors without replacing adjoining rooms.
  const east=f.level===5;
  const sideX=east?f.bounds[1][0]+1.13:doorX+1.37;
  const landingZ=n-1.4;
  const entrance=[doorX-.57,doorZ];
  const turn=[sideX,landingZ],hall=[sideX,doorZ];
  const bridgeLeft=w-2.9,bridgeRight=Math.max(e+2.8,sideX+1.05);
  const pieces=[
    [entrance[0],doorZ-1.02,sideX+1.05,doorZ+1.02],
    [sideX-1.03,doorZ-.18,sideX+1.05,landingZ+1.10],
    [bridgeLeft,n-2.65,bridgeRight,n],
    [bridgeLeft,n,w,s+1.2],
    [e,n,e+2.8,s+1.2]
  ];
  for(const rect of pieces)floorRect(f,rect);
  addWall(f,[entrance[0],doorZ-1.02],[sideX+1.05,doorZ-1.02]);
  addWall(f,[entrance[0],doorZ+1.02],[sideX-1.03,doorZ+1.02]);
  addWall(f,[sideX+1.05,doorZ-1.02],[sideX+1.05,n]);
  addWall(f,[sideX-1.03,doorZ+1.02],[sideX-1.03,n-2.65]);
  addWall(f,[bridgeLeft,n-2.65],[sideX-1.03,n-2.65]);
  if(sideX+1.05<bridgeRight-.03)addWall(f,[sideX+1.05,n-2.65],[bridgeRight,n-2.65]);
  for(const [a,b] of [
    [[bridgeLeft,n-2.65],[bridgeLeft,s+1.2]],
    [[e+2.8,n],[e+2.8,s+1.2]],
    [[bridgeLeft,s+1.2],[e+2.8,s+1.2]],
  ])addWall(f,a,b);
  f.nodes.push(entrance,hall,turn,[w-1.72,landingZ],[e+1.65,landingZ]);
  if(east){
    // The fixed glass panel at the faculty corridor leaves the north half of the bay open.
    f.nodes.push([.55,13.5],[2.75,15.75],[7.5,16.25],[10,16.5],[doorX+1.1,doorZ+.27]);
  }else{
    f.nodes.push([-45.5,16.25],[-47.5,20],[-49,31.75]);
  }
  f.entrances.push({id:'cba-shaft',name:'CBA escalators',pos:turn,look:[(w+e)/2,n+1]});
  for(const [a,b,c,d] of pieces){
    box3(f.root,c-a,.11,d-b,(a+c)/2,2.90,(b+d)/2,plaster);
    box3(f.root,1.22,.035,.50,(a+c)/2,2.82,(b+d)/2,lightPanelMat);
    f.lightSpots.push({pos:[(a+c)/2,f.y+2.63,(b+d)/2],color:new THREE.Color(0xffebd5),intensity:.64,range:9});
  }
  addSign(f.root,'CBA ESCALATORS',sideX,2.39,landingZ-.88);
  f.zoneAtOriginal=f.zoneAt;
  f.zoneAt=p=>insideRect(p,[w-3.1,n-2.8,e+3,s+1.3])?'CBA escalators':f.zoneAtOriginal(p);
}

function buildOverlook(atrium,cba) {
  const [w,n,e,s]=atrium;
  const [sw,sn,se,ss]=cba;
  const f={level:6,y:elevation(6),root:new THREE.Group(),boxes:[],walls:[],cam:[],rooms:new Map(),lightSpots:[],
    nodes:[],entrances:[],extensions:[],bounds:[[w-1,n-4],[se+4,ss+2]],footprint:[],zoneAt:()=> 'CBA atrium overlook'};
  f.root.position.y=f.y;
  const hall=[w-1,n-3.5,sw-1.5,n];
  const turn=[sw-3.6,n-3.5,sw-1.1,sn-1.5];
  floorRect(f,hall);floorRect(f,turn);
  for(const rect of [[sw-3.6,sn-2.7,se+3.4,sn],[sw-3.6,sn,sw,ss+1.1],[se,sn,se+3.4,ss+1.1]])floorRect(f,rect);
  addWall(f,[w-1,n-3.5],[sw-1.1,n-3.5]);
  addWall(f,[w-1,n],[w-1,n-3.5]);
  addWall(f,[e,n],[sw-3.6,n]);
  addWall(f,[sw-3.6,n],[sw-3.6,sn]);
  addWall(f,[sw-3.6,ss+1.1],[se+3.4,ss+1.1]);
  addWall(f,[se+3.4,ss+1.1],[se+3.4,sn-2.7]);
  addWall(f,[sw-1.1,sn-2.7],[se+3.4,sn-2.7]);
  const overlook=[(w+e)/2,n-1.2];
  f.nodes.push(overlook,[sw-2.25,n-1.65],[sw-2.25,sn-1.5],[se+2,sn-1.5]);
  f.entrances.push({id:'overlook',name:'CBA atrium overlook',pos:overlook,look:[overlook[0],s-4]});
  f.rooms.set('overlook',{level:6,name:'CBA Atrium Overlook',full:'Level 6',dest:overlook,beacon:overlook,tag:'ATRIUM',say:'The atrium overlook is'});
  addSign(f.root,'CBA  ·  ATRIUM OVERLOOK',overlook[0],2.48,n-2.65);
  for(const fraction of [.08,.36,.64,.92]){
    const x=THREE.MathUtils.lerp(w,e,fraction);
    const pier=box3(f.root,.34,2.9,.41,x,1.45,n-.19,orangePier);
    f.cam.push(pier);
    f.boxes.push({minX:x-.17,maxX:x+.17,minZ:n-.40,maxZ:n+.02});
  }
  const upholstery=material(0x8f6250);
  for(const fraction of [.22,.78]){
    const x=THREE.MathUtils.lerp(w,e,fraction),z=n-.60;
    box3(f.root,.73,.36,.65,x,.23,z,upholstery);
    box3(f.root,.73,.54,.15,x,.60,z+.26,upholstery);
    for(const side of [-1,1])box3(f.root,.12,.27,.64,x+side*.34,.53,z,upholstery);
    f.boxes.push({minX:x-.41,maxX:x+.41,minZ:z-.34,maxZ:z+.34});
  }
  for(let x=w+1;x<sw-2;x+=3.7){
    box3(f.root,1.15,.04,.55,x,2.86,n-1.8,lightPanelMat);
    f.lightSpots.push({pos:[x,f.y+2.7,n-1.5],color:new THREE.Color(0xffecda),intensity:.7,range:10});
  }
  for(const rect of [hall,turn]){
    const [a,b,c,d]=rect;
    box3(f.root,c-a,.13,d-b,(a+c)/2,3,(b+d)/2,plaster);
  }
  return f;
}

function atriumArchitecture(court,atr,levels) {
  const [w,n,e,s]=atr;
  const cx=(w+e)/2,cz=(n+s)/2,dx=e-w,dz=s-n;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#aa7359';ctx.fillRect(0,0,512,256);
  for(let r=0;r<16;r++)for(let k=-1;k<8;k++){
    ctx.fillStyle=['#9c6249','#b17859','#ae7153','#a76b50'][(r*5+k+20)%4];
    ctx.fillRect(k*64+(r%2)*32+2,r*16+1,61,14);
  }
  const brickFor=(u,v)=>{
    const map=new THREE.CanvasTexture(c);map.encoding=THREE.sRGBEncoding;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(u/3.4,v/1.4);
    return material(0xccaa91,{map});
  };
  const sides=[
    {width:dx,at:(d,inset)=>[w+d,n+inset],turn:0},
    {width:dz,at:(d,inset)=>[e-inset,n+d],turn:-Math.PI/2},
    {width:dx,at:(d,inset)=>[e-d,s-inset],turn:Math.PI},
    {width:dz,at:(d,inset)=>[w+inset,s-d],turn:Math.PI/2},
  ];
  function facade(side,offset,y,width,h,dep,mat,inset=0) {
    const [x,z]=side.at(offset,inset);
    const part=box3(court,width,h,dep,x,y,z,mat);
    part.rotation.y=side.turn;
    return part;
  }
  for(const [i,side] of sides.entries()){
    for(const level of [3,4,5,6]){
      const y=elevation(level);
      if(level<6)facade(side,side.width/2,y+3.76,side.width,1.62,.24,brickFor(side.width,1.62),-.12);
      if(level===3)continue; // the original Level 3 lobby opens into the seating court
      if(i===0&&level<6)continue; // keep the photo-matched north windows on Levels 4 and 5
      if(i===2&&level===4)continue; // the fourth-floor south corridor already has its window bays
      if(level===6){
        facade(side,side.width/2,y+.28,side.width,.56,.28,plaster);
        facade(side,side.width/2,y+1.63,side.width,2.18,.04,i===0?glass:coolWindow);
        const bays=Math.round(side.width/1.5);
        for(let b=0;b<=bays;b++)facade(side,b*side.width/bays,y+1.6,.05,2.2,.07,trim);
        facade(side,side.width/2,y+1.13,side.width,.055,.12,trim,.075);
      }else{
        facade(side,side.width/2,y+1.43,side.width,2.86,.12,brickFor(side.width,2.86),.02);
        const count=Math.floor(side.width/1.57);
        for(let p=0;p<count;p++){
          const at=side.width*(p+.5)/count;
          facade(side,at,y+1.55,.61,1.82,.045,trim,.105);
          facade(side,at,y+1.55,.49,1.70,.038,p%4===0?coolWindow:windowLight,.137);
          facade(side,at,y+1.48,.52,.035,.052,trim,.15);
        }
      }
    }
  }
  const six=levels.get(6);
  six.walls.push({a:[w,n],b:[e,n],h:.12});
  const eave=elevation(6)+3.05,peak=eave+2.05,inset=2.6;
  const A=[w,eave,n],B=[e,eave,n],C=[e,eave,s],D=[w,eave,s];
  const R=[cx,peak,n+inset],S=[cx,peak,s-inset];
  const positions=new Float32Array([...A,...D,...S,...A,...S,...R,...B,...R,...S,...B,...S,...C,...A,...R,...B,...D,...C,...S]);
  const canopy=new THREE.BufferGeometry();canopy.setAttribute('position',new THREE.BufferAttribute(positions,3));canopy.computeVertexNormals();
  const sky=new THREE.MeshBasicMaterial({color:0xb2c9d3,side:THREE.DoubleSide});
  court.add(new THREE.Mesh(canopy,sky));
  const beam=(a,b)=>{
    const v=new THREE.Vector3(...a),u=new THREE.Vector3(...b),mid=v.clone().lerp(u,.5);
    const mesh=box3(court,.077,v.distanceTo(u),.09,mid.x,mid.y,mid.z,darkSteel);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),u.sub(v).normalize());
  };
  for(const [a,b] of [[A,B],[B,C],[C,D],[D,A],[R,S],[A,R],[B,R],[C,S],[D,S]])beam(a,b);
  for(let i=1;i<12;i++){
    const z=n+dz*i/12,rz=THREE.MathUtils.clamp(z,n+inset,s-inset);
    beam([w,eave,z],[cx,peak,rz]);beam([e,eave,z],[cx,peak,rz]);
  }
  for(const t of [.33,.66]){
    beam([w+dx*t/2,eave+(peak-eave)*t,n+inset*t],[w+dx*t/2,eave+(peak-eave)*t,s-inset*t]);
    beam([e-dx*t/2,eave+(peak-eave)*t,n+inset*t],[e-dx*t/2,eave+(peak-eave)*t,s-inset*t]);
  }
  box3(court,dx,.17,dz,cx,elevation(3)-.095,cz,material(0x8a8f86));
}

function buildFlights(scene,shafts,levels){
  const flights=[];
  for(const shaft of shafts){
    const [w,n,e,s]=shaft.rect;
    for(let bottom=3;bottom<shaft.top;bottom++){
      const top=bottom+1;
      for(const lane of [0,1]){
        const z=n+(s-n)*(lane===0?.27:.74);
        // Each lane has one continuous slope direction through the stack.
        const upperWest=lane===0;
        const endpoints=[
          {level:upperWest?top:bottom,x:w,side:-1},
          {level:upperWest?bottom:top,x:e,side:1},
        ];
        const upLane=lane!==(top%2===0?0:1);
        const flight={name:shaft.name,z,w,e,endpoints,upLane};
        for(const end of endpoints)end.approach=[end.x+end.side*1.33,z];
        flights.push(flight);
        const group=new THREE.Group();
        group.name=shaft.name+' '+bottom+'–'+top+' '+(upLane?'up':'down');
        scene.add(group);
        for(const end of endpoints){
          const other=endpoints.find(candidate=>candidate!==end);
          const goesUp=other.level>end.level;
          if(goesUp!==upLane)continue;
          addSign(group,`${shaft.name}  ·  ${goesUp?'UP':'DOWN'} TO LEVEL ${other.level}`,
            end.x+end.side*.57,elevation(end.level)+2.57,z,end.side*Math.PI/2);
        }
        const y0=elevation(endpoints[0].level),y1=elevation(endpoints[1].level);
        const steps=Math.round((e-w)/.34),span=(e-w)/steps,height=STORY/steps;
        for(let i=0;i<steps;i++){
          const x=w+span*(i+.5),y=y0+(y1-y0)*(i+.5)/steps;
          box3(group,span+.005,height+.05,1.03,x,y-(height+.05)/2,z,darkSteel);
          box3(group,.025,.012,.97,x+span*.41,y+.007,z,yellow);
        }
        const slope=Math.atan2(y1-y0,e-w),len=Math.hypot(e-w,y1-y0);
        const center=(y0+y1)/2;
        const body=box3(group,len,.52,1.18,(w+e)/2,center-.32,z,metal);body.rotation.z=slope;
        for(const side of [-1,1]){
          const guard=box3(group,len,.84,.036,(w+e)/2,center+.49,z+side*.57,glass);guard.rotation.z=slope;
          const rail=box3(group,len,.073,.082,(w+e)/2,center+.96,z+side*.59,trim);rail.rotation.z=slope;
          for(const end of endpoints){
            const y=elevation(end.level);
            box3(group,1.1,.055,1.07,end.x+end.side*.55,y+.014,z,metal);
            box3(group,1.1,.84,.045,end.x+end.side*.55,y+.46,z+side*.59,glass);
            box3(group,1.1,.065,.085,end.x+end.side*.55,y+.9,z+side*.59,trim);
          }
        }
      }
    }
    for(let level=3;level<=shaft.top;level++){
      const f=levels.get(level);
      f.boxes.push({minX:w,minZ:n,maxX:e,maxZ:s,shaft:true});
      for(const side of [n,s]){
        const rail=box3(f.root,e-w,.05,.082,(w+e)/2,1.05,side,metal);
        f.cam.push(rail);
        box3(f.root,e-w,.99,.025,(w+e)/2,.53,side,glass);
        for(let x=w;x<=e+.05;x+=1.3)box3(f.root,.052,1.04,.055,x,.52,side,metal);
      }
    }
  }
  for(const flight of flights)for(const end of flight.endpoints){
    const f=levels.get(end.level);
    f.nodes.push(end.approach);
  }
  return flights;
}

// Consolidate repeated opaque detail into material batches inside local tiles.
// Animated meshes, camera blockers and transparent glazing retain their original mesh.
function batchArchitecture(root, blockers=[]) {
  root.updateMatrixWorld(true);
  const keep=new Set(blockers), batches=new Map(),worldToLocal=root.matrixWorld.clone().invert();
  const position=new THREE.Vector3();
  root.traverse(mesh=>{
    if(!mesh.isMesh||keep.has(mesh)||!mesh.geometry.attributes.uv||mesh.geometry.attributes.color)return;
    let mat=mesh.material;
    if(Array.isArray(mat)){
      if(!mat.every(m=>m===mat[0]))return;
      mat=mat[0];
    }
    if(mat.transparent || mat.alphaTest || mat.wireframe)return;
    for(let parent=mesh;parent&&parent!==root;parent=parent.parent){
      if(parent.userData.dyn || !parent.visible)return;
    }
    const p=mesh.getWorldPosition(position);
    const key=[Math.floor(p.x/13),Math.floor(p.z/13),mesh.renderOrder,mat.type,mat.color?.getHex(),
      mat.map?.uuid,mat.emissiveMap?.uuid,mat.emissive?.getHex(),mat.emissiveIntensity,
      mat.side,mat.metalness,mat.roughness,mat.depthWrite,mat.depthTest,mat.blending,mat.toneMapped,
      mesh.castShadow,mesh.receiveShadow].join(':');
    if(!batches.has(key))batches.set(key,{mat,items:[]});
    batches.get(key).items.push(mesh);
  });
  for(const {mat,items} of batches.values()){
    if(items.length<4)continue;
    const count=items.reduce((n,item)=>n+(item.geometry.index?.count||item.geometry.attributes.position.count),0);
    const pos=new Float32Array(count*3),nor=new Float32Array(count*3),uv=new Float32Array(count*2);
    let index=0;
    for(const mesh of items){
      const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
      geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(worldToLocal,mesh.matrixWorld));
      if(!geo.attributes.normal)geo.computeVertexNormals();
      pos.set(geo.attributes.position.array,index*3);
      nor.set(geo.attributes.normal.array,index*3);
      uv.set(geo.attributes.uv.array,index*2);
      index+=geo.attributes.position.count;
      geo.dispose();
      mesh.parent.remove(mesh);
    }
    const combined=new THREE.BufferGeometry();
    combined.setAttribute('position',new THREE.BufferAttribute(pos,3));
    combined.setAttribute('normal',new THREE.BufferAttribute(nor,3));
    combined.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const mesh=new THREE.Mesh(combined,mat);mesh.renderOrder=items[0].renderOrder;root.add(mesh);
  }
}
