(async function runCampus(){
'use strict';
const $=id=>document.getElementById(id);
const CHARACTER_SCALE=.85;
const renderer=new THREE.WebGLRenderer({antialias:!CAMPUS_MOBILE,powerPreference:CAMPUS_MOBILE?'default':'high-performance'});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,CAMPUS_MOBILE?1:1.4));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
const canvas=renderer.domElement;
canvas.tabIndex=0;
$('game').appendChild(canvas);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xb9d3e6);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.05,105);
const ANISO=renderer.capabilities.getMaxAnisotropy();
await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1800))]);
const middle=await buildLevel4(ANISO);
optimizeCampusTextures(middle.scene);
let second,third,fifth,sixth;
if(CAMPUS_MOBILE){
  // Reduce each floor's texture memory before constructing the next.
  second=await buildLevel2(ANISO,middle.floor.material,middle);optimizeCampusTextures(second.scene);
  third=await buildLevel3(ANISO,middle,CHARACTER_SCALE,true);optimizeCampusTextures(third.scene);
  fifth=await buildLevel5(ANISO,middle); // Its wall art is repainted during alignment below.
  sixth=await buildLevel6(ANISO,middle);optimizeCampusTextures(sixth.scene);
}else [second,third,fifth,sixth]=await Promise.all([
  buildLevel2(ANISO,middle.floor.material,middle),buildLevel3(ANISO,middle,CHARACTER_SCALE,true),
  buildLevel5(ANISO,middle),buildLevel6(ANISO,middle),
]);
const thirdFloor=registerLevel(third,3,middle);
const secondFloor=registerLevel(second,2,middle,secondFloorAlignment(second,thirdFloor,middle));
connectPlazaRoof(secondFloor,thirdFloor);
const levels=new Map([
  [2,secondFloor],[3,thirdFloor],[4,registerLevel(middle,4,middle)],
  [5,registerLevel(fifth,5,middle)],[6,registerLevel(sixth,6,middle)],
]);
// Clone the actual Level 4 assembly after alignment so every floor keeps its dimensions.
const cbaElevatorTemplate=middle.scene.getObjectByName('CBA recessed elevator');
for(const f of levels.values()){
  const mount=f.model.cbaElevatorMount;
  if(!mount)continue;
  const set=cbaElevatorTemplate.clone(true),pos=f.toWorld(mount.pos);
  const outward=f.toWorld([mount.pos[0]+Math.sin(mount.rotation),mount.pos[1]+Math.cos(mount.rotation)]);
  set.position.set(pos[0],0,pos[1]);
  set.rotation.set(0,Math.atan2(outward[0]-pos[0],outward[1]-pos[1]),0);
  set.name='CBA recessed elevator';set.userData.dyn=true;
  const edges=mount.edges.map(f.toWorld);
  set.userData.fit={width:meters(...edges),height:mount.height};
  f.root.add(set);
}
for(const f of levels.values()){optimizeCampusTextures(f.root);scene.add(f.root);}
const plazaVoid=worldRect(thirdFloor,third.plazaVoid);
// Level 2's plaza ceiling already ends at the bulkhead. The upper opening extends inward over that soffit.
const lowerCeilingOpenings=[middle.gsb,middle.cba];
clipArchitecture(second.ceiling,lowerCeilingOpenings);
for(const {pos,housing,panel} of second.ceilingFixtures){
  if(lowerCeilingOpenings.some(rect=>insideRect(secondFloor.plan(pos),rect,.4))){
    housing.parent.remove(housing);panel.parent.remove(panel);
  }
}
const honorsBay=worldRect(secondFloor,second.honorsBay);
const honorsHall=worldRect(secondFloor,second.honorsHall);
const honorsEntry=worldRect(secondFloor,second.honorsEntry);
for(const surface of [third.floor,third.ceiling])clipArchitecture(surface,[honorsBay,honorsEntry]);
addBalconySoffit(secondFloor,thirdFloor);
const lowerStairMouth=thirdFloor.plan([975,988]);
for(const id of [2,3,5]){
  const level=levels.get(id);
  addStairOneHall(level,middle,id===5?level.plan([875,822]):lowerStairMouth);
}
const mainElevators=[...levels.values()].filter(level=>level.model.elevatorFace).map(level=>addMainElevatorBank(level,middle));
const {hammerRight,hammerBack,deskLeft,deskBack,bounds:cbaBounds}=middle.cbaStudy;
const honorsBridges={
  north:cbaBounds[3],
  west:[hammerRight,hammerRight+1.02],
  east:[deskLeft-1.02,deskLeft],
  westLanding:hammerBack,
  eastLanding:deskBack,
};
for(const id of [3,4,5])addCbaLanding(levels.get(id),middle,id===3?honorsBridges:null);
const honorsUpper=addHonorsUpperLevel(thirdFloor,secondFloor,honorsBay,honorsBridges);
const court=new THREE.Group();
court.name='Shared CBA atrium';
scene.add(court);
atriumArchitecture(court,middle.atrium,levels);
court.attach(third.courtFurniture);

