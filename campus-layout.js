// All levels share the Level 4 plan's orientation, shafts and atrium footprint.
const STORY = 4.6;
const ATRIUM_WINDOW_COUNT = 9;
const ATRIUM_BRICK_BAND_BOTTOM = 2.95;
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

function campusXAxis(model,reference,eastAnchor){
  const [west,,east]=model.atrium,[shaftWest,,shaftEast]=model.gsb;
  const [atriumWest,,atriumEast]=reference.atrium,[gsbWest,,gsbEast]=reference.gsb;
  const mouth=model.cbaMouth.map((local,i)=>[local,reference.cbaStudy.connector.mouth[i]]);
  return axisAlignment([[west,atriumWest],[east,atriumEast],[shaftWest,gsbWest],[shaftEast,gsbEast],
    ...mouth,...(eastAnchor?[eastAnchor]:[])]);
}

function campusZAxis(model,reference){
  const [,north,,south]=model.atrium,[,shaftNorth,,shaftSouth]=model.gsb;
  const [,atriumNorth,,atriumSouth]=reference.atrium,[,gsbNorth,,gsbSouth]=reference.gsb;
  return axisAlignment([[shaftNorth,gsbNorth],[shaftSouth,gsbSouth],[north,atriumNorth],[south,atriumSouth]]);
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
  const identity={world:x=>x,local:x=>x};
  let x=identity,z=identity;
  let gallery=null;
  if(alignment?.x){
    ({x,z}=alignment);
  }else if(!alignment&&level!==4) {
    const s=model.gsb;
    const eastAnchor=level===5?[model.eastAnchor,reference.cba[2]+4.4]:null;
    model.floor.material=reference.floor.material;
    x=campusXAxis(model,reference,eastAnchor);
    z=campusZAxis(model,reference);
    if(eastAnchor){
      // The gallery runs diagonally across the east alignment anchors. Use a
      // single horizontal scale up to its lounge threshold, then blend back
      // before the escalators so their landings keep the shared alignment.
      gallery={
        cuts:[s[2],...model.cbaMouth,eastAnchor[0]],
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
  // The lower lobby and glass eave stay registered to the survey when the overlook moves.
  const lobbyEdge=upper.toWorld([upper.model.plazaLobbySurveyX,0])[0]-1.2;
  const gsbDoors=model.gsbDoors.map((x,i)=>[x,upper.toWorld(upper.model.gsbDoors[i])[0]]);
  const anchors=[
    [-60.16,lobbyEdge],[model.banks.gsb[0],gsbX],...gsbDoors,[-44.3,gsbWest],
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
  const [west,north,east,south]=upper.model.plazaWindow;
  const [windowX,windowZ]=upper.toWorld([west,north]);
  const [jointX,jointZ]=upper.toWorld([east,south]);
  const [eaveX,southZ]=lower.toWorld(roof.eaveSpan[1]);
  const ridgeX=jointX,eaveY=roof.eave,ridgeY=upper.y+upper.model.H-lower.y;
  const windowSlope=(jointZ-windowZ)/(jointX-windowX);
  const northAt=x=>jointZ+(x-jointX)*windowSlope;
  const northEave=northAt(eaveX),northRidge=northAt(ridgeX);
  const point=(t,z)=>[THREE.MathUtils.lerp(eaveX,ridgeX,t),THREE.MathUtils.lerp(eaveY,ridgeY,t),z];
  // At the lounge return, the glazing stops at the outside face of the wall.
  const wallJoint=point((windowX-eaveX)/(ridgeX-eaveX),windowZ);

  const corners=[point(0,windowZ),point(0,southZ),point(1,southZ),point(1,northRidge),wallJoint];
  const glazing=new THREE.BufferGeometry();
  glazing.setAttribute('position',new THREE.Float32BufferAttribute(corners.flat(),3));
  glazing.setIndex([0,1,2,0,2,3,0,3,4]);
  glazing.computeVertexNormals();
  const pane=new THREE.Mesh(glazing,roof.glass);
  pane.name='Sloped trapezoid glazing at the GSB plaza';
  lower.root.add(pane);

  function mullion(a,b,width,depth){
    const axis=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const center=a.map((value,i)=>(value+b[i])/2);
    const member=box3(lower.root,width,axis.length(),depth,...center,roof.frame);
    member.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  }
  const rowCount=4;
  const spacing=Math.hypot(ridgeX-eaveX,ridgeY-eaveY)/rowCount;
  mullion(wallJoint,corners[3],.15,.17);
  mullion(corners[1],corners[2],.15,.17);
  for(let row=0;row<=rowCount;row++){
    const t=row/rowCount;
    const edge=Math.max(windowZ,THREE.MathUtils.lerp(northEave,northRidge,t));
    mullion(point(t,edge),point(t,southZ),.10,.13);
  }
  // Grid members run straight up the slope. Only the ends are trimmed to the diagonal frame.
  for(let z=southZ-spacing;z>windowZ+.06;z-=spacing){
    const end=THREE.MathUtils.clamp((z-northEave)/(northRidge-northEave),0,1);
    mullion(point(0,z),point(end,z),.075,.13);
  }

  finishHallOfFameWall(lower,upper,corners[1],corners[2]);

  // Keep the exterior brick above the interior ceiling.
  const cutoff=lower.y+ridgeY;
  lower.root.updateWorldMatrix(true,true);
  const vertex=new THREE.Vector3();
  for(const mesh of roof.backdrops){
    const bounds=new THREE.Box3().setFromObject(mesh),inverse=mesh.matrixWorld.clone().invert();
    const geometry=mesh.geometry,{position,uv}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      vertex.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      vertex.x=jointX-.025;
      if(vertex.y<cutoff){
        vertex.y=cutoff;uv.setY(i,(cutoff-bounds.min.y)/(bounds.max.y-bounds.min.y));
      }
      vertex.applyMatrix4(inverse);position.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
    position.needsUpdate=uv.needsUpdate=true;geometry.computeVertexNormals();
    geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
}

function finishHallOfFameWall(lower,upper,[eaveX,eaveY],[ridgeX,ridgeY]){
  const wall=lower.model.plazaRoof.hallOfFameWall;
  const {face,fascia,fasciaHeight}=upper.model.plazaSouthWall;
  const roofHeight=x=>THREE.MathUtils.lerp(eaveY,ridgeY,THREE.MathUtils.clamp(
    (x-eaveX)/(ridgeX-eaveX),0,1));

  // Recut the Level 2 wall to the registered roof line and keep its original texture coordinates.
  wall.updateWorldMatrix(true,false);
  const {position,uv}=wall.geometry.attributes;
  const vertex=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<=0)continue;
    vertex.fromBufferAttribute(position,i).applyMatrix4(wall.matrixWorld);
    const y=roofHeight(vertex.x);
    position.setY(i,y);
    uv.setY(i,y);
  }
  position.needsUpdate=uv.needsUpdate=true;
  wall.geometry.computeBoundingBox();
  wall.geometry.computeBoundingSphere();

  // Face the projecting upper wall and slab edge with the same stone, using
  // the lower wall's texture origin so the courses line up on both levels.
  const floorY=upper.y-lower.y;
  function clad(name,edge,bottom,topAt){
    const [[start,z],[end]]=edge.map(upper.toWorld);
    const left=Math.max(eaveX,start),right=Math.min(ridgeX,end);
    const points=[[left,bottom],[right,bottom],[right,topAt(right)],[left,topAt(left)]];
    const front=z-.012;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(([x,y])=>[x,y,front]),3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(points.flatMap(([x,y])=>[-lower.toLocal([x,front])[0],y]),2));
    geometry.setIndex([0,2,1,0,3,2]);
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,wall.material);
    mesh.name=name;
    lower.root.add(mesh);
  }
  clad('Hall of Fame stone cladding below the sloped glass',face,floorY,roofHeight);
  clad('Hall of Fame stone cladding on the slab edge',fascia,floorY-fasciaHeight,()=>floorY);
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
  f.cbaConnector={gsb,junction,approach,entry,hall,loungeWall};
  f.entrances.push({id:'gsb-cba',name:'GSB · toward the CBA walkway',pos:gsb,look:junction});
  const landing=[w-1.07,n-1.56];
  f.entrances.push({id:'cba-shaft',name:'CBA study area and escalators',pos:landing,look:[(w+e)/2,n+1]});
  f.rooms.set('cbaesc',{level:f.level,name:'CBA escalators',full:'CBA study area',dest:landing,beacon:landing,say:'The CBA escalators are'});
  const zoneAt=f.zoneAt;
  f.zoneAt=p=>insideRect(p,hall)?'GSB–CBA walkway':
    studyFloor.some(rect=>insideRect(p,rect))?'CBA study area · escalator landings':zoneAt(p);
}

function addThirdFloorCbaLanding(f,lower,reference,bay){
  const [bayWest,bayNorth,bayEast,baySouth]=bay;
  const [wellWest,wellNorth,wellEast,mouth]=reference.cba;
  const {bounds,connector,ceiling}=reference.cbaStudy;
  const [west,north,east]=bounds;
  const room=[west+.96,baySouth,east-.34,baySouth+7.4];
  const [roomWest,roomNorth,roomEast,roomSouth]=room;
  const bridges=[
    {side:'west',left:wellWest-2.55,right:wellWest-.42,entry:'exit'},
    {side:'east',left:wellEast+.56,right:wellEast+2.72,entry:'legacy'},
  ];
  const {west:hallWest,east:hallEast,center,crossing,study}=connector;
  const hall=[hallWest,crossing,hallEast,study+.012];
  const H=f.model.H,ceilingY=H-.047,doorTop=2.23;
  const group=new THREE.Group();
  group.name='Level 3 CBA landing, FERC and Legacy Events Room';
  f.root.add(group);
  const wallPaint=material(0xdfdbd1),stone=lower.model.honorsColumnFinish;
  const bronze=material(0x342a23,{metalness:.36,roughness:.42});
  const black=material(0x1d2020,{metalness:.32,roughness:.37});
  const brass=material(0xa08757,{metalness:.57,roughness:.39});
  const chrome=material(0xb5b2a9,{metalness:.51,roughness:.33});
  const oak=reference.hallwayFixtures.oak,coffer=material(0xdbd6c9),wood=material(0x705137);
  const steel=material(0x46474a,{metalness:.38,roughness:.45});
  const chairMat=material(0x101215,{roughness:.56});
  const glazing=material(0xb8dce5,{side:THREE.DoubleSide,transparent:true,opacity:.12,depthWrite:false,roughness:.16});
  const glassShade=material(0x515456,{side:THREE.DoubleSide,transparent:true,opacity:.79,depthWrite:false});
  const baseboard=material(0x211f1d);
  const photoTexture=(width,height,draw)=>{
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    draw(canvas.getContext('2d'));
    const map=new THREE.CanvasTexture(canvas);
    map.encoding=THREE.sRGBEncoding;
    return map;
  };
  const textFace=(lines,w,h,x,y,z,{angle=0,background='#eee9dd',ink='#272320',size=74}={})=>{
    const map=photoTexture(768,Math.max(108,Math.round(768*h/w)),ctx=>{
      ctx.fillStyle=background;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.strokeRect(4,4,760,ctx.canvas.height-8);
      ctx.fillStyle=ink;ctx.font=`600 ${size}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';
      lines.forEach((line,i)=>ctx.fillText(line,384,(i+.5)*ctx.canvas.height/lines.length,716));
    });
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));
    m.position.set(x,y,z);m.rotation.y=angle;group.add(m);return m;
  };
  const slab=([a,b,c,d],bottom,top,finish)=>box3(group,c-a,top-bottom,d-b,(a+c)/2,(top+bottom)/2,(b+d)/2,finish);
  const panel=(a,b,bottom,top,depth,finish)=>{
    const mesh=box3(group,meters(a,b),top-bottom,depth,(a[0]+b[0])/2,(bottom+top)/2,(a[1]+b[1])/2,finish);
    mesh.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
    return mesh;
  };
  const boundary=(a,b,h=.051)=>f.walls.push({a,b,h});
  const wall=(a,b,height=H,finish=wallPaint)=>{
    const body=panel(a,b,0,height,.145,finish);
    f.cam.push(body);boundary(a,b,.072);
    panel(a,b,0,.095,.161,baseboard);
    return body;
  };
  const solid=(x,z,width,depth)=>f.boxes.push({minX:x-width/2,maxX:x+width/2,minZ:z-depth/2,maxZ:z+depth/2});
  const surface=([a,b,c,d],y,finish,reverse=false)=>{
    const shape=new THREE.PlaneGeometry(c-a,d-b);
    const uv=shape.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,a+uv.getX(i)*(c-a),uv.getY(i)*(d-b)-d);
    const mesh=new THREE.Mesh(shape,finish);
    mesh.rotation.x=reverse?Math.PI/2:-Math.PI/2;
    mesh.position.set((a+c)/2,y,(b+d)/2);group.add(mesh);
    return mesh;
  };
  function overheadExit(x,z,yaw=0){
    const sign=new THREE.Group();
    sign.name='Ceiling-mounted Legacy Events Room exit sign';
    sign.position.set(x,0,z);sign.rotation.y=yaw;group.add(sign);
    box3(sign,.23,.13,.08,0,ceilingY-.07,0,chrome);
    box3(sign,.38,.172,.091,0,ceilingY-.185,0,wallPaint);
    const map=photoTexture(256,112,ctx=>{
      ctx.fillStyle='#f0e1d0';ctx.fillRect(0,0,256,112);
      ctx.fillStyle='#b61616';ctx.font='bold 84px Arial';ctx.textAlign='center';ctx.fillText('EXIT',128,86);
    });
    const mat=new THREE.MeshBasicMaterial({map});
    for(const side of [-1,1]){
      const face=new THREE.Mesh(new THREE.PlaneGeometry(.345,.145),mat);
      face.position.set(0,ceilingY-.186,side*.049);
      face.rotation.y=side<0?Math.PI:0;sign.add(face);
    }
  }
  function light(x,z,width=1.19,depth=.54){
    box3(group,width+.05,.034,depth+.05,x,ceilingY-.012,z,steel);
    box3(group,width,.022,depth,x,ceilingY-.032,z,lightPanelMat);
    f.lightSpots.push({pos:[x,f.y+ceilingY-.32,z],color:new THREE.Color(0xffeed5),intensity:.56,range:8});
  }
  function glazedRun(a,b,bottom,top,finish=black,count=Math.max(1,Math.round(meters(a,b)/1.34))){
    const p=t=>a.map((x,i)=>x+(b[i]-x)*t);
    for(let i=0;i<count;i++){
      const glassBay=panel(p((i+.024)/count),p((i+.976)/count),bottom,top,.019,glazing);
      glassBay.name='Level 3 clear atrium glazing';
      f.cam.push(glassBay);
    }
    for(let i=0;i<=count;i++){
      const [x,z]=p(i/count);
      box3(group,.062,top-bottom+.058,.062,x,(bottom+top)/2,z,finish);
    }
    for(const y of [bottom,top])panel(a,b,y-.032,y+.032,.096,finish);
  }
  function glazedDoor(hinge,latch,finish,{kick=.17,handle=chrome,normal=1}={}){
    const width=meters(hinge,latch);
    const dx=(latch[0]-hinge[0])/width,dz=(latch[1]-hinge[1])/width;
    const point=(along,out=0)=>[hinge[0]+dx*along-dz*out*normal,hinge[1]+dz*along+dx*out*normal];
    const glass=panel(point(.057),point(width-.057),kick,doorTop-.054,.018,glazing);
    f.cam.push(glass);
    for(const [a,b] of [[0,.055],[width-.055,width]])panel(point(a),point(b),.022,doorTop,.060,finish);
    panel(hinge,latch,.022,kick,.055,finish);
    panel(hinge,latch,doorTop-.057,doorTop,.060,finish);
    for(const y of [.97,1.23])panel(point(width-.153,.027),point(width-.081,.027),y-.017,y+.017,.067,handle);
    panel(point(width-.131,.063),point(width-.097,.063),.96,1.24,.032,handle);
    return glass;
  }
  function guard(a,b){
    const wind=panel(a,b,.095,.997,.024,glazing);
    wind.name='Legacy Events Room skybridge glass guard';
    f.cam.push(wind);
    panel(a,b,.983,1.049,.086,black);
    panel(a,b,.018,.098,.065,black);
    const posts=Math.ceil(meters(a,b)/1.23);
    for(let i=0;i<=posts;i++){
      const x=a[0]+(b[0]-a[0])*i/posts,z=a[1]+(b[1]-a[1])*i/posts;
      box3(group,.045,1.01,.049,x,.54,z,black);
    }
    boundary(a,b,.049);
  }

  // Keep the Level 3 landings open. Only the footprint of the connector and escalator well is shared with Level 4.
  clearStairHall(f,[west-.035,north-.019,east+.036,bayNorth-.018]);
  f.cbaPartition=[west-.18,crossing,Infinity,Infinity];
  const apron=[[west,north,east,wellNorth],[west,wellNorth,wellWest,mouth],[wellEast,wellNorth,east,mouth]];
  for(const rect of [hall,...apron]){
    surface(rect,.011,reference.floor.material);
    surface(rect,ceilingY+.015,ceiling,true);
    f.extensions.push(rect);
  }
  const doorStart=mouth-2.23,doorEnd=mouth-.38;
  for(const [a,b] of [[[hallWest,crossing],[hallWest,north]],[[hallEast,crossing],[hallEast,north]],
    [[hallEast,north],[east,north]],[[west,north],[west,doorStart]],[[west,doorEnd],[west,mouth]],[[east,north],[east,25.87]],
    [[east,28.43],[east,mouth]]])wall(a,b);
  const sustainabilityCorner=f.plan([1259,1182]);
  wall(sustainabilityCorner,[hallWest,crossing]).name='Global Sustainability corridor wall return';
  const [westBridge,eastBridge]=bridges;
  for(const [a,b] of [[west,westBridge.left],[westBridge.right,eastBridge.left],[eastBridge.right,east]]){
    const pier=wall([a,mouth],[b,mouth],H,wallPaint);
    pier.name='CBA skybridge portal surround';
  }
  for(const [a,b] of [[west,westBridge.left],[westBridge.right,westBridge.right+1.36],
    [eastBridge.left-1.36,eastBridge.left],[eastBridge.right,east]]){
    panel([a+.035,mouth-.079],[b-.035,mouth-.079],.10,H-.10,.036,black);
    for(let x=a+.08;x<b-.04;x+=.088)box3(group,.014,H-.244,.029,x,H/2,mouth-.106,bronze);
  }
  for(const [x,z] of [[center,19.2],[.48,22.05],[.95,25.3],[.93,27.97],[5,24.5],[9,24.5],
    [13.3,24.58],[15.7,27.68],[16.5,24.53]])light(x,z);

  // The FERC frontage sits across the landing from the brass portal. The glass looks into a shallow lab interior.
  const frontLeft=4.05,frontRight=east-.025,frontZ=22.12,backZ=north+.13;
  const labSide=[frontLeft,backZ,frontRight,frontZ];
  const windows=[[5.63,8.32],[10.1,12.89]];
  const fercDoor={left:14.47,right:15.56};
  slab(labSide,-.055,.013,material(0x74675a));
  slab(labSide,ceilingY-.073,ceilingY+.016,wallPaint);
  wall([frontLeft,backZ],[frontLeft,frontZ]);wall([frontRight,frontZ],[frontRight,backZ]);
  const labBack=material(0xab9165);
  panel([frontLeft,backZ],[frontRight,backZ],.019,ceilingY,.1,labBack);
  const wainscot=material(0x101311,{metalness:.36,roughness:.25});
  const doorX=(fercDoor.left+fercDoor.right)/2,bottom=1.02,head=2.54;
  let prior=frontLeft;
  for(const [a,b] of [...windows,[fercDoor.left,fercDoor.right],[frontRight,frontRight]]){
    if(a>prior)panel([prior,frontZ],[a,frontZ],0,ceilingY+.019,.144,wallPaint);
    prior=b;
  }
  for(const [a,b] of windows){
    panel([a,frontZ],[b,frontZ],0,bottom,.137,wallPaint);
    panel([a,frontZ],[b,frontZ],head,ceilingY+.019,.137,wallPaint);
    glazedRun([a,frontZ+.021],[b,frontZ+.021],bottom,head,black,2);
  }
  panel([fercDoor.left,frontZ],[fercDoor.right,frontZ],doorTop+.07,ceilingY+.019,.143,wallPaint);
  const fercLeaf=box3(group,1.034,doorTop,.073,doorX,doorTop/2,frontZ+.026,oak);
  fercLeaf.name='FERC 3.120 closed oak classroom entrance';
  f.cam.push(fercLeaf);
  for(const x of [fercDoor.left,fercDoor.right])box3(group,.065,doorTop+.071,.142,x,(doorTop+.071)/2,frontZ+.028,black);
  box3(group,1.16,.055,.14,doorX,doorTop+.049,frontZ+.031,black);
  box3(group,.068,.155,.029,doorX-.382,.98,frontZ+.077,black);
  box3(group,.125,.033,.055,doorX-.355,1.001,frontZ+.101,black);
  const fercSign=textFace(['Financial Education &','Research Center Classroom'],1.42,.275,doorX,2.61,frontZ+.085,{size:55});
  fercSign.name='FERC classroom entrance sign';
  textFace(['3.120'],.18,.168,doorX-.734,1.47,frontZ+.082,{background:'#292824',ink:'#f7ebd4',size:94});
  textFace(['Classroom','hours'],.19,.145,doorX+.16,1.67,frontZ+.069,{size:60});
  textFace(['Open'],.18,.108,doorX+.15,1.49,frontZ+.069,{size:88});
  for(const [a,b] of [[frontLeft,fercDoor.left],[fercDoor.right,frontRight]]){
    panel([a,frontZ+.074],[b,frontZ+.074],.025,1.011,.035,wainscot);
    panel([a,frontZ+.097],[b,frontZ+.097],.987,1.021,.036,bronze);
    for(let x=a+.69;x<b-.02;x+=.7)box3(group,.008,.93,.011,x,.515,frontZ+.097,steel);
  }
  boundary([frontLeft,frontZ],[frontRight,frontZ],.079);
  const hanging=textFace(['Financial Education','and Research Center'],1.40,.285,7.45,2.79,frontZ+1.015,{size:58});
  hanging.name='FERC hanging corridor sign';
  for(const x of [6.95,7.95])box3(group,.027,ceilingY-2.88,.028,x,(ceilingY+2.88)/2,frontZ+1.022,black);
  const directoryMap=new THREE.TextureLoader().load(CAMPUS_ASSETS.minimap3);
  directoryMap.encoding=THREE.sRGBEncoding;
  box3(group,.391,.479,.036,9.20,1.54,frontZ+.083,black);
  const directory=new THREE.Mesh(new THREE.PlaneGeometry(.349,.439),new THREE.MeshBasicMaterial({map:directoryMap}));
  directory.position.set(9.20,1.54,frontZ+.103);group.add(directory);
  for(const [a,b] of windows){
    const counterZ=frontZ-.70;
    for(const x of [a+.66,b-.66]){
      box3(group,1.16,.83,.48,x,.432,counterZ,oak);
      box3(group,1.19,.052,.55,x,.865,counterZ,wood);
      box3(group,.39,.284,.045,x,1.176,counterZ+.05,black);
      box3(group,.35,.244,.009,x,1.182,counterZ+.075,material(0x526b83,{emissive:0x263448}));
      box3(group,.047,.14,.038,x,.978,counterZ+.042,black);
      box3(group,.17,.031,.12,x,.912,counterZ+.045,steel);
      box3(group,.366,.42,.195,x,.75,counterZ+.455,chairMat);
    }
    box3(group,1.59,.029,.36,(a+b)/2,ceilingY-.104,frontZ-.87,lightPanelMat);
  }
  const runner=material(0x50585e);
  slab([doorX-.67,frontZ+.091,doorX+.70,24.63],.015,.023,runner).name='FERC ramp floor runner';
  const rampEdge=doorX+.745,railEnd=24.55;
  const railBody=panel([rampEdge,frontZ+.12],[rampEdge,railEnd],.021,.80,.125,wainscot);
  railBody.name='FERC ramp black guard';
  f.cam.push(railBody);boundary([rampEdge,frontZ+.10],[rampEdge,railEnd],.065);
  for(const y of [.84,.984])panel([rampEdge,frontZ+.09],[rampEdge,railEnd],y-.020,y+.020,.070,chrome);
  for(const z of [frontZ+.16,23.38,railEnd-.03])box3(group,.041,.193,.043,rampEdge,.886,z,chrome);
  const stairPost=box3(group,.256,H,.36,east-.152,H/2,25.7,material(0xb66c49));
  stairPost.name='Stair 4 orange pier';
  textFace(['STAIR 4','Floor 3'],.188,.23,east-.152,1.61,25.506,{angle:Math.PI,background:'#262522',ink:'#f3e6c9',size:83});
  glazedRun([east-.028,25.89],[east-.028,28.41],.09,ceilingY-.06,black,2);
  panel([east,25.87],[east,28.43],0,.087,.135,wallPaint);
  panel([east,25.87],[east,28.43],ceilingY-.06,H,.135,wallPaint);
  boundary([east,25.87],[east,28.43]);
  const stairBacking=box3(group,.10,ceilingY,2.57,east+1.73,ceilingY/2,27.15,material(0x555e60));
  stairBacking.name='Stair 4 glazed landing backdrop';
  slab([east+.025,25.89,east+1.74,28.44],-.097,.011,steel);
  const stairReturn=material(0xb8b6ae);
  for(const z of [25.87,28.43])panel([east,z],[east+1.76,z],0,ceilingY+.02,.133,stairReturn);
  slab([east-.03,25.87,east+1.76,28.43],ceilingY-.02,ceilingY+.14,coffer);
  for(let i=0;i<9;i++)box3(group,1.04,.153,.293,east+.964,.11+i*.206,25.98+i*.279,steel);
  const stairRail=panel([east+.42,25.98],[east+.42,28.21],.92,.97,.027,chrome);
  stairRail.rotation.x=-.63;stairRail.position.y=1.78;
  overheadExit(15.03,25.62);

  // The closed glazed door and sidelights face the west bridge landing.
  const doorZ=[doorStart+.34,doorEnd-.33],frameX=west+.026,transomTop=2.73,doorRecess=west-.65;
  panel([west,doorStart],[west,doorEnd],transomTop,H,.145,wallPaint);
  for(const [a,b] of [[doorStart,doorZ[0]],[doorZ[1],doorEnd]]){
    glazedRun([frameX,a],[frameX,b],.065,doorTop,black,1);
    panel([frameX,a],[frameX,b],1.016,1.066,.078,black);
  }
  glazedRun([frameX,doorStart],[frameX,doorEnd],doorTop,transomTop,black,3);
  const landingDoor=glazedDoor([frameX,doorZ[0]],[frameX,doorZ[1]],black,{normal:-1});
  landingDoor.name='West skybridge landing glazed door';
  panel([frameX,doorZ[0]],[frameX,doorZ[1]],.993,1.076,.065,black);
  const caution=new THREE.Mesh(new THREE.CircleGeometry(.049,24),material(0xc2a046,{roughness:.67}));
  caution.position.set(frameX+.018,1.407,doorZ[1]-.18);
  caution.rotation.y=Math.PI/2;group.add(caution);
  boundary([west,doorStart],[west,doorEnd],.061);
  slab([doorRecess,doorStart,frameX,doorEnd],-.057,.01,reference.floor.material);
  slab([doorRecess,doorStart,frameX,doorEnd],transomTop,transomTop+.14,coffer);
  panel([doorRecess,doorStart],[doorRecess,doorEnd],0,transomTop,.081,wallPaint);
  for(const z of [doorStart,doorEnd])panel([doorRecess,z],[frameX,z],0,transomTop,.103,wallPaint);
  box3(group,.32,.026,.87,west-.36,transomTop-.014,(doorStart+doorEnd)/2,lightPanelMat);

  // The two bridges share a dark deck finish and clear rails, with distinctly framed entrances.
  const deckStone=reference.floor.material.clone();
  deckStone.color.setHex(0x405764);deckStone.roughness=.18;deckStone.metalness=.14;
  const rib=material(0x282722),floorFascia=material(0x34312e);
  const strips=[];
  const enter=(key,name,{dest,look,details,teleport})=>{
    const entry={key,level:3,name,full:details,dest,beacon:dest};
    f.rooms.set(key,entry);
    f.nodes.push(dest);
    if(teleport)f.entrances.push({id:key,name,pos:dest,look});
    return entry;
  };
  for(const {side,left,right,entry} of bridges){
    const x=(left+right)/2,width=right-left,far=roomNorth+.11;
    const deck=[left,mouth-.019,right,far];
    const plate=slab(deck,-.26,.001,floorFascia);
    plate.name='Hall of Honors '+side+' skybridge deck';
    surface(deck,.015,deckStone);
    slab([left-.06,mouth,right+.06,roomNorth],ceilingY-.104,ceilingY+.034,black);
    for(let z=mouth+.084;z<roomNorth-.035;z+=.115)box3(group,width+.08,.021,.034,x,ceilingY-.111,z,rib);
    guard([left,mouth+.06],[left,roomNorth]);
    guard([right,mouth+.06],[right,roomNorth]);
    const portalMetal=entry==='legacy'?brass:black,passage=1.38;
    const [insideLeft,insideRight]=[x-passage/2,x+passage/2];
    box3(group,width+.052,H-doorTop-.016,.224,x,(H+doorTop)/2,mouth,stone);
    box3(group,width,.050,.148,x,doorTop+.017,mouth-.117,portalMetal);
    for(const px of [left,insideLeft,insideRight,right]){
      box3(group,.052,doorTop,.092,px,doorTop/2,mouth-.122,portalMetal);
    }
    for(const [a,b] of [[left,insideLeft],[insideRight,right]]){
      if(entry==='legacy'){
        for(let px=a+.037;px<b-.021;px+=.061)box3(group,.019,doorTop-.046,.046,px,doorTop/2,mouth-.109,brass);
        box3(group,b-a,.046,.053,(a+b)/2,1.02,mouth-.108,brass);
      }else glazedRun([a,mouth-.102],[b,mouth-.102],.053,doorTop,black,1);
      boundary([a,mouth-.13],[b,mouth-.13]);
    }
    if(entry==='legacy'){
      for(let y=2.35;y<2.82;y+=.047)box3(group,width-.09,.016,.049,x,y,mouth-.132,brass);
      textFace(['LEGACY EVENTS ROOM'],width-.21,.187,x,2.601,mouth-.163,
        {angle:Math.PI,background:'#a58b5d',ink:'#28231b',size:85}).name='Legacy Events Room brass entrance';
    }else{
      const sx=left+.31,sz=mouth-.48;
      const foot=new THREE.Mesh(new THREE.CylinderGeometry(.133,.151,.022,28),black);
      foot.position.set(sx,.023,sz);group.add(foot);
      box3(group,.026,1.12,.026,sx,.573,sz,black);
      textFace(['EXIT ONLY','LEGACY EVENTS ROOM'],.49,.24,sx,1.125,sz-.021,
        {angle:Math.PI,background:'#211e19',ink:'#f0e6d5',size:77}).name='Legacy Events Room exit-only stand';
      solid(sx,sz,.26,.26);
    }
    overheadExit(x,roomNorth-.61);
    const key='hallofhonors'+side+'skybridge';
    const dest=[x,(mouth+roomNorth)/2],look=[x,roomNorth+.4];
    enter(key,'Hall of Honors '+side+' skybridge',{dest,look,details:'Level 3 · Legacy Events Room',teleport:true});
    f.nodes.push([x,mouth-.79],[x,mouth+.48],[x,roomNorth-.55],[x,roomNorth+.54]);
    strips.push(deck);
  }

  // Preserve the tall, coffered volume seen from both bridges and the Level 2 Hall of Honors.
  slab([Math.min(west,bayWest)-.08,mouth-.043,Math.max(east,bayEast)+.08,bayNorth+.043],
    ceilingY+.016,ceilingY+.215,coffer).name='Skybridge apron continuous ceiling';
  slab([bayWest,bayNorth,bayEast,baySouth],ceilingY+.035,ceilingY+.215,coffer);
  const [innerWest,innerEast]=[bridges[0].right,bridges[1].left];
  for(let z=bayNorth+.58;z<baySouth;z+=1.78){
    panel([innerWest,z],[innerEast,z],ceilingY-.279,ceilingY+.034,.233,coffer);
  }
  for(let x=innerWest+.85;x<innerEast;x+=2.43){
    panel([x,bayNorth],[x,baySouth],ceilingY-.279,ceilingY+.038,.240,coffer);
  }
  for(const [x,sign] of [[bayWest,1],[bayEast,-1]]){
    panel([x,bayNorth],[x,baySouth],-.29,ceilingY+.032,.164,stone);
    panel([x+sign*.09,bayNorth],[x+sign*.09,baySouth],-.31,-.067,.031,bronze);
  }
  for(const [x,outer] of [[west,bayWest],[east,bayEast]]){
    wall([x,mouth-.019],[outer,bayNorth+.019],H,wallPaint).name='Skybridge apron wall return';
  }
  for(const [a,b] of [[bayWest,roomWest],[roomEast,bayEast]])panel([a,baySouth],[b,baySouth],-.28,ceilingY,.16,stone);
  for(const p of lower.model.honorsBayColumns){
    const [x,z]=lower.plan(p);
    const col=new THREE.Mesh(new THREE.CylinderGeometry(.439,.439,ceilingY+.23,36),stone);
    col.position.set(x,(ceilingY-.25)/2,z);group.add(col);
    f.cam.push(col);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.463,.441,.31,32),coffer);
    cap.position.set(x,ceilingY-.327,z);group.add(cap);
  }

  const carpetTexture=photoTexture(384,384,ctx=>{
    ctx.fillStyle='#414044';ctx.fillRect(0,0,384,384);
    for(let y=0;y<384;y+=4){
      ctx.fillStyle=y%12===0?'#4d4848':'#49474a';ctx.fillRect(0,y,384,1);
    }
    for(const [x,y,r,color] of [[52,138,26,'#5e5b58'],[230,50,34,'#57575a'],[203,290,34,'#69564c'],[336,230,22,'#666260']]){
      ctx.beginPath();ctx.fillStyle=color;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
  });
  carpetTexture.wrapS=carpetTexture.wrapT=THREE.RepeatWrapping;
  carpetTexture.repeat.set(.39,.39);
  slab(room,-.24,.011,floorFascia);
  surface(room,.017,material(0xbbb2a6,{map:carpetTexture})).name='Legacy Events Room patterned charcoal carpet';
  slab(room,ceilingY-.038,ceilingY+.067,coffer);

  const brickTexture=photoTexture(512,192,ctx=>{
    ctx.fillStyle='#bfa993';ctx.fillRect(0,0,512,192);
    const colors=['#875944','#98624a','#9f6a50','#8e5c47','#aa745b'];
    for(let row=0;row<8;row++)for(let col=-1;col<8;col++){
      ctx.fillStyle=colors[((row*7+col*3)%5+5)%5];
      ctx.fillRect(col*67+(row%2)*33,24*row,64,21);
      ctx.fillStyle='rgba(56,29,17,.12)';ctx.fillRect(col*67+(row%2)*33,24*row+17,64,3);
    }
  });
  brickTexture.wrapS=brickTexture.wrapT=THREE.RepeatWrapping;brickTexture.repeat.set(5,2.5);
  const brick=material(0xc9ad99,{map:brickTexture});
  const front=[roomWest,roomEast];
  const glassBands=[];
  let edge=front[0];
  for(const {left,right} of bridges){
    if(left>edge)glassBands.push([edge,left]);
    edge=right;
  }
  if(edge<front[1])glassBands.push([edge,front[1]]);
  for(const [a,b] of glassBands){
    if(b-a<.07)continue;
    glazedRun([a,roomNorth],[b,roomNorth],.113,ceilingY-.07,bronze,Math.max(1,Math.round((b-a)/1.47)));
    panel([a,roomNorth],[b,roomNorth],-.25,.12,.155,bronze);
    panel([a,roomNorth],[b,roomNorth],2.54,2.602,.09,bronze);
    guard([a,roomNorth+.118],[b,roomNorth+.118]);
    for(let y=.14;y<.83;y+=.047)panel([a+.032,roomNorth+.067],[b-.032,roomNorth+.067],y,y+.015,.031,brass);
    boundary([a,roomNorth],[b,roomNorth]);
  }
  for(const {left,right} of bridges){
    const x=(left+right)/2;
    const open=[x-.70,x+.70];
    for(const [a,b] of [[left,open[0]],[open[1],right]]){
      glazedRun([a,roomNorth],[b,roomNorth],.069,doorTop+.064,bronze,1);
      boundary([a,roomNorth],[b,roomNorth]);
    }
    glazedRun([left,roomNorth],[right,roomNorth],doorTop+.079,ceilingY-.015,bronze,2);
    for(let y=2.37;y<ceilingY-.045;y+=.052)box3(group,right-left-.061,.013,.036,x,y,roomNorth+.036,wood);
    for(const dx of [-.725,.725]){
      const jamb=x+dx;
      glazedDoor([jamb,roomNorth+.037],[jamb,roomNorth+.730],bronze,{normal:Math.sign(dx)});
    }
  }
  for(const [x,direction] of [[roomWest,1],[roomEast,-1]]){
    wall([x,roomNorth],[x,roomSouth],ceilingY,brick);
    for(const z of [roomNorth+1.50,roomNorth+4.60]){
      const materialArt=photoTexture(255,190,ctx=>{
        ctx.fillStyle='#d9c9a8';ctx.fillRect(0,0,255,190);ctx.lineWidth=4;ctx.strokeStyle='#4e4434';
        ctx.strokeRect(3,3,249,184);
        for(let i=0;i<22;i++){
          const xp=28+(i*41)%202, yp=30+(i*29)%124;
          ctx.fillStyle=i%2?'#6e7766':'#987956';
          ctx.beginPath();ctx.ellipse(xp,yp,9+(i%4)*5,4+(i%3),i*.47,0,Math.PI*2);ctx.fill();
        }
      });
      const frame=panel([x+direction*.079,z-.528],[x+direction*.079,z+.528],1.38,2.21,.042,bronze);
      const art=new THREE.Mesh(new THREE.PlaneGeometry(1.009,.774),new THREE.MeshBasicMaterial({map:materialArt}));
      art.position.set(frame.position.x+direction*.025,1.796,z);
      art.rotation.y=direction*Math.PI/2;group.add(art);
    }
  }
  glazedRun([roomWest,roomSouth],[roomEast,roomSouth],.085,ceilingY-.06,bronze,12);
  panel([roomWest,roomSouth],[roomEast,roomSouth],-.27,.10,.15,bronze);
  boundary([roomWest,roomSouth],[roomEast,roomSouth],.065);
  for(let i=0;i<12;i++){
    const x=roomWest+(i+.5)*(roomEast-roomWest)/12,w=(roomEast-roomWest)/12-.062;
    box3(group,w,.57,.021,x,2.92,roomSouth-.068,glassShade);
  }
  const frontRail=[roomSouth-.227,roomSouth-.211];
  panel([roomWest+.09,frontRail[0]],[roomEast-.08,frontRail[0]],.93,.992,.081,oak);
  for(let y=.17;y<.91;y+=.090)panel([roomWest+.1,frontRail[1]],[roomEast-.09,frontRail[1]],y,y+.016,.023,steel);
  for(let x=roomWest+.13;x<roomEast;x+=1.32)box3(group,.040,.94,.045,x,.477,frontRail[1],steel);

  const sideScreen=roomEast-2.05,passageStart=roomNorth+2.79,passageEnd=roomNorth+4.35;
  surface([sideScreen,roomNorth+.026,roomEast-.03,roomSouth-.026],.021,
    material(0x5e4434,{map:oak.map})).name='Legacy Events Room east-side wood corridor floor';
  for(const [a,b] of [[roomNorth+.030,passageStart],[passageEnd,roomSouth-.032]]){
    panel([sideScreen,a],[sideScreen,b],.019,.80,.062,oak);
    glazedRun([sideScreen,a],[sideScreen,b],.80,ceilingY-.095,oak,Math.ceil((b-a)/.74));
    boundary([sideScreen,a],[sideScreen,b],.048);
  }
  glazedRun([sideScreen,passageStart],[sideScreen,passageEnd],doorTop,ceilingY-.095,oak,2);
  for(const [z,direction] of [[passageStart,1],[passageEnd,-1]]){
    panel([sideScreen,z-.042],[sideScreen,z+.042],.019,doorTop,.095,oak);
    const leaf=glazedDoor([sideScreen+.036,z],[sideScreen+.759,z-direction*.054],oak,
      {kick:.67,handle:brass,normal:direction});
    leaf.name='Legacy Events Room wood corridor glazed door';
    boundary([sideScreen+.036,z],[sideScreen+.759,z-direction*.054],.041);
  }

  for(const z of [roomNorth+1.32,roomNorth+3.72,roomNorth+6.05]){
    for(let x=roomWest+1.40;x<roomEast-1.09;x+=2.77){
      const depth=1.77;
      box3(group,2.31,.042,depth,x,ceilingY-.058,z,wood);
      for(let dz=-depth/2+.028;dz<depth/2;dz+=.060){
        box3(group,2.32,.031,.022,x,ceilingY-.084,z+dz,oak);
      }
    }
    for(const x of [roomWest+2.65,(roomWest+roomEast)/2,roomEast-2.62]){
      const drop=ceilingY-.50;
      box3(group,.021,.38,.021,x,drop+.193,z,steel);
      const dish=new THREE.Mesh(new THREE.CylinderGeometry(.265,.174,.068,24),coffer);
      dish.position.set(x,drop,z);group.add(dish);
      const diffuser=new THREE.Mesh(new THREE.CylinderGeometry(.102,.108,.027,20),lightPanelMat);
      diffuser.position.set(x,drop-.044,z);group.add(diffuser);
    }
  }
  const tableTop=material(0xdad8d2,{roughness:.57});
  // Keep the perimeter and central aisle open. The classroom rows face the brick end of the room.
  for(let row=0;row<7;row++){
    const x=roomWest+3.10+row*1.52;
    for(const dz of [1.02,2.39,4.97,6.33]){
      const z=roomNorth+dz;
      box3(group,.71,.056,1.13,x,.759,z,tableTop).name='Legacy Events Room training table';
      for(const [dx,offset] of [[-.28,-.47],[.28,.47]]){
        box3(group,.041,.706,.038,x+dx,.375,z+offset,steel);
        box3(group,.39,.041,.038,x,.035,z+offset,steel);
      }
      const seatX=x+.541;
      box3(group,.385,.065,.414,seatX,.454,z,chairMat);
      const back=box3(group,.072,.357,.407,seatX+.158,.656,z,chairMat);
      back.rotation.z=-.13;
      box3(group,.044,.339,.044,seatX,.281,z,steel);
      box3(group,.354,.034,.040,seatX,.093,z,steel);
      box3(group,.040,.031,.330,seatX,.092,z,steel);
      for(const dx of [-.136,.136])box3(group,.052,.065,.050,seatX+dx,.058,z,chairMat);
      solid(x+.187,z,1.115,1.146);
    }
  }

  const approach=[center,crossing],entry=[center,study+.41];
  const gsb=f.toWorld(f.model.cbaHallStart),junction=f.toWorld(f.model.cbaJunction);
  f.cbaConnector={gsb,junction,approach,entry,hall};
  f.entrances.push({id:'gsb-cba',name:'GSB · toward the CBA walkway',pos:gsb,look:junction});
  const landing=[1.34,24.65];
  enter('cbaesc','CBA escalators',{dest:landing,look:[3.64,28.27],details:'Level 3 · approach to FERC and the skybridges',teleport:true});
  const labApproach=[doorX,frontZ+.66];
  const classroomEntry=f.rooms.get('3120');
  for(const [key,room] of f.rooms){
    if(room.tag==='3.120')f.rooms.set(key,{...classroomEntry,key});
  }
  const classDest=[roomWest+2.32,roomNorth+3.73];
  const legacy=enter('3202','Legacy Events Room',{dest:classDest,look:[sideScreen,classDest[1]],
    details:'Floating classroom · CBA 3.202 · Level 3',teleport:true});
  f.rooms.set('legacyeventsroom',legacy);
  f.rooms.set('floatingclassroom',legacy);
  f.rooms.set('skybridge',f.rooms.get('hallofhonorseastskybridge'));
  f.nodes.push(gsb,junction,approach,entry,[.98,22.65],[1.01,27.34],[wellWest-1.03,27.91],
    [3.55,24.78],[6.86,24.76],[10.38,24.77],[13.53,24.72],[14.55,24.86],
    [14.98,23.55],labApproach,[16.57,26.18],[15.74,27.76],
    [roomWest+1.60,roomNorth+1.10],[roomWest+1.59,classDest[1]],[(roomWest+roomEast)/2,classDest[1]],
    [roomEast-1.20,roomNorth+1.03],[sideScreen+.58,classDest[1]],[sideScreen-.58,classDest[1]],
    [-45.5,16.25],[-47.5,20],[-49,31.75]);
  f.extensions.push(...strips,room);
  const zoneAt=f.zoneAt;
  f.zoneAt=p=>insideRect(p,room)?'Legacy Events Room · floating classroom':
    strips.some(rect=>insideRect(p,rect))?'Hall of Honors · skybridge':
    insideRect(p,[frontLeft,frontZ,frontRight,24.96])?'Financial Education and Research Center':
    apron.some(rect=>insideRect(p,rect))?'CBA escalators · Level 3':insideRect(p,hall)?'GSB–CBA walkway':zoneAt(p);
  return [west,north,east,roomSouth];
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
  // Finish only the Level 3 corner returns with this same shared brick material.
  levels.get(3)?.model.finishAtriumGroundFloor?.(brickMaterial,tileBrick);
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
      if(level<6)brickBand(side,y+ATRIUM_BRICK_BAND_BOTTOM,1.62,.24,-.12);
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
