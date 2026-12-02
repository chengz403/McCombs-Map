// All levels share the Level 4 plan's orientation, shafts and atrium footprint.
const STORY = 4.6;
const ATRIUM_WINDOW_COUNT = 9;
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

function registerLevel(model, level, reference, alignment) {
  const {atrium,gsb}=reference;
  const identity={world:x=>x,local:x=>x};
  let x=identity,z=identity;
  let gallery=null;
  if(alignment){
    ({x,z}=alignment);
  }else if(level!==4) {
    const a=model.atrium,s=model.gsb;
    const eastAnchor=level===5?[model.eastAnchor,reference.cba[2]+4.4]:null;
    model.floor.material=reference.floor.material;
    const mouth=model.cbaMouth.map((local,i)=>[local,reference.cbaStudy.connector.mouth[i]]);
    x=axisAlignment([[a[0],atrium[0]],[a[2],atrium[2]],[s[0],gsb[0]],[s[2],gsb[2]],...mouth,...(eastAnchor?[eastAnchor]:[])]);
    z=axisAlignment([[s[1],gsb[1]],[s[3],gsb[3]],[a[1],atrium[1]],[a[3],atrium[3]]]);
    if(eastAnchor){
      // The gallery runs diagonally across the east alignment anchors. Use a
      // single horizontal scale up to its lounge threshold, then blend back
      // before the escalators so their landings keep the shared alignment.
      gallery={
        cuts:[s[2],...mouth.map(([local])=>local),eastAnchor[0]],
        fullDepth:model.point([0,624])[1],
        sharedDepth:model.point([0,700])[1]
      };
    }
    const localOpening=reference.cba.map((n,i)=>(i%2?z:x).local(n));
    cutOpening(model.floor,model.floorShape,localOpening);
    // Level 5 is the top landing, with a ceiling over the escalator well.
    if(level<5)cutOpening(model.ceiling,model.ceilingShape,localOpening);
  }
  const galleryWest=gallery?.cuts[0],galleryEast=gallery?.cuts.at(-1);
  const blendAt=depth=>gallery?Math.max(0,Math.min(1,
    (gallery.sharedDepth-depth)/(gallery.sharedDepth-gallery.fullDepth))):0;
  function worldX(local,blend){
    const aligned=x.world(local);
    if(!blend||local<=galleryWest||local>=galleryEast)return aligned;
    const straight=x.world(galleryWest)+(local-galleryWest)*(x.world(galleryEast)-x.world(galleryWest))/(galleryEast-galleryWest);
    return aligned+(straight-aligned)*blend;
  }
  const toWorld=([a,b])=>[worldX(a,blendAt(b)),z.world(b)];
  function toLocal([a,b]){
    const depth=z.local(b),blend=blendAt(depth),aligned=x.local(a);
    if(!blend||aligned<=galleryWest||aligned>=galleryEast)return [aligned,depth];
    const i=gallery.cuts.findIndex(cut=>worldX(cut,blend)>=a);
    const west=gallery.cuts[i-1],east=gallery.cuts[i];
    const lo=worldX(west,blend),hi=worldX(east,blend);
    return [west+(east-west)*(a-lo)/(hi-lo),depth];
  }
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
        const [wx,wz]=toWorld([p.x,p.z]);
        lightSpots.push({pos:[wx,p.y+y,wz],color:object.color.clone(),intensity:object.intensity,range:object.distance});
      }
    }
    if(level===4 || !object.isMesh) return;
    const geom=object.geometry.clone(),pos=geom.attributes.position;
    inverse.copy(object.matrixWorld).invert();
    for(let i=0;i<pos.count;i++){
      before.fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld);
      after.set(worldX(before.x,blendAt(before.z)),before.y,z.world(before.z)).applyMatrix4(inverse);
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
  const boxes=model.colliders.map(c=>{
    const near=blendAt(c.minZ),far=blendAt(c.maxZ);
    return {
      minX:Math.min(worldX(c.minX,near),worldX(c.minX,far)),
      maxX:Math.max(worldX(c.maxX,near),worldX(c.maxX,far)),
      minZ:z.world(c.minZ),maxZ:z.world(c.maxZ)
    };
  });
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
    holes:model.holes?.map(poly=>poly.map(toWorld)),
    nodes:model.NODES.map(toWorld),
    entrances:model.ENTRANCES.map(o=>({...o,pos:plan(o.pos),look:plan(o.look)})),
    zoneAt:p=>model.zoneAt(toLocal(p)), extensions:[],
  };
}