const shaftModels=new THREE.Group();
scene.add(shaftModels);
const flights=buildFlights(shaftModels,[{name:'GSB',rect:middle.gsb,bottom:2,top:5},{name:'CBA',rect:middle.cba,bottom:2,top:6}],levels);
closeCbaTop(levels.get(6),middle.cba,flights);
for(const f of levels.values())batchArchitecture(f.root,f.cam);
batchArchitecture(court);
batchArchitecture(shaftModels,[...levels.values()].flatMap(f=>f.cam));
scene.add(new THREE.HemisphereLight(0xfffaf0,0x6b5a50,.67));
scene.add(new THREE.AmbientLight(0xffffff,.18));
const sources=Array.from(levels.values()).flatMap(f=>f.lightSpots);
const nearbyLights=Array.from({length:6},()=>{
  const l=new THREE.PointLight(0xfff4e2,0,12,1.4);
  scene.add(l);return l;
});
let lastLights=0;
function updateLights(time){
  if(time-lastLights<.16)return;
  lastLights=time;
  const rank=l=>(l.pos[0]-player.x)**2+(l.pos[1]-player.y-1.4)**2*1.8+(l.pos[2]-player.z)**2;
  const chosen=sources.map(l=>[rank(l),l]).sort((a,b)=>a[0]-b[0]);
  nearbyLights.forEach((light,i)=>{
    const source=chosen[i]?.[1];
    light.intensity=source?Math.min(source.intensity,.72):0;
    if(source){light.position.set(...source.pos);light.color.copy(source.color);light.distance=source.range||12;}
  });
}

const RADIUS=.29*CHARACTER_SCALE;
function polygonContains([x,z],poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,zi]=poly[i],[xj,zj]=poly[j];
    if((zi>z)!==(zj>z) && x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside;
  }
  return inside;
}
function indexCollisions(f){
  const grid=new Map(),cell=2.3;
  function add(item,[x,z,x1,z1]){
    for(let i=Math.floor((x-.6)/cell);i<=Math.floor((x1+.6)/cell);i++){
      for(let j=Math.floor((z-.6)/cell);j<=Math.floor((z1+.6)/cell);j++){
        const key=i*100003+j;
        if(!grid.has(key))grid.set(key,[]);
        grid.get(key).push(item);
      }
    }
  }
  for(const box of f.boxes)add(box,[box.minX,box.minZ,box.maxX,box.maxZ]);
  for(const wall of f.walls){
    const [x,z]=wall.a,[x1,z1]=wall.b;
    add(wall,[Math.min(x,x1),Math.min(z,z1),Math.max(x,x1),Math.max(z,z1)]);
  }
  const bounds=[...f.bounds[0],...f.bounds[1]];
  f.walkable=p=>f.stairHall&&insideRect(p,f.stairHall.bounds)?
    f.stairHall.walkable.some(area=>insideRect(p,area)):
    (!(f.cbaPartition&&insideRect(p,f.cbaPartition))&&
    (f.footprint?f.footprint.some(poly=>polygonContains(p,poly))&&!f.holes?.some(poly=>polygonContains(p,poly)):insideRect(p,bounds)))||
    f.extensions.some(rect=>insideRect(p,rect));
  f.blocked=(p,r=RADIUS)=>{
    if(!f.walkable(p))return true;
    if(f.level>=4 && insideRect(p,middle.atrium,r))return true;
    const [x,z]=p;
    for(const o of grid.get(Math.floor(x/cell)*100003+Math.floor(z/cell))||[]){
      if(!o.a){
        if(x>o.minX-r&&x<o.maxX+r&&z>o.minZ-r&&z<o.maxZ+r)return true;
      }else{
        const [ax,az]=o.a,dx=o.b[0]-ax,dz=o.b[1]-az;
        const t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
        if(Math.hypot(x-ax-dx*t,z-az-dz*t)<o.h+r)return true;
      }
    }
    return false;
  };
  f.los=(a,b,r=RADIUS)=>{
    const steps=Math.ceil(meters(a,b)/.20);
    for(let i=0;i<=steps;i++){
      const t=steps?i/steps:0;
      if(f.blocked([THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)],r))return false;
    }
    return true;
  };
}
for(const f of levels.values())indexCollisions(f);

