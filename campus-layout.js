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

function sixthFloorAlignment(model,reference) {
  const [west,north,east,south]=model.atrium;
  const [pitWest,pitNorth,pitEast,pitSouth]=model.escalatorWell;
  const [atrWest,atrNorth,atrEast,atrSouth]=reference.atrium;
  const [shaftWest,shaftNorth,shaftEast,shaftSouth]=reference.cba;
  // The standalone plan puts the Finance bridge on the left. Turning it
  // through 180 degrees gives it the campus orientation without mirroring signs.
  const x=axisAlignment([[-east,atrWest],[-west,atrEast],[-pitEast,shaftWest],[-pitWest,shaftEast]]);
  const atriumDepth=axisAlignment([[-south,atrNorth],[-north,atrSouth]]);
  const [laneNorth,laneSouth]=model.escalatorLaneDepths;
  const shaftWidth=shaftSouth-shaftNorth;
  const bridgeDepth=axisAlignment([
    [-south,atrNorth],[-pitSouth,shaftNorth],[-laneSouth,shaftNorth+.27*shaftWidth],
    [-laneNorth,shaftNorth+.74*shaftWidth],[-pitNorth,shaftSouth],[-north,atrSouth],
  ]);
  const mouth=-model.walkwayMouth[0],bend=-model.walkwayBend[0];
  // Keep the entire straight exterior wall in the shaft's alignment. Blend
  // only at the short return, where its collision boundary is a separate run.
  const weight=along=>Math.max(0,Math.min(1,(along-mouth)/(bend-mouth)));
  const depthAt=(local,t)=>THREE.MathUtils.lerp(atriumDepth.world(local),bridgeDepth.world(local),t);
  const cuts=[-south,-pitSouth,-laneSouth,-laneNorth,-pitNorth,-north];
  const toWorld=([a,b])=>[x.world(-a),depthAt(-b,weight(-a))];
  const toLocal=([a,b])=>{
    const along=x.local(a),t=weight(along);
    if(t===0)return [-along,-atriumDepth.local(b)];
    if(t===1)return [-along,-bridgeDepth.local(b)];
    const first=depthAt(cuts[0],t),last=depthAt(cuts.at(-1),t);
    if(b<=first)return [-along,-(cuts[0]+b-first)];
    if(b>=last)return [-along,-(cuts.at(-1)+b-last)];
    const i=cuts.findIndex(v=>depthAt(v,t)>=b);
    const near=depthAt(cuts[i-1],t),far=depthAt(cuts[i],t);
    return [-along,-THREE.MathUtils.lerp(cuts[i-1],cuts[i],(b-near)/(far-near))];
  };
  return {toWorld,toLocal};
}