function secondFloorAlignment(model, upper, reference) {
  const [gsbX,gsbZ]=upper.toWorld(upper.model.banks.gsb);
  const [cbaX,cbaZ]=upper.toWorld(upper.model.banks.cba);
  const [gsbWest,,gsbEast]=reference.gsb,[cbaWest,,cbaEast,cbaSouth]=reference.cba;
  const balconyEast=upper.toWorld([upper.model.plazaVoid[2],0])[0];
  const gsbDoors=model.gsbDoors.map((x,i)=>[x,upper.toWorld(upper.model.gsbDoors[i])[0]]);
  return {
    x:axisAlignment([
      [-60.16,balconyEast-1.2],[model.banks.gsb[0],gsbX],...gsbDoors,[-44.3,gsbWest],
      [model.banks.cba[0],cbaX],[-37.1,gsbEast],[model.hallStart,cbaWest-4.3],
      [model.hallLandings[0],cbaWest],[model.hallLandings[1],cbaEast],
    ]),
    z:axisAlignment([[model.banks.gsb[1],gsbZ],[model.banks.cba[1],cbaZ],[model.hallWall,cbaSouth+.10]]),
  };
}

function clearGsbWoodWall(f,flights){
  const wall=f.model.escalatorWoodWall;
  f.root.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(wall);
  const rails=flights.filter(flight=>flight.name==='GSB'&&flight.endpoints.some(end=>end.level===f.level))
    .flatMap(flight=>flight.cameraBlockers);
  const front=Math.max(bounds.min.z,...rails.map(mesh=>new THREE.Box3().setFromObject(mesh).max.z+.03));
  if(front<=bounds.min.z)return;
  const positions=wall.geometry.attributes.position,inverse=wall.matrixWorld.clone().invert();
  const vertex=new THREE.Vector3();
  // Recess the wall's existing face and attached side edges; do not add a second skin.
  for(let i=0;i<positions.count;i++){
    vertex.fromBufferAttribute(positions,i).applyMatrix4(wall.matrixWorld);
    if(Math.abs(vertex.z-bounds.min.z)>.001)continue;
    vertex.z=front;vertex.applyMatrix4(inverse);positions.setXYZ(i,vertex.x,vertex.y,vertex.z);
  }
  positions.needsUpdate=true;wall.geometry.computeVertexNormals();
  wall.geometry.computeBoundingBox();wall.geometry.computeBoundingSphere();
  for(const box of f.boxes){
    if(Math.abs(box.minX-bounds.min.x)<.001&&Math.abs(box.maxX-bounds.max.x)<.001&&
        Math.abs(box.minZ-bounds.min.z)<.001)box.minZ=front;
  }
}

function addBalconySoffit(lower,upper){
  // Reuse the registered floor outline and its openings so the underside meets
  // the front and side railings without covering the open lobby or escalators.
  const floor=upper.model.floor;
  const soffit=new THREE.Mesh(floor.geometry.clone(),upper.model.ceiling.material.clone());
  soffit.name='Level 3 balcony slab underside';
  soffit.position.copy(floor.position);soffit.position.y-=.20;
  soffit.quaternion.copy(floor.quaternion);soffit.scale.copy(floor.scale);
  soffit.material.side=THREE.DoubleSide;
  upper.root.add(soffit);
  upper.cam.push(soffit);lower.cam.push(soffit);
  upper.balconySoffit=soffit;
}