const initialFloor=levels.get(2);
const initial={...initialFloor.entrances.find(spot=>spot.id==='plaza'),level:initialFloor.level};
const player={x:initial.pos[0],y:initialFloor.y,z:initial.pos[1],level:initial.level,jump:0,vy:0,ride:null,phase:0,amp:0,face:0};
const avatar=middle.makeAvatar({shirt:0xd8ccb0,skin:0xa8714c,skinHex:'#a8714c',hair:0x231812,curly:true,pants:0x6c7178,shoes:0xf2f0ea,pack:0x151515,bottle:0x2f6f7e});
avatar.g.name='Playable student';
avatar.g.scale.setScalar(.92*CHARACTER_SCALE);avatar.sh.scale.setScalar(CHARACTER_SCALE);
scene.add(avatar.g,avatar.sh);
const orbitHeight=1.48*CHARACTER_SCALE,eyeHeight=(avatar.head.position.y+.04)*avatar.g.scale.y;
const minOrbitDistance=1.4;
let firstPerson=false;
let yaw=Math.atan2(initial.pos[0]-initial.look[0],initial.pos[1]-initial.look[1]),pitch=.27,distance=5.2,camDist=5.2;
const keys={};
addEventListener('keydown',event=>{
  if(event.target.matches?.('input,select,button'))return;
  if(event.code==='KeyT'){
    if(!event.repeat)toggleAutoWalk();
    return;
  }
  keys[event.code]=true;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code))event.preventDefault();
});
addEventListener('keyup',event=>{keys[event.code]=false;});
addEventListener('blur',()=>{for(const key in keys)keys[key]=false;});
let drag=null;
canvas.addEventListener('pointerdown',e=>{
  if(drag || (e.pointerType==='mouse' && e.button!==2))return;
  e.preventDefault();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  canvas.setPointerCapture(e.pointerId);canvas.focus();
});
canvas.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  yaw-=(e.clientX-drag.x)*.006;
  pitch=THREE.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,-1.12,1.12);
  drag.x=e.clientX;drag.y=e.clientY;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
  if(drag?.id===e.pointerId)drag=null;
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  const zoom=distance*Math.exp(delta*.0018);
  firstPerson=zoom<minOrbitDistance;
  distance=THREE.MathUtils.clamp(zoom,minOrbitDistance,8);
},{passive:false});
const joy={x:0,y:0,id:null};
let jumpQueued=false;
const stick=$('stick'),knob=$('knob');
if(matchMedia('(pointer: coarse)').matches){stick.hidden=false;$('jump').hidden=false;$('hint').hidden=true;}
function updateStick(e){
  const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
  const range=Math.max(46,Math.hypot(x,y));
  joy.x=x/range;joy.y=y/range;
  knob.style.transform=`translate(${joy.x*46}px,${joy.y*46}px)`;
}
stick.addEventListener('pointerdown',e=>{joy.id=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e);});
stick.addEventListener('pointermove',e=>{if(joy.id===e.pointerId)updateStick(e);});
for(const name of ['pointerup','pointercancel'])stick.addEventListener(name,()=>{joy.id=null;joy.x=joy.y=0;knob.style.transform='';});
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpQueued=true;});

function changeLevel(level){
  if(level===player.level)return;
  player.level=level;
  $('current-floor').textContent='McCombs · Level '+level;
  $('map-floor').textContent='Level '+level;
  $('mini').animate([{opacity:.35},{opacity:1}],{duration:210,easing:'ease-out'});
}

function move(vx,vz,dt){
  if(player.ride){
    const {flight}=player.ride;
    const next=player.x+vx*dt;
    player.x=THREE.MathUtils.clamp(next,flight.w-RADIUS-.045,flight.e+RADIUS+.045);
    player.z=THREE.MathUtils.clamp(player.z+vz*dt,flight.z-.20,flight.z+.20);
    const t=THREE.MathUtils.clamp((player.x-flight.w)/(flight.e-flight.w),0,1);
    player.y=flight.heightAt(player.x);
    if(t<.46)changeLevel(flight.endpoints[0].level);
    if(t>.54)changeLevel(flight.endpoints[1].level);
    const exit=next<flight.w-RADIUS-.045?flight.endpoints[0]:next>flight.e+RADIUS+.045?flight.endpoints[1]:null;
    if(exit){
      const f=levels.get(exit.level);
      const options=[exit.x+exit.side*(RADIUS+.045),exit.x+exit.side*.62];
      const x=options.find(x=>!f.blocked([x,flight.z],RADIUS));
      if(x!==undefined){
        player.x=x;player.z=flight.z;player.y=f.y;player.ride=null;
        changeLevel(exit.level);
        if(nav.room)planNavigation();
      }
    }
    return;
  }
  const f=levels.get(player.level),dx=vx*dt,dz=vz*dt;
  if(Math.abs(dx)>.0001){
    for(const flight of flights){
      const end=flight.endpoints.find(e=>e.level===player.level);
      if(!end || dx*end.side>=0 || Math.abs(player.z+dz-flight.z)>.37)continue;
      const threshold=end.x+end.side*(RADIUS+.02);
      if((player.x-threshold)*end.side>=-.05 && (player.x+dx-threshold)*end.side<=0 &&
          f.los([player.x,player.z],[end.x+end.side*(RADIUS+.033),flight.z],.24)){
        player.x=threshold;player.z=THREE.MathUtils.clamp(player.z,flight.z-.20,flight.z+.20);player.jump=player.vy=0;
        const other=flight.endpoints.find(e=>e!==end);
        player.ride={flight,to:other};
        return;
      }
    }
  }
  const destination=[player.x+dx,player.z+dz];
  if(f.model?.canPushThroughDoor&&(dx||dz)&&
      !f.model.canPushThroughDoor(f.toLocal([player.x,player.z]),f.toLocal(destination)))return;
  if(!f.blocked(destination)){player.x+=dx;player.z+=dz;return;}
  if(!f.blocked([destination[0],player.z]))player.x=destination[0];
  if(!f.blocked([player.x,destination[1]]))player.z=destination[1];
}
function angleLerp(a,b,k){
  const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));
  return a+d*k;
}
function animateBody(av,phase,amp,air){
  const swing=Math.sin(phase)*amp;
  av.legL.rotation.x=swing*.8;av.legR.rotation.x=-swing*.8;
  av.armL.rotation.x=air?-2.6:-swing*.8;av.armR.rotation.x=air?-2.6:swing*.8;
}
const walkers=[];
const wardrobe=[
 {shirt:0x18293c,skin:0x9c6a49,skinHex:'#9c6a49',hair:0x20140e,pants:0xc8b899,shoes:0xededeb,pack:0x363832,curly:true},
 {shirt:0x784a34,skin:0xd2a07e,skinHex:'#d2a07e',hair:0x552e18,pants:0x343c4c,shoes:0xd8ddda,long:true},
 {shirt:0x365b59,skin:0x78452e,skinHex:'#78452e',hair:0x211812,pants:0xe6dfcd,shoes:0x222222,pack:0x675242},
];
for(const f of levels.values()){
  const corridors=f.nodes.filter(p=>!f.blocked(p,.44));
  if(!corridors.length)continue;
  const starts=[corridors[0],corridors[Math.floor(corridors.length*.55)],corridors.at(-1)];
  for(const [i,a] of starts.entries()){
    const ends=corridors.filter(p=>meters(p,a)>3 && meters(p,a)<15 && f.los(a,p,.43));
    const b=ends[Math.floor(ends.length*.65)];
    if(!b)continue;
    const av=middle.makeAvatar(wardrobe[i]);
    av.g.scale.setScalar((.89+i*.015)*CHARACTER_SCALE);av.sh.scale.setScalar(CHARACTER_SCALE);
    av.g.name='Campus student';
    f.root.add(av.g,av.sh);
    walkers.push({level:f.level,a,b,av,t:.15+i*.3,direction:i%2?1:-1,phase:i,speed:1.12+i*.17});
  }
}
function moveWalkers(dt){
  for(const w of walkers){
    w.t+=w.direction*w.speed*dt/meters(w.a,w.b);
    if(w.t<0||w.t>1){w.t=THREE.MathUtils.clamp(w.t,0,1);w.direction*=-1;}
    const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],x=w.a[0]+dx*w.t,z=w.a[1]+dz*w.t;
    w.av.g.position.set(x,0,z);w.av.sh.position.set(x,.017,z);
    w.av.g.rotation.y=angleLerp(w.av.g.rotation.y,Math.atan2(dx*w.direction,dz*w.direction),Math.min(1,dt*7));
    w.phase+=dt*8;animateBody(w.av,w.phase,.72,false);
  }
}