function alignedBounds(toWorld,[west,north,east,south]) {
  const corners=[[west,north],[west,south],[east,north],[east,south]].map(toWorld);
  const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
  return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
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
  model.layoutSwingDoors?.();
  if(level===6&&!alignment)alignment=sixthFloorAlignment(model,reference);
  const {atrium,gsb}=reference;
  const identity={world:x=>x,local:x=>x};
  let x=identity,z=identity;
  let gallery=null;
  if(alignment?.x){
    ({x,z}=alignment);
  }else if(!alignment&&level!==4) {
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
    cutOpening(model.ceiling,model.ceilingShape,localOpening);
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
  const toWorld=alignment?.toWorld??(([a,b])=>[worldX(a,blendAt(b)),z.world(b)]);
  function toLocal([a,b]){
    if(alignment?.toLocal)return alignment.toLocal([a,b]);
    const depth=z.local(b),blend=blendAt(depth),aligned=x.local(a);
    if(!blend||aligned<=galleryWest||aligned>=galleryEast)return [aligned,depth];
    const i=gallery.cuts.findIndex(cut=>worldX(cut,blend)>=a);
    const west=gallery.cuts[i-1],east=gallery.cuts[i];
    const lo=worldX(west,blend),hi=worldX(east,blend);
    return [west+(east-west)*(a-lo)/(hi-lo),depth];
  }
  const plan=p=>toWorld(model.point(p));
  const alignArchitecture=model.alignArchitecture?.(toWorld)??((object,point)=>toWorld(point));
  const y=elevation(level);
  const lightSpots=[];
  const sourceLights=[];
  model.scene.updateMatrixWorld(true);
  const before=new THREE.Vector3(),after=new THREE.Vector3(),inverse=new THREE.Matrix4();
  const floorUvOrigin=toWorld([0,0]);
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
    const floorUV=object.userData.registeredFloorUV?geom.attributes.uv:null;
    inverse.copy(object.matrixWorld).invert();
    for(let i=0;i<pos.count;i++){
      before.fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld);
      const [wx,wz]=alignArchitecture(object,[before.x,before.z]);
      after.set(wx,before.y,wz).applyMatrix4(inverse);
      pos.setXYZ(i,after.x,after.y,after.z);
      // Project the terrazzo in its aligned floor plane to keep thin triangles from stretching the tile pattern.
      floorUV?.setXY(i,wz-floorUvOrigin[1],wx-floorUvOrigin[0]);
    }
    geom.computeVertexNormals();
    geom.computeBoundingBox();
    geom.computeBoundingSphere();
    object.geometry=geom;
  });
  // Geometry is aligned in world coordinates. Keep swinging hinges on their
  // aligned jambs so the leaves rotate around the same point after registration.
  for(const pivot of model.doorPivots??[]){
    pivot.getWorldPosition(before);
    const [wx,wz]=toWorld([before.x,before.z]);
    const shift=pivot.parent.worldToLocal(after.set(wx,before.y,wz)).sub(pivot.position);
    pivot.position.add(shift);
    for(const child of pivot.children)child.position.sub(shift);
  }
  for(const light of sourceLights)light.parent.remove(light);
  model.scene.position.y=y;
  model.scene.name='Level '+level;
  const boxes=model.colliders.map(c=>{
    const [minX,minZ,maxX,maxZ]=alignedBounds(toWorld,[c.minX,c.minZ,c.maxX,c.maxZ]);
    return {minX,minZ,maxX,maxZ};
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
  const [minX,minZ,maxX,maxZ]=alignedBounds(toWorld,model.bounds.flat());
  return {level,y,model,boxes,walls,rooms,lightSpots,toLocal,toWorld,plan,root:model.scene,cam:model.camBlockers,
    bounds:[[minX,minZ],[maxX,maxZ]],footprint:model.footprint?.map(poly=>poly.map(toWorld)),
    holes:model.holes?.map(poly=>poly.map(toWorld)),
    nodes:model.NODES.map(toWorld),
    entrances:model.ENTRANCES.map(o=>({...o,pos:plan(o.pos),look:plan(o.look)})),
    zoneAt:p=>model.zoneAt(toLocal(p)), extensions:[],
  };
}

// Register swing thresholds in each model's plan, including diagonal and mirrored portals.
function makeSwingDoors(){
  const doors=[];
  function add(portal,width,leaves,center=0,depth=0){
    for(const {hinge} of leaves)hinge.userData.noMerge=true;
    doors.push({portal,width,leaves,center,depth,amount:0,hold:0,direction:1});
  }
  function layoutSwingDoors(){
    for(const door of doors){
      door.portal.updateWorldMatrix(true,false);
      const matrix=door.portal.matrixWorld;
      door.origin=new THREE.Vector3(door.center,0,door.depth).applyMatrix4(matrix);
      door.normal=new THREE.Vector3(0,0,1).transformDirection(matrix);
      door.tangent=new THREE.Vector3(1,0,0).transformDirection(matrix);
    }
  }
  const distance=(p,door,axis)=>(p[0]-door.origin.x)*axis.x+(p[1]-door.origin.z)*axis.z;
  function canPushThroughDoor(from,to){
    for(const door of doors){
      const d=distance(from,door,door.normal),next=distance(to,door,door.normal);
      if(Math.abs(distance(to,door,door.tangent))>=door.width/2||Math.abs(d)>.36||Math.abs(next)>.25||
        (d!==0&&Math.sign(d)*(next-d)>=0)||next===d)continue;
      if(door.amount<.08)door.direction=Math.sign(d)||-Math.sign(next);
      door.hold=.9;
      if(door.amount<.92)return false;
    }
    return true;
  }
  function update(dt,position){
    for(const door of doors){
      door.hold=Math.max(0,door.hold-dt);
      const inSwing=door.amount>.1&&Math.abs(distance(position,door,door.normal))<1.12&&
        Math.abs(distance(position,door,door.tangent))<door.width/2+.12;
      const target=door.hold>0||inSwing?1:0;
      door.amount=THREE.MathUtils.lerp(door.amount,target,Math.min(1,dt*(target?13:5)));
      for(const {hinge,side} of door.leaves)hinge.rotation.y=-side*door.direction*door.amount*1.52;
    }
  }
  return {add,layoutSwingDoors,canPushThroughDoor,update,
    get pivots(){return doors.flatMap(door=>door.leaves.map(({hinge})=>hinge));}};
}

function secondFloorAlignment(model, upper, reference) {
  const [gsbX,gsbZ]=upper.toWorld(upper.model.banks.gsb);
  const [cbaX,cbaZ]=upper.toWorld(upper.model.banks.cba);
  const [gsbWest,,gsbEast]=reference.gsb,[cbaWest,,cbaEast,cbaSouth]=reference.cba;
  const balconyEast=upper.toWorld([upper.model.plazaVoid[2],0])[0];
  const gsbDoors=model.gsbDoors.map((x,i)=>[x,upper.toWorld(upper.model.gsbDoors[i])[0]]);
  const anchors=[
    [-60.16,balconyEast-1.2],[model.banks.gsb[0],gsbX],...gsbDoors,[-44.3,gsbWest],
    [model.banks.cba[0],cbaX],[-37.1,gsbEast],[model.hallStart,cbaWest-4.3],
    [model.hallLandings[0],cbaWest],[model.hallLandings[1],cbaEast],
  ];
  const x=axisAlignment(anchors);
  const z=axisAlignment([[model.banks.gsb[1],gsbZ],[model.banks.cba[1],cbaZ],[model.hallWall,cbaSouth+.10]]);
  // Keep each diagonal donor wall on one linear scale. Blend back toward the
  // existing elevator alignment across the lobby, using the same map for movement and rendering.
  const ranges=model.donorWallXRanges;
  const ends=ranges.flat();
  const straight=axisAlignment([
    ...anchors.filter(([a])=>!ranges.some(([lo,hi])=>a>lo&&a<hi)),
    ...ends.map(a=>[a,x.world(a)]),
  ]);
  const cuts=[...new Set([...anchors.map(([a])=>a),...ends])].sort((a,b)=>a-b);
  const weight=depth=>THREE.MathUtils.clamp((-11.8-depth)/2.0,0,1);
  const worldX=(a,t)=>THREE.MathUtils.lerp(x.world(a),straight.world(a),t);
  const toWorld=([a,b])=>[worldX(a,weight(b)),z.world(b)];
  function toLocal([a,b]){
    const depth=z.local(b),t=weight(depth);
    if(t===0)return [x.local(a),depth];
    if(t===1)return [straight.local(a),depth];
    const i=cuts.findIndex(cut=>worldX(cut,t)>=a);
    if(i<1)return [x.local(a),depth];
    const lo=cuts[i-1],hi=cuts[i],start=worldX(lo,t),end=worldX(hi,t);
    return [THREE.MathUtils.lerp(lo,hi,(a-start)/(end-start)),depth];
  }
  return {toWorld,toLocal};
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
  // Seat the exterior brick on the ridge behind the ceiling joint.
  // Its lower edge stays above the interior ceiling.
  const cutoff=upper.y+upper.model.H+.025;
  for(const mesh of roof.backdrops){
    const bounds=new THREE.Box3().setFromObject(mesh),inverse=mesh.matrixWorld.clone().invert();
    const geometry=mesh.geometry,{position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      vertex.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      vertex.x=ceilingX-.025;
      if(vertex.y<cutoff){
        vertex.y=cutoff;uv.setY(i,(cutoff-bounds.min.y)/(bounds.max.y-bounds.min.y));
      }
      vertex.applyMatrix4(inverse);position.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
    position.needsUpdate=uv.needsUpdate=true;geometry.computeVertexNormals();
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
}

function worldRect(f,[west,north,east,south]) {
  return alignedBounds(f.toWorld,[west,north,east,south]);
}

function clipArchitecture(group, openings) {
  // Cut the intersecting triangles while preserving UVs and material groups.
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
  const bounds=new THREE.Box3();
  group.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.attributes.uv)return;
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    bounds.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    const cuts=openings.filter(([w,n,e,s])=>bounds.max.x>w&&bounds.min.x<e&&bounds.max.z>n&&bounds.min.z<s);
    if(!cuts.length)return;
    const {position,uv}=mesh.geometry.attributes,index=mesh.geometry.index;
    const vertices=[],texCoords=[];
    const vector=new THREE.Vector3(),inverse=mesh.matrixWorld.clone().invert();
    const geometry=new THREE.BufferGeometry();
    const ranges=Array.isArray(mesh.material)?mesh.geometry.groups:[{start:0,count:index?.count??position.count}];
    for(const range of ranges){
      const start=vertices.length/3;
      for(let i=range.start;i<range.start+range.count;i+=3){
        let pieces=[[0,1,2].map(offset=>{
          const k=index?index.getX(i+offset):i+offset;
          vector.fromBufferAttribute(position,k).applyMatrix4(mesh.matrixWorld);
          return [vector.x,vector.z,vector.y,uv.getX(k),uv.getY(k)];
        })];
        for(const [w,n,e,s] of cuts){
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
      if(Array.isArray(mesh.material))geometry.addGroup(start,vertices.length/3-start,range.materialIndex);
    }
    mesh.geometry.dispose();
    mesh.geometry=geometry;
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

function addMainElevatorBank(f,reference) {
  const [a,b]=f.model.elevatorFace.map(f.toWorld);
  const left=Math.min(a[0],b[0]),right=Math.max(a[0],b[0]);
  const depth=(a[1]+b[1])/2, width=right-left;
  const center=(left+right)/2, ceiling=f.model.H, top=2.27;
  const opening=1.08, half=opening/2, centers=[-1.01,1.01];
  const shell=material(0x3d372d,{metalness:.38,roughness:.46});
  const frame=material(0x211e18,{metalness:.36,roughness:.45});
  const brass=material(0x8d7650,{metalness:.5,roughness:.38});
  const steel=material(0xa7a29a,{metalness:.37,roughness:.47});
  const black=material(0x171714);
  const cabFloor=material(0x4d4a46);
  const amber=new THREE.MeshBasicMaterial({color:0xff9e42,toneMapped:false});
  const group=new THREE.Group();
  group.name='GSB main elevator bank';
  group.position.set(center,0,depth);
  group.rotation.y=Math.PI;
  f.root.add(group);

  function graphic(name,w,h,x,y,z,px,py,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=px;canvas.height=py;
    draw(canvas.getContext('2d'));
    const map=new THREE.CanvasTexture(canvas);
    map.encoding=THREE.sRGBEncoding;
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
    panel.name=name;panel.position.set(x,y,z);group.add(panel);
    return panel;
  }

  const doorFinish=material(0x4b4438,{metalness:.46,roughness:.41});
  const brush=document.createElement('canvas');
  brush.width=128;brush.height=256;
  const ctx=brush.getContext('2d'),shade=ctx.createLinearGradient(0,0,128,0);
  shade.addColorStop(0,'#aaa194');shade.addColorStop(.44,'#cfc6b9');shade.addColorStop(1,'#b3a89b');
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,256);
  ctx.fillStyle='rgba(28,19,11,.085)';
  for(let y=1;y<256;y+=3)ctx.fillRect(0,y,128,1);
  doorFinish.map=new THREE.CanvasTexture(brush);
  doorFinish.map.encoding=THREE.sRGBEncoding;

  const header=box3(group,width+.025,ceiling-top+.03,.155,0,(top+ceiling)/2,.041,shell);
  f.cam.push(header);
  box3(group,width,.012,.011,0,top+.028,.124,frame);
  box3(group,.010,ceiling-top,.009,0,(top+ceiling)/2,.123,frame);
  let edge=-width/2;
  for(const end of [centers[0]-half,centers[1]-half,width/2]){
    const span=end-edge;
    const pier=box3(group,span+.012,top,.20,edge+span/2,top/2,.031,shell);
    f.cam.push(pier);
    box3(group,span,.014,.015,edge+span/2,.017,.136,frame);
    edge=end+opening;
  }
  f.walls.push({a:[left,depth-.08],b:[right,depth-.08],h:.08});

  const cars=centers.map((x,i)=>{
    const roof=2.36,cabWidth=1.60,cabDepth=1.23;
    box3(group,cabWidth,roof,.08,x,roof/2,-cabDepth,steel);
    box3(group,cabWidth,.026,cabDepth,x,.012,-cabDepth/2,cabFloor);
    box3(group,cabWidth,.046,cabDepth,x,roof,-cabDepth/2,steel);
    box3(group,.99,.028,.44,x,roof-.035,-.67,lightPanelMat);
    box3(group,cabWidth-.20,.047,.065,x,.91,-cabDepth+.071,brass);
    for(const side of [-1,1]){
      box3(group,.072,roof,cabDepth,x+side*cabWidth/2,roof/2,-cabDepth/2,steel);
      box3(group,.053,top,.144,x+side*(half+.023),top/2,.052,frame);
      box3(group,.047,.045,.87,x+side*(cabWidth/2-.061),.91,-.67,brass);
      box3(group,.007,1.91,.008,x+side*.267,1.22,-cabDepth+.044,frame);
    }
    box3(group,opening+.076,.064,.152,x,top-.022,.052,frame);
    box3(group,opening,.018,.244,x,.012,.008,steel);
    for(let groove=0;groove<4;groove++)box3(group,opening,.004,.008,x,.023,.014+groove*.024,frame);
    const pocket=box3(group,.022,.44,.138,x+.752,1.27,-.30,frame);
    for(let button=0;button<5;button++)
      box3(group,.008,.017,.020,pocket.position.x-.014,1.13+button*.06,-.293,brass);
    const leaves=[-1,1].map(side=>{
      const leaf=box3(group,half-.003,top-.064,.044,x+side*half/2,(top-.042)/2,-.047,doorFinish);
      leaf.name='GSB elevator '+(i+1)+' '+(side<0?'left':'right')+' sliding door';
      leaf.userData.dyn=true;
      f.cam.push(leaf);
      return {leaf,side,closed:leaf.position.x};
    });
    box3(group,.34,.13,.025,x,top+.161,.139,frame);
    graphic('GSB elevator floor indicator',.28,.095,x,top+.161,.154,196,64,ctx=>{
      ctx.fillStyle='#151310';ctx.fillRect(0,0,196,64);
      ctx.fillStyle='#ed9a55';ctx.font='bold 43px monospace';ctx.textAlign='center';
      ctx.fillText(String(f.level),109,46);
    });
    const lantern=box3(group,.023,.021,.008,x-.097,top+.158,.163,amber);
    lantern.userData.dyn=true;
    graphic('GSB elevator car plate',.087,.124,x+half+.151,2.04,.135,80,108,ctx=>{
      ctx.fillStyle='#9b8451';ctx.fillRect(0,0,80,108);ctx.fillStyle='#201a16';
      ctx.font='bold 49px Arial';ctx.textAlign='center';ctx.fillText(i===0?'A':'B',40,72);
    });
    return {leaves,lantern};
  });
  box3(group,.145,.53,.054,0,1.22,.15,frame);
  box3(group,.111,.487,.018,0,1.22,.177,brass);
  graphic('GSB elevator call panel',.09,.26,0,1.33,.189,126,360,ctx=>{
    ctx.fillStyle='#84724b';ctx.fillRect(0,0,126,360);
    ctx.fillStyle='#171713';ctx.fillRect(7,5,112,99);
    ctx.fillStyle='#fff5dc';ctx.textAlign='center';ctx.font='bold 38px Arial';
    ctx.fillText('GSB',63,43);ctx.fillText(String(f.level),63,91);
    ctx.strokeStyle='#ce482b';ctx.lineWidth=9;
    ctx.beginPath();ctx.moveTo(62,300);
    ctx.bezierCurveTo(20,263,38,220,56,207);ctx.lineTo(56,235);
    ctx.bezierCurveTo(81,214,63,187,75,173);ctx.bezierCurveTo(102,220,106,266,62,300);ctx.stroke();
  });
  for(const y of [1.063,1.144]){
    const button=new THREE.Mesh(new THREE.CylinderGeometry(.020,.020,.015,20),y<1.1?amber:steel);
    button.rotation.x=Math.PI/2;button.position.set(0,y,.192);group.add(button);
  }
  const flank=2.06;
  box3(group,.70,.45,.044,-flank,1.64,.151,brass);
  graphic('Graduate School of Business building plaque',.664,.412,-flank,1.64,.175,420,260,ctx=>{
    ctx.fillStyle='#352d21';ctx.fillRect(0,0,420,260);
    ctx.strokeStyle='#b9a373';ctx.lineWidth=3;ctx.strokeRect(9,9,402,242);
    ctx.fillStyle='#dbc59a';ctx.textAlign='center';ctx.font='bold 24px Georgia';
    ctx.fillText('GRADUATE SCHOOL OF',210,50);ctx.fillText('BUSINESS BUILDING',210,79);
    ctx.font='19px Georgia';ctx.fillText('The University of Texas at Austin',210,164);
    ctx.strokeRect(29,105,362,106);
  });
  box3(group,.57,.74,.036,flank,1.52,.143,steel);
  graphic('Advancing the World, Together poster',.534,.705,flank,1.52,.163,320,420,ctx=>{
    ctx.fillStyle='#b44b16';ctx.fillRect(0,0,320,420);
    ctx.strokeStyle='#efe3d2';ctx.lineWidth=5;ctx.strokeRect(12,12,296,396);
    ctx.fillStyle='#f9f3e7';ctx.textAlign='center';ctx.font='bold 20px Arial';
    ctx.fillText('WE ARE TEXAS McCOMBS',160,67);
    ctx.font='900 43px "Barlow Condensed",Arial';
    ['ADVANCING','THE WORLD,','TOGETHER.'].forEach((area,i)=>ctx.fillText(area,160,167+i*54));
  });
  for(const [offset,color,label] of [[-.24,0xa7a8a4,'LANDFILL'],[.31,0x1f4fa8,'RECYCLE']]){
    const bin=reference.hallwayFixtures.makeBin(color,label,true),x=-flank+offset;
    bin.position.set(x,0,.48);group.add(bin);
    f.boxes.push({minX:center-x-.28,maxX:center-x+.28,minZ:depth-.76,maxZ:depth-.20});
  }

  return time=>{
    for(const [i,{leaves,lantern}] of cars.entries()){
      const phase=(time+6*i)%12;
      const progress=THREE.MathUtils.clamp(Math.min(phase-1,5.60-phase)/1.15,0,1);
      const slide=progress*progress*(3-2*progress)*(half-.018);
      for(const {leaf,side,closed} of leaves)leaf.position.x=closed+side*slide;
      lantern.visible=progress>0;
    }
  };
}

function clearStairHall(f,[w,n,e,s]){
  clipArchitecture(f.root,[[w,n,e,s]]);
  f.boxes=f.boxes.flatMap(box=>{
    const {minX:a,minZ:b,maxX:c,maxZ:d}=box;
    if(a>=e||c<=w||b>=s||d<=n)return [box];
    const left=Math.max(a,w),right=Math.min(c,e);
    return [[a,b,left,d],[right,b,c,d],[left,b,right,Math.min(d,n)],[left,Math.max(b,s),right,d]]
      .filter(([x,z,u,v])=>u>x&&v>z)
      .map(([minX,minZ,maxX,maxZ])=>({...box,minX,minZ,maxX,maxZ}));
  });
  f.walls=f.walls.flatMap(wall=>{
    const {a,b}=wall,delta=b.map((value,i)=>value-a[i]);
    const at=t=>a.map((value,i)=>value+delta[i]*t);
    const cuts=[0,1];
    for(const [i,edge] of [[0,w],[0,e],[1,n],[1,s]]){
      const t=(edge-a[i])/delta[i];
      if(t>0&&t<1)cuts.push(t);
    }
    cuts.sort((x,y)=>x-y);
    return cuts.slice(1).flatMap((end,i)=>{
      const start=cuts[i];
      if(end-start<1e-6||insideRect(at((start+end)/2),[w,n,e,s]))return [];
      return [{...wall,a:at(start),b:at(end)}];
    });
  });
}

function addStairOneHall(f,reference,[left,front]){
  const hall=reference.stairHall,[[sourceLeft,sourceFront],[sourceEnd,sourceBack]]=[hall.mouth,hall.end];
  const right=Math.min(left+sourceEnd-sourceLeft,reference.gsb[0]-.28);
  const scaleX=(right-left)/(sourceEnd-sourceLeft),dx=left-sourceLeft*scaleX,dz=front-sourceFront;
  const map=([x,z])=>[dx+x*scaleX,dz+z];
  const [wood,returnZ]=map(hall.insideCorner),back=sourceBack+dz;
  const bounds=[left-.048,front-.66,right+.065,Math.max(back+.13,f.level===5?7.88:7.2)];
  const bulletin=f.model.elevatorBulletin,mount=bulletin?.parent;
  if(mount)mount.remove(bulletin);
  clearStairHall(f,bounds);
  if(mount)mount.add(bulletin);
  const [w,n,e]=bounds;
  const tiledFloor=[w,n,e,back+.10];
  const walkable=[[w,n,e,front],[left,front,wood,back],[wood,returnZ,right,back]];
  f.stairHall={bounds,walkable};

  const {H}=f.model;
  for(const [a,b,finish,ox,oz] of [
    [[left,front],[left,back],darkSteel,-.07,0],
    [[left,back],[right,back],hall.wall,0,.07],
    [[right,back],[right,returnZ],hall.wall,.07,0],
    [[right,returnZ],[wood,returnZ],hall.wall,0,-.07],
    [[wood,returnZ],[wood,front],hall.wall,.07,0],
    [[wood,front],[e,front],hall.wall,0,.07],
  ]){
    const wall=addWall(f,a,b,H,finish);
    // Keep the facing at the template’s plan line so the copied door leaves sit in front of it.
    wall.position.x+=ox;
    wall.position.z+=oz;
    const base=box3(f.root,meters(a,b),.09,.156,wall.position.x,.045,wall.position.z,hall.base);
    base.rotation.y=wall.rotation.y;
  }
  // Put the wood finish on the corridor-facing side of the return.
  const cladding=new THREE.Mesh(new THREE.PlaneGeometry(e-wood,H),reference.restroomCladding(e-wood,H));
  cladding.rotation.y=Math.PI;cladding.position.set((wood+e)/2,H/2,front-.008);f.root.add(cladding);

  const [a,b,c,d]=tiledFloor,width=c-a,length=d-b;
  const surface=new THREE.PlaneGeometry(width,length),uv=surface.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,a+uv.getX(i)*width,uv.getY(i)*length-d);
  const floor=new THREE.Mesh(surface,reference.floor.material);
  floor.rotation.x=-Math.PI/2;floor.position.set((a+c)/2,.006,(b+d)/2);f.root.add(floor);
  const roof=new THREE.Mesh(surface,hall.ceiling);
  roof.rotation.x=Math.PI/2;roof.scale.y=-1;
  roof.position.set((a+c)/2,H-.012,(b+d)/2);f.root.add(roof);

  const fixtures=hall.copy(f.level);
  fixtures.scale.x=scaleX;
  fixtures.position.set(dx,0,dz);
  f.root.add(fixtures);
  f.boxes.push(...hall.boxes.map(({minX,minZ,maxX,maxZ})=>({
    minX:dx+minX*scaleX,maxX:dx+maxX*scaleX,minZ:minZ+dz,maxZ:maxZ+dz,
  })));
  for(const x of [left+.94,wood+.57,right-1.05]){
    const z=back-.94;
    box3(f.root,.93,.033,.43,x,H-.041,z,lightPanelMat);
    f.lightSpots.push({pos:[x,f.y+H-.21,z],color:new THREE.Color(0xffeed6),intensity:.58,range:7.5});
  }

  const stair=map(hall.stair),mens=map(hall.men),custodial=map(hall.custodial);
  f.nodes.push([stair[0],front-.78],stair,[wood-.30,back-.87],[wood+.31,back-.87],mens,custodial);
  for(const [key,name,dest] of [['stair1','Stair 1',stair],['mens','Men’s restroom',mens],
    ['stair1custodial','Custodial closet by Stair 1',custodial]]){
    const entry={key,level:f.level,name,full:'Floor '+f.level+' · Beside the GSB elevators',dest,beacon:dest};
    f.rooms.set(key,entry);
  }
  for(const key of ['stair','stairs']){
    const old=f.rooms.get(key);
    if(old&&insideRect(old.dest,bounds))f.rooms.set(key,f.rooms.get('stair1'));
  }
  // Retain the existing Level 2 service-room search at the new service-door approach.
  for(const key of ['2106','r106']){
    const room=f.rooms.get(key);
    if(room&&insideRect(room.dest,bounds))f.rooms.set(key,{...room,dest:custodial,beacon:custodial});
  }
  const zoneAt=f.zoneAt;
  f.zoneAt=p=>p[1]>front&&walkable.some(area=>insideRect(p,area))?'Stair 1 · Floor '+f.level:zoneAt(p);
}

function addCbaLanding(f,reference,bridges) {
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
    [[bridges?.west[1]??hammerRight,south],[bridges?.east[0]??deskLeft,south]],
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
  if(f.level===5){
    // The reference study area has double-height walls. Its Level 5 copy
    // must stop at this floor's ceiling instead of protruding into Level 6.
    shared.updateMatrixWorld(true);
    const vertex=new THREE.Vector3(),bounds=new THREE.Box3();
    shared.traverse(mesh=>{
      if(!mesh.isMesh)return;
      bounds.setFromObject(mesh);
      if(bounds.max.y<=h+.001)return;
      if(bounds.min.y>=h-.001){mesh.visible=false;return;}
      const geometry=mesh.geometry.clone(),position=geometry.attributes.position;
      const inverse=mesh.matrixWorld.clone().invert();
      for(let i=0;i<position.count;i++){
        vertex.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
        vertex.y=Math.min(vertex.y,h);
        vertex.applyMatrix4(inverse);position.setXYZ(i,vertex.x,vertex.y,vertex.z);
      }
      geometry.computeBoundingBox();geometry.computeBoundingSphere();
      mesh.geometry=geometry;
    });
  }
  f.root.add(shared);
  const cameraSet=new Set(camera);
  originals.forEach((o,i)=>{if(cameraSet.has(o)&&copies[i].visible)f.cam.push(copies[i]);});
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

function addHonorsUpperLevel(f,lower,bay,layout){
  const [west,north,east,south]=bay;
  const {north:bridgeNorth,west:[westMouth,westInner],east:[eastInner,eastMouth]}=layout;
  const room=[westMouth,south,eastMouth,south+7.4];
  const [roomWest,roomNorth,roomEast,roomSouth]=room;
  const deckWidth=2.18,westStep=layout.westLanding+.12,eastStep=layout.eastLanding+.12;
  const bridges=[
    {side:'west',approach:[westMouth,bridgeNorth,westInner,westStep],
      deck:[westMouth,westStep,westMouth+deckWidth,roomNorth+.07]},
    {side:'east',approach:[eastInner,bridgeNorth,eastMouth,eastStep],
      deck:[eastMouth-deckWidth,eastStep,eastMouth,roomNorth+.07]},
  ];
  const ceilingY=f.model.H-.045,lowerCeiling=-.25;
  const paleStone=material(0xd1c6b4),beam=material(0x44413d);
  const frosted=new THREE.MeshBasicMaterial({color:0xcde1e8,toneMapped:false});
  const bronze=material(0x3e2920,{metalness:.38,roughness:.48});
  const coffer=material(0xf0e9d9),oak=material(0x806142);
  const glazing=material(0xc8e2e2,{side:THREE.DoubleSide,transparent:true,opacity:.16,depthWrite:false,roughness:.12});
  const carpet=material(0x54646a),deskTop=material(0xb59470),seating=material(0x596a74);
  const group=new THREE.Group();
  group.name='Hall of Honors upper bay and skybridge';
  f.root.add(group);
  const slab=([w,n,e,s],bottom,top,mat)=>box3(group,e-w,top-bottom,s-n,(w+e)/2,(bottom+top)/2,(n+s)/2,mat);
  const panel=(a,b,bottom,top,depth,mat)=>{
    const width=meters(a,b);
    const mesh=box3(group,width,top-bottom,depth,(a[0]+b[0])/2,(bottom+top)/2,(a[1]+b[1])/2,mat);
    mesh.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
    return mesh;
  };

  // The concrete coffers are visible beyond the bronze fascia and classroom glass.
  const roof=slab([west,north+.78,east,south],ceilingY-.12,ceilingY+.015,coffer);
  roof.name='Hall of Honors coffered ceiling';
  slab([west,north,east,north+.78],ceilingY-.12,ceilingY+.015,frosted);
  for(let x=west+.2;x<east;x+=1.63){
    panel([x,north],[x,north+.78],ceilingY-.19,ceilingY-.095,.06,bronze);
    panel([x,north+.78],[x,south],ceilingY-.39,ceilingY-.083,.23,coffer);
    panel([x,north+.80],[x,south],ceilingY-.15,ceilingY-.085,.37,coffer);
  }
  for(let z=north+.8;z<south;z+=2.1){
    panel([west,z],[east,z],ceilingY-.39,ceilingY-.085,.24,coffer);
  }
  for(const [a,b] of [[[west,north],[westMouth,north]],[[westInner,north],[eastInner,north]],[[eastMouth,north],[east,north]],
    [[west,north],[west,south]],[[east,north],[east,south]]])panel(a,b,lowerCeiling,ceilingY,.16,paleStone);
  panel([west,south],[east,south],lowerCeiling,.27,.20,bronze);
  panel([west,south-.108],[east,south-.108],lowerCeiling-.016,lowerCeiling+.018,.022,beam);
  for(let x=west+.8;x<east;x+=1.6)
    box3(group,.010,.48,.01,x,.01,south-.106,beam);
  for(const [a,b] of [[[west,south],[roomWest,south]],[[roomEast,south],[east,south]]]){
    panel(a,b,.24,ceilingY,.15,plaster);
  }
  for(const z of [north+.32,north+.68])panel([west,z],[east,z],ceilingY-.22,ceilingY-.11,.063,beam);
  for(const p of lower.model.honorsBayColumns){
    const [x,z]=lower.plan(p);
    const column=new THREE.Mesh(new THREE.CylinderGeometry(.448,.448,ceilingY-lowerCeiling,36),lower.model.honorsColumnFinish);
    column.position.set(x,(ceilingY+lowerCeiling)/2,z);
    group.add(column);
    for(const y of [.60,1.90]){
      const joint=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.013,36),bronze);
      joint.position.set(x,y,z);group.add(joint);
    }
  }

  const rail=(a,b)=>{
    const railWidth=meters(a,b);
    panel(a,b,.10,.97,.033,glass);
    panel(a,b,.97,1.03,.075,beam);
    panel(a,b,.02,.10,.064,beam);
    for(let t=0;t<railWidth-.05;t+=1.29){
      const x=a[0]+(b[0]-a[0])*t/railWidth,z=a[1]+(b[1]-a[1])*t/railWidth;
      box3(group,.054,1.04,.054,x,.52,z,beam);
    }
    f.walls.push({a,b,h:.035});
  };
  const bridgeRects=[];
  for(const {side,approach,deck} of bridges){
    const [left,,right,step]=approach,[deckLeft,,deckRight]=deck;
    const [narrowEdge,wideEdge]=side==='west'?[right,deckRight]:[left,deckLeft];
    for(const section of [approach,deck]){
      const slabMesh=slab(section,-.24,.018,bronze);
      slabMesh.name='Hall of Honors '+side+' skybridge deck';
      slab(section,.017,.032,paleStone);
      bridgeRects.push(section);
    }
    rail([narrowEdge,bridgeNorth],[narrowEdge,step]);
    rail([narrowEdge,step],[wideEdge,step]);
    rail([deckLeft,step],[deckLeft,roomNorth]);
    rail([deckRight,step],[deckRight,roomNorth]);
    const approachCenter=(left+right)/2,deckCenter=(deckLeft+deckRight)/2;
    const dest=[deckCenter,(step+roomNorth)/2],key='hallofhonors'+side+'skybridge';
    f.nodes.push([approachCenter,bridgeNorth-.56],[approachCenter,bridgeNorth+.36],[approachCenter,step+.58],
      dest,[deckCenter,roomNorth-.52]);
    f.rooms.set(key,{key,level:f.level,name:'Hall of Honors '+side+' skybridge',full:'Level 3',dest,beacon:dest});
  }

  slab(room,-.14,.038,carpet);
  const roomWalls=[[[roomWest,roomNorth],[roomWest,roomSouth]],[[roomWest,roomSouth],[roomEast,roomSouth]],
    [[roomEast,roomSouth],[roomEast,roomNorth]]];
  for(const [a,b] of roomWalls)addWall(f,a,b,ceilingY);
  const glazingWest=bridges[0].deck[2],glazingEast=bridges[1].deck[0],glassTop=ceilingY-.25;
  const windowSpan=(glazingEast-glazingWest)/4;
  for(let bay=0;bay<4;bay++){
    const left=glazingWest+bay*windowSpan,right=left+windowSpan;
    const window=panel([left+.053,roomNorth],[right-.053,roomNorth],.14,glassTop,.024,glazing);
    window.name='Hall of Honors classroom glass bay';
    const slatWidth=right-left-.16;
    for(let i=0;i<14;i++)
      box3(group,slatWidth,.033,.036,(left+right)/2,.205+i*.048,roomNorth+.13,oak);
    box3(group,slatWidth+.06,.059,.108,(left+right)/2,.895,roomNorth+.11,bronze);
  }
  const uprights=[roomWest,...Array.from({length:5},(_,i)=>glazingWest+i*windowSpan),roomEast];
  for(const x of uprights)box3(group,.117,glassTop,.14,x,glassTop/2,roomNorth,bronze);
  const frontage=[[roomWest,roomNorth],[roomEast,roomNorth]];
  panel(...frontage,glassTop,ceilingY,.152,bronze);
  panel(...frontage,.02,.14,.136,bronze);
  for(const [left,right] of [[roomWest,glazingWest],[glazingEast,roomEast]]){
    const x=(left+right)/2;
    const door=panel([left+.065,roomNorth],[right-.065,roomNorth],.15,2.25,.028,glazing);
    door.name='Hall of Honors classroom closed glass doors';
    panel([left+.065,roomNorth],[right-.065,roomNorth],2.26,glassTop,.026,glazing);
    panel([left,roomNorth],[right,roomNorth],2.22,2.29,.09,bronze);
    box3(group,.048,2.18,.069,x,1.17,roomNorth,bronze);
    for(const dx of [-.117,.117])box3(group,.023,.20,.071,x+dx,1.04,roomNorth-.04,beam);
  }
  f.walls.push({a:frontage[0],b:frontage[1],h:.067});
  slab(room,ceilingY-.05,ceilingY,plaster);
  for(let z=roomNorth+1.14;z<roomSouth-.65;z+=1.93){
    panel([roomWest+.15,z],[roomEast-.15,z],ceilingY-.28,ceilingY-.043,.18,coffer);
    for(const x of [roomWest+1.4,(roomWest+roomEast)/2,roomEast-1.4]){
      box3(group,1.91,.032,.86,x,ceilingY-.095,z+.56,oak);
      box3(group,.39,.024,.32,x,ceilingY-.128,z+.57,lightPanelMat);
    }
  }
  const board=box3(group,4.45,1.04,.05,(roomWest+roomEast)/2,1.63,roomSouth-.10,material(0xecece4));
  board.name='Upper Hall of Honors classroom whiteboard';
  for(const x of [roomWest+1.9,roomWest+4.55,roomWest+7.2]){
    for(let z=roomNorth+1.65;z<roomSouth-1;z+=1.63){
      const desk=box3(group,1.72,.085,.69,x,.78,z,deskTop);
      desk.name='Upper Hall of Honors classroom desk';
      for(const dx of [-.72,.72])box3(group,.06,.74,.51,x+dx,.37,z,beam);
      for(const dx of [-.45,.45]){
        box3(group,.065,.41,.34,x+dx,.21,z-.66,beam);
        box3(group,.39,.10,.40,x+dx,.46,z-.66,seating);
        box3(group,.39,.42,.055,x+dx,.67,z-.88,seating);
      }
      f.boxes.push({minX:x-.86,maxX:x+.86,minZ:z-.94,maxZ:z+.35});
    }
    box3(group,1.58,.023,.49,x,ceilingY-.068,roomNorth+2.55,lightPanelMat);
  }

  f.extensions.push(...bridgeRects,room);
  const zoneAt=f.zoneAt;
  f.zoneAt=p=>insideRect(p,room)?'Hall of Honors · upper classroom':
    bridgeRects.some(rect=>insideRect(p,rect))?'Hall of Honors · skybridge':zoneAt(p);
  return [west,bridgeNorth,east,roomSouth];
}

function addSixthFloorShaftGuard(f,a,b) {
  const length=meters(a,b),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const rotation=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  addWall(f,a,b,1);
  box3(f.root,length,.04,.18,x,1.02,z,trim).rotation.y=rotation;
  box3(f.root,length,.058,.058,x,1.21,z,trim).rotation.y=rotation;
  const count=Math.max(1,Math.ceil(length/1.8));
  for(let i=0;i<=count;i++){
    const t=i/count;
    box3(f.root,.05,.18,.05,THREE.MathUtils.lerp(a[0],b[0],t),1.115,THREE.MathUtils.lerp(a[1],b[1],t),trim);
  }
}

function closeCbaTop(f,shaft,flights) {
  const [,north,,south]=shaft;
  const center=(north+south)/2;
  for(const flight of flights){
    if(flight.name!=='CBA')continue;
    const end=flight.endpoints.find(end=>end.level===f.level);
    if(!end)continue;
    if(f.level===6){
      // Leave a separate mouth for each escalator in the half-wall at the top.
      const aperture=.67;
      addSixthFloorShaftGuard(f,[end.x,north],[end.x,flight.z-aperture]);
      addSixthFloorShaftGuard(f,[end.x,flight.z+aperture],[end.x,south]);
      if(end.side<0&&f.model.escalatorWarning){
        const sign=new THREE.Mesh(new THREE.PlaneGeometry(.56,.405),f.model.escalatorWarning);
        sign.name='Do not lean on the escalator guard';
        sign.position.set(end.x-.074,.68,(flight.z+aperture+south)/2);
        sign.rotation.y=-Math.PI/2;f.root.add(sign);
      }
      continue;
    }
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
        // The Level 6 corridor model has its own glass and railing here.
        if(i===0&&levels.has(6))continue;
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
      lineShaftOpening(scene,shaft.rect,levels.get(bottom),levels.get(top));
      for(const lane of [0,1]){
        const z=n+(s-n)*(lane===0?.27:.74);
        // Each lane has one continuous slope direction through the stack.
        const upperWest=lane===0;
        const endpoints=[
          {level:upperWest?top:bottom,x:w,side:-1},
          {level:upperWest?bottom:top,x:e,side:1},
        ];
        // The Level 2-3 pair beside the Hall of Honors runs the other way round from the rest of the stack (photos).
        const upLane=(lane!==(top%2===0?0:1))!==(shaft.name==='CBA'&&bottom===2);
        const flight={name:shaft.name,z,w,e,endpoints};
        for(const end of endpoints)end.approach=[end.x+end.side*1.33,z];
        flights.push(flight);
        const group=new THREE.Group();
        group.name=shaft.name+' '+bottom+'–'+top+' '+(upLane?'up':'down');
        scene.add(group);
        const y0=elevation(endpoints[0].level),y1=elevation(endpoints[1].level);
        const ascending=Math.sign(y1-y0);
        fitEscalator(group,flight,y0,y1,upLane?ascending:-ascending);
      }
    }
    for(let level=shaft.bottom;level<=shaft.top;level++){
      const f=levels.get(level);
      f.boxes.push({minX:w,minZ:n,maxX:e,maxZ:s,shaft:true});
      if(level===6&&shaft.name==='CBA'){
        // The native bridge exterior closes the other long side of the pit.
        addSixthFloorShaftGuard(f,[w,n],[e,n]);
        continue;
      }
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

function lineShaftOpening(group,[west,north,east,south],lower,upper){
  const top=upper.y+.025,bottom=lower.y+lower.model.H-.095;
  const y=(top+bottom)/2,height=top-bottom,depth=.18;
  const sides=[
    [east-west+2*depth,depth,(west+east)/2,north-depth/2],
    [east-west+2*depth,depth,(west+east)/2,south+depth/2],
    [depth,south-north,west-depth/2,(north+south)/2],
    [depth,south-north,east+depth/2,(north+south)/2],
  ];
  for(const [width,length,x,z] of sides){
    const panel=box3(group,width,height,length,x,y,z,plaster);
    panel.name='Escalator shaft lining';
    lower.cam.push(panel);upper.cam.push(panel);
  }
}

// Ease the treads into level comb plates at each end. The belt animates separately
// from the walking surface so stopping on a flight leaves the player in place.
function fitEscalator(group,flight,y0,y1,beltDirection){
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
  const skirt=endpoints.some(end=>end.level===6)?metal:cba?darkSteel:glass;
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
    geometry.computeVertexNormals();group.add(new THREE.Mesh(geometry,mat));
  };
  const doubleSided=mat=>{const copy=mat.clone();copy.side=THREE.DoubleSide;return copy;};
  const sideTrim=doubleSided(metal),sideSkirt=doubleSided(skirt),underbody=doubleSided(darkSteel);
  for(const side of [-1,1]){
    pane(side,.560,x=>x<w||x>e?-.035:-.44,()=>.075,underbody);
    pane(side,.575,()=>.052,x=>railHeight(x)-.032,sideSkirt);
    pane(side,.590,x=>railHeight(x)-.087,x=>railHeight(x),sideTrim);
    pane(side,.521,()=>.02,()=>.095,sideTrim);
    const curve=new THREE.CatmullRomCurve3(xs.map(x=>new THREE.Vector3(x,flight.heightAt(x)+railHeight(x),z+side*.583)),false,'centripetal');
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve,64,.045,8,false),rubber));
  }
  const center=(y0+y1)/2;
  const chassis=box3(group,Math.hypot(run,STORY)-.85,.22,1.07,(w+e)/2,center-.45,z,darkSteel);
  chassis.rotation.z=Math.atan2(y1-y0,run);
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