function connectPlazaRoof(lower,upper){
  const roof=lower.model.plazaRoof;
  const ridgeX=lower.toWorld(roof.innerEdge)[0];
  const ceilingX=upper.toWorld([upper.model.plazaVoid[2],0])[0];
  const eaveY=lower.y+roof.eave,ridgeY=lower.y+roof.ridge;
  // Overlap the ceiling edge slightly so the joint stays closed at grazing angles.
  const dx=ceilingX+.04-ridgeX,dy=upper.y+upper.model.H+.025-ridgeY;
  lower.root.updateWorldMatrix(true,true);
  const vertex=new THREE.Vector3();
  for(const mesh of roof.parts){
    const inverse=mesh.matrixWorld.clone().invert();
    const geometry=mesh.geometry,positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      vertex.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
      const t=Math.max(0,(vertex.y-eaveY)/(ridgeY-eaveY));
      vertex.x+=dx*t;vertex.y+=dy*t;
      vertex.applyMatrix4(inverse);positions.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
    positions.needsUpdate=true;geometry.computeVertexNormals();
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
  // Exterior scenery must start above the glass/ceiling joint, never hang
  // down through the shared balcony. Crop its UVs along with the geometry.
  const cutoff=upper.y+upper.model.H+.025;
  for(const mesh of roof.backdrops){
    const bounds=new THREE.Box3().setFromObject(mesh),inverse=mesh.matrixWorld.clone().invert();
    const geometry=mesh.geometry,{position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      vertex.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      if(vertex.y>=cutoff)continue;
      vertex.y=cutoff;uv.setY(i,(cutoff-bounds.min.y)/(bounds.max.y-bounds.min.y));
      vertex.applyMatrix4(inverse);position.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
    position.needsUpdate=uv.needsUpdate=true;geometry.computeVertexNormals();
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
}

function worldRect(f,[west,north,east,south]) {
  return [...f.toWorld([west,north]),...f.toWorld([east,south])];
}

function clipCeiling(group, openings) {
  // Cut each tiled roof from the outline of the ceiling, even at polygon joins.
  function split(poly,axis,limit,side) {
    const inside=[],outside=[];
    let a=poly.at(-1);
    for(const b of poly){
      const aIn=(a[axis]-limit)*side<=0,bIn=(b[axis]-limit)*side<=0;
      if(aIn!==bIn){
        const t=(limit-a[axis])/(b[axis]-a[axis]);
        const point=a.map((value,i)=>value+(b[i]-value)*t);
        inside.push(point);outside.push(point);
      }
      (bIn?inside:outside).push(b);
      a=b;
    }
    return [inside,outside];
  }
  group.updateWorldMatrix(true,true);
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {position,uv}=mesh.geometry.attributes,index=mesh.geometry.index;
    const vertices=[],texCoords=[];
    const vector=new THREE.Vector3(),inverse=mesh.matrixWorld.clone().invert();
    for(let i=0;i<(index?.count??position.count);i+=3){
      let pieces=[[0,1,2].map(offset=>{
        const k=index?index.getX(i+offset):i+offset;
        vector.fromBufferAttribute(position,k).applyMatrix4(mesh.matrixWorld);
        return [vector.x,vector.z,vector.y,uv.getX(k),uv.getY(k)];
      })];
      for(const [w,n,e,s] of openings){
        const kept=[];
        for(let piece of pieces){
          for(const [axis,limit,side] of [[0,w,-1],[0,e,1],[1,n,-1],[1,s,1]]){
            if(piece.length<3)break;
            const [inside,outside]=split(piece,axis,limit,side);
            if(outside.length>=3)kept.push(outside);
            piece=inside;
          }
        }
        pieces=kept;
      }
      for(const p of pieces)for(let j=1;j<p.length-1;j++){
        for(const [x,z,y,u,v] of [p[0],p[j],p[j+1]]){
          vector.set(x,y,z).applyMatrix4(inverse);
          vertices.push(vector.x,vector.y,vector.z);texCoords.push(u,v);
        }
      }
    }
    mesh.geometry.dispose();
    mesh.geometry=new THREE.BufferGeometry();
    mesh.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    mesh.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(texCoords,2));
    mesh.geometry.computeVertexNormals();
  });
}