// Route across the registered waypoint graph, with escalator endpoints as vertical edges.
const waypoints=[];
function addNode(level,p,flight=null,end=null){
  const node={i:waypoints.length,level,p,flight,end};
  waypoints.push(node);return node;
}
for(const f of levels.values()){
  for(const p of f.nodes)if(!f.blocked(p,.26))addNode(f.level,p);
}
for(const flight of flights){
  const ends=flight.endpoints.map(end=>addNode(end.level,end.approach,flight,end));
  ends[0].partner=ends[1];ends[1].partner=ends[0];
}
const edges=new Map();
function pathBetween(startLevel,start,goalLevel,goal,sameFloorOnly=false){
  const a={level:startLevel,p:start,i:waypoints.length};
  const b={level:goalLevel,p:goal,i:waypoints.length+1};
  const nodes=[...waypoints,a,b];
  const best=Array(nodes.length).fill(Infinity),prev=Array(nodes.length).fill(null),seen=new Set();
  best[a.i]=0;
  function cost(from,to){
    if(from.level!==to.level){
      return !sameFloorOnly&&from.partner===to ? Math.hypot(STORY,to.p[0]-from.p[0])+2 : Infinity;
    }
    const key=Math.min(from.i,to.i)*nodes.length+Math.max(from.i,to.i);
    const cached=from.i<a.i&&to.i<a.i;
    if(cached&&edges.has(key))return edges.get(key);
    const distance=meters(from.p,to.p);
    if(cached&&from.level===2&&distance>26)return Infinity;
    const length=levels.get(from.level).los(from.p,to.p,.26)?distance:Infinity;
    if(cached)edges.set(key,length);
    return length;
  }
  for(let i=0;i<nodes.length;i++){
    let node=null;
    for(const n of nodes)if(!seen.has(n)&&best[n.i]<(node?best[node.i]:Infinity))node=n;
    if(!node)break;
    if(node===b){
      const path=[];for(let p=b;p;p=prev[p.i])path.unshift(p);return path;
    }
    seen.add(node);
    for(const n of nodes){
      if(seen.has(n)||Math.abs(n.level-node.level)>1)continue;
      const candidate=best[node.i]+cost(node,n);
      if(candidate<best[n.i]){best[n.i]=candidate;prev[n.i]=node;}
    }
  }
  return [];
}