const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.83,...extra});
const plaster=material(0xe5dccf), trim=material(0x323537);
const darkSteel=material(0x3b4143,{metalness:.36,roughness:.52});
const metal=material(0xabb2ad,{metalness:.36,roughness:.48});
const glass=material(0xbeccd0,{side:THREE.DoubleSide,transparent:true,opacity:.15,depthWrite:false,roughness:.21});
const coolWindow=material(0x6f8994,{emissive:0x455661,emissiveIntensity:.35});
const lightPanelMat=new THREE.MeshBasicMaterial({color:0xffeed6});
const yellow=material(0xd8b32a);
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
function addCbaLanding(f,reference) {
  const [w,n,e,s]=reference.cba;
  f.nodes.push([w-.77,n-1.61],[e+.75,n-1.61],[e+.80,n-.42]);
  if(f.level===4)return;
  const {bounds,hammerRight,hammerBack,deskLeft,deskBack,connector,objects,boxes,walls,camera,ceiling}=reference.cbaStudy;
  const [west,north,east,south]=bounds;
  const {west:hallWest,east:hallEast,center,crossing,study}=connector;
  const h=f.model.H;
  const hall=[hallWest,crossing,hallEast,study];
  const studyFloor=[
    [west,north,east,n],
    [west,n,w,south],
    [e,n,east,south],
    [west,south,hammerRight,hammerBack],
    [deskLeft,south,east,deskBack],
  ];
  // Continue the GSB east hallway across the CBA cross-corridor. The opening
  // and both wall returns use the fourth-floor passage's plan coordinates.
  const wallRuns=[
    [[hallWest,crossing],[hallWest,north]],
    [[hallEast,crossing],[hallEast,north]],
    [[hallEast,north],[east,north]],
    [[west,north],[west,hammerBack]],
    [[west,hammerBack],[hammerRight,hammerBack]],
    [[hammerRight,hammerBack],[hammerRight,south]],
    [[hammerRight,south],[deskLeft,south]],
    [[deskLeft,south],[deskLeft,deskBack]],
    [[deskLeft,deskBack],[east,deskBack]],
    [[east,deskBack],[east,south]],
  ];
  for(const [a,b] of wallRuns){
    addWall(f,a,b,h);
    const base=box3(f.root,meters(a,b),.10,.163,(a[0]+b[0])/2,.05,(a[1]+b[1])/2,trim);
    base.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  }
  let loungeWall;
  if(f.model.cbaLoungeRear){
    const [rear,end]=f.toWorld(f.model.cbaLoungeRear);
    const width=hallWest-rear,x=(rear+hallWest)/2;
    const fill=box3(f.root,width,h,end-crossing,x,h/2,(crossing+end)/2,plaster);
    fill.name='5.336A rear wall and corridor return';
    box3(f.root,width,.10,.026,x,.05,crossing-.012,trim);
    f.cam.push(fill);
    f.boxes.push({minX:rear,minZ:crossing,maxX:hallWest,maxZ:end});
    loungeWall=[rear,crossing,hallWest,end];
  }
  f.cbaPartition=[west-.18,crossing,Infinity,Infinity];

  const shared=objects.clone();
  const originals=[],copies=[];
  objects.traverse(o=>originals.push(o));shared.traverse(o=>copies.push(o));
  f.root.add(shared);
  const cameraSet=new Set(camera);
  originals.forEach((o,i)=>{if(cameraSet.has(o))f.cam.push(copies[i]);});
  shared.getObjectByName('CBA 4.200A plaque')?.parent.remove(shared.getObjectByName('CBA 4.200A plaque'));
  const directory=shared.getObjectByName('CBA floor directory');
  if(directory)f.directoryPanel=directory.children[1];
  f.boxes.push(...boxes);f.walls.push(...walls.map(({ax,az,bx,bz,h})=>({a:[ax,az],b:[bx,bz],h})));
  for(const [a,b,c,d] of [hall,...studyFloor]){
    const shape=new THREE.PlaneGeometry(c-a,d-b);
    const floor=new THREE.Mesh(shape,reference.floor.material);
    // Both floors share the same terrazzo repeat as the adjoining corridor.
    const uv=shape.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(c-a)+a,uv.getY(i)*(d-b)-d);
    floor.position.set((a+c)/2,.008,(b+d)/2);floor.rotation.x=-Math.PI/2;f.root.add(floor);
    f.extensions.push([a,b,c,d]);
    const roof=new THREE.Mesh(shape,ceiling);
    roof.position.set((a+c)/2,h-.027,(b+d)/2);roof.rotation.x=Math.PI/2;f.root.add(roof);
  }
  const studs=[
    ...Array.from({length:5},(_,i)=>[w-.7+(e-w+1.4)*i/4,north+1.1]),
    [center,(crossing+study)/2],[w-1.3,n+1.2],[e+1.5,n+1.2]
  ];
  for(const [x,z] of studs){
    box3(f.root,1.22,.026,.57,x,h-.054,z,lightPanelMat);
    f.lightSpots.push({pos:[x,f.y+h-.29,z],color:new THREE.Color(0xffebd5),intensity:.70,range:9});
  }
  const gsb=f.toWorld(f.model.cbaHallStart),junction=f.toWorld(f.model.cbaJunction);
  const approach=[center,crossing],entry=[center,study+.40];
  const studyAisle=[center,n-3.4];
  f.nodes.push(gsb,junction,approach,entry,studyAisle,[w-.95,n-3.4],[e+.86,n-3.4]);
  if(f.level===3)f.nodes.push([-45.5,16.25],[-47.5,20],[-49,31.75]);
  f.cbaConnector={gsb,junction,approach,entry,hall,loungeWall};
  f.entrances.push({id:'gsb-cba',name:'GSB · toward the CBA walkway',pos:gsb,look:junction});
  const landing=[w-1.07,n-1.56];
  f.entrances.push({id:'cba-shaft',name:'CBA study area and escalators',pos:landing,look:[(w+e)/2,n+1]});
  f.rooms.set('cbaesc',{level:f.level,name:'CBA escalators',full:'CBA study area',dest:landing,beacon:landing,say:'The CBA escalators are'});
  const zoneAt=f.zoneAt;
  f.zoneAt=p=>insideRect(p,hall)?'GSB–CBA walkway':
    studyFloor.some(rect=>insideRect(p,rect))?'CBA study area · escalator landings':zoneAt(p);
}