const nav={room:null,goal:null,portal:null,arrived:false,path:[],heading:null,angle:0,autoWalking:false};
const guide=createRouteGuide(
  (a,b)=>pathBetween(player.level,a,player.level,b,true).map(n=>n.p),
  (a,b)=>levels.get(player.level).los(a,b,.26),
);
const finder=$('finder'),input=$('room'),status=$('msg');
const normalize=value=>value.toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(gsb|cba|room|rm)/,'');
const formatRoom=id=>id.replace(/^(\d)(\d{3})/,'$1.$2').toUpperCase();
const rooms=Array.from(levels.values()).flatMap(f=>Array.from(f.rooms.values()));
const numberRooms=new Map();
for(const r of rooms){
  if(/^\d\d{3}[a-z]{0,2}$/.test(r.key||'')&&!numberRooms.has(r.key))numberRooms.set(r.key,r);
}
const selectedNames=new Set(['2116','2120','2126','2130','2132','3124','3126','3118','3302','3304','3318','3328','4112a','4112b','4112ca','4114','4128','4352','5130','5175','5336a','6402','6420','6422','6424']);
const roomOptions=Array.from(numberRooms.entries()).filter(([id,r])=>
  !/restroom|bathroom|\bmen\b|\bwomen\b/i.test(r.name) && r.tag!=='MEN' && r.tag!=='WOMEN'
).map(([id,r])=>{
  const number=formatRoom(id),name=r.name.replace(/\s*·\s*(?:(?:GSB|CBA)\s+)?\d\.\d{3}[a-z]*$/i,'');
  if(!selectedNames.has(id))return {id,label:number,aliases:[]};
  const aliases=Array.from(levels.get(r.level).rooms).filter(([key,value])=>!/^\d/.test(key)&&value.dest===r.dest).map(([key])=>key);
  return {id,label:`${name} (${number})`,aliases:[normalize(name),...aliases]};
}).sort((a,b)=>a.id.localeCompare(b.id));
const printerStations=new Map([
  ['printer3',{room:levels.get(3).rooms.get('3136'),label:'Printer · UT Copy Center (3.136) · Level 3'}],
  ['printer4',{room:levels.get(4).rooms.get('printer'),label:'Printer · NRG Productivity Center · Level 4'}],
  ['printer5',{room:levels.get(5).rooms.get('printer'),label:'Printer · seating area beside 5.142 · Level 5'}],
]);
for(const [id,station] of printerStations){
  roomOptions.push({id,label:station.label,aliases:['print','printer','printers','printing','printstation','printerstation',normalize(station.label)]});
}
function rankPrinterMatches(matches){
  if(!matches.some(option=>printerStations.has(option.id)))return matches;
  const distance=new Map();
  for(const option of matches){
    const station=printerStations.get(option.id);
    if(!station)continue;
    const path=pathBetween(player.level,[player.x,player.z],station.room.level,station.room.dest);
    distance.set(option.id,path.length?path.slice(1).reduce((total,node,i)=>total+
      Math.hypot(meters(node.p,path[i].p),(node.level-path[i].level)*STORY),0):Infinity);
  }
  return [...matches].sort((a,b)=>(distance.get(a.id)??Infinity)-(distance.get(b.id)??Infinity)||a.id.localeCompare(b.id));
}
const dropdown=addRoomSuggestions(input,$('room-suggestions'),roomOptions,normalize,id=>{
  const station=printerStations.get(id);
  input.value=station?station.label:formatRoom(id);
  navigate(station?.room||numberRooms.get(id));
},rankPrinterMatches);
function showMessage(text){status.hidden=!text;status.textContent=text||'';}
finder.addEventListener('submit',event=>{
  event.preventDefault();
  const query=normalize(input.value);
  if(/^(print|printers?|printing|printstations?|printerstations?)$/.test(query)){
    input.focus();dropdown.update();showMessage('Choose a printer station, listed nearest first.');return;
  }
  const station=Array.from(printerStations.values()).find(station=>normalize(station.label)===query);
  if(station){navigate(station.room);return;}
  const option=roomOptions.find(o=>o.aliases.includes(query));
  const room=numberRooms.get(query)||levels.get(player.level).rooms.get(query)||numberRooms.get(option?.id)||
    rooms.find(r=>r.key===query)||null;
  if(room){navigate(room);return;}
  if(dropdown.update()){input.focus();showMessage('Choose a room from the suggestions.');return;}
  showMessage('Try a room number or an office name.');
});
const arrowPath='M12 3l7 8h-4.5v10h-5v-10H5z',checkPath='M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6 11-11-1.4-1.4z';
const chevron=new THREE.Shape();
chevron.moveTo(-.24,.28);chevron.lineTo(.06,.28);chevron.lineTo(.32,0);chevron.lineTo(.06,-.28);chevron.lineTo(-.24,-.28);chevron.lineTo(.04,0);chevron.closePath();
const chevronGeometry=new THREE.ShapeGeometry(chevron);chevronGeometry.rotateX(-Math.PI/2);
const arrowMat=new THREE.MeshBasicMaterial({color:0xf47525,toneMapped:false});
const markers=Array.from({length:110},()=>{
  const m=new THREE.Mesh(chevronGeometry,arrowMat);m.visible=false;scene.add(m);return m;
});
const beacon=new THREE.Mesh(new THREE.RingGeometry(.42,.56,32),new THREE.MeshBasicMaterial({color:0xff852f,side:THREE.DoubleSide,toneMapped:false}));
beacon.rotation.x=-Math.PI/2;beacon.visible=false;scene.add(beacon);
const autoWalkButton=$('auto-walk');
let walkWaypoints=[];
function setAutoWalk(enabled){
  if(nav.autoWalking===enabled)return;
  nav.autoWalking=enabled;
  autoWalkButton.textContent=enabled?'Stop walking':'Auto-walk';
}
function toggleAutoWalk(){
  if(!nav.room||nav.arrived)return;
  setAutoWalk(!nav.autoWalking);
  if(nav.autoWalking)planNavigation();
  canvas.focus();
}
autoWalkButton.addEventListener('click',toggleAutoWalk);
function navigate(room){
  setAutoWalk(false);
  nav.room=room;nav.arrived=false;
  $('rdest').textContent=room.name;
  $('rsub').textContent=room.full||'Level '+room.level;
  $('route').hidden=false;
  showMessage('');input.blur();canvas.focus();planNavigation();
}
function planNavigation(){
  guide.reset();nav.path=[];nav.portal=null;nav.goal=null;nav.arrived=false;nav.heading=null;nav.angle=0;
  walkWaypoints=[];
  autoWalkButton.hidden=false;$('rcancel').textContent='End directions';
  $('rpath').setAttribute('d',arrowPath);$('rarrow').style.transform='none';
  if(player.ride)return;
  const path=pathBetween(player.level,[player.x,player.z],nav.room.level,nav.room.dest);
  const step=path.findIndex(n=>n.level!==player.level);
  if(step>0){
    nav.portal=path[step-1];
    nav.goal=nav.portal.p;
  }else if(player.level===nav.room.level)nav.goal=nav.room.dest;
  if(nav.autoWalking)walkWaypoints=(step>0?path.slice(1,step):path.slice(1)).map(node=>node.p);
}
$('rcancel').addEventListener('click',()=>{
  setAutoWalk(false);
  nav.room=null;nav.path=[];$('route').hidden=true;beacon.visible=false;canvas.focus();
});
let lastRouteRetry=0;
function setCue(text,dist){
  if($('rstep').textContent!==text)$('rstep').textContent=text;
  if($('rdist').textContent!==dist)$('rdist').textContent=dist;
}
function routeUnavailable(){
  setAutoWalk(false);
  beacon.visible=false;
  setCue('Move into the hallway to find a route','—');
}
function drawGuide(time){
  markers.forEach(m=>{m.visible=false;});
  if(!nav.room)return;
  if(player.ride){
    const {to,flight}=player.ride;
    nav.path=[];beacon.visible=false;
    setCue(`${flight.name} escalator to Level ${to.level}`,'');
    return;
  }
  if(nav.arrived)return;
  if(!nav.goal){
    if(time-lastRouteRetry>1){lastRouteRetry=time;planNavigation();}
    if(!nav.goal){routeUnavailable();return;}
  }
  const f=levels.get(player.level),p=[player.x,player.z],range=meters(p,nav.goal);
  if(!nav.portal&&range<1.15&&f.los(p,nav.goal,.24)){
    nav.arrived=true;nav.path=[];
    setAutoWalk(false);autoWalkButton.hidden=true;
    $('rpath').setAttribute('d',checkPath);$('rarrow').style.transform='none';$('rcancel').textContent='Done';
    setCue(`You’ve arrived at ${nav.room.name}.`,'Here');return;
  }
  const next=guide.update(p,nav.goal,time);
  nav.path=next?.path||[];
  if(!next){routeUnavailable();return;}
  const target=nav.portal?nav.goal:nav.room.beacon;
  beacon.position.set(target[0],f.y+.023,target[1]);beacon.visible=true;
  for(const [i,marker] of next.markers.slice(0,markers.length).entries()){
    const m=markers[i];m.visible=true;m.position.set(marker.point[0],f.y+.028,marker.point[1]);m.rotation.y=marker.angle;
  }
  const aim=nav.portal&&range<1.35?[nav.portal.end.x,nav.portal.flight.z]:next.aim;
  const dx=aim[0]-p[0],dz=aim[1]-p[1];
  const bearing=Math.atan2(dx*Math.cos(yaw)-dz*Math.sin(yaw),-dx*Math.sin(yaw)-dz*Math.cos(yaw));
  const heading=routeHeading(bearing,nav.heading);
  if(heading!==nav.heading){nav.heading=heading;nav.angle=angleLerp(nav.angle,heading*Math.PI/2,1);$('rarrow').style.transform=`rotate(${nav.angle*180/Math.PI}deg)`;}
  const general=heading===2?'Turn around':heading===0?'Continue straight':heading<0?'Head left':'Head right';
  const text=nav.portal&&range<1.9?`Take the ${nav.portal.flight.name} escalator to Level ${nav.portal.partner.level}`:general;
  setCue(text,`${Math.max(1,Math.round(next.distance))} m`);
}

const jumpMenu=$('entrance'),destinations=new Map();
for(const f of levels.values()){
  const outdoorEntrances=f.entrances.filter(spot=>spot.outdoor);
  if(!outdoorEntrances.length)continue;
  const group=document.createElement('optgroup');group.label='Level '+f.level;
  for(const spot of outdoorEntrances){
    const option=document.createElement('option');option.value=`${f.level}-${spot.id}`;option.textContent=spot.name;
    destinations.set(option.value,{...spot,level:f.level});group.append(option);
  }
  jumpMenu.append(group);
}
jumpMenu.value=`${initial.level}-${initial.id}`;
function place(spot){
  setAutoWalk(false);
  changeLevel(spot.level);
  player.x=spot.pos[0];player.z=spot.pos[1];player.y=elevation(spot.level);player.ride=null;player.jump=player.vy=0;
  yaw=Math.atan2(spot.pos[0]-spot.look[0],spot.pos[1]-spot.look[1]);
  player.face=yaw+Math.PI;pitch=spot.pitch??.27;camDist=distance;camY=player.y+orbitHeight;
  if(nav.room)planNavigation();
}
$('spawn').addEventListener('submit',e=>{
  e.preventDefault();
  const spot=destinations.get(jumpMenu.value);
  if(spot)place(spot);
  canvas.focus();
});