function closeCbaTop(f,shaft,flights) {
  const [,north,,south]=shaft;
  const center=(north+south)/2;
  for(const flight of flights){
    if(flight.name!=='CBA')continue;
    const end=flight.endpoints.find(end=>end.level===f.level);
    if(!end)continue;
    // Enclose the unused half of each landing and leave the Level 4 lane open.
    const edge=flight.z<center?south:north;
    addWall(f,[end.x,center],[end.x,edge],f.model.H);
    box3(f.root,.163,.10,Math.abs(edge-center),end.x,.05,(edge+center)/2,trim);
  }
}

function atriumArchitecture(court,atr,levels) {
  const [w,n,e,s]=atr;
  const cx=(w+e)/2,cz=(n+s)/2,dx=e-w,dz=s-n;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#e1d5c6';ctx.fillRect(0,0,512,256);
  const colors=['#cb7254','#d27c60','#c56b50','#d78365','#cf785c'];
  for(let r=0;r<16;r++)for(let k=-1;k<8;k++){
    const column=(k+8)%8;
    ctx.fillStyle=colors[(r*11+column*7+Math.floor(r/3)*column)%colors.length];
    ctx.fillRect(k*64+(r%2)*32+3,r*16+2,58,12);
  }
  const brickMap=new THREE.CanvasTexture(c);brickMap.encoding=THREE.sRGBEncoding;
  brickMap.wrapS=brickMap.wrapT=THREE.RepeatWrapping;
  brickMap.anisotropy=8;
  const brickMaterial=material(0xfff5ea,{map:brickMap});
  function tileBrick(mesh,width,height,left,bottom){
    const uv=mesh.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(left+uv.getX(i)*width)/2.16,(bottom+uv.getY(i)*height)/1.2);
  }
  const cameraBarrier=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,visible:false});
  const dummyCanvas=document.createElement('canvas');dummyCanvas.width=64;dummyCanvas.height=160;
  const dummy=dummyCanvas.getContext('2d');
  dummy.fillStyle='#56666e';dummy.fillRect(0,0,64,160);
  dummy.fillStyle='#858d8e';dummy.fillRect(0,50,64,62);
  dummy.fillStyle='#a3a7a6';dummy.fillRect(0,112,64,48);
  dummy.fillStyle='#77868d';dummy.beginPath();dummy.moveTo(0,0);dummy.lineTo(63,0);
  dummy.lineTo(0,78);dummy.closePath();dummy.fill();
  dummy.fillStyle='#3f484c';dummy.fillRect(0,110,64,3);
  const dummyMap=new THREE.CanvasTexture(dummyCanvas);dummyMap.encoding=THREE.sRGBEncoding;
  const dummyGlass=material(0xffffff,{map:dummyMap,roughness:.4});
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
  function brickBand(side,bottom,height,depth,inset){
    const band=facade(side,side.width/2,bottom+height/2,side.width,height,depth,brickMaterial,inset);
    tileBrick(band,side.width,height,0,bottom);
  }
  function realWindowRow(side,level,north){
    const f=levels.get(level);
    const width=1.08,bottom=.30,top=2.70,height=top-bottom;
    const reserve=north?2.05:0; // The north wall starts with the Level 5 locker bank.
    const step=(side.width-reserve)/ATRIUM_WINDOW_COUNT;
    function panel(left,right,low,high){
      const size=right-left,tall=high-low,center=(left+right)/2,y=(low+high)/2;
      const [wallX,wallZ]=side.at(center,-.094);
      box3(f.root,size,tall,.188,wallX,y,wallZ,f.model.atriumWallFinish);
      const [x,z]=side.at(center,.003);
      const face=new THREE.Mesh(new THREE.PlaneGeometry(size,tall),brickMaterial);
      tileBrick(face,size,tall,left,f.y+low);
      face.position.set(x,y,z);face.rotation.y=side.turn;f.root.add(face);
    }
    panel(0,side.width,0,bottom);
    panel(0,side.width,top,f.model.H);
    let start=0;
    for(let i=0;i<ATRIUM_WINDOW_COUNT;i++){
      const center=reserve+step*(i+.5),left=center-width/2,right=center+width/2;
      panel(start,left,bottom,top);
      start=right;
      const [x,z]=side.at(center,-.065);
      const pane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),glass);
      pane.name=north?'Atrium north glass window':'Atrium south glass window';
      pane.position.set(x,(bottom+top)/2,z);pane.rotation.y=side.turn;f.root.add(pane);
      for(const offset of [left,right]){
        const [jambX,jambZ]=side.at(offset,-.035);
        box3(f.root,.054,height+.054,.126,jambX,(bottom+top)/2,jambZ,trim);
      }
      for(const y of [bottom,1.10,1.90,top])box3(f.root,width,.045,.12,x,y,z,trim);
    }
    panel(start,side.width,bottom,top);
    const [x,z]=side.at(side.width/2,0);
    const guard=new THREE.Mesh(new THREE.PlaneGeometry(side.width,f.model.H),cameraBarrier);
    guard.position.set(x,f.model.H/2,z);guard.rotation.y=side.turn;
    f.root.add(guard);f.cam.push(guard);
  }
  for(const [i,side] of sides.entries()){
    for(const level of [3,4,5,6]){
      const y=elevation(level);
      if(level<6)brickBand(side,y+2.95,1.62,.24,-.12);
      if(level===3)continue; // the original Level 3 lobby opens into the seating court
      if(level<6&&(i===0||i===2)){
        realWindowRow(side,level,i===0);
        continue;
      }
      if(level===6){
        brickBand(side,y,.56,.28,0);
        facade(side,side.width/2,y+1.63,side.width,2.18,.04,i===0?glass:coolWindow);
        const bays=Math.round(side.width/1.5);
        for(let b=0;b<=bays;b++)facade(side,b*side.width/bays,y+1.6,.05,2.2,.07,trim);
        facade(side,side.width/2,y+1.13,side.width,.055,.12,trim,.075);
      }else{
        brickBand(side,y,2.86,.12,.02);
        const count=Math.floor(side.width/1.57);
        for(let p=0;p<count;p++){
          const at=side.width*(p+.5)/count;
          facade(side,at,y+1.55,.61,1.82,.045,trim,.105);
          facade(side,at,y+1.55,.49,1.70,.038,dummyGlass,.137);
        }
      }
    }
  }
  addAtriumLonghorn(court,cx,elevation(3)+3.73,s-.08);
  const eave=elevation(6)+3.05,peak=eave+2.05,inset=2.6;
  const A=[w,eave,n],B=[e,eave,n],C=[e,eave,s],D=[w,eave,s];
  const R=[cx,peak,n+inset],S=[cx,peak,s-inset];
  const positions=new Float32Array([...A,...D,...S,...A,...S,...R,...B,...R,...S,...B,...S,...C,...A,...R,...B,...D,...C,...S]);
  const canopy=new THREE.BufferGeometry();canopy.setAttribute('position',new THREE.BufferAttribute(positions,3));canopy.computeVertexNormals();
  const sky=new THREE.MeshBasicMaterial({color:0xb2c9d3,side:THREE.DoubleSide});
  const skylight=new THREE.Mesh(canopy,sky);skylight.name='CBA atrium skylight roof';court.add(skylight);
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

function addAtriumLonghorn(court,x,y,z){
  const mount=new THREE.Group();mount.name='Atrium Longhorn';mount.position.set(x,y,z);
  mount.rotation.y=Math.PI;court.add(mount);
  const skull=new THREE.Shape();
  skull.moveTo(-.24,.19);skull.quadraticCurveTo(0,.33,.24,.19);
  skull.lineTo(.22,-.04);skull.quadraticCurveTo(.12,-.23,.10,-.43);
  skull.lineTo(.06,-.48);skull.lineTo(-.06,-.48);skull.lineTo(-.10,-.43);
  skull.quadraticCurveTo(-.12,-.23,-.22,-.04);skull.closePath();
  const head=new THREE.Mesh(new THREE.ExtrudeGeometry(skull,{depth:.18,bevelEnabled:true,
    bevelThickness:.028,bevelSize:.028,bevelSegments:2,curveSegments:8}),material(0x785037));
  head.position.z=.045;mount.add(head);
  const ivory=material(0xe9dbc0,{roughness:.52});
  for(const direction of [-1,1]){
    const curve=new THREE.CatmullRomCurve3([[.18,.16,.16],[.42,.12,.22],[.76,.075,.23],
      [1.07,.15,.18],[1.37,.33,.12],[1.52,.48,.08]].map(([a,b,c])=>new THREE.Vector3(a*direction,b,c)));
    const segments=24,sides=8,radius=.085;
    const geometry=new THREE.TubeGeometry(curve,segments,radius,sides);
    const positions=geometry.attributes.position,point=new THREE.Vector3();
    for(let i=0;i<=segments;i++){
      const center=curve.getPointAt(i/segments),scale=1-.96*i/segments;
      for(let j=0;j<=sides;j++){
        const index=i*(sides+1)+j;
        point.fromBufferAttribute(positions,index).sub(center).multiplyScalar(scale).add(center);
        positions.setXYZ(index,point.x,point.y,point.z);
      }
    }
    geometry.computeVertexNormals();mount.add(new THREE.Mesh(geometry,ivory));
  }
}