// Each bank serves its own registered landings and supported floors.
const elevatorPanel=$('elevator'),elevatorMenu=$('elevator-floor');
const elevatorBanks=[
  {id:'gsb',landings:new Map(Array.from(levels.values()).filter(f=>f.level>=2&&f.level<=5).map(f=>{
    const pos=f.rooms.get(f.level===2?'gsb-elevators':'elevator').dest;
    return [f.level,{level:f.level,pos,look:[pos[0],pos[1]+1]}];
  }))},
  {id:'cba',landings:new Map(Array.from(levels.values()).map(f=>{
    const set=f.root.getObjectByName('CBA recessed elevator');
    const normal=[Math.sin(set.rotation.y),Math.cos(set.rotation.y)];
    const look=[set.position.x,set.position.z];
    const pos=[look[0]+normal[0]*.95,look[1]+normal[1]*.95];
    return [f.level,{level:f.level,pos,look}];
  }))},
];
let activeElevatorBank=null;
function nearbyElevatorBank(){
  if(player.ride)return null;
  const position=[player.x,player.z],floor=levels.get(player.level);
  return elevatorBanks.find(bank=>{
    const landing=bank.landings.get(player.level);
    return landing && meters(position,landing.pos)<=2.8 && floor.los(position,landing.pos);
  })||null;
}
function updateElevatorPanel(){
  const bank=nearbyElevatorBank();
  elevatorPanel.hidden=!bank;
  if(bank!==activeElevatorBank){
    activeElevatorBank=bank;
    elevatorMenu.value='';
    for(const option of elevatorMenu.options){
      if(!option.value)continue;
      option.hidden=option.disabled=!bank?.landings.has(Number(option.value));
    }
  }
}
elevatorPanel.addEventListener('submit',e=>{
  e.preventDefault();
  const bank=nearbyElevatorBank();
  const landing=bank?.landings.get(Number(elevatorMenu.value));
  if(landing && bank===activeElevatorBank)place(landing);
  elevatorMenu.value='';
  updateElevatorPanel();
  canvas.focus();
});

const directoryLoads=[];
for(const f of levels.values()){
  f.mapPlan=campusMap(f,middle);
  directoryLoads.push(loadDirectoryMap(f,middle).then(atlas=>{f.directoryMap=atlas;}));
  if(f.directoryPanel){
    const inset=document.createElement('canvas');
    inset.width=650;inset.height=520;
    const scale=6.5;
    paintPlan(inset.getContext('2d'),f.mapPlan,{width:650,height:520,scale,x:475,z:175});
    const texture=new THREE.CanvasTexture(inset);texture.encoding=THREE.sRGBEncoding;
    f.directoryPanel.material=new THREE.MeshBasicMaterial({map:texture});
  }
}
await Promise.all(directoryLoads);
paintHonorsDirectory(second.honorsDirectory,levels);
optimizeCampusTextures(scene);

const mini=$('mini'),ctx=mini.getContext('2d'),MW=440,MH=310;
mini.width=MW;mini.height=MH;
const mapScale=15;
function drawMap(){
  const f=levels.get(player.level),position=[player.x,player.z];
  let project;
  if(f.directoryMap){
    project=paintDirectoryMap(ctx,f.directoryMap,position,MW,MH,mapScale);
  }else{
    const x=MW/2-player.x*mapScale,z=MH/2-player.z*mapScale;
    paintPlan(ctx,f.mapPlan,{width:MW,height:MH,scale:mapScale,x,z});
    project=([a,b])=>[x+a*mapScale,z+b*mapScale];
  }
  if(nav.path.length>1&&!player.ride){
    ctx.strokeStyle='#d76527';ctx.lineWidth=3.2;ctx.lineJoin='round';ctx.beginPath();
    ctx.moveTo(...project(nav.path[0]));
    for(let i=1;i<nav.path.length;i++){
      const a=nav.path[i-1],b=nav.path[i];
      const count=f.directoryMap?Math.max(1,Math.ceil(meters(a,b)/.8)):1;
      for(let j=1;j<=count;j++)ctx.lineTo(...project(a.map((value,k)=>value+(b[k]-value)*j/count)));
    }
    ctx.stroke();
  }
  const [aheadX,aheadY]=project([player.x-Math.sin(yaw),player.z-Math.cos(yaw)]);
  const angle=Math.atan2(aheadY-MH/2,aheadX-MW/2);
  ctx.fillStyle='rgba(232,76,60,.35)';ctx.beginPath();ctx.moveTo(MW/2,MH/2);ctx.arc(MW/2,MH/2,38,angle-.6,angle+.6);ctx.fill();
  ctx.beginPath();ctx.arc(MW/2,MH/2,7,0,2*Math.PI);ctx.fillStyle='#d5483a';ctx.fill();ctx.strokeStyle='#fff4df';ctx.lineWidth=2.6;ctx.stroke();
}

const ray=new THREE.Raycaster(),target=new THREE.Vector3(),direction=new THREE.Vector3(),clock=new THREE.Clock();
let camY=player.y+orbitHeight,lastZone='',lastMini=0;
const walkSpeed=4.2;
function autoWalkVelocity(dt){
  if(player.ride)return [player.ride.to.side*walkSpeed,0];
  const position=[player.x,player.z];
  while(walkWaypoints.length&&meters(position,walkWaypoints[0])<.012)walkWaypoints.shift();
  // Follow exact turns, then cross the boarding trigger from the landing.
  const portal=nav.portal;
  const waypoint=walkWaypoints[0]||(portal&&[portal.end.x,portal.flight.z]);
  if(!waypoint)return [0,0];
  const dx=waypoint[0]-player.x,dz=waypoint[1]-player.z;
  const gain=Math.min(walkSpeed/Math.max(Math.hypot(dx,dz),.001),1/dt);
  return [dx*gain,dz*gain];
}
function step(dt){
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
  const strafe=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
  const length=Math.hypot(forward,strafe);
  if(nav.autoWalking&&(length>.05||keys.Space||jumpQueued))setAutoWalk(false);
  const run=keys.ShiftLeft||keys.ShiftRight||Math.hypot(joy.x,joy.y)>.96;
  const gain=(run?7.2:walkSpeed)/Math.max(1,length);
  const [vx,vz]=nav.autoWalking?autoWalkVelocity(dt):[
    (-Math.sin(yaw)*forward+Math.cos(yaw)*strafe)*gain,
    (-Math.cos(yaw)*forward-Math.sin(yaw)*strafe)*gain,
  ];
  const speed=Math.hypot(vx,vz);
  const parts=Math.max(1,Math.ceil(speed*dt/.13));
  for(let i=0;i<parts;i++)move(vx,vz,dt/parts);
  if(speed>.2){
    player.face=angleLerp(player.face,Math.atan2(vx,vz),Math.min(1,dt*12));
    if(nav.autoWalking&&!drag)yaw=angleLerp(yaw,Math.atan2(-vx,-vz),Math.min(1,dt*3));
  }
  if((keys.Space||jumpQueued)&&!player.ride&&player.jump===0){player.vy=6.6;player.jump=.001;}
  jumpQueued=false;
  if(player.jump>0){player.vy-=20*dt;player.jump=Math.max(0,player.jump+player.vy*dt);}
  player.amp=THREE.MathUtils.lerp(player.amp,speed>.2?1:0,Math.min(1,dt*9));
  player.phase+=dt*(run&&!nav.autoWalking?13:9)*Math.min(speed/walkSpeed,1);
  avatar.g.position.set(player.x,player.y+player.jump,player.z);avatar.g.rotation.y=player.face;
  avatar.sh.position.set(player.x,player.y+.023,player.z);avatar.sh.visible=!player.ride;
  animateBody(avatar,player.phase,player.amp,player.jump>.07);
  moveWalkers(dt);
}
let lastMobileFrame=-Infinity;
function tick(now=0){
  requestAnimationFrame(tick);
  if(document.hidden){clock.getDelta();return;}
  if(CAMPUS_MOBILE&&now-lastMobileFrame<1000/30-.5)return;
  lastMobileFrame=now;
  const dt=Math.min(clock.getDelta(),.043),time=clock.elapsedTime;
  step(dt);updateLights(time);updateElevatorPanel();
  for(const flight of flights)flight.animate(time);
  for(const animate of mainElevators)animate(time);
  const f=levels.get(player.level),p=[player.x,player.z];
  const byAtrium=f.level>=3&&insideRect(p,middle.atrium,3.8);
  const byPlaza=f.level<=3&&insideRect(p,plazaVoid,5);
  const byHonors=(f.level===2&&insideRect(p,honorsHall,1))||(f.level===3&&insideRect(p,honorsUpper,2));
  const byShaft=insideRect(p,middle.gsb,2.8)||insideRect(p,middle.cba,2.8);
  for(const level of levels.values()){
    level.root.visible=level===f || ((byPlaza||byHonors)&&level.level<=3) || (byAtrium&&level.level>=3) ||
      (byShaft&&Math.abs(level.level-f.level)===1);
  }
  f.model?.animate?.(dt,time,f.toLocal(p));
  camY=THREE.MathUtils.lerp(camY,player.y+player.jump+orbitHeight,Math.min(1,dt*11));
  target.set(player.x,camY,player.z);
  direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  if(firstPerson){
    camera.position.set(player.x,player.y+player.jump+eyeHeight,player.z);
  }else{
    // Move closer while looking up near the floor to retain the viewing angle.
    const orbit=pitch<0&&!player.ride?Math.max(.45,Math.min(distance,(camY-f.y-.25)/-direction.y)):distance;
    ray.set(target,direction);ray.far=orbit+.32;
    const hits=ray.intersectObjects(f.cam,false);
    // Allow a close camera near walls; a forced 45 cm orbit can push it through the facade.
    const want=hits.length?Math.max(.05,Math.min(orbit,hits[0].distance-.12)):orbit;
    camDist=want<camDist?want:THREE.MathUtils.lerp(camDist,want,Math.min(1,dt*5));
    camera.position.copy(target).addScaledVector(direction,camDist);
  }
  if(!player.ride)camera.position.y=THREE.MathUtils.clamp(camera.position.y,f.y+.25,f.y+(f.model?.H||2.9)-.10);
  if(firstPerson)target.copy(camera.position).sub(direction);
  camera.lookAt(target);
  avatar.g.visible=!firstPerson&&camDist>.75;
  const zone=player.ride?player.ride.flight.name+' escalator · toward Level '+player.ride.to.level:f.zoneAt(p);
  if(zone!==lastZone){$('zone').textContent=zone;lastZone=zone;}
  drawGuide(time);
  if(time-lastMini>.040){drawMap();lastMini=time;}
  renderer.render(scene,camera);
}
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
window.mccombs={player,levels,flights,pathBetween,place,move,scene,camera,renderer,navigate,nav,walkers,avatar,drawMap};
place(initial);
drawMap();canvas.focus();tick();
})().catch(error=>{
  document.getElementById('zone').textContent='The campus map could not load. Reload to try again.';
  console.error(error);
});