function buildFlights(scene,shafts,levels){
  const flights=[];
  for(const shaft of shafts){
    const [w,n,e,s]=shaft.rect;
    for(let bottom=shaft.bottom;bottom<shaft.top;bottom++){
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
        const flight={name:shaft.name,z,w,e,endpoints};
        for(const end of endpoints)end.approach=[end.x+end.side*1.33,z];
        flights.push(flight);
        const group=new THREE.Group();
        group.name=shaft.name+' '+bottom+'–'+top+' '+(upLane?'up':'down');
        scene.add(group);
        const y0=elevation(endpoints[0].level),y1=elevation(endpoints[1].level);
        const ascending=Math.sign(y1-y0);
        fitEscalator(group,flight,y0,y1,upLane?ascending:-ascending);
        for(const end of endpoints){
          const f=levels.get(end.level);
          f.cam.push(...flight.cameraBlockers);
          // The handrail returns project beyond the shaft: keep bodies out of those returns.
          const a=end.x+end.side*1.07,b=end.x;
          for(const side of [-1,1])f.boxes.push({
            minX:Math.min(a,b),maxX:Math.max(a,b),
            minZ:z+side*.583-.055,maxZ:z+side*.583+.055,
          });
        }
      }
    }
    for(let level=shaft.bottom;level<=shaft.top;level++){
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

// Ease the treads into level comb plates at each end. The belt animates separately
// from the walking surface so stopping on a flight leaves the player in place.
function fitEscalator(group,flight,y0,y1,beltDirection){
  flight.cameraBlockers=[];
  const {w,e,z,endpoints}=flight,run=e-w,transition=.92;
  const pitch=run/Math.round(run/.34);
  flight.heightAt=x=>{
    const d=THREE.MathUtils.clamp(x-w,0,run);
    let distance=d-transition/2;
    if(d<transition)distance=d*d/(2*transition);
    else if(d>run-transition)distance=run-transition-(run-d)**2/(2*transition);
    return y0+(y1-y0)*distance/(run-transition);
  };
  const grooves=document.createElement('canvas');grooves.width=128;grooves.height=128;
  const ink=grooves.getContext('2d');
  ink.fillStyle='#323536';ink.fillRect(0,0,128,128);
  for(let x=0;x<128;x+=4){
    ink.fillStyle='#171a1b';ink.fillRect(x,0,2,128);
    ink.fillStyle='#636869';ink.fillRect(x+2,0,1,128);
  }
  const ribbed=new THREE.CanvasTexture(grooves);ribbed.encoding=THREE.sRGBEncoding;
  const tread=material(0x878e8f,{map:ribbed,metalness:.31,roughness:.58});
  const stepGeometry=new THREE.BoxGeometry(1,1,1.01);
  stepGeometry.rotateY(Math.PI/2);
  // Orient the grooves along the flight while retaining a one-meter mesh for instancing.
  stepGeometry.scale(1/1.01,1,1.01);
  const treadCount=Math.round(run/pitch)+1;
  const belt=new THREE.InstancedMesh(stepGeometry,tread,treadCount);
  belt.name='Moving escalator treads';belt.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const edges=new THREE.InstancedMesh(new THREE.BoxGeometry(.024,.009,.99),yellow,treadCount);
  edges.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  belt.frustumCulled=edges.frustumCulled=false;
  group.add(belt,edges);
  const pose=new THREE.Object3D();
  flight.animate=time=>{
    const phase=((beltDirection*time*.88%pitch)+pitch)%pitch;
    for(let i=0;i<treadCount;i++){
      const start=w+(i-1)*pitch+phase;
      const a=Math.max(w,start),b=Math.min(e,start+pitch),width=Math.max(.001,b-a);
      const center=(a+b)/2,top=flight.heightAt(center);
      const height=Math.abs(flight.heightAt(b)-flight.heightAt(a))+.046;
      pose.position.set(center,top-height/2,z);pose.scale.set(width,height,1);pose.updateMatrix();
      belt.setMatrixAt(i,pose.matrix);
      pose.position.set(Math.sign(y1-y0)>0?b-.013:a+.013,top+.003,z);
      pose.scale.set(Math.min(1,width/.03),1,1);pose.updateMatrix();edges.setMatrixAt(i,pose.matrix);
    }
    belt.instanceMatrix.needsUpdate=edges.instanceMatrix.needsUpdate=true;
  };
  flight.animate(0);
  const rubber=material(0x181a1a,{roughness:.54});
  const cba=flight.name==='CBA';
  const skirt=cba?darkSteel:glass;
  const xs=[w-1.02,w-.93,w-.74,w-.40,w,...Array.from({length:27},(_,i)=>w+run*(i+1)/28),e,e+.4,e+.74,e+.93,e+1.02];
  const railHeight=x=>.88-.57*THREE.MathUtils.smoothstep(Math.max(w-x,x-e,0),.54,1.03);
  const pane=(side,offset,lower,upper,mat)=>{
    const vertices=[];
    const pt=(x,edge)=>[x,flight.heightAt(x)+edge(x),z+side*offset];
    for(let i=1;i<xs.length;i++){
      const a=xs[i-1],b=xs[i];
      vertices.push(...pt(a,lower),...pt(b,lower),...pt(b,upper),...pt(a,lower),...pt(b,upper),...pt(a,upper));
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,mat);group.add(mesh);
    flight.cameraBlockers.push(mesh);
  };
  const doubleSided=mat=>{const copy=mat.clone();copy.side=THREE.DoubleSide;return copy;};
  const sideTrim=doubleSided(metal),sideSkirt=doubleSided(skirt),underbody=doubleSided(darkSteel);
  for(const side of [-1,1]){
    pane(side,.560,x=>x<w||x>e?-.035:-.44,()=>.075,underbody);
    pane(side,.575,()=>.052,x=>railHeight(x)-.032,sideSkirt);
    pane(side,.590,x=>railHeight(x)-.087,x=>railHeight(x),sideTrim);
    pane(side,.521,()=>.02,()=>.095,sideTrim);
    const curve=new THREE.CatmullRomCurve3(xs.map(x=>new THREE.Vector3(x,flight.heightAt(x)+railHeight(x),z+side*.583)),false,'centripetal');
    const handrail=new THREE.Mesh(new THREE.TubeGeometry(curve,64,.045,8,false),rubber);
    group.add(handrail);flight.cameraBlockers.push(handrail);
  }
  const center=(y0+y1)/2;
  const chassis=box3(group,Math.hypot(run,STORY)-.85,.22,1.07,(w+e)/2,center-.45,z,darkSteel);
  chassis.rotation.z=Math.atan2(y1-y0,run);
  flight.cameraBlockers.push(chassis);
  for(const end of endpoints){
    const y=elevation(end.level);
    box3(group,1.1,.045,1.13,end.x+end.side*.55,y+.001,z,metal);
    box3(group,.045,.014,1.01,end.x+end.side*.035,y+.022,z,yellow);
  }
}

// Consolidate repeated opaque detail into material batches inside local tiles.
// Animated meshes, camera blockers and transparent glazing retain their original mesh.
function batchArchitecture(root, blockers=[]) {
  root.updateMatrixWorld(true);
  const keep=new Set(blockers), batches=new Map(),worldToLocal=root.matrixWorld.clone().invert();
  const position=new THREE.Vector3();
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||keep.has(mesh)||!mesh.geometry.attributes.uv||mesh.geometry.attributes.color)return;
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
