// Level 5 architecture and room directory. The campus runtime owns input and rendering.
async function buildLevel5(ANISO,restroomDesign) {
const scene=new THREE.Group();
// Campus alignment moves door centers with the plan, but door assemblies keep
// their measured dimensions. Only this floor opts into the alignment hook.
const doorAssemblies=[],paintedFaces=[];
let activePaint=null,paintScale=1;
function doorLeft(u,center,width=.95){
 if(activePaint)activePaint.hasDoor=true;
 return u(center)-width*50/paintScale;
}
function doorRight(u,center){return u(center)+.95*50/paintScale;}
function preserveDoorParts(firstMesh,center,tangent,lastMesh=scene.children.length){
 const meshes=[];
 for(const child of scene.children.slice(firstMesh,lastMesh))child.traverse(o=>{if(o.isMesh)meshes.push(o);});
 doorAssemblies.push({meshes,center,tangent});
}
const S=0.07, H=2.9, K=S*100;                // meters per plan pixel (0.055 and 0.045 were both too small; calibrated from the elevator/stair plan crop); K = canvas px per plan px
const X=m=>(m-1000)*S; let Z=m=>(m-800)*S;
// The front door lines up with the west escalator approach on the printed plan.
 const C142={west:865,east:1127,roomEast:1027,front:700,door:964,jamb:8,partition:654,insideWidth:30};
 const SEATING_PRINTER={desk:[1284.5,628.25],approach:[1284.5,645]};
 const PHD_LOUNGE={front:1117,back:1242,start:1045,end:1172,door:1091,halfDoor:8};
 const SOUTH_LANDING={glass:1000,turn:1063,office:1117,north:1428,south:1478,stairDoor:1090,suiteDoor:1443};
 const CBA_CLASSROOM_BAYS=[
  {wall:310,y:1100,label:'5.322'},{wall:310,y:1270,label:'5.328'},
  {wall:354,y:1320,label:'5.330'},{wall:354,y:1408,label:'5.338'},
  {wall:310,y:1408,label:'Testing Center'}
 ];
 const CLASSROOM_BAY_HALF=12;
 // The 5.102–5.112 frontage aligns with 5.175C and projects past the CBA connector's west wall.
 const WEST_CORRIDOR_WALL=710;
 const WEST_CONNECTOR={west:700,east:752,start:945,end:994};
 const ELEVATOR_BANK_START=822;
 const WEST_CORRIDOR_CENTER=(WEST_CORRIDOR_WALL+WEST_CONNECTOR.east)/2;
 const WEST_CONNECTOR_CENTER=(WEST_CONNECTOR.west+WEST_CONNECTOR.east)/2;
 const FINANCE_HALL={
  west:WEST_CORRIDOR_WALL,
  east:757,
  center:(WEST_CORRIDOR_WALL+757)/2,
  alcoveBack:789
 };
 // Model coordinates for the west leg and the 5.176K/J passage shown on the floor plan.
 const FINANCE_WEST={
  upper:273,lower:302,bend:652,mural:700,landing:306,threshold:600,
  branchLeft:542,branchRight:571,branchTop:182,returnBottom:209,
  officeA:252,loopWest:267,loopEast:309,stairsWest:224,stairsNorth:252,
  returnRecessLeft:322,returnRecessRight:342,returnRecessBack:310
 };
 const FINANCE_WEST_NODES=[
  [724,331],[710,331],[677,307],[646,287.5],[609,287.5],[556.5,287.5],[525,287.5],[292,287.5],
  [556.5,260],[556.5,229],[556.5,195.5],[470,195.5],
  [371,195.5],[339,203],[274,204],[325,230],[306,251],[289,272],[249,287.5],[245,266]
 ];
 const office176Halls=[];
 // Door centers and hinge ends traced from the plan, in corridor-facing order.
 // The plan has a second entrance to G and a separate storage door at the end of the alcove.
 const OFFICE_176_DOORS=[
  {room:'AA',center:[252,204],map:[236.5,85],face:'e',hinge:-1},
  {room:'A',center:[274,218],map:[247,96],face:'n',hinge:1,lite:true},
  {room:'B',center:[274,190],map:[252,79],face:'s',hinge:1},
  {room:'C',center:[293,190],map:[267,79],face:'s',hinge:-1,lite:true},
  {room:'D',center:[383,182],map:[333.5,74],face:'s',hinge:1,lite:true},
  {room:'E',center:[401,182],map:[347,74],face:'s',hinge:-1},
  {room:'F',center:[504,182],map:[419.5,74],face:'s',hinge:1},
  {room:'G',center:[521,182],map:[432,74],face:'s',hinge:-1,lite:true},
  {room:'G',center:[559,182],map:[460,74],face:'s',hinge:1,lite:true,secondary:true},
  {room:'H',center:[571,190.4],map:[468.5,79.5],face:'w',hinge:1},
  {room:'J',center:[571,206.7],map:[468.5,90.5],face:'w',hinge:-1,lite:true},
  {room:'K',center:[513,209],map:[421,90],face:'n',hinge:1},
  {room:'L',center:[494,209],map:[409,90],face:'n',hinge:-1,lite:true},
  {room:'M',center:[401,209],map:[344,90],face:'n',hinge:1},
  {room:'N',center:[355.2,214.08],map:[320,93],face:'nw',hinge:-1,lite:true}
 ];
 const OFFICE_176_NORMAL={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0],nw:[-54/Math.hypot(54,51),-51/Math.hypot(54,51)]};
 function office176Point(door,distance){
  const [nx,nz]=OFFICE_176_NORMAL[door.face], [x,z]=door.center;
  return [x+nx*distance,z+nz*distance];
 }
 const CLASSROOM_BEND={
  officeEnd:979,southCorner:1056,office136Start:397,carpetEdge:[[1085,373],[1134,348.625]],
  northTurn:[1011,241],southHall:[1161,454],room153:[1001,250.3]
 };
 // Coordinates relative to the end of the 5.154 frontage. Positive depth runs
 // into the alcove, perpendicular to the diagonal corridor.
 const CLASSROOM_ALCOVE_ORIGIN=[1138,352.125],ALCOVE_UNIT=Math.hypot(8,7);
 function classroomAlcovePoint(run,depth){
  return [CLASSROOM_ALCOVE_ORIGIN[0]+(8*run+7*depth)/ALCOVE_UNIT,
          CLASSROOM_ALCOVE_ORIGIN[1]+(7*run-8*depth)/ALCOVE_UNIT];
 }
 const alcoveP=classroomAlcovePoint;
 const PEGGY_NORTH=622;
 const EAST_GALLERY={north:-5,south:-35,center:-20,outer:70,start:111,endDoor:368};
 function galleryEndRun(depth){
  return ((PEGGY_NORTH-CLASSROOM_ALCOVE_ORIGIN[1])*ALCOVE_UNIT+8*depth)/7;
 }
 const galleryEnd=depth=>alcoveP(galleryEndRun(depth),depth);
 const galleryLoungeEntry=galleryEnd(EAST_GALLERY.center);
 const CLASSROOM_ALCOVE_EDGE=[
  ...[[0,0],[0,22],[47,22],[47,57],[68,57],[68,0],[107,0],
      [EAST_GALLERY.start,EAST_GALLERY.north]].map(([u,v])=>alcoveP(u,v)),
  ...[EAST_GALLERY.north,EAST_GALLERY.south].map(depth=>[galleryEnd(depth)[0],PEGGY_NORTH+.35]),
  alcoveP(108,EAST_GALLERY.south)
 ];
 const CLASSROOM_ALCOVE_DOORS=[
  {number:'5.154',tag:'Seminar Room',door:[0,10.5],approach:[11,8]},
  {number:'5.155',tag:'Office',door:[47,39],approach:[57,39]},
  {number:'5.156',tag:'Office',door:[57.5,57],approach:[57.5,45]},
  {number:'5.157',tag:'Office',door:[68,10.5],approach:[56,10.5]}
 ];
 function classroomAlcoveMap(u,v){return [824.5+.63*(u+v),191.5+.63*(u-v)];}
 // Each row lists the partition and the door center, ordered toward Peggy.
 const GALLERY_OFFICES=[
  {depth:EAST_GALLERY.north,rooms:[
   ['5.158',EAST_GALLERY.start,152],['5.159',161,172],['5.162',209,245],
   ['5.163',254,265],['5.165',302,312],['5.167',349,358]
  ]},
  {depth:EAST_GALLERY.south,rooms:[
   ['5.160',108,194],['5.161',203,214],['5.164',254,275],['5.166',316,334]
  ]}
 ];
 const galleryApproach=(u,v)=>alcoveP(u,THREE.MathUtils.lerp(v,EAST_GALLERY.center,.73));
 function galleryMap(u,v){return [880.2+.515*(u-111)+.455*(v+5),270.8+.515*(u-111)-.475*(v+5)];}
 const BOUNDS={x1:145,y1:250,x2:1560,y2:1545};
const PIT=[971,784,1187,822];                 // escalator opening (opposing upper landings); hugs the men's-restroom wood wall

// ---------- helpers ----------
let seed=11;
const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function cvs(w,h){const c=document.createElement('canvas');c.width=Math.max(2,Math.round(w));c.height=Math.max(2,Math.round(h));return [c,c.getContext('2d')]}
function tex(c,rep){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANISO;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
const std=o=>new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
const colliders=[],camBlockers=[],segs=[];
function addCollider(x1,z1,x2,z2){colliders.push({minX:Math.min(x1,x2),maxX:Math.max(x1,x2),minZ:Math.min(z1,z2),maxZ:Math.max(z1,z2)})}
function box(mx1,my1,mx2,my2,y0,y1,mat,o={}){
  const x1=X(mx1),x2=X(mx2),z1=Z(my1),z2=Z(my2);
  const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2-x1),y1-y0,Math.abs(z2-z1)),mat);
  m.position.set((x1+x2)/2,(y0+y1)/2,(z1+z2)/2);scene.add(m);
  if(o.collide!==false)addCollider(x1,z1,x2,z2);
  if(o.cam!==false)camBlockers.push(m);
  return m;
}
const DIR={s:{r:0,n:[0,1]},n:{r:Math.PI,n:[0,-1]},e:{r:Math.PI/2,n:[1,0]},w:{r:-Math.PI/2,n:[-1,0]}};
function decal(mx,my,dir,w,h,yc,mat,off=0.012){
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  const d=DIR[dir];p.position.set(X(mx)+d.n[0]*off,yc,Z(my)+d.n[1]*off);p.rotation.y=d.r;scene.add(p);return p;
}
// a canvas laid over a wall face; u(m) converts a plan coordinate along the wall to canvas x
function wallCanvas(dir,a,b,h=H){
  const [c,x]=cvs((b-a)*K,h*100);
  const u=(dir==='n'||dir==='e')?m=>(b-m)*K:m=>(m-a)*K;
  return {c,x,u,w:(b-a)*S,h};
}
function fitText(ctx,txt,max,size,weight,family){let s=size;do{ctx.font=`${weight} ${s}px ${family}`;s-=2}while(ctx.measureText(txt).width>max&&s>10)}
const SIGNF='"Barlow Condensed",sans-serif';
const basic=t=>new THREE.MeshBasicMaterial({map:tex(t),transparent:true});

// ---------- textures ----------
const [tc,tx]=cvs(1024,1024);
tx.fillStyle='#6a4545';tx.fillRect(0,0,1024,1024);
for(let i=0;i<2600;i++){tx.fillStyle=`rgba(${105+rnd()*50|0},${62+rnd()*34|0},${60+rnd()*30|0},.22)`;tx.beginPath();tx.arc(rnd()*1024,rnd()*1024,4+rnd()*14,0,7);tx.fill()}
const chips=['#efe4d2','#d8c2a6','#2a1b16','#a7624c','#5a3227','#c99b7f','#f6efe3','#8c8a84','#b3876a'];
for(let i=0;i<42000;i++){tx.fillStyle=chips[rnd()*chips.length|0];const s=.7+rnd()*2.4;tx.fillRect(rnd()*1024,rnd()*1024,s,s*(.6+rnd()*.8))}
const floorTex=tex(tc,true);floorTex.repeat.set(1/3.2,1/3.2);

const [cc,cx]=cvs(256,256);
cx.fillStyle='#ece9e2';cx.fillRect(0,0,256,256);
for(let i=0;i<2600;i++){cx.fillStyle=`rgba(120,112,100,${.08+rnd()*.18})`;cx.fillRect(rnd()*256,rnd()*256,1+rnd()*1.5,1+rnd()*1.5)}
cx.fillStyle='#c9c3b7';for(const p of [0,128]){cx.fillRect(p,0,3,256);cx.fillRect(0,p,256,3)}
const ceilTex=tex(cc,true);

const [wc,wx]=cvs(512,512);
wx.fillStyle='#c27f37';wx.fillRect(0,0,512,512);
wx.save();wx.translate(256,256);wx.rotate(-0.5);
for(let y=-520;y<520;){const h=14+rnd()*16;wx.fillStyle=['#c98a40','#b8732e','#d39448','#bd7b35','#c48237'][rnd()*5|0];wx.fillRect(-520,y,1040,h);wx.fillStyle='rgba(80,40,10,.35)';wx.fillRect(-520,y,1040,1.2);y+=h}
wx.restore();
const woodTex=tex(wc,true);

const [kc,kx]=cvs(256,256);
kx.fillStyle='#8b8a83';kx.fillRect(0,0,256,256);
for(let i=0;i<9000;i++){kx.fillStyle=`rgba(${rnd()<.5?'60,60,58':'175,174,166'},${.1+rnd()*.25})`;kx.fillRect(rnd()*256,rnd()*256,2+rnd()*6,1)}
const carpetTex=tex(kc,true);

const M={
  wall:std({color:0xeeead9,roughness:.92}),
  floor:std({map:floorTex,roughness:.24}),
  steel:std({color:0xb7babd,roughness:.35,metalness:.7}),
  dark:std({color:0x2a2d30,roughness:.6}),
  black:std({color:0x141414,roughness:.4}),
  glass:new THREE.MeshStandardMaterial({color:0xcfe6ec,transparent:true,opacity:.22,roughness:.05,metalness:.2,side:THREE.DoubleSide,depthWrite:false}),
  light:new THREE.MeshBasicMaterial({color:0xfffdf3}),
  pit:std({color:0x6e5d53,roughness:.9}),
  bronze:std({color:0x4b4636,roughness:.55,metalness:.2}),
  bench:std({color:0xb5783e,roughness:.55}),
  blue:std({color:0x1f3f6b,roughness:.8}),
  tabletop:std({color:0xe6e1d6,roughness:.5}),
};

// ---------- floor (escalator opening cut out), carpet, ceiling ----------
function rectPath(p,a,b,c,d){p.moveTo(X(a),-Z(b));p.lineTo(X(c),-Z(b));p.lineTo(X(c),-Z(d));p.lineTo(X(a),-Z(d));p.lineTo(X(a),-Z(b))}
function levelShell(holes){
 const shape=new THREE.Shape();rectPath(shape,BOUNDS.x1,BOUNDS.y1,BOUNDS.x2,BOUNDS.y2);
 for(const bounds of holes){const path=new THREE.Path();rectPath(path,...bounds);shape.holes.push(path)}
 return shape;
}
const atriumOpening=[546,1045,893,1428];
const shape=levelShell([PIT,atriumOpening]);
const ceilingShape=levelShell([atriumOpening]);
let ceiling;
const fg=new THREE.ShapeGeometry(shape);fg.rotateX(-Math.PI/2);
const floor=new THREE.Mesh(fg,M.floor);scene.add(floor);
addCollider(X(PIT[0]),Z(PIT[1]),X(PIT[2]),Z(PIT[3]));
{const W=(BOUNDS.x2-BOUNDS.x1)*S,D=(BOUNDS.y2-BOUNDS.y1)*S,cxm=(X(BOUNDS.x1)+X(BOUNDS.x2))/2,czm=(Z(BOUNDS.y1)+Z(BOUNDS.y2))/2;
 const lt=floorTex.clone();lt.needsUpdate=true;lt.repeat.set(W/3.2,D/3.2);
 const ct=ceilTex.clone();ct.needsUpdate=true;ct.repeat.set(W/1.2,D/1.2);
 ceiling=new THREE.Mesh(new THREE.ShapeGeometry(ceilingShape),std({map:ct,roughness:1,side:THREE.BackSide}));
 ceiling.geometry.rotateX(-Math.PI/2);ceiling.position.y=H;scene.add(ceiling);}
// carpeted seating area east of the escalators
// The carpet is attached to the east wall of 5.133-5.142 (x=1127), runs north along that wall, is bounded on the north-east by the diagonal wall
// of the 5.160 offices, and ends at the line of the 5.142 front wall (the terrazzo hall is south of it).
const CARPET_PTS=[...CLASSROOM_BEND.carpetEdge,...CLASSROOM_ALCOVE_EDGE,CLASSROOM_BEND.southHall,[1161,513],
 [1268,622],[1229,700],[1127,700],[1127,CLASSROOM_BEND.office136Start]];
{const sh=new THREE.Shape();CARPET_PTS.forEach(([a,b],i)=>i?sh.lineTo(X(a),-Z(b)):sh.moveTo(X(a),-Z(b)));
 const g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);const t=carpetTex.clone();t.needsUpdate=true;t.repeat.set(1/1.5,1/1.5);
 const m=new THREE.Mesh(g,std({map:t,roughness:1}));m.position.y=.005;scene.add(m);
 box(1127,699,1229,701.2,0,.007,std({color:0x1c1c1c}),{collide:false,cam:false})}

// ---------- solid blocks (plan pixels) ----------
// 5.142 block and everything north-west (front wall pushed north: the walkway beside the escalators is much wider in real life).
// The block is now hollow where the classrooms are: 5.142A (x 780-1027, y 520-648) is a walkable room behind 5.142 (x 765-1127, y 654-700), a lobby
// behind a glass front. 5.133/5.134 (x 1027-1127) stay solid; a small alcove (x 1110-1127, y 598-640) is cut into their east wall (doors 5.133 south, 5.134 back, 5.135 north).
box(1027,520,1127,566,0,H,M.wall);box(1027,566,1100,596,0,H,M.wall);box(1027,596,1127,654,0,H,M.wall);   // recess deep enough for full-width side doors after campus alignment
box(C142.west+C142.insideWidth,648,C142.roomEast,C142.partition,0,H,M.wall);   // the wall between 5.142 and 5.142A (gap = double doors) and 5.142's west end
// The 5.160 office block borders the carpeted hallway south of the classroom bend.
box(1161,CLASSROOM_BEND.southHall[1],1163,513,0,H,M.wall);
// East of the GSB east corridor: the faculty-office wings. Two blue-carpeted corridors (5.126 at y 831-859, 5.124 at y 925-953) run east from glass doors; the rest is solid for now.
// (the 5.124 corridor sits at y 1005-1033, level with the CBA corridor, as on the plan; its glass door is at the east end of that corridor)
box(1330,736.1,1560,831,0,H,M.wall);box(1542,620,1560,736.1,0,H,M.wall);box(1330,859,1560,1005,0,H,M.wall);box(1330,1033,1560,1045,0,H,M.wall);
box(1540,831,1560,859,0,H,M.wall);box(1540,1005,1560,1033,0,H,M.wall);
box(640,C142.front,WEST_CORRIDOR_WALL,WEST_CONNECTOR.start,0,H,M.wall).name='west-corridor-offices'; // rooms 5.102–5.112
// ---- the GSB west corridor now continues south through a connector into the CBA corridor ----
// (CBA sheet is rotated 180 degrees against the GSB sheet and drawn at ~0.045 m per CBA px; positions below are converted into this model's plan px)
box(640,WEST_CONNECTOR.start,WEST_CONNECTOR.west,WEST_CONNECTOR.end,0,H,M.wall).name='west-connector-wall';
// Open connection to the atrium-overlook/classroom corridor.       // CBA corridor, east end
box(WEST_CONNECTOR.east,WEST_CONNECTOR.start,820,WEST_CONNECTOR.end,0,H,M.wall); // 5.310 and 5.312
box(820,944,864,946,0,H,M.wall);        // back wall of the vending room (narrower: the machines are close together)
box(864,945,935,994,0,H,M.wall);        // room 5.306
box(935,945,975,973,0,H,M.wall);        // behind the CBA elevator recess
box(975,945,1262,994,0,H,M.wall);       // rooms and the stair block along the south side of the corridor
box(893.75,1045,SOUTH_LANDING.glass,SOUTH_LANDING.north,0,H,M.wall);
box(893,SOUTH_LANDING.south,SOUTH_LANDING.glass,1540,0,H,M.wall);
box(SOUTH_LANDING.glass,1045,SOUTH_LANDING.turn,SOUTH_LANDING.north,0,H,M.wall); // Mod Labs beside the Ph.D. hallway
// The stair doors and the south gallery share one back wall across the turn.
box(SOUTH_LANDING.glass,SOUTH_LANDING.south,SOUTH_LANDING.office,1540,0,H,M.wall).name='south-landing-back-wall';
// T junction at the west end: the corridor we walk keeps going straight (west, capped for now), and the north hallway (x 1063-1117) branches off.
box(PHD_LOUNGE.front,PHD_LOUNGE.end,PHD_LOUNGE.back,1540,0,H,M.wall);
box(PHD_LOUNGE.front,PHD_LOUNGE.start,PHD_LOUNGE.back,PHD_LOUNGE.start+2,0,H,M.wall);
// the straight corridor continues to x 1262-1330, turns north there and becomes the GSB east corridor (the second CBA arrow on the GSB sheet)
box(WEST_CONNECTOR.east,842,875,WEST_CONNECTOR.start,0,H,M.bronze);
box(WEST_CONNECTOR.east,ELEVATOR_BANK_START,WEST_CONNECTOR.east+1,842,0,H,M.bronze);
box(874,ELEVATOR_BANK_START,875,842,0,H,M.bronze); // elevator bank and stairwell
// Restroom and service block rebuilt with its angled corner below.       // MEN'S RESTROOM block (wood wall on its north and west faces); entrance not modeled
// the narrow blue "empty space" east of the elevators (x 875-975, y 822-846), and below its west part the recess ("a cube that gets deeper into the wall") with Stair 1's white double door
box(920,846,975,945,0,H,M.wall);box(875,875,920,945,0,H,M.wall);
// single-layer wood panel covering the east part of that open space from the hall side
box(908,821,971,823.2,0,H,M.dark);

function railing(ax,az,bx,bz,omitStartPost=false){
  const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
  const g=new THREE.Group();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=-ang;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(len,1.0),M.glass);p.position.y=.55;g.add(p);
  const top=new THREE.Mesh(new THREE.BoxGeometry(len,.05,.07),M.steel);top.position.y=1.07;g.add(top);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(len,.08,.08),M.steel);shoe.position.y=.04;g.add(shoe);
  const n=Math.max(1,Math.round(len/1.4));for(let i=omitStartPost?1:0;i<=n;i++){const post=new THREE.Mesh(new THREE.BoxGeometry(.05,1.07,.05),M.steel);post.position.set(-len/2+i*len/n,.535,0);g.add(post)}
  scene.add(g);
  return g;
}



// ---------- wood wall + bulletin board (north face of the restroom block) ----------
{
 const w2=(971-908)*S,wt2=woodTex.clone();wt2.needsUpdate=true;wt2.repeat.set(w2/2.6,H/2.6);
 decal(939.5,821,'n',w2,H,H/2,std({map:wt2,roughness:.6}),.01);          // the single-layer panel, wood side toward the hall
 const w3=(875-846)*S,wt3=woodTex.clone();wt3.needsUpdate=true;wt3.repeat.set(w3/2.6,H/2.6);
 decal(920,860.5,'w',w3,H,H/2,std({map:wt3,roughness:.6}),.01);}         // wood on the recess's east side, as in the photo
{const [c,x]=cvs(768,460);
 x.fillStyle='#3a2618';x.fillRect(0,0,768,460);x.fillStyle='#e9e1d3';x.fillRect(16,16,736,428);
 x.fillStyle='#bf5700';x.fillRect(16,16,250,428);
 x.fillStyle='#fff';x.font=`600 26px ${SIGNF}`;x.fillText('The University of Texas at Austin',30,56);x.font=`700 34px ${SIGNF}`;x.fillText('McCombs School',30,96);x.fillText('of Business',30,132);
 x.font=`600 30px ${SIGNF}`;x.fillText('Human-Centered.',30,330);x.fillText('Future-Focused.',30,364);
 const fl=[['INFO SESSIONS','Tonight','#c1121f'],['LIFT FELLOWS','Apply now','#1d3557'],['VEGANISM','Club meeting','#f2c200'],['CASE COMP','Spring kickoff','#2a9d8f'],['AI & SOCIETY','Panel','#6a4c93'],['CAREER WEEK','Resume reviews','#e76f51'],['STUDY ABROAD','Info table','#8d0801'],['STARTUP LAB','Pitch night','#264653'],['FILM FEST','Showcase','#111']];
 let i=0;for(let r=0;r<3;r++)for(let k=0;k<3;k++){const f=fl[i++];const fx=290+k*152+(rnd()*14-7),fy=30+r*136+(rnd()*10-5);
   x.save();x.translate(fx+66,fy+60);x.rotate((rnd()-.5)*.08);x.fillStyle=f[2];x.fillRect(-66,-60,132,120);x.fillStyle=f[2]==='#f2c200'?'#111':'#fff';x.font=`700 17px ${SIGNF}`;x.fillText(f[0],-58,-30);x.font='400 14px Rubik,sans-serif';x.fillText(f[1],-58,-8);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(-58,16,70,4);x.fillRect(-58,26,90,4);x.restore()}
 decal(1085,822,'n',2.4,1.44,1.55,new THREE.MeshStandardMaterial({map:tex(c),roughness:.8}),.03);}
// restroom pictogram signs on the wood wall
// men's restroom (behind the wood wall) + accessible pictogram, like the sign by the elevators
function pictoSign(mx,my,dir,yc){const [c,x]=cvs(128,128);x.fillStyle='#f3f1ec';x.fillRect(0,0,128,128);x.strokeStyle='#222';x.lineWidth=5;x.strokeRect(3,3,122,122);x.fillStyle='#222';x.beginPath();x.arc(36,30,11,0,7);x.fill();x.fillRect(27,46,18,38);x.fillRect(27,84,7,28);x.fillRect(38,84,7,28);
  x.beginPath();x.arc(88,82,20,0,7);x.lineWidth=5;x.stroke();x.beginPath();x.arc(92,36,9,0,7);x.fill();x.fillRect(86,48,10,26);
  decal(mx,my,dir,.38,.38,yc,new THREE.MeshBasicMaterial({map:tex(c)}),.02)}
pictoSign(945,821,'n',2.3);pictoSign(920,853,'w',2.3);

// ---------- elevator bank, stair 1, bins ----------
// east face of the bank, seen from the bay: "Stair 1 Floor 5" sign, light switch, blank panel (as in the photo)
{const d=wallCanvas('e',822,875),{c,x,u}=d;
 x.fillStyle='#3a3a36';x.fillRect(0,0,c.width,c.height);
 x.fillStyle='rgba(255,255,255,.05)';x.fillRect(u(852)-1,0,2,c.height);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,95,c.width,3);
 x.fillStyle='#f6f4ee';x.fillRect(u(838),12,.45/S*K,.45/S*K*.95);x.fillStyle='#222';x.font=`600 24px ${SIGNF}`;x.textAlign='center';x.fillText('STAIR 1',u(838)+.45/S*K/2,58);x.fillText('Floor 5',u(838)+.45/S*K/2,86);x.textAlign='left';
 x.fillStyle='#f3f1ec';x.fillRect(u(846),115,60,85);
 x.fillStyle='#e7dcb4';x.fillRect(u(852)+16,170,16,28);
 decal(875,848.5,'e',d.w,H,H/2,new THREE.MeshStandardMaterial({map:tex(c),roughness:.7}),.012)}
// Stair 1: white double door at the back of the recess, with an EXIT sign above
{const d=wallCanvas('n',875,920),{c,x,u}=d;
 x.fillStyle='#e9e5d4';x.fillRect(0,0,c.width,c.height);
 const w=1.5/S,l=897.5-w/2,r=897.5+w/2;
 x.fillStyle='#2c2a24';x.fillRect(u(r)-5,60,w*K+10,c.height-60);x.fillStyle='#f5f1e6';x.fillRect(u(r),66,w*K,c.height-66);x.fillStyle='#2c2a24';x.fillRect(u(897.5)-2,66,4,c.height-66);
 x.fillStyle='#b8a074';x.beginPath();x.arc(u(897.5)+10,175,5,0,7);x.arc(u(897.5)-10,175,5,0,7);x.fill();
 x.fillStyle='#fff';x.fillRect(u(r)+4,26,56,26);x.fillStyle='#ff3b30';x.font=`700 24px ${SIGNF}`;x.textAlign='center';x.fillText('EXIT',u(r)+32,46);
 decal(897.5,875,'n',d.w,H,H/2,new THREE.MeshStandardMaterial({map:tex(c),roughness:.7}),.012)}
for(const [mx,my,col,lab] of [[886,854,0x9aa2a8,'LANDFILL'],[886,863,0x1f4aa0,'RECYCLE']]){
  const g=new THREE.Group();g.position.set(X(mx),0,Z(my));
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.84,22),std({color:col,roughness:.5}));b.position.y=.42;g.add(b);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.1,22),std({color:0xb4bcc2,roughness:.5}));lid.position.y=.88;g.add(lid);
  scene.add(g);addCollider(X(mx)-.28,Z(my)-.28,X(mx)+.28,Z(my)+.28);camBlockers.push(b)}
// ---------- west corridor: rooms 5.112 .. 5.102 (doors on the corridor's west wall) ----------
const ROOMS=[['5.112',760],['5.110',799],['5.108',837],['5.106',876],['5.102',913]];
// Door bays are built at their final world size after hallway calibration.
// Preserve the original random sequence for unrelated scene details.
for(let i=0;i<210;i++)rnd();
// corridor east wall (the elevator bank's west face) with the water fountain
{const {east,start}=WEST_CONNECTOR,d=wallCanvas('w',ELEVATOR_BANK_START,start),{c,x,u}=d;
 x.fillStyle='#4b4636';x.fillRect(0,0,c.width,c.height);x.fillStyle='rgba(255,255,255,.07)';for(let m=ELEVATOR_BANK_START;m<=start;m+=24)x.fillRect(u(m),0,2,c.height);
 x.fillStyle='#cfd1cf';x.fillRect(u(900),170,80,30);x.fillStyle='#9ea3a6';x.fillRect(u(900)+8,176,64,10);
 decal(east,(ELEVATOR_BANK_START+start)/2,'w',d.w,H,H/2,new THREE.MeshStandardMaterial({map:tex(c),roughness:.6}),.012)}
// (the corridor's south end is now open: it leads through the connector to the CBA corridor)
// (the east corridor, x 1262-1330, now runs south into the CBA corridor: walls and details are added in the CBA section)

// (the 5.142 / 5.142A classroom frontage is built later, after the CBA section, as real glass walls with a room behind them)

// ---------- hanging wayfinding signs ----------
function hangSign(mx,my,faceDir,left,mid,right,wMeters){
  const [c,x]=cvs(1024,Math.round(1024*.3));x.fillStyle='#f4f2ee';x.fillRect(0,0,1024,c.height);x.fillStyle='#2f3236';x.fillRect(0,0,1024,10);x.fillRect(0,c.height-10,1024,10);
  const cols=[left,mid,right].filter(Boolean);const cw=1024/cols.length;
  cols.forEach((col,i)=>{x.fillStyle='#2f3236';if(i)x.fillRect(i*cw,28,3,c.height-56);x.fillStyle='#222';
    x.font=`700 40px ${SIGNF}`;x.textAlign='left';x.fillText(col.arrow,i*cw+16,66);
    x.font=`600 30px ${SIGNF}`;col.lines.forEach((t,j)=>{x.fillText(t,i*cw+64,56+j*38)})});
  const mat=new THREE.MeshBasicMaterial({map:tex(c),side:THREE.FrontSide});
  const r=faceDir==='e'?Math.PI/2:-Math.PI/2;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(wMeters,wMeters*.3),mat);p.position.set(X(mx)+(faceDir==='e'?.03:-.03),2.45,Z(my));p.rotation.y=r;scene.add(p);
  const bk=new THREE.Mesh(new THREE.PlaneGeometry(wMeters,wMeters*.3),M.dark);bk.position.set(X(mx)+(faceDir==='e'?-.03:.03),2.45,Z(my));bk.rotation.y=r+Math.PI;scene.add(bk);
  for(const dz of [-wMeters*.4,wMeters*.4]){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,H-2.6,6),M.steel);rod.position.set(X(mx),(H+2.6)/2,Z(my)+dz);scene.add(rod)}
}
// looking east (seen from the escalators): to the lounge and back toward Development & External Relations
// Replaced by native-size wayfinding below.
// looking west (seen from the seating area / escalators)
// Replaced by native-size wayfinding below.
// corridor sign
// Photo-matched corridor sign is built after calibration.

// ---------- CBA side: connector, corridor, rooms, vending room, elevator recess ----------
// Walking from the GSB west corridor: through the connector to the atrium glass, turn "left" (CBA west), pass 5.312, 5.310, the vending room,
// 5.306, the elevator recess and lockers, and stop at the SW corner where the corridor turns north. Atrium behind the glass is empty on level 5.
const CZ0=994,CZ1=1045,CREAM='#efe9d6',DW=.95/S;
function oak(x,u0,w,top=80){w/=paintScale;x.fillStyle='#1d1b17';x.fillRect(u0-6,top-8,w+12,292-top+8);x.fillStyle='#c79a62';x.fillRect(u0,top,w,290-top);
  for(let i=0;i<10;i++){x.fillStyle=`rgba(90,55,20,${.08+rnd()*.14})`;x.fillRect(u0+rnd()*w,top,1+rnd()*2,290-top)}
  x.fillStyle='#8a6a2a';x.beginPath();x.arc(u0+w*.82,top+(290-top)*.5,5,0,7);x.fill()}
function nameplate(x,u0,y0,w,h,...lines){x.fillStyle='#262626';x.fillRect(u0,y0,w,h);x.fillStyle='#e8e6df';x.font=`600 13px ${SIGNF}`;lines.forEach((t,i)=>x.fillText(t,u0+4,y0+16+i*16,w-8))}
function faceOf(dir,a,b,at,cxm,paint,baseHeight=14){
 const d=wallCanvas(dir,a,b),{c,x}=d,firstSeed=seed;
 const draw=(u,scale=1)=>{
  x.fillStyle=CREAM;x.fillRect(0,0,c.width,c.height);
  x.fillStyle='#1a1a1a';x.fillRect(0,c.height-baseHeight,c.width,baseHeight);
  x.save();x.scale(scale,1);paint(x,u,c,d);x.restore();
 };
 const face={dir,a,b,at,c,draw,firstSeed,hasDoor:false};
 activePaint=face;draw(d.u);activePaint=null;
 const mesh=decal(dir==='s'||dir==='n'?(a+b)/2:at,dir==='s'||dir==='n'?at:(a+b)/2,dir,d.w,H,H/2,new THREE.MeshStandardMaterial({map:tex(c),roughness:.85,transparent:true}),.012);
 face.mesh=mesh;if(face.hasDoor)paintedFaces.push(face);
}
// rooms on the north side of the corridor (their doors face +z)
const TELEPHONE_DOOR_X=792,CONNECTOR_DOOR_Z=968;
faceOf('s',WEST_CONNECTOR.east,820,CZ0,0,(x,u)=>{
  oak(x,doorLeft(u,TELEPHONE_DOOR_X),DW*K);nameplate(x,doorRight(u,TELEPHONE_DOOR_X)+8,105,66,52,'Telephone','Equipment','5.310')},0);
// 5.312's door is on the connector's side wall (the corridor's east wall), not on the corridor
faceOf('w',WEST_CONNECTOR.start,WEST_CONNECTOR.end,WEST_CONNECTOR.east,0,(x,u)=>{
  oak(x,doorLeft(u,CONNECTOR_DOOR_Z),DW*K);nameplate(x,doorRight(u,CONNECTOR_DOOR_Z)+8,105,48,34,'5.312')},0);
faceOf('s',864,935,CZ0,0,(x,u)=>{oak(x,doorLeft(u,903),DW*K);nameplate(x,doorRight(u,903)+8,105,48,34,'5.306')});
faceOf('s',975,1093,CZ0,0,(x,u)=>{
  x.fillStyle='#111';x.fillRect(u(1000),84,100,58);x.fillStyle='#e8f0f8';x.fillRect(u(1000)+4,88,92,50);x.fillStyle='#e8702a';x.font=`700 11px ${SIGNF}`;x.fillText('UHS STI Nurse',u(1000)+8,104);x.fillText('Screening Clinic',u(1000)+8,118);
  oak(x,doorLeft(u,1028),DW*K);nameplate(x,doorRight(u,1028)+8,105,28,30,'5.30x');
  x.fillStyle='#b9bdbf';x.fillRect(u(1045),178,46,18);x.fillStyle='#8f9496';x.fillRect(u(1045)+4,182,38,8);x.fillStyle='#d6d9da';x.fillRect(u(1045)+10,150,26,28);   // water fountain
  {const w=1.8/S*K/paintScale,l=doorLeft(u,1068,1.8);x.fillStyle='#2a2018';x.fillRect(l-8,72,w+16,220);x.fillStyle='#c79a62';x.fillRect(l,80,w/2-2,210);x.fillRect(l+w/2+2,80,w/2-2,210);
   x.fillStyle='#8fb3c4';x.fillRect(l+w/2-26,120,16,60);x.fillRect(l+w/2+10,120,16,60);x.fillStyle='#1d1b17';x.fillRect(l+4,170,w-8,5);
   x.fillStyle='#f6f4ee';x.fillRect(l-6,34,50,34);x.fillStyle='#222';x.font=`600 12px ${SIGNF}`;x.fillText('STAIR 1',l-1,48);x.fillText('Floor 5',l-1,62)}});
// vending room (opens off the corridor into the rooms row)
faceOf('s',820,864,946,0,()=>{});
function coke(){const [c,x]=cvs(200,340);x.fillStyle='#c4161c';x.fillRect(0,0,200,340);x.fillStyle='#111';x.fillRect(14,40,140,250);
  const g=x.createLinearGradient(0,40,0,290);g.addColorStop(0,'#f4fbff');g.addColorStop(1,'#bfe0f2');x.fillStyle=g;x.fillRect(20,46,128,238);
  for(let r=0;r<5;r++)for(let k=0;k<6;k++){x.fillStyle=['#3a7bd5','#e0a526','#2e8b57','#c4161c','#7ab6e0'][(r+k)%5];x.fillRect(26+k*20,56+r*46,12,34)}
  x.fillStyle='#fff';x.font='italic 700 26px Georgia,serif';x.fillText('Coca-Cola',34,318);return basic(c)}
function blackVm(){const [c,x]=cvs(200,340);x.fillStyle='#0f0f10';x.fillRect(0,0,200,340);x.fillStyle='#c4161c';x.beginPath();x.moveTo(0,250);x.quadraticCurveTo(100,200,200,260);x.lineTo(200,340);x.lineTo(0,340);x.fill();
  x.fillStyle='#33d06b';x.fillRect(150,150,12,12);x.fillStyle='#d9d9d9';x.fillRect(30,120,90,50);return basic(c)}
{const redM=std({color:0xb3161c,roughness:.5}),blkM=std({color:0x151516,roughness:.5});
 box(821,950,832,964,0,1.9,redM);box(821,964,832,978,0,1.9,redM);box(853,957,863,972,0,1.9,blkM);   // machines face each other across a narrow aisle (about 1.5 m)
 decal(832,957,'e',.95,1.7,.98,coke(),.012);decal(832,971,'e',.95,1.7,.98,coke(),.012);decal(853,964.5,'w',.95,1.7,.98,blackVm(),.012);
 const vl=new THREE.PointLight(0xcfe8ff,.7,6,1.5);vl.position.set(X(841),1.8,Z(965));scene.add(vl)}
// CBA elevator in a small recess ("5" plates, poster, black corner guards)
faceOf('s',935,975,973,0,(x,u)=>{
  const w=1.1/S*K,l=u(953-.55/S);x.fillStyle='#2a2a2a';x.fillRect(l-8,60,w+16,232);
  const g=x.createLinearGradient(l,0,l+w,0);g.addColorStop(0,'#7e8283');g.addColorStop(.5,'#b7bbbc');g.addColorStop(1,'#858a8b');x.fillStyle=g;x.fillRect(l,66,w,224);x.fillStyle='#4a4d4e';x.fillRect(l+w/2-1,66,2,224);
  x.fillStyle='#111';x.fillRect(l+w+14,140,22,22);x.fillRect(l+w+14,168,22,22);x.fillStyle='#fff';x.font=`700 16px ${SIGNF}`;x.fillText('5',l+w+21,156);x.fillText('5',l+w+21,184);
  const px=u(967)-6;x.fillStyle='#fbf8f2';x.fillRect(px,70,56,82);x.strokeStyle='#e8702a';x.lineWidth=3;x.strokeRect(px,70,56,82);x.fillStyle='#e8702a';x.font=`700 11px ${SIGNF}`;x.fillText('A LAUNCH PAD',px+4,108);x.fillText('FOR BOLD IDEAS.',px+4,120)});
box(934,991.4,935.2,994,0,1.5,M.black);box(974.8,991.4,976,994,0,1.5,M.black);
// north side of the corridor: atrium glass (empty atrium behind it on level 5) and the 5.304 wall with lockers
// Transparent atrium glazing is built in the new wing below.
faceOf('n',893,1063,CZ1,0,(x,u)=>{
  const l=u(1010),w=85*K;x.fillStyle='#3c3a36';x.fillRect(l-4,66,w+8,212);
  for(let k=0;k<7;k++)for(let r=0;r<4;r++){x.fillStyle='#8b857a';x.fillRect(l+k*(w/7)+2,70+r*52,w/7-4,48);x.fillStyle='#c9b26a';x.fillRect(l+k*(w/7)+(w/7)/2-3,70+r*52+34,6,8)}
  x.fillStyle='#fff';x.fillRect(l+w/2-26,16,52,44);x.fillStyle='#111';x.font=`700 30px ${SIGNF}`;x.textAlign='center';x.fillText('J',l+w/2,50);x.textAlign='left';
  oak(x,doorLeft(u,1038),DW*K);
  x.fillStyle='#2a2a2a';x.fillRect(u(1056)-3,110,50,66);x.fillStyle='#e8702a';x.fillRect(u(1056),114,44,58)});
// west end: a T junction. The corridor keeps going straight (capped with a plain wall for now) and a hallway branches north.
faceOf('s',1093,1262,CZ0,0,()=>{});                  // south side beyond the stair doors
faceOf('n',PHD_LOUNGE.front,PHD_LOUNGE.back,PHD_LOUNGE.start,0,()=>{}); // Ph.D. Lounge frontage beside the open connector
faceOf('w',994,1045,1330,0,(x,u)=>{nameplate(x,u(1036),110,44,34,'5.124');x.clearRect(u(1005),0,28*K,290)});   // east end of the corridor: the 5.124 glass doorway, plate beside it
faceOf('e',945,994,1262,0,()=>{});                   // connector, west wall
faceOf('w',960,994,1330,0,()=>{});                   // connector, east wall (below the 5.124 doorway)
// GSB east corridor (x 1262-1330, running north from the connector to the GSB hall) as in photo 6: restroom-block wall with a wood pier and fountain on the left;
// on the right a "Remove barriers" board, red cabinet, bench, bin and an open glass door
faceOf('w',822,960,1330,0,(x,u)=>{
  nameplate(x,u(862),110,44,34,'5.126');                                                                      // plate beside the 5.126 glass door
  x.fillStyle='#8d9195';x.fillRect(u(884),84,2.1/S*K,118);x.fillStyle='#e8702a';x.fillRect(u(884)+8,92,2.1/S*K-16,102);x.fillStyle='#fff';x.font=`700 34px ${SIGNF}`;x.textAlign='center';x.fillText('REMOVE',u(884)+1.05/S*K,138);x.fillText('BARRIERS',u(884)+1.05/S*K,176);x.textAlign='left';
  x.fillStyle='#c4161c';x.fillRect(u(916),92,48,108);x.fillStyle='#fff';x.fillRect(u(916)+12,112,24,14);
  x.clearRect(u(831),0,28*K,290)});                                                                           // the 5.126 doorway is open
// ---------- faculty-office wings behind the glass doors (blue carpet, cork boards, benches) ----------
carpetRect(1330,831,1540,859,0x4a7fc4);carpetRect(1330,1005,1540,1033,0x4a7fc4);
function cork(x,u,cm,rev){const l=rev?u(cm+9):u(cm-9);x.fillStyle='#8a5a22';x.fillRect(l-4,76,18*K+8,100);x.fillStyle='#c99a5a';x.fillRect(l,80,18*K,92);
  for(const [a,b,col] of [[10,14,'#f4f1e8'],[60,20,'#e8702a'],[100,40,'#f7e9a8'],[24,76,'#d6d9de']]){x.fillStyle=col;x.fillRect(l+a*.9,80+b*.8,26,34)}}
function wingWall(x,u,rev,doors,corks){for(const [cm,lab] of doors)doorWithPlate(x,u,cm,rev,lab,'Office',false);for(const cm of corks)cork(x,u,cm,rev)}
faceOf('s',1330,1540,831,0,(x,u)=>wingWall(x,u,false,[[1372,'5.126A'],[1412,'5.126C'],[1452,'5.126E'],[1492,'5.126G']],[1392,1432,1472,1516]));
faceOf('n',1330,1540,859,0,(x,u)=>wingWall(x,u,true,[[1382,'5.126B'],[1422,'5.126D'],[1462,'5.126F'],[1502,'5.126H']],[1402,1442,1482,1522]));
faceOf('s',1330,1540,1005,0,(x,u)=>wingWall(x,u,false,[[1372,'5.124B'],[1412,'5.124D'],[1452,'5.124F'],[1492,'5.124H']],[1392,1432,1472,1516]));
faceOf('n',1330,1540,1033,0,(x,u)=>wingWall(x,u,true,[[1382,'5.124A'],[1422,'5.124C'],[1462,'5.124E'],[1502,'5.124G']],[1402,1442,1482,1522]));
faceOf('w',831,859,1540,0,(x,u)=>doorWithPlate(x,u,845,false,'5.126J','Office',false));
faceOf('w',1005,1033,1540,0,(x,u)=>doorWithPlate(x,u,1019,false,'5.124J','Office',false));
{const oakM=std({color:0xb5783e,roughness:.55}),navy=std({color:0x1f3a6e,roughness:.6}),blk=std({color:0x111111,roughness:.7});
 for(const [bx,by] of [[1396,833],[1470,833],[1396,1007],[1470,1007]]){box(bx,by,bx+14,by+5,0,.4,oakM,{cam:false});box(bx,by,bx+14,by+5,.4,.48,navy,{collide:false,cam:false})}
 for(const [bx,by] of [[1384,837],[1458,837],[1384,1011],[1458,1011]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.19,.17,.5,18),blk);b.position.set(X(bx),.25,Z(by));scene.add(b);addCollider(X(bx)-.2,Z(by)-.2,X(bx)+.2,Z(by)+.2)}}
// the two glass doors on the east corridor's east wall: fixed pane on the south half, door (open, swinging out) on the north half, transom above
glassRun(X(1330),Z(845),X(1330),Z(859));doorFrameM(X(1330),Z(831),X(1330),Z(845));glassLeaf(X(1330)-.47,Z(831)+.03,.9,.05);
glassRun(X(1330),Z(1019),X(1330),Z(1033));doorFrameM(X(1330),Z(1005),X(1330),Z(1019));glassLeaf(X(1330)-.47,Z(1005)+.03,.9,.05);
box(1330,994,1345,1005,0,H,M.wall);box(1330,1033,1345,1045,0,H,M.wall);
function glassLeaf(cx,cz,sx,sz){
  // A black-framed glass door leaf, standing open.
  const firstMesh=scene.children.length;
  const g=new THREE.Group();g.name='open-glass-leaf';g.position.set(cx,0,cz);const along=sx>sz,L=along?sx:sz;
  const mk=(w,h,d,y,off)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(along?w:d,h,along?d:w),M.black);m.position.set(along?off:0,y,along?0:off);g.add(m)};
  mk(.08,2.1,.05,1.05,-L/2+.04);mk(.08,2.1,.05,1.05,L/2-.04);mk(L,.1,.05,2.05,0);mk(L,.2,.05,.1,0);
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(L-.1,1.8),M.glass);if(!along)pane.rotation.y=Math.PI/2;pane.position.y=1.05;g.add(pane);scene.add(g);preserveDoorParts(firstMesh,[cx,cz],along?[1,0]:[0,1]);}
box(1329,831,1331,859,2.3,H,M.wall,{collide:false,cam:false});box(1329,1005,1331,1033,2.3,H,M.wall,{collide:false,cam:false});
{const oakM=std({color:0xb5783e,roughness:.55}),teal=std({color:0x5d9a96,roughness:.7});box(1322,862,1329.5,883,0,.36,oakM);box(1322,862,1329.5,883,.36,.46,teal,{collide:false})}
{const b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.8,22),std({color:0xe8e2cf,roughness:.6}));b.position.set(X(1324),.4,Z(856));scene.add(b);camBlockers.push(b);addCollider(X(1324)-.26,Z(856)-.26,X(1324)+.26,Z(856)+.26)}
hangSignZ(1296,886,'s',{arrow:'→',lines:['Faculty','Offices'],size:34,y:52},null,null,1.7);
// ---------- north hallway (the blue path turns north at the T) ----------
// The hallway ends at the stair doors and turns into the vinyl-floored link to the south gallery.
function hangSignZ(mx,my,dir,left,mid,right,wm){
  const [c,x]=cvs(1024,Math.round(1024*.3));x.fillStyle='#f4f2ee';x.fillRect(0,0,1024,c.height);x.fillStyle='#2f3236';x.fillRect(0,0,1024,10);x.fillRect(0,c.height-10,1024,10);
  const cols=[left,mid,right].filter(Boolean),cw=1024/cols.length;
  cols.forEach((col,i)=>{if(i){x.fillStyle='#2f3236';x.fillRect(i*cw,28,3,c.height-56)}x.fillStyle='#222';x.font=`700 40px ${SIGNF}`;x.fillText(col.arrow||'',i*cw+16,66);
    x.font=`600 ${col.size||30}px ${SIGNF}`;col.lines.forEach((t,j)=>x.fillText(t,i*cw+(col.arrow?64:40),(col.y||56)+j*38))});
  const m=new THREE.MeshBasicMaterial({map:tex(c)}),r=dir==='n'?Math.PI:0,sg=dir==='n'?-1:1;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(wm,wm*.3),m);p.position.set(X(mx),2.45,Z(my)+sg*.03);p.rotation.y=r;scene.add(p);
  const bk=new THREE.Mesh(new THREE.PlaneGeometry(wm,wm*.3),M.dark);bk.position.set(X(mx),2.45,Z(my)-sg*.03);bk.rotation.y=r+Math.PI;scene.add(bk);
  for(const dx of [-wm*.4,wm*.4]){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,H-2.6,6),M.steel);rod.position.set(X(mx)+dx,(H+2.6)/2,Z(my));scene.add(rod)}
}
// west wall beyond the lounge: PhD offices door 5.334 near the end
faceOf('w',PHD_LOUNGE.end,SOUTH_LANDING.south,SOUTH_LANDING.office,0,(x,u)=>{
  const door=SOUTH_LANDING.suiteDoor;
  oak(x,doorLeft(u,door),DW*K);nameplate(x,doorRight(u,door)+8,105,40,66,'5.334');
  x.fillStyle='#e7dcb4';x.fillRect(doorRight(u,door)+70,170,18,26);
});
// east wall: 5.304's west wall with its double door; red fire alarm near the end
faceOf('e',1045,SOUTH_LANDING.north,SOUTH_LANDING.turn,0,(x,u)=>{const w=1.8/S/paintScale,l=doorLeft(u,1148,1.8);
  x.fillStyle='#2a2018';x.fillRect(l-8,72,w*K+16,222);x.fillStyle='#c79a62';x.fillRect(l,80,w*K/2-2,210);x.fillRect(l+w*K/2+2,80,w*K/2-2,210);
  x.fillStyle='#b8a074';x.beginPath();x.arc(l+w*K/2-10,180,5,0,7);x.arc(l+w*K/2+10,180,5,0,7);x.fill();nameplate(x,l-64,110,48,34,'5.304')});
// A single finish spans the stair doors and the back of the vinyl passage.
faceOf('n',SOUTH_LANDING.glass,SOUTH_LANDING.office,SOUTH_LANDING.south,0,(x,u)=>{const w=1.8/S*K/paintScale,l=doorLeft(u,SOUTH_LANDING.stairDoor,1.8);
  x.fillStyle='#2a2018';x.fillRect(l-8,60,w+16,232);x.fillStyle='#c79a62';x.fillRect(l,68,w/2-2,222);x.fillRect(l+w/2+2,68,w/2-2,222);
  x.fillStyle='#2a2a2a';x.fillRect(l+w/2-60,110,34,34);x.fillRect(l+w/2+26,110,34,34);x.fillStyle='#bfd3de';x.fillRect(l+w/2-56,114,26,26);x.fillRect(l+w/2+30,114,26,26);
  x.fillStyle='#4a4a4a';x.fillRect(l+10,175,w/2-22,8);x.fillRect(l+w/2+12,175,w/2-22,8);
  x.fillStyle='#222';x.fillRect(l+w+26,125,18,34);
  x.fillStyle='#c4161c';x.fillRect(l+w+28,172,16,22);
  x.fillStyle='#fff';x.fillRect(l+w+32,177,8,5);
});
{
 const lidMaterial=std({color:0xa2a8a8,roughness:.44});
 const lidGeometry=new THREE.LatheGeometry([
  [.265,0],[.263,.045],[.248,.079],[.211,.096],[.119,.094],[.103,.077],[.103,.035]
 ].map(([x,y])=>new THREE.Vector2(x,y)),28);
 for(const [mx,color] of [[1072.3,0x9aa2a8],[1064.3,0x184872]]){
  const x=X(mx),z=Z(SOUTH_LANDING.south-5.2),radius=.257;
  const body=new THREE.Mesh(new THREE.CylinderGeometry(radius,.246,.75,28),std({color,roughness:.5}));
  body.name='south-landing-sorting-bin';
  body.position.set(x,.375,z);scene.add(body);camBlockers.push(body);
  const lid=new THREE.Mesh(lidGeometry,lidMaterial);lid.position.set(x,.738,z);scene.add(lid);
  addCollider(x-.266,z-.266,x+.266,z+.266);
 }
}
hangSignZ(1090,1060,'n',{arrow:'',lines:['PhD Lounge'],size:48,y:84},null,null,2.4);
hangSignZ(SOUTH_LANDING.stairDoor,SOUTH_LANDING.south-24,'n',{arrow:'',lines:['Mod Lab East']},null,{arrow:'→',lines:['Active Learning Classrooms','McCombs Testing Center']},3.6);
// Pale tile stops at the terrazzo edge just past the bins.
{const {glass,turn,north,south}=SOUTH_LANDING,threshold=turn-3.5;
 const [c,x]=cvs(128,128);x.fillStyle='#dcdad2';x.fillRect(0,0,128,128);for(let i=0;i<500;i++){x.fillStyle=`rgba(${rnd()<.5?'90,90,86':'255,255,255'},${.08+rnd()*.15})`;x.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*2)}
 x.strokeStyle='rgba(120,120,112,.35)';x.strokeRect(0,0,128,128);
 const t=tex(c,true),w=(threshold-glass)*S,d2=(south-north)*S;t.repeat.set(w/.3,d2/.3);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d2),std({map:t,roughness:.3}));m.rotation.x=-Math.PI/2;m.position.set((X(threshold)+X(glass))/2,.006,(Z(north)+Z(south))/2);scene.add(m);
 box(threshold-.75,north,threshold+.75,south,0,.014,M.black,{collide:false,cam:false})}
faceOf('s',SOUTH_LANDING.glass,SOUTH_LANDING.turn,SOUTH_LANDING.north,0,(x,u)=>{oak(x,doorLeft(u,1030),DW*K);nameplate(x,doorRight(u,1030)+8,105,48,34,'5.304');
  x.fillStyle='#262626';x.fillRect(doorRight(u,1030)+8,152,22,32);x.fillStyle='#33d06b';x.fillRect(u(1030+DW/2)+15,158,7,5);
  x.fillStyle='#f4f4f0';x.fillRect(doorRight(u,1030)+8,62,60,38);x.fillStyle='#223';x.font='600 7px sans-serif';x.fillText('This facility is',u(1030+DW/2)+11,72);x.fillText('exclusively reserved for',u(1030+DW/2)+11,81);x.fillText('McCombs students',u(1030+DW/2)+11,90)});
// Existing glass-door location now joins the south gallery.
// Replaced by native-size wayfinding below.
// bins and benches near the west end
for(const [mx,col] of [[1015,0x9aa2a8],[1024,0x1f4aa0]]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.84,22),std({color:col,roughness:.5}));b.position.set(X(mx),.42,Z(1038));scene.add(b);camBlockers.push(b);addCollider(X(mx)-.28,Z(1038)-.28,X(mx)+.28,Z(1038)+.28)}
{const oakM=std({color:0xb5783e,roughness:.55}),teal=std({color:0x5d9a96,roughness:.7});for(const mx of [1047]){box(mx,1034,mx+11,1045,0,.36,oakM);box(mx,1034,mx+11,1045,.36,.46,teal,{collide:false})}}

// ---------- west wall of the seating strip: alcove doors, the narrow hallway north, the lobby ----------
function carpetRect(x1,y1,x2,y2,tint){const t=carpetTex.clone();t.needsUpdate=true;t.repeat.set((x2-x1)*S/1.5,(y2-y1)*S/1.5);
  const m=new THREE.Mesh(new THREE.PlaneGeometry((x2-x1)*S,(y2-y1)*S),std({map:t,roughness:1,color:tint||0xffffff}));m.rotation.x=-Math.PI/2;m.position.set((X(x1)+X(x2))/2,.005,(Z(y1)+Z(y2))/2);scene.add(m);return m}
carpetRect(1100,566,1127,596);                       // allow full-width doors on both returns after campus alignment
carpetRect(C142.west,C142.partition,C142.east,C142.front);                        // 5.142, the lobby behind the glass
carpetRect(C142.west,520,C142.roomEast,648);                        // 5.142A, the classroom behind it
const LONGHORN='#d9772a';
function doorWithPlate(x,u,cm,rev,label,sub,window_){      // paints a wood door centered at plan coordinate cm; rev = canvas axis is reversed ('n'/'e' faces)
  const l=doorLeft(u,cm);oak(x,l,DW*K);
  const leafPixels=DW*K/paintScale;
  if(window_){x.fillStyle='#3a2a1a';x.fillRect(l+10,96,leafPixels*.45,70);x.fillStyle=LONGHORN;x.fillRect(l+14,100,leafPixels*.45-8,62);x.fillStyle='#fff';x.beginPath();x.arc(l+14+leafPixels*.2,126,9,0,7);x.fill();x.fillRect(l+16,124,leafPixels*.36,4)}
  const px=rev?l-62:l+leafPixels+10;x.fillStyle='#262626';x.fillRect(px,110,50,64);x.fillStyle='#e8e6df';x.font=`600 12px ${SIGNF}`;x.fillText(sub||'Office',px+4,126);x.font=`700 14px ${SIGNF}`;x.fillText(label,px+4,164)}
// alcove back wall: 5.134 (Electrical)
faceOf('e',566,596,1100,0,(x,u)=>doorWithPlate(x,u,581,true,'5.134','Electrical',false));
// alcove south wall: 5.133 (Office), north wall: 5.135 (Office)
faceOf('n',1100,1127,596,0,(x,u)=>doorWithPlate(x,u,1113.5,true,'5.133','Office',true));
faceOf('s',1100,1127,566,0,(x,u)=>doorWithPlate(x,u,1113.5,false,'5.135','Office',false));
faceOf('e',596,654,1127,0,()=>{});
// The 5.136 door faces the narrow carpeted hall.
faceOf('e',CLASSROOM_BEND.office136Start,566,1127,0,(x,u)=>doorWithPlate(x,u,410,true,'5.136','Office',true));
// ---------- 5.142 (the lobby behind the glass front) and 5.142A (the classroom behind it) ----------
function glassRun(ax,az,bx,bz){      // a glass wall run in meters: glass, black rails, mullions, and a collider
  const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
  const g=new THREE.Group();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=-ang;
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(len,2.15),M.glass);pane.position.y=1.22;g.add(pane);
  for(const y of [2.3,.95]){const r=new THREE.Mesh(new THREE.BoxGeometry(len,.09,.07),M.black);r.position.y=y;g.add(r)}
  const base=new THREE.Mesh(new THREE.BoxGeometry(len,.14,.09),M.black);base.position.y=.07;g.add(base);
  const n=Math.max(1,Math.round(len/1.5));for(let i=0;i<=n;i++){const p=new THREE.Mesh(new THREE.BoxGeometry(.07,2.3,.07),M.black);p.position.set(-len/2+i*len/n,1.15,0);g.add(p)}
  scene.add(g);addCollider(Math.min(ax,bx)-.07,Math.min(az,bz)-.07,Math.max(ax,bx)+.07,Math.max(az,bz)+.07)}
function doorFrameM(ax,az,bx,bz){
  const firstMesh=scene.children.length;
  const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax),g=new THREE.Group();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=-ang;
  for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.08,2.3,.1),M.black);p.position.set(s*len/2,1.15,0);g.add(p)}
  const h=new THREE.Mesh(new THREE.BoxGeometry(len,.09,.1),M.black);h.position.y=2.3;g.add(h);scene.add(g);preserveDoorParts(firstMesh,[(ax+bx)/2,(az+bz)/2],[(bx-ax)/len,(bz-az)/len]);}
function doorLeaf(cx,cz,sx,sz,mat){const firstMesh=scene.children.length;const m=new THREE.Mesh(new THREE.BoxGeometry(sx,2.1,sz),mat);m.position.set(cx,1.05,cz);scene.add(m);preserveDoorParts(firstMesh,[cx,cz],sx>sz?[1,0]:[0,1]);return m}
const orangeDoorM=std({color:0xe9921c,roughness:.5});
// Front glass and the single wood door into 5.142.
{
 const a=X(C142.door-C142.jamb),b=X(C142.door+C142.jamb),z=Z(C142.front);
 glassRun(X(C142.west),z,a,z);glassRun(b,z,X(C142.east),z);doorFrameM(a,z,b,z);
 }

box(C142.west,C142.front,C142.east,C142.front+1,2.3,H,M.wall,{collide:false,cam:false});
// east end: glass with the orange double doors (this is where 5.142 meets the gray carpet)
glassRun(X(1127),Z(654),X(1127),Z(664));glassRun(X(1127),Z(690),X(1127),Z(700));doorFrameM(X(1127),Z(664),X(1127),Z(690));
doorLeaf(X(1127)-.5,Z(664)+.04,.9,.05,orangeDoorM);doorLeaf(X(1127)-.5,Z(690)-.04,.9,.05,orangeDoorM);
box(1126,654,1128,700,2.3,H,M.wall,{collide:false,cam:false});
{const [c,x]=cvs(256,200);x.fillStyle='#f6f4ee';x.fillRect(0,0,256,200);x.strokeStyle='#222';x.lineWidth=4;x.strokeRect(2,2,252,196);x.fillStyle='#222';x.font=`500 40px ${SIGNF}`;['Classroom','5.142','A & B'].forEach((t,i)=>x.fillText(t,22,56+i*52));
 decal(C142.door,701,'s',.5,.39,2.55,new THREE.MeshBasicMaterial({map:tex(c)}),.03)}
// the wood-paneled wall between 5.142 and 5.142A (transparent over the doorway)
{const d=wallCanvas('s',C142.west,C142.east),{c,x,u}=d,gx0=0,gx1=u(C142.west+C142.insideWidth);
 x.fillStyle='#c98128';x.fillRect(0,0,c.width,c.height);x.strokeStyle='rgba(60,30,8,.6)';x.lineWidth=2;
 for(let m=C142.west;m<=C142.east;m+=24){x.beginPath();x.moveTo(u(m),0);x.lineTo(u(m),290);x.stroke()}
 for(const yy of [58,116,174,232]){x.beginPath();x.moveTo(0,yy);x.lineTo(c.width,yy);x.stroke()}
 x.fillStyle='#16130f';x.fillRect(0,276,c.width,14);
 x.fillStyle='#262626';x.fillRect(u(1000),110,46,60);x.fillStyle='#e8e6df';x.font=`600 11px ${SIGNF}`;x.fillText('Classroom',u(1000)+4,126);x.fillText('5.142B',u(1000)+4,142);
 x.fillStyle='#c9ccce';x.beginPath();x.arc(u(1012),214,10,0,7);x.fill();x.fillStyle='#2a5a9a';x.fillRect(u(1012)-4,209,8,10);                                           // accessibility button
 x.clearRect(gx0,75,gx1-gx0,215);
 decal((C142.west+C142.east)/2,C142.partition,'s',d.w,H,H/2,new THREE.MeshStandardMaterial({map:tex(c),roughness:.7,transparent:true}),.012)}

{const b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.8,22),std({color:0xe8e2cf,roughness:.6}));b.position.set(X(1070),.4,Z(692));scene.add(b);camBlockers.push(b);addCollider(X(1070)-.26,Z(692)-.26,X(1070)+.26,Z(692)+.26)}
// 5.142A interior walls: wood wainscot, a whiteboard on the north wall, a window with blinds on the east wall
const wain=(x,c)=>{x.fillStyle='#b98a44';x.fillRect(0,170,c.width,106);x.fillStyle='#8a6428';x.fillRect(0,168,c.width,4);x.strokeStyle='rgba(60,30,8,.4)';x.lineWidth=2;for(let i=0;i<c.width;i+=34){x.beginPath();x.moveTo(i,172);x.lineTo(i,276);x.stroke()}};
faceOf('s',C142.west,C142.roomEast,520,0,(x,u,c)=>{wain(x,c);x.fillStyle='#d9d9d2';x.fillRect(u(905),40,150,110);x.fillStyle='#fdfdfb';x.fillRect(u(905)+6,46,138,98);x.fillStyle='#555';x.fillRect(u(905)-2,150,154,5)});
faceOf('w',520,648,1027,0,(x,u,c)=>{wain(x,c);x.fillStyle='#202020';x.fillRect(u(560),50,150,112);x.fillStyle='#3a3a3a';for(let i=0;i<14;i++)x.fillRect(u(560)+4,54+i*7.6,142,3)});
faceOf('e',520,648,C142.west,0,(x,u,c)=>{wain(x,c)});
table(925,566);chair(925,552,0,true);chair(925,580,Math.PI,true);table(995,566);chair(995,552,0,true);chair(995,580,Math.PI,true);
table(952,626);chair(952,640,Math.PI,false);chair(938,626,Math.PI/2,true);
faceOf('w',CLASSROOM_BEND.southHall[1],513,1161,0,()=>{});

// ---------- seating area furniture ----------
function table(mx,my){const w=1.6,d=.8,x0=X(mx),z0=Z(my);
  const t=new THREE.Mesh(new THREE.BoxGeometry(w,.05,d),M.tabletop);t.position.set(x0,.74,z0);scene.add(t);
  for(const sx of [-1,1])for(const sz of [-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.05,.72,.05),M.dark);l.position.set(x0+sx*(w/2-.08),.36,z0+sz*(d/2-.08));scene.add(l)}
  addCollider(x0-w/2,z0-d/2,x0+w/2,z0+d/2);camBlockers.push(t)}
function chair(mx,my,rot,blue){const x0=X(mx),z0=Z(my),g=new THREE.Group();g.position.set(x0,0,z0);g.rotation.y=rot;
  const m=blue?M.blue:M.dark;
  const seat=new THREE.Mesh(new THREE.BoxGeometry(.46,.06,.46),m);seat.position.y=.46;g.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(.46,.5,.05),m);back.position.set(0,.74,-.22);g.add(back);
  for(const sx of [-1,1])for(const sz of [-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.03,.45,.03),M.black);l.position.set(sx*.2,.22,sz*.2);g.add(l)}
  scene.add(g);addCollider(x0-.25,z0-.25,x0+.25,z0+.25)}
table(1195,672);chair(1195,658,0,true);chair(1195,686,Math.PI,true);chair(1180,672,Math.PI/2,false);chair(1210,672,-Math.PI/2,true);
table(1238,652);chair(1238,638,0,true);chair(1238,666,Math.PI,false);
{
 // The corner divides the carpeted sofa bay from the print station on the terrazzo.
 const corner=[1268,PEGGY_NORTH],wallAngle=Math.atan2(109,107);
 const tangentX=Math.cos(wallAngle),tangentZ=Math.sin(wallAngle);
 const atWall=(back,inset)=>[X(corner[0])-back*tangentX-inset*tangentZ,
                            Z(corner[1])-back*tangentZ+inset*tangentX];
 const baseboard=std({color:0x252322}),raceway=std({color:0xc8c3b6,roughness:.63});
 const metal=std({color:0x737575,metalness:.28,roughness:.54});
 const seatingPart=(name,x,y,z,w,h,d,material)=>wingPart('east-seating-'+name,x,y,z,w,h,d,material);
 const pier=[1258.7,617.5,1271.0,632];
 wingBox('east-seating-column',...pier,0,H,M.wall);
 wingBox('east-seating-column-base',1258.4,617.2,1271.3,632.3,0,.095,baseboard,false);
 wingBox('east-seating-column-raceway',1258.38,617.18,1271.32,632.32,.095,.12,raceway,false);
 seatingPart('column-conduit',X(1258.62),2.57,Z(626.7),.019,.65,.028,raceway);

 // The drop follows the carpet edge and returns to the glass classroom frontage.
 const soffit=new THREE.Shape();
 soffit.moveTo(X(1260.3),Z(627));
 soffit.lineTo(X(1228),Z(689));
 soffit.quadraticCurveTo(X(1224),Z(695.4),X(1214),Z(695.4));
 soffit.lineTo(X(1127),Z(695.4));
 soffit.lineTo(X(1127),Z(704.6));
 soffit.lineTo(X(1214),Z(704.6));
 soffit.quadraticCurveTo(X(1230),Z(704.6),X(1236),Z(692.8));
 soffit.lineTo(X(1269),Z(629));
 soffit.closePath();
 const drop=new THREE.ExtrudeGeometry(soffit,{depth:.40,bevelEnabled:false,curveSegments:9});
 wingMesh('east-seating-curved-soffit',drop,M.wall,0,H,0,true).rotation.x=Math.PI/2;
 const [a,b]=[[1268,622],[1229,700]];
 const edge=seatingPart('carpet-binding',X((a[0]+b[0])/2),.007,Z((a[1]+b[1])/2),
                        Math.hypot(b[0]-a[0],b[1]-a[1])*S,.009,.021,baseboard);
 edge.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);

 const upholstery=std({color:0x625e51,roughness:.96});
 for(let i=0;i<4;i++){
  const [x,z]=atWall(1.34+i*.63,.48);
  const seat=new THREE.Group();seat.name='east-seating-sofa-module';seat.position.set(x,0,z);seat.rotation.y=-wallAngle;
  for(const [w,h,d,xx,yy,zz,material,tilt=0] of [
   [.621,.35,.735,0,.281,0,upholstery],[.619,.088,.61,0,.45,.052,upholstery],
   [.622,.474,.16,0,.665,-.276,upholstery,-.16]
  ]){
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(xx,yy,zz);mesh.rotation.x=tilt;seat.add(mesh);
  }
  for(const xx of [-.253,.253])for(const zz of [-.26,.26]){
   const foot=new THREE.Mesh(new THREE.CylinderGeometry(.021,.023,.11,10),metal);foot.position.set(xx,.055,zz);seat.add(foot);
  }
  scene.add(seat);
  addCollider(x-.48,z-.48,x+.48,z+.48);
 }

 const lampBlue=std({color:0x007ba8,roughness:.48});
 const shadeBlue=std({color:0x06779d,roughness:.8,side:THREE.DoubleSide});
 const [mastX,mastZ]=atWall(.70,.72),[shadeX,shadeZ]=atWall(1.66,.86);
 const cylinder=(name,x,y,z,top,bottom,height,mat,open=false)=>
  wingMesh('east-seating-'+name,new THREE.CylinderGeometry(top,bottom,height,48,1,open),mat,x,y,z);
 cylinder('blue-lamp-base',mastX,.026,mastZ,.306,.328,.052,lampBlue);
 cylinder('blue-lamp-mast',mastX,.99,mastZ,.023,.029,1.94,lampBlue);
 const arm=new THREE.CatmullRomCurve3([
  new THREE.Vector3(mastX,1.92,mastZ),new THREE.Vector3(mastX,2.25,mastZ),
  new THREE.Vector3(THREE.MathUtils.lerp(mastX,shadeX,.35),2.34,THREE.MathUtils.lerp(mastZ,shadeZ,.35)),
  new THREE.Vector3(shadeX,2.33,shadeZ),new THREE.Vector3(shadeX,2.27,shadeZ)
 ]);
 wingMesh('east-seating-blue-lamp-arm',new THREE.TubeGeometry(arm,28,.018,8,false),lampBlue,0,0,0);
 cylinder('blue-lamp-drum',shadeX,2.163,shadeZ,.779,.795,.325,shadeBlue,true);
 for(const [height,radius] of [[2.001,.79],[2.325,.775]]){
  wingMesh('east-seating-blue-lamp-rim',new THREE.TorusGeometry(radius,.011,8,48),lampBlue,
           shadeX,height,shadeZ).rotation.x=Math.PI/2;
 }
 wingMesh('east-seating-blue-lamp-diffuser',new THREE.CircleGeometry(.779,48),
          new THREE.MeshBasicMaterial({color:0xffedcb}),shadeX,2.013,shadeZ).rotation.x=Math.PI/2;
 const lampLight=new THREE.PointLight(0xffe4b5,.37,4.8,1.5);lampLight.position.set(shadeX,1.975,shadeZ);scene.add(lampLight);
 addCollider(mastX-.24,mastZ-.24,mastX+.24,mastZ+.24);

 const [deskX,deskZ]=SEATING_PRINTER.desk;
 const x=X(deskX),z=Z(deskZ),printerX=x+.405;
 const caseWhite=std({color:0xe2e4e4,roughness:.66}),paper=std({color:0xf3f0e8});
 const graphite=std({color:0x26292d,roughness:.62}),plastic=std({color:0x555b5f,roughness:.6});
 const screenBlue=new THREE.MeshBasicMaterial({color:0x60a9ef});
 const printerPart=(name,px,y,pz,w,h,d,material)=>wingPart('east-seating-printer-'+name,px,y,pz,w,h,d,material);
 printerPart('table',x,.736,z,1.64,.045,.67,paper);
 for(const dx of [-.72,.72])for(const dz of [-.246,.246]){
  cylinder('print-table-leg',x+dx,.36,z+dz,.024,.024,.72,metal);
  cylinder('print-table-foot',x+dx,.018,z+dz,.031,.034,.036,graphite);
 }
 addCollider(x-.82,z-.335,x+.82,z+.335);
 for(const y of [.81,.925]){
  printerPart('paper-drawer',printerX,y,z-.035,.61,.111,.53,caseWhite);
  printerPart('drawer-pull',printerX,y+.014,z+.232,.203,.021,.011,plastic);
 }
 printerPart('body',printerX,1.102,z-.039,.61,.239,.53,caseWhite);
 printerPart('black-top',printerX,1.245,z-.039,.616,.048,.542,graphite);
 printerPart('paper-output',printerX,1.274,z-.095,.424,.026,.31,plastic);
 printerPart('rear-output',printerX,1.312,z-.176,.435,.106,.118,graphite);
 printerPart('output-slot',printerX,1.308,z-.113,.38,.03,.016,M.black);
 const touch=printerPart('touch-panel',printerX+.19,1.279,z+.221,.13,.082,.031,graphite);
 touch.rotation.x=-.25;
 const lcd=printerPart('touch-display',printerX+.18,1.285,z+.237,.073,.047,.006,screenBlue);
 lcd.rotation.x=touch.rotation.x;
 for(let i=0;i<7;i++)printerPart('vent',printerX+.214+i*.008,1.088,z+.228,.003,.053,.005,plastic);
 const monitorX=x-.366;
 printerPart('monitor-foot',monitorX,.771,z-.055,.25,.025,.157,graphite);
 printerPart('monitor-post',monitorX,.873,z-.105,.046,.194,.047,graphite);
 printerPart('monitor-frame',monitorX,1.067,z-.102,.454,.287,.043,graphite);
 const [screen,screenInk]=cvs(360,216);
 screenInk.fillStyle='#162c42';screenInk.fillRect(0,0,360,216);
 screenInk.fillStyle='#b8def8';screenInk.fillRect(79,30,202,156);
 screenInk.fillStyle='#154668';screenInk.font='700 23px Arial';screenInk.textAlign='center';
 screenInk.fillText('PRINT STATION',180,101);
 screenInk.fillStyle='#3b7aaa';screenInk.fillRect(122,120,116,22);
 wingPlane('east-seating-printer-monitor-screen',monitorX,1.067,z-.079,.425,.256,0,
           new THREE.MeshBasicMaterial({map:tex(screen)}));
 printerPart('keyboard',monitorX,.77,z+.158,.325,.016,.121,graphite);
 for(const row of [0,1,2])for(let key=0;key<12;key++){
  printerPart('keyboard-key',monitorX-.136+key*.024,.78,z+.128+row*.023,.019,.005,.016,plastic);
 }
 const mouse=wingMesh('east-seating-printer-mouse',new THREE.SphereGeometry(.043,12,8),graphite,monitorX+.237,.77,z+.172);
 mouse.scale.set(.65,.33,1);
 const [notices,ink]=cvs(610,360);
 for(const [left,width,title,band] of [[4,192,'PRINT STATION','#375574'],[209,190,'Printing','#34383b'],[418,177,'Printing support','#b25b3b']]){
  ink.fillStyle='#f2f0e9';ink.fillRect(left,9,width,343);
  ink.fillStyle=band;ink.fillRect(left+8,20,width-16,38);
  ink.fillStyle='#fff';ink.textAlign='center';ink.font='700 17px Arial';ink.fillText(title,left+width/2,45,width-20);
  ink.fillStyle='#898580';
  for(let row=0;row<12;row++)ink.fillRect(left+15,81+row*17,width-35-(row%4)*14,2);
 }
 wingPlane('east-seating-printer-wall-notices',x-.13,1.588,Z(622)+.083,.85,.50,0,
           std({map:tex(notices),transparent:true,roughness:.9}));
}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xfffaf0,0x6b4a3c,.62));
scene.add(new THREE.AmbientLight(0xffffff,.2));
for(const [mx,my] of [[790,760],[900,760],[1030,750],[1130,750],[1230,770],[1190,650],[1150,520],[729,860],[1296,890],[925,860]]){const l=new THREE.PointLight(0xfff4e2,.75,14,1.4);l.position.set(X(mx),H-.35,Z(my));scene.add(l)}
{const l=new THREE.PointLight(0xfff0dd,.7,14,1.4);l.position.set(X(1050),-2.2,Z(812));scene.add(l)}
const panel=new THREE.PlaneGeometry(1.2,.6);
function lightPanel(mx,my){const p=new THREE.Mesh(panel,M.light);p.rotation.x=Math.PI/2;p.position.set(X(mx),H-.012,Z(my));scene.add(p)}
for(let mx=760;mx<=1320;mx+=60){lightPanel(mx,722);lightPanel(mx,765);if(mx<950||mx>1200)lightPanel(mx,805)}
for(const [mx,my] of [[1144,490],[1190,560],[1150,600],[1210,640],[1170,680],[1240,690],[1296,880],[1296,960],[1296,1019],[1220,1019]])lightPanel(mx,my);
{const l=new THREE.PointLight(0xfff4e2,.7,13,1.4);l.position.set(X(1296),H-.35,Z(980));scene.add(l)}
for(let my=790;my<=930;my+=45){lightPanel(WEST_CORRIDOR_CENTER,my)}
for(const my of [855,880])lightPanel(925,my);
for(let mx=705;mx<=1075;mx+=52)lightPanel(mx,1019);
for(const my of [955,975])lightPanel(WEST_CONNECTOR_CENTER,my);
for(const [mx,my] of [[1144,430],[1144,345],[1190,335],[830,570],[930,570],[1000,600],[810,678],[900,678],[990,678],[1070,678]])lightPanel(mx,my);
for(let mx=1360;mx<=1520;mx+=40){lightPanel(mx,845);lightPanel(mx,1019)}
for(const [mx,my] of [[1380,845],[1480,845],[1380,1019],[1480,1019]]){const l=new THREE.PointLight(0xfff2dc,.6,10,1.5);l.position.set(X(mx),H-.35,Z(my));scene.add(l)}
for(const [mx,my] of [[900,585],[900,678],[1040,678]]){const l=new THREE.PointLight(0xfff4e2,.7,12,1.4);l.position.set(X(mx),H-.35,Z(my));scene.add(l)}
{const l=new THREE.PointLight(0xfff4e2,.7,13,1.4);l.position.set(X(1160),H-.35,Z(350));scene.add(l)}
for(let my=1075;my<=1500;my+=50)lightPanel(1090,my);
lightPanel(1030,1453);
for(const [mx,my] of [[1090,1090],[1090,1220],[1090,1350],[1090,1470],[1030,1453]]){const l=new THREE.PointLight(0xfff4e2,.7,13,1.4);l.position.set(X(mx),H-.35,Z(my));scene.add(l)}
for(const [mx,my] of [[729,975],[790,1019],[880,1019],[970,1019],[1050,1019]]){const l=new THREE.PointLight(0xfff4e2,.7,13,1.4);l.position.set(X(mx),H-.35,Z(my));scene.add(l)}
for(const mx of [1275,1315])lightPanel(mx,880);

// ---------- measured hallway scale ----------
// User's straight spans: 5.5 and 15 avatar shoe lengths, widened another 15%.
// Shared dimensions keep the architecture calibrated to the visible avatar.
// The glass frontage is plan y=700, railing y=784, wood wall y=822.
const AVATAR_DIMENSIONS={scale:.92,shoeDepth:.38};
const HALL_MEASURE={shoeM:AVATAR_DIMENSIONS.shoeDepth*AVATAR_DIMENSIONS.scale,redShoes:5.5*1.15,greenShoes:15*1.15,glass:700,rail:784,wood:822};
const RAW_Z=m=>(m-800)*S;
const HALL_GLASS_Z=RAW_Z(HALL_MEASURE.glass);
const HALL_RAIL_Z=HALL_GLASS_Z+HALL_MEASURE.shoeM*HALL_MEASURE.redShoes;
const HALL_WOOD_Z=HALL_GLASS_Z+HALL_MEASURE.shoeM*HALL_MEASURE.greenShoes;
function measuredZ(m){
 if(m<=HALL_MEASURE.glass)return RAW_Z(m);
 if(m<=HALL_MEASURE.rail)return HALL_GLASS_Z+(m-HALL_MEASURE.glass)/(HALL_MEASURE.rail-HALL_MEASURE.glass)*(HALL_RAIL_Z-HALL_GLASS_Z);
 if(m<=HALL_MEASURE.wood)return HALL_RAIL_Z+(m-HALL_MEASURE.rail)/(HALL_MEASURE.wood-HALL_MEASURE.rail)*(HALL_WOOD_Z-HALL_RAIL_Z);
 return HALL_WOOD_Z+(m-HALL_MEASURE.wood)*S;
}
function planY(z){
 if(z<=HALL_GLASS_Z)return z/S+800;
 if(z<=HALL_RAIL_Z)return HALL_MEASURE.glass+(z-HALL_GLASS_Z)/(HALL_RAIL_Z-HALL_GLASS_Z)*(HALL_MEASURE.rail-HALL_MEASURE.glass);
 if(z<=HALL_WOOD_Z)return HALL_MEASURE.rail+(z-HALL_RAIL_Z)/(HALL_WOOD_Z-HALL_RAIL_Z)*(HALL_MEASURE.wood-HALL_MEASURE.rail);
 return HALL_MEASURE.wood+(z-HALL_WOOD_Z)/S;
}
function hallwayWorldZ(z){return measuredZ(z/S+800);}
function hallwaySlope(z){
 const m=z/S+800;
 if(m<700||m>822)return 1;
 return m<784?(HALL_RAIL_Z-HALL_GLASS_Z)/(84*S):(HALL_WOOD_Z-HALL_RAIL_Z)/(38*S);
}
// Cut surface triangles at the measurement boundaries before applying the
// piecewise map. This keeps long floors, walls, decals and rails continuous.
// UVs and material groups are retained. The avatar is constructed afterwards
// and is therefore never resized by this architectural calibration.
function cutHallPolygon(poly,z,keepBelow){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],az=a.position[2],bz=b.position[2];
  const ain=keepBelow?az<=z:az>=z,bin=keepBelow?bz<=z:bz>=z;
  if(ain)out.push(a);
  if(ain!==bin){const t=(z-az)/(bz-az),v={};
   for(const key of Object.keys(a))v[key]=a[key].map((value,j)=>value+(b[key][j]-value)*t);
   v.position[2]=z;out.push(v);
  }
 }
 return out;
}
function applyHallwayScale(){
 scene.updateMatrixWorld(true);
 const cuts=[RAW_Z(700),RAW_Z(784),RAW_Z(822)];
 const meshes=[],lights=[];scene.traverse(o=>{if(o.isMesh)meshes.push(o);else if(o.isLight&&o.isPointLight)lights.push(o);});
 for(const o of meshes){
  const old=o.geometry,g=old.index?old.toNonIndexed():old.clone();
  g.applyMatrix4(o.matrixWorld);
  const attrs=Object.keys(g.attributes),arrays=Object.fromEntries(attrs.map(key=>[key,[]]));
  const result=new THREE.BufferGeometry();let lastMaterial=-1,groupStart=0,count=0;
  const groups=g.groups.length?g.groups:[{start:0,count:g.attributes.position.count,materialIndex:0}];
  for(let i=0;i<g.attributes.position.count;i+=3){
   let polygons=[Array.from({length:3},(_,j)=>Object.fromEntries(attrs.map(key=>{
    const attr=g.attributes[key];return [key,Array.from({length:attr.itemSize},(_,k)=>attr.array[(i+j)*attr.itemSize+k])];
   })))];
   for(const z of cuts){const next=[];for(const p of polygons){
    const lo=Math.min(...p.map(v=>v.position[2])),hi=Math.max(...p.map(v=>v.position[2]));
    if(lo<z-1e-7&&hi>z+1e-7){next.push(cutHallPolygon(p,z,true),cutHallPolygon(p,z,false));}else next.push(p);
   }polygons=next;}
   const material=(groups.find(gr=>i>=gr.start&&i<gr.start+gr.count)||groups[0]).materialIndex;
   for(const p of polygons){if(p.length<3)continue;
    const slope=hallwaySlope(p.reduce((sum,v)=>sum+v.position[2],0)/p.length);
    for(let j=1;j<p.length-1;j++){
     if(material!==lastMaterial){if(count>groupStart)result.addGroup(groupStart,count-groupStart,lastMaterial);lastMaterial=material;groupStart=count;}
     for(const v of [p[0],p[j],p[j+1]]){for(const key of attrs){let values=v[key].slice();
      if(key==='position')values[2]=hallwayWorldZ(values[2]);
      if(key==='normal'){values[2]/=slope;const len=Math.hypot(...values)||1;values=values.map(n=>n/len);}
      arrays[key].push(...values);
     }count++;}
    }
   }
  }
  if(count>groupStart)result.addGroup(groupStart,count-groupStart,lastMaterial);
  for(const key of attrs)result.setAttribute(key,new THREE.Float32BufferAttribute(arrays[key],g.attributes[key].itemSize));
  result.applyMatrix4(new THREE.Matrix4().copy(o.matrixWorld).invert());
  result.computeBoundingBox();result.computeBoundingSphere();o.geometry=result;g.dispose();
 }
 for(const o of lights){const p=o.getWorldPosition(new THREE.Vector3());p.z=hallwayWorldZ(p.z);o.position.copy(o.parent.worldToLocal(p));}
 for(const c of colliders){c.minZ=hallwayWorldZ(c.minZ);c.maxZ=hallwayWorldZ(c.maxZ);}
 for(const assembly of doorAssemblies){
  assembly.unscaledCenter=assembly.center.slice();
  assembly.center=[assembly.center[0],hallwayWorldZ(assembly.center[1])];
 }
 // Subsequent player spawns, navigation goals and waypoints use the same map.
 Z=measuredZ;
}
applyHallwayScale();
// ---------- west corridor: photo-matched door bays ----------
// Build after hallway calibration so the five door leaves retain equal widths.
// Photos show flush oak doors alternating with broad cream panels, a continuous
// dark frame at the head, narrow vision lights and room plaques on the panels.
const WEST_CORRIDOR_STYLE={doorWidth:.93,doorHeight:2.12,frameWidth:.045,panelHeight:2.16};
const westFirstZ=Z(ROOMS[0][1]),westLastZ=Z(ROOMS[ROOMS.length-1][1]);
const westBayPitch=(westLastZ-westFirstZ)/(ROOMS.length-1);
for(let i=0;i<ROOMS.length;i++)ROOMS[i][1]=planY(westFirstZ+i*westBayPitch);
const westFaceX=X(WEST_CORRIDOR_WALL),westBegin=westFirstZ-westBayPitch+.48,westEnd=westLastZ+.52;
const westCream=std({color:0xf4f0df,roughness:.87}),westTrim=std({color:0x242723,roughness:.6}),westHardware=std({color:0x292924,roughness:.42,metalness:.45});
const westSavedSeed=seed;
const [westWoodCanvas,westWoodCtx]=cvs(256,768);
westWoodCtx.fillStyle='#bd8b42';westWoodCtx.fillRect(0,0,256,768);
for(let i=0;i<350;i++){
 westWoodCtx.strokeStyle=i%4?'rgba(111,69,22,.10)':'rgba(246,205,130,.18)';
 const xx=rnd()*256;westWoodCtx.lineWidth=.3+rnd()*1.1;westWoodCtx.beginPath();westWoodCtx.moveTo(xx,0);
 westWoodCtx.bezierCurveTo(xx+8,240,xx-5,510,xx+3,768);westWoodCtx.stroke();
}
const westOak=std({map:tex(westWoodCanvas),roughness:.63});
function westPart(name,z,y,w,h,depth,material,x=westFaceX+.022){
 const o=new THREE.Mesh(new THREE.BoxGeometry(depth,h,w),material);o.position.set(x,y,z);o.name=name;o.userData.westFrontage=true;scene.add(o);return o;
}
// The existing solid wall provides the collision boundary. The new surfaces
// are shallow details on its corridor face, matching the closed doors in photos.
westPart('west-cream-frieze',(westBegin+westEnd)/2,(2.16+H)/2,westEnd-westBegin,H-2.16,.018,westCream);
westPart('west-continuous-head-frame',(westBegin+westEnd)/2,2.16,westEnd-westBegin,.045,.035,westTrim);
const westBaseHeight=.12,westBaseDepth=.035;
let westBaseStart=Z(C142.front);
const westWindowColors=[0x222c2d,0x9bc4cc,0xc08a79,0x243238,0x90a8a7];
for(let i=0;i<ROOMS.length;i++){
 const [lab,my]=ROOMS[i],z=Z(my),dw=WEST_CORRIDOR_STYLE.doorWidth,dh=WEST_CORRIDOR_STYLE.doorHeight;
 const left=z+dw/2,right=z-dw/2,panelEnd=right-.045,panelStart=z-westBayPitch+dw/2+.045;
 const baseEnd=right-.05;
 westPart('west-base-before-'+lab,(westBaseStart+baseEnd)/2,westBaseHeight/2,
  baseEnd-westBaseStart,westBaseHeight,westBaseDepth,westTrim,westFaceX+westBaseDepth/2);
 westBaseStart=left+.05;
 const panelWidth=panelEnd-panelStart,panelZ=(panelStart+panelEnd)/2;
 westPart('west-panel-'+lab,panelZ,1.08,panelWidth,2.16,.023,westCream);
 const leaf=westPart('west-door-'+lab,z,dh/2,dw,dh,.035,westOak,westFaceX+.042);
 leaf.userData.westDoor=lab;
 westPart('west-jamb-left-'+lab,left+.025,1.08,.05,2.16,.052,westTrim);
 westPart('west-jamb-right-'+lab,right-.025,1.08,.05,2.16,.052,westTrim);
 westPart('west-panel-mullion-'+lab,panelStart-.022,1.08,.044,2.16,.037,westTrim);
 // Long, slim vertical window, with a raised oak surround and a dark recess.
 const wz=z-.10,wy=1.45,ww=.17,wh=.98;
 westPart('west-vision-surround-'+lab,wz,wy,ww+.052,wh+.055,.027,westOak,westFaceX+.069);
 westPart('west-vision-recess-'+lab,wz,wy,ww,wh,.012,westTrim,westFaceX+.085);
 westPart('west-vision-glass-'+lab,wz,wy,ww-.015,wh-.015,.009,std({color:westWindowColors[i],roughness:.23,metalness:.12}),westFaceX+.093);
 // Dark lever and round lock toward the cream-panel side of the door.
 westPart('west-door-lock-'+lab,z-.29,1.02,.032,.046,.014,westHardware,westFaceX+.075);
 westPart('west-door-lever-'+lab,z-.235,.94,.15,.025,.035,westHardware,westFaceX+.09);
 for(const yy of [.36,1.12,1.88])westPart('west-door-hinge-'+lab,left-.012,yy,.025,.09,.019,westHardware,westFaceX+.067);
 // Plaque sits on the cream panel, not on the door; gray lower insert as shown.
 const plaqueZ=right-.20;
 const [pc,px]=cvs(112,280);px.fillStyle='#232720';px.fillRect(0,0,112,280);
 px.fillStyle='#dbd8c9';px.fillRect(4,205,104,69);px.fillStyle='#eee9d8';px.font='500 25px Rubik,sans-serif';
 px.textAlign='center';px.fillText(lab,56,183);
 const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.13,.325),std({map:tex(pc),roughness:.72}));
 plaque.name='west-plaque-'+lab;plaque.userData.westFrontage=true;plaque.rotation.y=Math.PI/2;plaque.position.set(westFaceX+.052,1.37,plaqueZ);scene.add(plaque);
}
{
 const d=westBaseDepth,h=westBaseHeight;
 const {west,east,start,end}=WEST_CONNECTOR;
 const wx=X(west),ex=X(east),step=Z(start),mouth=Z(end);
 const restroomJamb=X(640)+.93/2+.05;
 const telephoneLeftJamb=X(TELEPHONE_DOOR_X)-(.95/2+.06);
 const telephoneRightJamb=X(TELEPHONE_DOOR_X)+(.95/2+.06);
 const doorStart=Z(CONNECTOR_DOOR_Z)-(.95/2+.06),doorEnd=Z(CONNECTOR_DOOR_Z)+(.95/2+.06);
 function cornerBase(name,points){
  const profile=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
  const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false}),westTrim);
  mesh.name=name;mesh.rotation.x=-Math.PI/2;scene.add(mesh);
 }
 cornerBase('west-connector-baseboard',[
  [westFaceX,westBaseStart],[westFaceX,step],[wx,step],[wx,mouth],
  [restroomJamb,mouth],[restroomJamb,mouth+d],[wx+d,mouth+d],[wx+d,step+d],
  [westFaceX+d,step+d],[westFaceX+d,westBaseStart]
 ]);
 cornerBase('telephone-corner-baseboard',[
  [ex,doorEnd],[ex,mouth],[telephoneLeftJamb,mouth],[telephoneLeftJamb,mouth+d],
  [ex-d,mouth+d],[ex-d,doorEnd]
 ]);
 box(east-d/S,ELEVATOR_BANK_START,east,planY(doorStart),0,h,westTrim,{collide:false,cam:false}).name='connector-base-before-5.312';
 box(telephoneRightJamb/S+1000,end,820,end+d/S,0,h,westTrim,{collide:false,cam:false}).name='telephone-base-after-5.310';
}
seed=westSavedSeed;


// ---------- CBA atrium-overlook / 5.327 extension ----------
// CBA sheet is rotated 180 degrees relative to GSB in the combined minimap.
// New rooms follow that sheet, with photographs supplying facade details.
const atriumSavedSeed=seed;
const ATRIUM_WING={corridor:[310,994,893,1045],void:[546,1045,893,1498],classroomSpine:[310,1045,354,1498]};
function wingMesh(name,g,mat,x,y,z,cam=false){
 const m=new THREE.Mesh(g,mat);m.name='atrium-'+name;m.userData.atriumWing=true;m.position.set(x,y,z);scene.add(m);if(cam)camBlockers.push(m);return m;
}
function wingBox(name,a,b,c,d,y0,y1,mat,collide=true){
 const x1=X(a),x2=X(c),z1=Z(b),z2=Z(d);
 const m=wingMesh(name,new THREE.BoxGeometry(Math.abs(x2-x1),y1-y0,Math.abs(z2-z1)),mat,(x1+x2)/2,(y0+y1)/2,(z1+z2)/2,collide);
 if(collide)addCollider(Math.min(x1,x2),Math.min(z1,z2),Math.max(x1,x2),Math.max(z1,z2));return m;
}
function wingPart(name,x,y,z,w,h,d,mat,cam=false){return wingMesh(name,new THREE.BoxGeometry(w,h,d),mat,x,y,z,cam);}
function wingPlane(name,x,y,z,w,h,dir,mat){const p=wingMesh(name,new THREE.PlaneGeometry(w,h),mat,x,y,z);p.rotation.y=dir;return p;}
function wingPlaque(name,mx,my,dir,lines,w=.16,h=.36){
 const [c,x]=cvs(200,400);x.fillStyle='#222721';x.fillRect(0,0,200,400);x.fillStyle='#dedbca';x.fillRect(0,315,200,2);
 x.textAlign='left';x.fillStyle='#e9e6d6';x.font='500 30px Rubik,sans-serif';lines.forEach((t,i)=>x.fillText(t,15,65+i*90));
 const d=DIR[dir];return wingPlane(name,X(mx)+d.n[0]*.09,1.38,Z(my)+d.n[1]*.09,w,h,d.r,std({map:tex(c),roughness:.8}));
}
function upholsteryMesh(w,h,d,r,mat){
 const s=new THREE.Shape(),a=-w/2,b=-h/2,c=w/2,e=h/2;
 s.moveTo(a+r,b);s.lineTo(c-r,b);s.quadraticCurveTo(c,b,c,b+r);
 s.lineTo(c,e-r);s.quadraticCurveTo(c,e,c-r,e);
 s.lineTo(a+r,e);s.quadraticCurveTo(a,e,a,e-r);
 s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);
 const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:5});
 g.translate(0,0,-d/2);
 if(mat.map){
  const {position,normal,uv}=g.attributes;
  for(let i=0;i<position.count;i++){
   const u=Math.abs(normal.getX(i))>.7?position.getZ(i):position.getX(i);
   const v=Math.abs(normal.getY(i))>.7?position.getZ(i):position.getY(i);
   uv.setXY(i,u/.19,v/.19);
  }
 }
 return new THREE.Mesh(g,mat);
}

// ---------- CBA 5.336A · Ph.D. Lounge ----------
{
 const {front,back,start,end,door,halfDoor}=PHD_LOUNGE;
 const black=westTrim,teal=std({color:0x35515f,roughness:.85});
 const pale=std({color:0xdcd4bf,roughness:.85}),aluminum=std({color:0x909a98,metalness:.48,roughness:.52});
 const honeyOak=std({map:westOak.map,color:0xdbb088,roughness:.58});
 const glass=std({color:0xd0e2e5,transparent:true,opacity:.085,roughness:.17,side:THREE.DoubleSide,depthWrite:false});
 const part=(name,x,y,z,w,h,d,material)=>wingPart('phd-'+name,x,y,z,w,h,d,material);
 const boxPart=(name,mx,y,my,w,h,d,material)=>part(name,X(mx),y,Z(my),w,h,d,material);
 const plane=(name,mx,y,my,w,h,r,material)=>wingPlane('phd-'+name,X(mx),y,Z(my),w,h,r,material);
 function textPanel(name,mx,y,my,w,h,r,lines,{fill,ink='#f3efe4',font='Arial'}={}){
  const [c,ctx]=cvs(768,Math.round(768*h/w));
  if(fill){ctx.fillStyle=fill;ctx.fillRect(0,0,c.width,c.height);}
  const lineH=c.height/(lines.length+.8);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`600 ${lineH*.68}px ${font}`;
  lines.forEach((line,i)=>ctx.fillText(line,c.width/2,lineH*(i+.9),c.width*.92));
  plane(name,mx,y,my,w,h,r,new THREE.MeshBasicMaterial({map:tex(c),transparent:!fill,depthWrite:!!fill}));
 }
 function footprint(mx,my,w,d){
  addCollider(X(mx)-w/2,Z(my)-d/2,X(mx)+w/2,Z(my)+d/2);
 }
 const fx=X(front),doorStart=door-halfDoor,doorEnd=door+halfDoor,pierA=1104,pierB=1110;
 for(const [a,b,main] of [[1050,doorStart,false],[doorEnd,pierA,false],[pierB,end,true]]){
  const len=(b-a)*S,center=(a+b)/2;
  plane('front-glass',front,1.34,center,len,2.56,-Math.PI/2,glass);
  for(const [y,h,d] of [[.068,.126,.102],[.94,.057,.115],[2.629,.070,.104]]){
   part('front-rail',fx,y,Z(center),d,h,len,black);
  }
  for(const yy of [a,b])boxPart('front-jamb',front,1.34,yy,.092,2.62,.061,black);
  if(main)for(const f of [.24,.50,.76])boxPart('glass-butt-joint',front,1.34,a+(b-a)*f,.025,2.55,.011,aluminum);
  addCollider(fx-.054,Z(a),fx+.054,Z(b));
 }
 wingBox('phd-entrance-pier',front-.95,start,front+2.4,1050,0,H,westCream);
 wingBox('phd-lounge-pier',front-.99,pierA,front+2.9,pierB,0,H,westCream);
 wingBox('phd-pier-teal-return',front+2.9,pierA,front+7.8,pierB,0,H,teal);
 wingBox('phd-glass-header',front-.68,start,front+.77,end,2.66,H,westCream,false);

 // The room stays closed behind the original black-framed glass.
 const doorMeshStart=scene.children.length;
 const leafWidth=(doorEnd-doorStart)*S-.07,leafZ=Z(door);
 for(const side of [-1,1]){
  part('door-stile',fx,1.074,leafZ+side*(leafWidth/2-.031),.060,2.148,.062,black);
 }
 for(const [y,h] of [[.113,.220],[.97,.062],[2.12,.080]])part('door-rail',fx,y,leafZ,.058,h,leafWidth,black);
 plane('door-glass',front,1.17,door,leafWidth-.104,1.89,-Math.PI/2,glass);
 addCollider(fx-.043,Z(doorStart),fx+.043,Z(doorEnd));
 for(const s of [-1,1]){
  part('door-pull',fx+s*.076,1.02,leafZ-.415,.026,.299,.028,black);
  for(const dy of [-.14,.14])part('door-pull-end',fx+s*.052,1.02+dy,leafZ-.415,.073,.031,.028,black);
 }
 boxPart('door-head',front,2.635,door,.111,.076,(doorEnd-doorStart)*S,black);
 boxPart('door-transom-rail',front,2.206,door,.105,.062,(doorEnd-doorStart)*S,black);
 plane('door-transom-glass',front,2.414,door,(doorEnd-doorStart)*S-.077,.354,-Math.PI/2,glass);
 boxPart('door-threshold',front,.018,door,.116,.016,(doorEnd-doorStart)*S,aluminum);
 preserveDoorParts(doorMeshStart,[fx,leafZ],[0,1]);
 boxPart('card-reader',front-.9,1.09,doorStart-.73,.046,.111,.059,black);
 boxPart('reader-light',front-1.27,1.128,doorStart-.73,.007,.014,.038,new THREE.MeshBasicMaterial({color:0xd82934}));
 textPanel('glass-lettering',front-.21,1.95,1067.5,2.13,.333,-Math.PI/2,
  ['PH.D. LOUNGE AND OFFICES','CBA 5.336A']);
 textPanel('student-use-plaque',front-.23,1.44,1057.5,.61,.35,-Math.PI/2,
  ['PHD LOUNGE','PHD STUDENT','USE ONLY'],{fill:'#242426',font:'Georgia'});

 const carpet=carpetTex.clone();
 carpet.repeat.set((back-front)*S/1.35,(end-start)*S/1.35);carpet.needsUpdate=true;
 const floor=plane('carpet',(front+back)/2,.013,(start+end)/2,(back-front)*S,(end-start)*S,0,
  std({map:carpet,color:0xa4aab1,roughness:.98}));
 floor.rotation.x=-Math.PI/2;
 for(const [x,y,w,d] of [[(front+back)/2,start+2.22,(back-front)*S,.041],[(front+back)/2,end-.18,(back-front)*S,.041],[back-.20,(start+end)/2,.042,(end-start)*S]]){
  boxPart('interior-baseboard',x,.064,y,w,.112,d,black);
 }
 const conduit=std({color:0xc5bda9,roughness:.76});
 boxPart('rear-power-raceway',back-.29,.48,1110,.043,.048,(end-start-4)*S,conduit);
 for(const my of [1068,1102,1144]){
  boxPart('rear-raceway-drop',back-.27,1.702,my,.036,2.378,.021,conduit);
  boxPart('rear-outlet',back-.37,.48,my,.054,.084,.070,pale);
 }
 textPanel('rear-lounge-plaque',back-.56,1.72,1073,.46,.278,-Math.PI/2,
  ['PHD LOUNGE','PHD STUDENT','USE ONLY'],{fill:'#272727',font:'Georgia'});
 boxPart('oak-whiteboard-wall',1179,H/2,start+2.13,(back-1117)*S,H,.030,honeyOak);
 boxPart('teal-entry-wall',1124.1,H/2,start+2.42,.98,H,.061,teal);
 const white=std({color:0xe4e7e1,roughness:.49});
 boxPart('whiteboard-frame',1175,1.455,start+2.47,5.73,1.475,.061,aluminum);
 boxPart('whiteboard',1175,1.455,start+2.94,5.66,1.40,.015,white);
 boxPart('marker-tray',1175,.725,start+3.38,5.66,.029,.106,aluminum);
 for(const mx of [1161.5,1188.5])boxPart('whiteboard-seam',mx,1.45,start+3.18,.010,1.40,.013,aluminum);
 const [face,ink]=cvs(256,256);
 ink.fillStyle='#272423';ink.beginPath();ink.arc(128,128,125,0,Math.PI*2);ink.fill();
 ink.fillStyle='#f3ecda';ink.beginPath();ink.arc(128,128,111,0,Math.PI*2);ink.fill();
 ink.fillStyle='#342f28';ink.textAlign='center';ink.textBaseline='middle';ink.font='600 23px Arial';
 for(let i=1;i<=12;i++){
  const theta=i*Math.PI/6;ink.fillText(i,128+87*Math.sin(theta),128-87*Math.cos(theta));
 }
 ink.strokeStyle='#342f28';ink.lineCap='round';ink.lineWidth=7;
 ink.beginPath();ink.moveTo(128,63);ink.lineTo(128,128);ink.lineTo(170,100);ink.stroke();
 plane('clock',1173,2.49,start+3.10,.392,.392,0,new THREE.MeshBasicMaterial({map:tex(face),transparent:true}));
 for(const [i,color] of [0xc45048,0x427185,0x273132].entries()){
  const marker=boxPart('whiteboard-marker',1165+i*2.15,.751,start+3.82,.132,.019,.019,std({color}));
  marker.rotation.z=.05*i;
 }
 const shelfDark=std({color:0x65513a,roughness:.92});
 boxPart('bookshelf-back',1227,1.05,1051,1.02,2.02,.047,shelfDark);
 const books=[0x7496a0,0xb56743,0xbfb7a7,0x555c72,0xac9d5c,0xdedbd0].map(color=>std({color}));
 for(const x of [1220,1234])boxPart('bookshelf-side',x,1.05,1055,.045,2.04,.53,honeyOak);
 for(const y of [.1,.57,1.04,1.51,2.06]){
  boxPart('bookshelf-plank',1227,y,1055,1.01,.042,.53,honeyOak);
  if(y<2)for(let k=0;k<5;k++){
   const h=.19+((k*3+Math.round(y*9))%4)*.028;
   const book=boxPart('book',1222+k*1.54,y+h/2+.025,1055+(k%2)*.4,.098,h,.205,books[k]);
   book.rotation.z=k===4?-.15:0;
  }
 }
 footprint(1227,1055,1.02,.53);

 function round(name,mx,y,my,r,h,mat){
  return wingMesh('phd-'+name,new THREE.CylinderGeometry(r,r,h,32),mat,X(mx),y,Z(my));
 }
 round('entry-table',1133,.738,1064,.45,.057,honeyOak);
 round('entry-table-stem',1133,.367,1064,.054,.69,black);
 part('entry-table-foot',X(1133),.036,Z(1064),.63,.038,.052,black);
 part('entry-table-foot',X(1133),.036,Z(1064),.052,.038,.63,black);
 footprint(1133,1064,.89,.89);
 boxPart('microwave',1134,.918,1063,.39,.30,.48,black);
 boxPart('microwave-front',1131.15,.929,1063,.019,.205,.410,std({color:0x303338,roughness:.35}));
 boxPart('microwave-panel',1130.93,1.004,1061.25,.010,.043,.081,aluminum);
 boxPart('entry-bin',1123,.36,1054,.38,.69,.39,pale);
 boxPart('bin-liner',1123,.705,1054,.405,.043,.413,white);
 boxPart('bin-mouth',1123,.729,1054,.324,.007,.331,black);
 footprint(1123,1054,.395,.40);

 const ping=[1177,1081],w=2.74,d=1.525,tableTop=.762;
 const yellow=std({color:0xcbbc4b,roughness:.68}),tableGray=std({color:0x424749,roughness:.82});
 const tape=std({color:0xded4a2,roughness:.7});
 boxPart('ping-pong-deck',ping[0],tableTop-.036,ping[1],w,.071,d,tableGray);
 const px=X(ping[0]),pz=Z(ping[1]);
 for(const s of [-1,1]){
  part('ping-pong-end-stripe',px+s*(w/2-.018),tableTop+.001,pz,.021,.003,d-.02,tape);
  part('ping-pong-side-stripe',px,tableTop+.001,pz+s*(d/2-.018),w-.022,.003,.018,tape);
  part('ping-pong-net-post',px,tableTop+.087,pz+s*(d/2+.028),.036,.174,.038,black);
  for(const t of [-1,1]){
   part('ping-pong-corner',px+s*(w/2-.047),tableTop-.02,pz+t*(d/2-.046),.104,.046,.104,yellow);
   const leg=part('ping-pong-folding-leg',px+s*1.02,.35,pz+t*.548,.032,.71,.032,black);
   leg.rotation.z=s*.13;
   part('ping-pong-foot',px+s*1.06,.024,pz+t*.548,.051,.047,.049,yellow);
  }
  part('ping-pong-cross-brace',px+s*.88,.36,pz,.034,.031,1.11,black);
 }
 part('ping-pong-center-stripe',px,tableTop+.001,pz,w-.03,.003,.016,tape);
 const [net,ng]=cvs(512,64);
 ng.fillStyle='rgba(29,32,31,.38)';ng.fillRect(0,0,512,64);
 ng.fillStyle='#e1dfcb';ng.fillRect(0,0,512,5);
 ng.fillStyle='#545751';
 for(let i=5;i<512;i+=9)ng.fillRect(i,5,1.3,59);
 for(let i=8;i<64;i+=7)ng.fillRect(0,i,512,1.2);
 wingPlane('phd-ping-pong-net',px,tableTop+.079,pz,d+.044,.152,-Math.PI/2,
  std({map:tex(net),transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 footprint(...ping,w,d);
 boxPart('equipment-cart',1203,.36,1091,.56,.69,.60,honeyOak);
 boxPart('equipment-cart-top',1203,.723,1091,.61,.049,.63,honeyOak);
 for(const [i,color] of [0xa33c37,0x335c79].entries()){
  const paddle=std({color,roughness:.92});
  round('paddle',1202+i*2.15,.771,1089+i*1.7,.071,.017,paddle);
  const handle=boxPart('paddle-handle',1202+i*2.15,.771,1090.5+i*1.7,.03,.020,.115,honeyOak);
  handle.rotation.y=.13-i*.45;
 }
 wingMesh('phd-ping-pong-ball',new THREE.SphereGeometry(.022,12,8),std({color:0xf6a84c}),X(1205.6),.771,Z(1088.5));
 footprint(1203,1091,.61,.63);

 const [cloth,cl]=cvs(128,128);
 cl.fillStyle='#b9ac96';cl.fillRect(0,0,128,128);
 for(let row=0;row<9;row++)for(let col=0;col<9;col++){
  const sx=col*16+(row%2)*8,sy=row*16;
  cl.fillStyle='#e0d6c2';cl.strokeStyle='#938675';cl.lineWidth=1.1;
  cl.beginPath();cl.ellipse(sx+5,sy+6,4.4,5.0,-.22,0,Math.PI*2);cl.fill();cl.stroke();
 }
 const jacquard=std({map:tex(cl.canvas,true),color:0xdfcfbb,roughness:1}),soft=std({color:0xd1c9b5,roughness:.9});
 function armchair(mx,my,angle,w,patterned=false){
  const g=new THREE.Group();g.name=w>1?'phd-loveseat':'phd-lounge-armchair';
  g.position.set(X(mx),0,Z(my));g.rotation.y=angle;
  const d=.76,seatMat=patterned?jacquard:soft;
  for(const [ww,hh,dd,xx,yy,zz,r,m,tilt=0] of [
   [w,.32,d,0,.247,0,.06,soft],[w-.15,.111,.57,0,.444,.034,.051,seatMat],
   [w-.105,.47,.144,0,.625,-.295,.066,seatMat,-.15],
   [.088,.31,.695,-w*.453,.481,0,.039,soft],[.088,.31,.695,w*.453,.481,0,.039,soft]
  ]){
   const mesh=upholsteryMesh(ww,hh,dd,r,m);mesh.position.set(xx,yy,zz);mesh.rotation.x=tilt;g.add(mesh);
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const leg=new THREE.Mesh(new THREE.CylinderGeometry(.031,.027,.094,10),honeyOak);
   leg.position.set(sx*(w/2-.073),.047,sz*.27);g.add(leg);
  }
  scene.add(g);
  const alongX=Math.abs(Math.cos(angle))>.5;
  footprint(mx,my,alongX?w:d,alongX?d:w);
 }
 armchair(1127,1140,Math.PI/2,1.63);
 armchair(1142,1118,0,.78,true);
 armchair(1144,1159,Math.PI,.78,true);
 armchair(1161,1154,-Math.PI/2,.78,true);
 round('coffee-table-top',1147,.465,1140,.43,.052,honeyOak);
 round('coffee-table-stem',1147,.23,1140,.065,.44,black);
 round('coffee-table-foot',1147,.026,1140,.26,.046,black);
 footprint(1147,1140,.86,.86);

 const study=[1200,1129];
 boxPart('study-table',study[0],.737,study[1],.91,.049,2.16,honeyOak);
 for(const x of [-.36,.36])for(const z of [-.95,.95]){
  part('study-leg',X(study[0])+x,.355,Z(study[1])+z,.038,.71,.040,black);
 }
 footprint(...study,.91,2.16);
 for(const my of [1118,1129,1140])for(const s of [-1,1])chair(1200+s*11.4,my,-s*Math.PI/2,false);
 const carrelPanel=std({color:0xa49a88,roughness:.84});
 for(const my of [1149,1162]){
  boxPart('carrel-desk',1236,.759,my,.72,.042,.84,honeyOak);
  boxPart('carrel-back',1241,1.027,my,.047,.59,.84,carrelPanel);
  for(const side of [-1,1])boxPart('carrel-divider',1236,.68,my+side*5.84,.75,1.36,.038,carrelPanel);
  footprint(1236,my,.75,.854);chair(1225,my,Math.PI/2,false);
 }
 for(const [x,y] of [[1134,1073],[1166,1076],[1210,1076],[1134,1130],[1176,1139],[1218,1133]]){
  lightPanel(x,y);
 }
 for(const [x,y] of [[1133,1098],[1175,1077],[1211,1128]]){
  const lamp=new THREE.PointLight(0xffefd8,.59,7.1,1.45);lamp.position.set(X(x),H-.32,Z(y));scene.add(lamp);
 }
}

// Close unmodeled exterior space while opening a continuous route from GSB.
wingBox('north-unmodeled-block-west',145,FINANCE_WEST.lower,310,913,0,H,M.wall);
wingBox('north-unmodeled-block',310,FINANCE_WEST.lower,FINANCE_WEST.returnRecessLeft,925,0,H,M.wall);
wingBox('north-unmodeled-recess-back',FINANCE_WEST.returnRecessLeft,FINANCE_WEST.returnRecessBack,FINANCE_WEST.returnRecessRight,925,0,H,M.wall);
wingBox('north-unmodeled-block',FINANCE_WEST.returnRecessRight,FINANCE_WEST.lower,640,925,0,H,M.wall);
wingBox('service-block',310,925,690,994,0,H,westCream);
function classroomWall(name,wall,a,b,from,to,mat,y1=H,collide=true){
 let start=from;
 for(const {wall:side,y} of CBA_CLASSROOM_BAYS){
  if(side!==wall||y-CLASSROOM_BAY_HALF<from||y+CLASSROOM_BAY_HALF>to)continue;
  wingBox(name,a,start,b,y-CLASSROOM_BAY_HALF,0,y1,mat,collide);
  start=y+CLASSROOM_BAY_HALF;
 }
 wingBox(name,a,start,b,to,0,y1,mat,collide);
}
wingBox('classrooms-west-block',145,1114,271,1498,0,H,westCream);
classroomWall('classrooms-west-partitions',310,271,310,1114,1498,westCream);
wingBox('5322-north-wall',145,913,310,916,0,H,westCream);
wingBox('5322-west-wall',145,916,149,1114,0,H,westCream);
wingBox('5322-east-wall-north',307,916,310,994,0,H,westCream);
classroomWall('5322-east-wall-south',310,307,310,1045,1114,westCream);
wingBox('classrooms-east-block',393,1045,545.25,1428,0,H,westCream);
classroomWall('classrooms-east-partitions',354,354,393,1045,1428,westCream);
wingBox('classrooms-south-block',354,1478,1000,1540,0,H,westCream);
wingBox('classroom-spine-end',145,1498,546,1545,0,H,westCream);
// The glass overlook is a closed barrier to a real lower atrium volume.
addCollider(X(546),Z(1045),X(893),Z(1428));
// The continuous base floor supplies the same terrazzo and UVs throughout the corridor.
// Oak doors use the same real-sized geometry as the corrected GSB door row.
function wingDoor(mx,my,label,dir='s',opts={}){
 const firstMesh=scene.children.length;
 const x=X(mx),z=Z(my),sg=dir==='s'?1:-1,w=opts.double?1.80:.93,h=2.12,face=z+sg*.05;
 wingPart(label+'-head',x,2.16,face,w+.10,.055,.065,westTrim);
 for(const side of [-1,1])wingPart(label+'-jamb',x+side*(w/2+.025),1.08,face,.05,2.16,.065,westTrim);
 const leaves=opts.double?2:1,lw=w/leaves;
 for(let i=0;i<leaves;i++){
  const cx=x-w/2+lw*(i+.5),leaf=wingPart(label+'-leaf',cx,h/2,face,lw-.012,h,.045,westOak);
  leaf.userData.roomLabel=label;
  if(opts.double){
   const pane=std({color:0xaec6cb,roughness:.3});wingPart(label+'-window-frame',cx,1.61,face+sg*.037,.32,.46,.023,westTrim);
   wingPart(label+'-wired-window',cx,1.61,face+sg*.053,.28,.42,.012,pane);
   for(let k=-3;k<=3;k++){const wire=wingPart(label+'-wire',cx+k*.04,1.61,face+sg*.063,.004,.43,.003,westTrim);wire.rotation.z=.22;}
   wingPart(label+'-pushbar',cx,.99,face+sg*.06,lw-.12,.07,.065,westHardware);
  }else{
   wingPart(label+'-lock',cx+sg*.30,1.02,face+sg*.035,.035,.05,.018,westHardware);
   if(opts.pull){
    wingPart(label+'-pull',cx+sg*.29,1.04,face+sg*.08,.025,.27,.028,westHardware);
    for(const yy of [.92,1.16])wingPart(label+'-pull-mount',cx+sg*.29,yy,face+sg*.045,.025,.025,.07,westHardware);
   }else wingPart(label+'-lever',cx+sg*.23,.95,face+sg*.06,.16,.027,.055,westHardware);
  }
 }
 if(opts.plaque!==false)wingPlaque(label+'-plaque',mx+sg*(w/2+.24)/S,my,dir,opts.lines||[label],.16,.40);
 preserveDoorParts(firstMesh,[x,z],[1,0]);
}
wingDoor(332,994,'5.3S8','s',{double:true,lines:['Stair','5.3S8']});
wingDoor(475,994,'5.320','s',{lines:['Electrical','5.320']});
wingDoor(540,994,'5.318','s',{pull:true,lines:['MEN','5.318']});
wingDoor(640,994,'5.314','s',{pull:true,lines:['WOMEN','5.314']});
// Long classroom corridor: closed classroom frontages, without invented interiors.
function spineDoor(my,label,east){
 const firstMesh=scene.children.length;
 const x=X(east?354:310),z=Z(my),sg=east?-1:1;
 wingPart(label+'-side-leaf',x+sg*.035,1.06,z,.045,2.12,.93,westOak).userData.roomLabel=label;
 for(const k of [-1,1])wingPart(label+'-side-jamb',x+sg*.06,1.08,z+k*.49,.065,2.16,.05,westTrim);
 wingPart(label+'-side-head',x+sg*.06,2.16,z,.065,.055,1.03,westTrim);
 wingPart(label+'-side-lever',x+sg*.09,.95,z-.25,.05,.028,.16,westHardware);
 wingPlaque(label+'-side-plaque',east?354:310,my+10,east?'w':'e',[label]);
 preserveDoorParts(firstMesh,[x,z],[0,1]);
}
// These three classroom entrances are built last, clear of glazing.
// Locker I stands against the solid west end of the shared atrium window wall.
wingBox('atrium-east-end-cap',893,1045,893.75,1049,0,H,westCream,false);
const lockerMat=std({color:0x858578,roughness:.68}),lockerDark=std({color:0x333b36,roughness:.65});
for(let col=0;col<7;col++)for(let row=0;row<4;row++){
 const xx=X(548)+.15+col*.30,yy=.13+.24+row*.47,zz=Z(1045)-.16;
 wingPart('locker-I-body',xx,yy,zz,.292,.458,.29,lockerMat);
 wingPart('locker-I-latch',xx+.075,yy+.025,zz-.155,.052,.024,.022,lockerDark);
 wingPart('locker-I-lock',xx+.075,yy-.015,zz-.172,.022,.047,.012,M.bronze);
}
{
 const [c,x]=cvs(240,260);x.fillStyle='#eeeade';x.fillRect(0,0,240,260);x.strokeStyle='#272d29';x.lineWidth=10;x.strokeRect(4,4,232,252);x.fillStyle='#161d18';x.textAlign='center';x.font='500 48px Rubik';x.fillText('Locker',120,74);x.font='500 120px Rubik';x.fillText('I',120,205);
 wingPlane('locker-I-sign',X(564),2.28,Z(1045)-.035,.26,.28,Math.PI,std({map:tex(c)}));
}
// Projects Labs: silver frames, striped glass and one continuous curved soffit.
const labMetal=std({color:0xa8b1ad,metalness:.55,roughness:.35}),frost=std({color:0x8baead,roughness:.42}),stripe=std({color:0xcbded8,transparent:true,opacity:.48,roughness:.5});
const labWallZ=Z(1045),labZ=labWallZ-.035,soffitBottom=2.46;
const labLeft=X(354),labJoint=X(454),labRight=X(540);
const labGlass=std({color:0x637d80,roughness:.23,metalness:.15});
const labSatin=std({color:0xc6c7bb,metalness:.36,roughness:.31});
const labPier=std({color:0x807e70,roughness:.78});
const labDoorGlass=std({color:0xa0bab8,roughness:.35});
function labPrivacyBands(name,x,z,width){
 for(const y of [.64,.79,.94,1.12,1.29,1.45,1.59]){
  wingPlane(name+'-frost-stripe',x,y,z,width,.057,Math.PI,stripe);
 }
}
function labMullion(name,x,width){
 wingPart(name+'-pier',x,soffitBottom/2,labZ-.07,width,soffitBottom,.20,labPier);
 wingPart(name+'-base',x,.065,labZ-.075,width+.012,.13,.21,westTrim);
}
function frostedLabRun(name,left,right){
 const midpoint=(left+right)/2,stileWidth=.044;
 for(const [start,end] of [[left,midpoint],[midpoint,right]]){
  const x=(start+end)/2,width=end-start;
  wingPlane(name+'-glass',x,.85,labZ,width,1.70,Math.PI,frost);
  wingPlane(name+'-upper-glass',x,2.08,labZ,width,.76,Math.PI,labGlass);
  labPrivacyBands(name,x,labZ-.011,width-.04);
  for(const y of [.06,.52,1.11,1.70,2.43])wingPart(name+'-rail',x,y,labZ-.022,width-2*stileWidth,.052,.060,labSatin);
  for(const edge of [start+stileWidth/2,end-stileWidth/2])wingPart(name+'-stile',edge,1.23,labZ-.022,stileWidth,2.46,.060,labSatin);
 }
 labMullion(name,midpoint,.19);
}
function slidingLabDoor(label,planX,left,right,slideSide){
 const firstMesh=scene.children.length;
 const center=X(planX);
 const halfWidth=.56,leafZ=labZ-.115,leafTop=2.34;
 frostedLabRun(label+'-frontage',left,center-halfWidth);
 frostedLabRun(label+'-frontage',center+halfWidth,right);

 const trackX=center+slideSide*halfWidth;
 wingPart(label+'-sliding-track',trackX,2.405,leafZ,4*halfWidth,.105,.132,labSatin);
 wingPart(label+'-guide-channel',trackX,2.355,leafZ-.068,4*halfWidth-.06,.026,.014,westTrim);
 wingPart(label+'-floor-guide',trackX,.017,leafZ,4*halfWidth,.025,.095,labMetal);

 const leafWidth=2*halfWidth-.04;
 const leaf=wingPlane(label+'-leaf',center,.88,leafZ,leafWidth,1.70,Math.PI,labDoorGlass);
 leaf.userData.roomLabel=label;
 wingPlane(label+'-door-upper-glass',center,2.032,leafZ,leafWidth,.604,Math.PI,labGlass);
 labPrivacyBands(label+'-door',center,leafZ-.011,leafWidth-.06);
 for(const side of [-1,1])wingPart(label+'-door-stile',center+side*(leafWidth/2-.025),1.19,leafZ,.05,leafTop,.058,labSatin);
 for(const y of [.055,leafTop-.025])wingPart(label+'-door-rail',center,y,leafZ,leafWidth-.10,.058,.058,labSatin);

 const handleX=center-slideSide*(halfWidth-.17),handleZ=leafZ-.115;
 wingMesh(label+'-pull-bar',new THREE.CylinderGeometry(.021,.021,.76,14),labSatin,handleX,1.10,handleZ);
 for(const y of [.80,1.40]){
  const mount=wingMesh(label+'-pull-mount',new THREE.CylinderGeometry(.013,.013,.12,12),labMetal,handleX,y,handleZ+.060);
  mount.rotation.x=Math.PI/2;
 }
 wingPlaque(label+'-number',planX-slideSide*.77/S,1045,'n',[label],.18,.34);
 preserveDoorParts(firstMesh,[center,leafZ],[1,0]);
 doorAssemblies.at(-1).bounds=[left-center,right-center];
 doorAssemblies.at(-1).halfWidth=halfWidth;
}
slidingLabDoor('5.327',405,labLeft,labJoint,1);
slidingLabDoor('5.326',495,labJoint,labRight,-1);
for(const x of [labLeft,labJoint,labRight])labMullion('projects-lab',x,.24);

// Extrude a single circular segment. Its front bows into the corridor while
// its ends return to the glazing line, matching the soffit in the photos.
const soffitSpan=labRight-labLeft,halfSpan=soffitSpan/2,arcRise=.82;
const arcRadius=(halfSpan*halfSpan+arcRise*arcRise)/(2*arcRise);
function soffitProjection(x){
 const offset=x-halfSpan;
 return .17+arcRise-offset*offset/(arcRadius+Math.sqrt(arcRadius*arcRadius-offset*offset));
}
const soffitShape=new THREE.Shape();
soffitShape.moveTo(0,.09);
soffitShape.lineTo(soffitSpan,.09);
for(let i=48;i>=0;i--){const x=soffitSpan*i/48;soffitShape.lineTo(x,-soffitProjection(x));}
soffitShape.closePath();
const soffitTop=H+.015;
const soffitGeo=new THREE.ExtrudeGeometry(soffitShape,{depth:soffitTop-soffitBottom,bevelEnabled:false});
const soffit=wingMesh('projects-lab-curved-soffit',soffitGeo,std({color:0xd5b62c,roughness:.7}),labLeft,soffitTop,labWallZ);
soffit.rotation.x=Math.PI/2;
for(let i=0;i<8;i++){
 const x=soffitSpan*(i+.5)/8,z=labWallZ-soffitProjection(x)*.56;
 const bezel=wingMesh('projects-lab-light-trim',new THREE.CircleGeometry(.064,20),labSatin,labLeft+x,soffitBottom-.002,z);
 const bulb=wingMesh('projects-lab-downlight',new THREE.CircleGeometry(.046,20),M.light,labLeft+x,soffitBottom-.004,z);
 bezel.rotation.x=bulb.rotation.x=Math.PI/2;
}
{
 const [c,x]=cvs(640,400);x.clearRect(0,0,640,400);x.fillStyle='#eef2e6';x.textAlign='center';x.font='500 54px Rubik';['McCombs','Projects','Labs'].forEach((t,i)=>x.fillText(t,320,105+i*90));
 wingPlane('projects-lab-lettering',X(515),1.14,labZ-.06,.68,.46,Math.PI,
           new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false}));
}
// Window-side study seating: rounded cream tables and blue wheeled chairs.
const seatBlue=std({color:0x157f9e,roughness:.8}),seatBlack=std({color:0x23292b,roughness:.6}),tableCream=std({color:0xe7e6d5,roughness:.45});
function studyChair(x,z,angle){
 const g=new THREE.Group();g.name='atrium-study-chair';g.position.set(x,0,z);g.rotation.y=angle;scene.add(g);
 const part=(w,h,d,xx,yy,zz,m)=>{const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);p.position.set(xx,yy,zz);g.add(p);};
 part(.46,.08,.43,0,.47,0,seatBlue);part(.46,.38,.09,0,.70,-.20,seatBlue);part(.04,.36,.04,0,.25,0,seatBlack);
 for(const s of [-1,1]){part(.04,.20,.04,s*.27,.57,0,seatBlack);part(.05,.04,.29,s*.27,.67,-.01,seatBlack);}
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5,arm=new THREE.Mesh(new THREE.BoxGeometry(.035,.04,.30),seatBlack);arm.position.set(Math.sin(a)*.14,.07,Math.cos(a)*.14);arm.rotation.y=a;g.add(arm);
  const wheel=new THREE.Mesh(new THREE.SphereGeometry(.042,6,4),seatBlack);wheel.position.set(Math.sin(a)*.30,.045,Math.cos(a)*.30);g.add(wheel);}
 addCollider(x-.27,z-.27,x+.27,z+.27);
}
for(const mx of [602,649,696,743,790,837]){
 const x=X(mx),z=Z(1035);
 const top=wingMesh('study-table',new THREE.CylinderGeometry(.46,.46,.045,36),tableCream,x,.745,z);top.scale.z=.75;
 wingMesh('study-table-stem',new THREE.CylinderGeometry(.035,.055,.70,12),seatBlack,x,.37,z);
 wingMesh('study-table-base',new THREE.CylinderGeometry(.29,.29,.035,24),seatBlack,x,.025,z);
 addCollider(x-.43,z-.34,x+.43,z+.34);
 studyChair(x-.66,z,Math.PI/2);studyChair(x+.66,z,-Math.PI/2);
}
// Ceiling fittings, restroom blade signs, clock and stair/exit details.
for(let mx=388;mx<=850;mx+=48){const p=wingMesh('ceiling-panel',new THREE.PlaneGeometry(1.2,.55),M.light,X(mx),H-.018,Z(1019));p.rotation.x=Math.PI/2;}
for(let my=1080;my<1490;my+=55){const p=wingMesh('classroom-ceiling-panel',new THREE.PlaneGeometry(1.1,.55),M.light,X(332),H-.018,Z(my));p.rotation.x=Math.PI/2;}
for(const mx of [370,470,570,670,770,860]){const l=new THREE.PointLight(0xfff6e6,.60,13,1.5);l.name='atrium-corridor-light';l.position.set(X(mx),H-.36,Z(1019));scene.add(l);}
function blade(mx,female){
 const [c,x]=cvs(256,256);x.fillStyle='#f0eddf';x.fillRect(0,0,256,256);x.fillStyle='#20251f';x.beginPath();x.arc(65,46,18,0,7);x.fill();
 if(female){x.beginPath();x.moveTo(65,69);x.lineTo(28,151);x.lineTo(102,151);x.closePath();x.fill();}else x.fillRect(44,73,42,85);
 x.fillRect(44,147,14,62);x.fillRect(73,147,14,62);x.lineWidth=11;x.beginPath();x.arc(171,168,36,.1,Math.PI*1.9);x.stroke();x.beginPath();x.arc(170,73,14,0,7);x.fill();x.fillRect(164,96,12,63);x.fillRect(171,145,36,11);x.fillRect(195,150,11,40);
 for(const side of [-1,1])wingPlane('restroom-blade',X(mx)+side*.022,2.40,Z(998),.38,.38,side*Math.PI/2,std({map:tex(c)}));
 wingPart('restroom-blade-bracket',X(mx),2.42,(Z(994)+Z(998))/2,.04,.40,Z(998)-Z(994),westTrim);
}
blade(540,false);blade(640,true);
{
 const [c,x]=cvs(384,384);x.fillStyle='#e3dbc0';x.beginPath();x.arc(192,192,177,0,7);x.fill();x.strokeStyle='#30362d';x.lineWidth=15;x.stroke();x.fillStyle='#30362d';x.font='700 28px Rubik';x.textAlign='center';x.textBaseline='middle';
 for(let i=1;i<=12;i++){const a=i*Math.PI/6;x.fillText(String(i),192+Math.sin(a)*140,192-Math.cos(a)*140);}
 x.lineWidth=8;x.beginPath();x.moveTo(192,192);x.lineTo(139,119);x.moveTo(192,192);x.lineTo(269,251);x.stroke();
 const m=new THREE.MeshBasicMaterial({map:tex(c),transparent:true});for(const side of [-1,1])wingPlane('corridor-clock',X(510)+side*.015,2.20,Z(1001),.40,.40,side*Math.PI/2,m);
}
{
 const [c,x]=cvs(512,180);x.fillStyle='#f5f1e8';x.fillRect(0,0,512,180);x.fillStyle='#d41c21';x.font='700 130px Rubik';x.textAlign='center';x.fillText('EXIT',256,140);
 wingPlane('stair-exit-sign',X(355),2.53,Z(994)+.11,.48,.17,0,new THREE.MeshBasicMaterial({map:tex(c)}));
 wingPart('fire-alarm',X(388),1.22,Z(994)+.10,.12,.18,.06,std({color:0xb71c25}));
 wingPart('fire-alarm-white-label',X(388),1.25,Z(994)+.135,.08,.035,.008,westCream);
 wingPart('fire-cabinet',X(428),1.25,Z(994)+.09,.29,.77,.07,westCream);
 wingPart('fire-cabinet-glass',X(428),1.25,Z(994)+.135,.17,.63,.01,std({color:0x725b4d,roughness:.25}));
 wingPart('fire-extinguisher-red',X(428),1.20,Z(994)+.145,.08,.40,.01,std({color:0xb61d21}));
 const bin=wingMesh('stair-recycling-bin',new THREE.CylinderGeometry(.22,.22,.75,24),std({color:0x245679,roughness:.55}),X(388),.375,Z(1000));addCollider(bin.position.x-.23,bin.position.z-.23,bin.position.x+.23,bin.position.z+.23);
 wingPlaque('atrium-corridor-label',690,1045,'n',['5.300','Corridor'],.15,.40);
}
seed=atriumSavedSeed;

// ---------- 5.322 lounge: photograph-led finishes and furnishings ----------
// Room footprint follows the plan; furniture positions are an approximation.
{
const loungeSeed=seed,loungeMeshStart=scene.children.length,loungeColliderStart=colliders.length;
const loungeRed=std({color:0xb45848,roughness:.78}),loungeWhite=std({color:0xe4e2d8,roughness:.8});
const sage=std({color:0x768e81}),sageReveal=std({color:0x91aa9b}),windowBronze=std({color:0x302b28,roughness:.48});
const returnPaint=std({color:0x777785}),returnReveal=std({color:0x92929e});
const loungeWood=std({color:0x54392c,roughness:.53}),loungeTeal=std({color:0x6e9291,roughness:.76});
const deskTop=std({color:0x4d5356,roughness:.44}),deskGlass=std({color:0xa3c6d3,transparent:true,opacity:.83,roughness:.58});
const stoolFrame=std({color:0x9a9c94,metalness:.4,roughness:.47});
// Staggered rectangular vinyl tiles; the metal threshold marks the real finish change.
const [lc,lx]=cvs(768,768);const tileColors=['#b9b3a0','#c7c0aa','#aaa99c','#d1c9b1','#bab9ac'];
for(let row=0;row<12;row++)for(let col=-1;col<7;col++){
 const xx=col*128+(row%2)*64,yy=row*64;lx.fillStyle=tileColors[Math.floor(rnd()*tileColors.length)];lx.fillRect(xx,yy,128,64);
 for(let k=0;k<30;k++){lx.fillStyle='rgba(90,85,72,.09)';lx.fillRect(xx+rnd()*128,yy+rnd()*64,10+rnd()*30,.6);}
}
const ltex=tex(lc,true);ltex.repeat.set(3,4);
const lfloor=wingMesh('5322-tile-floor',new THREE.PlaneGeometry(161*S,198*S),std({map:ltex,roughness:.35}),X(229.5),.012,Z(1096));lfloor.rotation.x=-Math.PI/2;
// Recessed windows along the sage wall and the gray wall behind the banquette.
const wallDepth=.23,head=2.56;
function loungeOutlook(aperture,onReturn){
 const [view,ink]=cvs(256,512);
 const sky=ink.createLinearGradient(0,0,0,512);
 sky.addColorStop(0,'#c9def0');sky.addColorStop(.44,'#faf4e9');sky.addColorStop(1,'#d0c5b9');
 ink.fillStyle=sky;ink.fillRect(0,0,256,512);
 if(onReturn){
  const edge=[-38,8,64,-82,39][aperture],top=[171,23,86,105,190][aperture];
  ink.fillStyle='#afc3d4';ink.fillRect(edge,top,191,512-top);
  for(let col=0;col<9;col++)for(let y=top+9;y<512;y+=19){
   ink.fillStyle=(col+y)%3?'#829eb7':'#9ab7cc';ink.fillRect(edge+col*21+4,y,15,14);
  }
  ink.fillStyle='#ece9e4';ink.beginPath();ink.moveTo(0,417-aperture*15);ink.lineTo(256,393-aperture*8);
  ink.lineTo(256,512);ink.lineTo(0,512);ink.fill();
  return new THREE.MeshBasicMaterial({map:tex(view)});
 }
 const tower=[-92,100,269,198,-75,82][aperture];
 ink.fillStyle='#93aaba';ink.fillRect(tower,80,64,285);
 ink.fillStyle='#a7bac6';ink.fillRect(tower+55,80,14,285);
 ink.fillStyle='#b7c9d2';
 for(let row=88;row<330;row+=12)ink.fillRect(tower+5,row,53,2);
 const roof=[155,208,222,198,174,227][aperture];
 ink.fillStyle='#d5c9c0';ink.beginPath();ink.moveTo(0,roof);ink.lineTo(256,roof+29);ink.lineTo(256,512);ink.lineTo(0,512);ink.fill();
 ink.fillStyle='#c5b8b0';
 for(let row=roof+36;row<512;row+=57){ink.fillRect(0,row,256,1);ink.fillRect((row+aperture*19)%155,row,1,57);}
 if(aperture===3){
  ink.fillStyle='#8899a6';ink.fillRect(30,330,82,115);ink.fillRect(126,330,75,115);
  ink.fillStyle='#d2d7d9';ink.fillRect(30,371,171,7);
 }
 return new THREE.MeshBasicMaterial({map:tex(view)});
}
const blindRail=std({color:0xadaa9a,roughness:.58});
function loungeWindowWall(prefix,wall,start,end,windows,drops,sill,openingWidth,paint,reveal,onReturn){
 const name=part=>prefix+part;
 const part=(label,offset,y,at,w,h,d,mat)=>onReturn
  ?wingPart(name(label),at,y,wall+offset,w,h,d,mat)
  :wingPart(name(label),wall+offset,y,at,d,h,w,mat);
 const pane=(label,offset,y,at,w,h,mat)=>onReturn
  ?wingPlane(name(label),at,y,wall+offset,w,h,0,mat)
  :wingPlane(name(label),wall+offset,y,at,w,h,Math.PI/2,mat);
 const band=(label,a,b,low,high)=>part('window-wall-'+label,wallDepth/2,(low+high)/2,(a+b)/2,b-a,high-low,wallDepth,paint);
 band('below',start,end,0,sill);
 band('above',start,end,head,H);
 let pierStart=start;
 for(const at of windows){
  band('pier',pierStart,at-openingWidth/2,sill,head);
  pierStart=at+openingWidth/2;
 }
 band('pier',pierStart,end,sill,head);
 const trimStart=onReturn?start:start+wallDepth+.018;
 part('window-baseboard',wallDepth+.009,.065,(trimStart+end)/2,end-trimStart,.13,.018,westTrim);

 const frameCenter=(sill+head)/2,frameHeight=head-sill,frameWidth=openingWidth-.048;
 for(const [i,at] of windows.entries()){
  pane('window-daylight',.025,frameCenter,at,frameWidth,frameHeight,loungeOutlook(i,onReturn));
  for(const side of [-1,1]){
   part('window-reveal',wallDepth/2,frameCenter,at+side*(openingWidth/2-.012),.024,frameHeight,wallDepth,reveal);
   part('window-jamb',.065,frameCenter,at+side*(frameWidth/2-.021),.042,frameHeight,.065,windowBronze);
   part('window-frame-rail',.065,frameCenter+side*(frameHeight/2-.024),at,frameWidth-.084,.048,.065,windowBronze);
  }
  part('window-sill',.128,sill+.013,at,openingWidth,.026,.26,reveal);
  part('window-head',wallDepth/2,head-.011,at,openingWidth,.022,wallDepth,reveal);
  part('window-sash',.069,sill+frameHeight*.64,at,frameWidth-.084,.025,.067,windowBronze);

  const blindTop=head-.065,blindWidth=frameWidth-.064;
  const drop=drops[i]*(frameHeight-.14),tilt=!onReturn&&i===0?.075:0;
  const stacked=drop<.25,pitch=stacked?.010:.028;
  const [blind,ink]=cvs(256,512),unit=blind.height/(drop+tilt),offset=tilt*unit;
  const slatHeight=(onReturn?.68:i===5?.48:.78)*pitch*unit;
  for(let level=.006;level<drop;level+=pitch){
   const base=level*unit;
   const finish=ink.createLinearGradient(0,base,256,base+offset+slatHeight);
   finish.addColorStop(0,'#a29e93');finish.addColorStop(.35,'#dedace');finish.addColorStop(1,'#bcb6a7');
   ink.fillStyle=finish;ink.beginPath();ink.moveTo(0,base);ink.lineTo(256,base+offset);
   ink.lineTo(256,base+offset+slatHeight);ink.lineTo(0,base+slatHeight);ink.fill();
  }
  ink.fillStyle='#d0cbbf';
  for(const col of [43,208])ink.fillRect(col,0,2,drop*unit+offset*col/256);
  const slats=std({map:tex(blind),transparent:true,depthWrite:false,roughness:.78});
  pane('window-blinds',.13,blindTop-(drop+tilt)/2,at,blindWidth,drop+tilt,slats);
  part('blind-headrail',.13,blindTop+.008,at,blindWidth+.02,.045,.073,blindRail);
  const rail=part('blind-bottom-rail',.13,blindTop-drop-tilt/2,at,blindWidth,.026,.047,blindRail);
  if(tilt)rail.rotation.x=-Math.atan2(tilt,blindWidth);
  if(stacked)part('blind-wand',.144,1.91,at+blindWidth*.43,.011,1.10,.011,blindRail);
 }
}
const northWallZ=Z(997);
addCollider(X(149),northWallZ,X(149)+wallDepth,Z(1195));
addCollider(X(149),northWallZ,X(310),northWallZ+wallDepth);
loungeWindowWall('5322-',X(149),northWallZ,Z(1195),[1016,1047,1078,1109,1140,1171].map(Z),[.10,.085,.92,.60,.50,.87],.60,.98,sage,sageReveal,false);
loungeWindowWall('5322-return-',northWallZ,X(149)+wallDepth,X(307),[169,199,229,259,289].map(X),[.80,.36,.91,.85,.97],.86,1.03,returnPaint,returnReveal,true);

// The exposed deck and suspended ceiling islands continue across both window walls.
const deck=std({color:0x20232b,roughness:.95}),trayEdge=std({color:0x777983,roughness:.72});
const [raft,ink]=cvs(384,384);
ink.fillStyle='#dedde0';ink.fillRect(0,0,384,384);
ink.strokeStyle='#acacb4';ink.lineWidth=2;
for(let i=0;i<=4;i++){ink.beginPath();ink.moveTo(i*96,0);ink.lineTo(i*96,384);ink.stroke();}
for(let i=0;i<=3;i++){ink.beginPath();ink.moveTo(0,i*128);ink.lineTo(384,i*128);ink.stroke();}
const raftFace=std({map:tex(raft),roughness:.85});
wingBox('5322-dark-ceiling',149,997,307,1195,2.873,2.91,deck,false);
for(const [column,mx] of [177,229,281].entries())for(const [row,my] of [1021,1071,1121,1171].entries()){
 const x=X(mx),z=Z(my),w=3.18,d=2.91;
 wingPart('5322-acoustic-raft',x,2.747,z,w,.112,d,trayEdge);
 wingPlane('5322-acoustic-tiles',x,2.689,z,w-.020,d-.020,0,raftFace).rotation.x=Math.PI/2;
 for(const side of [-1,1])wingPart('5322-raft-hanger',x+side*1.31,2.836,z+side*1.13,.015,.071,.015,westHardware);
 if((column+row)%3!==1){
  wingPart('5322-linear-light',x,2.642,z,w-.12,.027,.026,M.light);
  for(const side of [-1,1])wingPart('5322-cross-light',x,2.642,z+side*(d/2-.047)/2,.026,.027,d/2-.073,M.light);
 }else{
  wingPart('5322-raft-vent',x+.38,2.679,z-.45,.39,.019,.43,labMetal);
  for(let i=-3;i<=3;i++)wingPart('5322-raft-vent-slot',x+.38+i*.047,2.666,z-.45,.014,.009,.34,deck);
 }
}
// Broad worktops with dark wood end panels, frosted desk screens and high chairs.
function loungeStool(mx,my,heading){
 const x=X(mx),z=Z(my),chair=new THREE.Group();
 chair.name='atrium-5322-study-stool';chair.position.set(x,0,z);chair.rotation.y=heading;scene.add(chair);
 const seat=upholsteryMesh(.43,.41,.052,.055,loungeTeal);
 seat.position.set(0,.72,.01);seat.rotation.x=-Math.PI/2;chair.add(seat);
 const back=upholsteryMesh(.42,.28,.035,.05,loungeWhite);
 back.position.set(0,.95,-.188);back.rotation.x=.12;chair.add(back);
 function tube(from,to,mat){
  const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),axis=b.clone().sub(a);
  const leg=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,axis.length(),8),mat);
  leg.position.copy(a).addScaledVector(axis,.5);leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());chair.add(leg);
 }
 for(const side of [-1,1]){
  tube([side*.22,.025,.21],[side*.158,.72,.15],stoolFrame);
  tube([side*.23,.025,-.24],[side*.17,1.055,-.206],stoolFrame);
  tube([side*.20,.28,-.204],[side*.199,.28,.187],stoolFrame);
  tube([side*.196,.749,-.192],[side*.192,.921,-.177],loungeWhite);
 }
 tube([-.196,.749,-.192],[.196,.749,-.192],loungeWhite);
 tube([-.20,.28,.187],[.20,.28,.187],stoolFrame);
 addCollider(x-.247,z-.247,x+.247,z+.247);
}
for(const yy of [1042,1142]){
 wingBox('5322-study-island',184,yy-9.5,234,yy+9.5,1.015,1.066,loungeWood);
 wingBox('5322-study-island-worktop',184.2,yy-9.3,233.8,yy+9.3,1.065,1.079,deskTop,false);
 for(const xx of [184.2,232.6])wingBox('5322-island-end-panel',xx,yy-8.9,xx+1.1,yy+8.9,.02,1.015,loungeWood,false);
 wingBox('5322-island-center-panel',185.3,yy-.65,232.6,yy+.65,.30,1.015,loungeWood,false);
 for(const xx of [192.6,209,225.4]){
  wingPart('5322-frosted-divider',X(xx),1.31,Z(yy),1.052,.435,.017,deskGlass);
  for(const shift of [-.405,.405]){
   wingPart('5322-divider-foot',X(xx)+shift,1.091,Z(yy),.071,.024,.13,stoolFrame);
   wingPart('5322-divider-clamp',X(xx)+shift,1.125,Z(yy),.039,.078,.041,westHardware);
  }
 }
 for(const xx of [190,208.5,227])for(const side of [-1,1])loungeStool(xx,yy+side*14.7,side===1?Math.PI:0);
}

wingBox('5322-window-counter',152.4,1029,160.5,1187,1.015,1.071,loungeWood);
for(const yy of [1030,1062,1094,1126,1158,1186]){
 wingPart('5322-counter-leg',X(159.3),.51,Z(yy),.043,1,.045,stoolFrame);
 wingPart('5322-counter-bracket',X(155.9),.988,Z(yy),.48,.038,.044,stoolFrame);
}
for(const yy of [1035,1050,1083,1107,1141,1168])loungeStool(166,yy,-Math.PI/2);
// The north banquette has a coral seat, patterned upholstery and outlets in the apron.
const [fabric,cloth]=cvs(512,256);
cloth.fillStyle='#c6bba7';cloth.fillRect(0,0,fabric.width,fabric.height);
const fabricColors=['#bb7169','#dcc164','#bcb57b','#e5d2b8','#838992','#c58e80','#d8c9a6'];
for(let row=0;row<6;row++)for(let col=-1;col<12;col++){
 const x=col*47+(row%2)*14,y=row*43;
 cloth.fillStyle=fabricColors[Math.floor(rnd()*fabricColors.length)];
 cloth.beginPath();
 if(cloth.roundRect)cloth.roundRect(x+1,y+1,46,42,[12,7,10,7]);
 else cloth.rect(x+1,y+1,46,42);
 cloth.fill();
}
for(let i=0;i<1600;i++){
 cloth.fillStyle=i%2?'rgba(255,250,238,.16)':'rgba(52,47,39,.12)';
 cloth.fillRect(rnd()*fabric.width,rnd()*fabric.height,1+rnd()*2,1);
}
const fabricTile=tex(fabric,true);fabricTile.repeat.set(.44,.85);
const patterned=std({map:fabricTile,roughness:.98});
const benchLeft=X(156),benchRight=X(302),benchBack=northWallZ+.245,benchFront=northWallZ+.84;
const seatSpan=(benchRight-benchLeft)/6;
wingPart('5322-banquette-plinth',(benchLeft+benchRight)/2,.081,benchBack+.246,benchRight-benchLeft,.132,.492,westTrim);
for(let i=0;i<6;i++){
 const x=benchLeft+seatSpan*(i+.5),width=seatSpan-.018;
 const apron=upholsteryMesh(width,.235,.535,.025,patterned);
 apron.name='atrium-5322-banquette-apron';apron.position.set(x,.264,benchBack+.277);scene.add(apron);
 const seat=upholsteryMesh(width,.569,.104,.038,loungeRed);
 seat.name='atrium-5322-banquette-seat';seat.position.set(x,.435,(benchBack+benchFront)/2);seat.rotation.x=-Math.PI/2;scene.add(seat);
 const back=upholsteryMesh(width,.423,.108,.031,patterned);
 back.name='atrium-5322-banquette-back';back.position.set(x,.662,benchBack+.084);back.rotation.x=-.080;scene.add(back);
 if(i%2===1){
  wingPart('5322-banquette-outlet',x,.24,benchBack+.555,.16,.057,.018,westTrim);
  for(const side of [-1,1])wingPart('5322-banquette-socket',x+side*.038,.24,benchBack+.566,.026,.029,.004,westHardware);
 }
}
addCollider(benchLeft,benchBack,benchRight,benchFront);

const cafeTop=std({color:0xc1cdd0,roughness:.52}),swivelFabric=std({color:0xc4bcb1,roughness:.98});
const [meshCanvas,meshInk]=cvs(128,128);
meshInk.fillStyle='#a6a5a2';meshInk.fillRect(0,0,128,128);
meshInk.fillStyle='#bbb9b5';
for(let i=0;i<128;i+=4){meshInk.fillRect(0,i,128,1);meshInk.fillRect(i,0,1,128);}
const swivelMesh=std({map:tex(meshCanvas,true),roughness:.95});
const swivel=new THREE.Group();swivel.name='atrium-5322-task-chair';
const cushion=upholsteryMesh(.463,.441,.063,.061,swivelFabric);
cushion.position.y=.466;cushion.rotation.x=-Math.PI/2;swivel.add(cushion);
const shell=upholsteryMesh(.466,.314,.040,.054,stoolFrame);
shell.position.set(0,.742,-.195);shell.rotation.x=-.15;swivel.add(shell);
for(const side of [-1,1]){
 const back=upholsteryMesh(.404,.250,.009,.041,swivelMesh);
 back.position.set(0,.742,-.195+side*.025);back.rotation.x=-.15;swivel.add(back);
 const arm=new THREE.CatmullRomCurve3([[.195,.46,-.15],[.234,.58,-.10],[.254,.627,.052],[.223,.62,.162]]
  .map(([x,y,z])=>new THREE.Vector3(x*side,y,z)));
 swivel.add(new THREE.Mesh(new THREE.TubeGeometry(arm,12,.016,8,false),stoolFrame));
}
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.044,.37,12),stoolFrame);
stem.position.y=.247;swivel.add(stem);
for(let i=0;i<5;i++){
 const angle=i*Math.PI*2/5,sin=Math.sin(angle),cos=Math.cos(angle);
 const spoke=new THREE.Mesh(new THREE.BoxGeometry(.041,.039,.259),stoolFrame);
 spoke.position.set(sin*.131,.070,cos*.131);spoke.rotation.y=angle;swivel.add(spoke);
 const caster=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.039,12),westTrim);
 caster.position.set(sin*.263,.034,cos*.263);caster.rotation.z=Math.PI/2;swivel.add(caster);
}
function placeSwivel(x,z,rotation){
 const chair=swivel.clone();chair.position.set(x,.013,z);chair.rotation.y=rotation;scene.add(chair);
 addCollider(x-.287,z-.287,x+.287,z+.287);
}
const cafeZ=northWallZ+1.15;
for(const mx of [175,215,255,292]){
 const x=X(mx),top=upholsteryMesh(1.09,.67,.044,.082,cafeTop);
 top.name='atrium-5322-banquette-table';top.position.set(x,.726,cafeZ);top.rotation.x=-Math.PI/2;scene.add(top);
 wingMesh('5322-banquette-table-stem',new THREE.CylinderGeometry(.036,.048,.66,16),stoolFrame,x,.362,cafeZ);
 wingMesh('5322-banquette-table-base',new THREE.CylinderGeometry(.233,.25,.030,24),westTrim,x,.03,cafeZ);
 addCollider(x-.545,cafeZ-.335,x+.545,cafeZ+.335);
 placeSwivel(x+.20,cafeZ+.64,Math.PI-.17);
 if(mx!==175)placeSwivel(x-.85,cafeZ+.19,Math.PI/2+.20);
}
const loungeShift=Z(1019)-Z(1100);
for(const mesh of scene.children.slice(loungeMeshStart))mesh.position.z+=loungeShift;
for(const c of colliders.slice(loungeColliderStart)){c.minZ+=loungeShift;c.maxZ+=loungeShift;}
seed=loungeSeed;
}

// The user's four map cones define the orientations: red tunnel on the
// north/south classroom axis; lounge on its west and atrium corridor on its east.
{
const saved=seed,red=std({color:0xcb4c31,roughness:.62}),gold=std({color:0xebc72c,roughness:.7});
const oldExitSign=scene.children.find(o=>o.name==='atrium-stair-exit-sign');if(oldExitSign)scene.remove(oldExitSign);
const tile=scene.children.find(o=>o.name==='atrium-5322-tile-floor').material;
function corridorTiles(a,b){const p=wingMesh('photo-classroom-tiles',new THREE.PlaneGeometry(44*S,(b-a)*S),tile,X(332),.014,(Z(a)+Z(b))/2);p.rotation.x=-Math.PI/2;}
corridorTiles(1045,1498);
// Red tunnel at the junction. Its side walls run along the corridor, rather
// than across the lounge. They sit on the existing collision boundaries.
for(const xx of [310,354]){
 wingBox('photo-red-tunnel-wall',xx-.7,1045,xx+.7,1090,0,H,red,false);
 wingBox('photo-red-tunnel-base',xx-1,1045,xx+1,1090,0,.13,westTrim,false);
}
for(const yy of [1045,1090])wingBox('photo-red-tunnel-header',309,yy-.6,355,yy+.6,2.43,H,red,false);
const wood=std({color:0xae8150,roughness:.65});
for(let yy=1046;yy<1090;yy+=.8)wingPart('photo-red-soffit-slat',X(332),2.42,Z(yy),3.08,.055,.032,wood);
wingBox('photo-red-soffit-dark',310,1045,354,1090,2.46,2.50,westTrim,false);
// The wood-clad column and the red return reduce the lounge mouth to half
// the width of the atrium corridor beyond them.
{
 const [,hallNorth,,hallSouth]=ATRIUM_WING.corridor;
 const inset=(hallSouth-hallNorth)/4,openingNorth=hallNorth+inset,openingSouth=hallSouth-inset;
 const front=302,back=315,baseHeight=.105;
 const portalSeed=seed;
 const [woodCanvas,grain]=cvs(1024,1024);
 grain.fillStyle='#a17447';grain.fillRect(0,0,1024,1024);
 const grainColors=['#684229','#805533','#c49e69','#ddbc87','#95623c','#aa7c4d'];
 for(let i=0;i<380;i++){
  const x0=-120+rnd()*1030,y0=rnd()*1024,length=70+rnd()*580,width=1+rnd()*12;
  const frequency=.005+rnd()*.013,phase=rnd()*6.28;
  const wave=x=>y0+Math.sin(x*frequency+phase)*6+Math.sin(x*.026+phase)*2;
  grain.fillStyle=grainColors[i%grainColors.length];grain.beginPath();grain.moveTo(x0,wave(x0));
  for(let x=x0+18;x<x0+length;x+=18)grain.lineTo(x,wave(x)-width*Math.sin((x-x0)/length*Math.PI));
  grain.lineTo(x0+length,wave(x0+length));
  for(let x=x0+length-18;x>x0;x-=18)grain.lineTo(x,wave(x)+width*Math.sin((x-x0)/length*Math.PI));
  grain.fill();
 }
 for(let row=0;row<10;row++){
  const y=row*103,split=[275,690,465,812][row%4];
  grain.fillStyle='rgba(70,40,26,.55)';grain.fillRect(0,y,1024,2);grain.fillRect(split,y,1.5,103);
  grain.fillStyle='rgba(255,222,161,.34)';grain.fillRect(0,y+2,1024,1);
 }
 const tiger=std({map:tex(woodCanvas),roughness:.44});
 const [plaster,stucco]=cvs(512,512);
 stucco.fillStyle='#b75c4b';stucco.fillRect(0,0,512,512);
 for(let i=0;i<650;i++){
  const x=rnd()*550-20,y=rnd()*550-20;
  stucco.strokeStyle=i%2?'rgba(249,168,135,.075)':'rgba(129,56,41,.085)';stucco.lineWidth=1+rnd()*12;
  stucco.beginPath();stucco.moveTo(x,y);stucco.quadraticCurveTo(x+41,y-35,x+66,y+18);stucco.stroke();
 }
 const redReturn=std({map:tex(plaster),roughness:.35});
 wingBox('5322-entry-wood-column',front,hallNorth,back,openingNorth,baseHeight,H,tiger);
 wingBox('5322-entry-red-return',front,openingSouth,back,hallSouth,baseHeight,H,redReturn);
 for(const [name,a,b] of [['column',hallNorth,openingNorth],['return',openingSouth,hallSouth]]){
  wingBox('5322-entry-'+name+'-base',front,a,back,b,0,baseHeight,westTrim,false);
 }
 const depth=Z(openingSouth)-Z(openingNorth),cx=X(310);
 // Park both glazed leaves inside the lounge, clear of the central passage.
 const leafWidth=depth/2-.018;
 for(const edge of [Z(openingNorth)+.027,Z(openingSouth)-.027]){
  glassLeaf(cx-leafWidth/2,edge,leafWidth,.054);
  addCollider(cx-leafWidth,edge-.035,cx,edge+.035);
 }
 wingBox('5322-portal-head',309.35,openingNorth,310.65,openingSouth,2.11,H,westTrim,false);
 wingBox('5322-threshold',309.05,openingNorth,310.95,openingSouth,.013,.026,labMetal,false);
 wingBox('5322-threshold-seam',309.56,openingNorth,309.69,openingSouth,.026,.028,westTrim,false);
 for(const [z,side] of [[hallNorth+4.7,'wood'],[openingSouth+5.9,'red']]){
  wingPart('5322-'+side+'-wall-switch',X(front)-.009,1.05,Z(z),.018,.111,.073,westCream);
  wingPart('5322-'+side+'-switch-toggle',X(front)-.021,1.05,Z(z),.015,.032,.019,labSatin);
 }

 const binX=X(front)-.265,binZ=Z(hallNorth+4.8),binW=.73,binD=.48;
 wingPart('5322-recycling-cabinet',binX,.301,binZ,binD,.575,binW,seatBlack);
 wingPart('5322-recycling-lid',binX,.603,binZ,binD+.028,.039,binW+.024,westTrim);
 const [lid,holes]=cvs(256,384);
 holes.fillStyle='#343a3f';holes.fillRect(0,0,lid.width,lid.height);
 holes.fillStyle='#151a20';holes.beginPath();holes.ellipse(126,99,36,44,0,0,Math.PI*2);holes.fill();
 holes.beginPath();holes.ellipse(126,295,25,63,0,0,Math.PI*2);holes.fill();
 holes.font='500 16px Arial';holes.textAlign='center';holes.fillStyle='#d1d2cc';
 holes.fillText('CANS',126,31);holes.fillText('PAPER',126,205);
 wingPlane('5322-recycling-labels',binX,.624,binZ,binD,binW,0,std({map:tex(lid)})).rotation.x=-Math.PI/2;
 addCollider(binX-binD/2,binZ-binW/2,binX+binD/2,binZ+binW/2);

 const [exitCanvas,exitInk]=cvs(384,160);
 exitInk.fillStyle='#dedbd8';exitInk.fillRect(0,0,384,160);exitInk.fillStyle='#e02b22';
 exitInk.font='700 105px Rubik';exitInk.textAlign='center';exitInk.fillText('‹ EXIT',192,116);
 wingPart('5322-entry-exit-housing',X(310.8),2.681,Z(1018),.092,.181,.446,labSatin);
 wingPlane('5322-entry-exit-face',X(310.8)-.048,2.681,Z(1018),.418,.158,-Math.PI/2,
           new THREE.MeshBasicMaterial({map:tex(exitCanvas)}));
 const [arrow,arrowInk]=cvs(192,192);
 arrowInk.fillStyle='#f0ede4';arrowInk.fillRect(0,0,192,192);arrowInk.strokeStyle='#292c29';
 arrowInk.lineWidth=9;arrowInk.strokeRect(5,5,182,182);arrowInk.fillStyle='#292c29';
 arrowInk.font='700 99px Arial';arrowInk.textAlign='center';arrowInk.fillText('→',96,127);
 wingPlane('5322-entry-wayfinding',X(318),2.53,Z(openingNorth+1),.30,.30,-Math.PI/2,new THREE.MeshBasicMaterial({map:tex(arrow)}));
 for(const mx of [320,334,350,366]){
  const light=wingMesh('5322-entry-downlight',new THREE.CircleGeometry(.096,24),M.light,X(mx),H-.019,Z(1018.25));
  light.rotation.x=Math.PI/2;
 }
 // Keep the concrete portals' texture sequence after replacing the wood decal.
 seed=(portalSeed+Math.imul(760,0x6D2B79F5))|0;
}
// The concrete headers reach the ceiling and are part of the surrounding wall.
const [concreteCanvas,concreteInk]=cvs(256,256);
concreteInk.fillStyle='#a6a198';concreteInk.fillRect(0,0,256,256);
for(let i=0;i<4200;i++){
 concreteInk.fillStyle=i%2?'rgba(79,75,71,.045)':'rgba(241,233,221,.10)';
 concreteInk.fillRect(rnd()*256,rnd()*256,.6+rnd()*1.2,.6+rnd()*1.2);
}
const concreteTexture=tex(concreteCanvas,true);concreteTexture.repeat.setScalar(.65);
const concrete=std({map:concreteTexture,roughness:.93,metalness:0});
function concretePortal(name,my,sloped=false){
 const a=309.7,b=354.3,low=315,high=343.2;
 const highAtHead=sloped?341.5:high;
 const lowY=sloped?2.49:2.53,highY=sloped?2.31:lowY;
 const outline=[[a,0],[low,0],[low,lowY],[highAtHead,highY],[high,0],[b,0],[b,H+.003],[a,H+.003]];
 const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2((x-a)*S,y)));
 const depth=.278,zz=Z(my)-depth/2;
 wingMesh(name+'-concrete',new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),concrete,X(a),0,zz,true);
 addCollider(X(a),zz,X(low),zz+depth);addCollider(X(high),zz,X(b),zz+depth);
 for(const [left,right] of [[a,low],[high,b]]){
  wingPart(name+'-base',X((left+right)/2),.055,Z(my),(right-left)*S,.11,depth+.013,westTrim);
 }
}
concretePortal('photo-gray-portal-near',1140);
// The second portal sits just past the 5.328 glazing so its jamb clears the door.
concretePortal('photo-gray-portal-far',1283,true);
for(const yy of [1115,1205,1325,1430])for(const xx of [310,354])wingBox('photo-yellow-pier',xx-.9,yy-4,xx+.9,yy+4,0,H,gold,false);
// Both classroom frontages have glazing; the west-side panes appear on the
// viewer's right while walking south, as shown in the classroom photographs.
for(const side of [310,354])for(let yy=1110;yy<1370;yy+=29){
 if((side===310&&Math.abs(yy-1100)<23)||(side===310&&Math.abs(yy-1270)<23)||(side===354&&Math.abs(yy-1320)<23))continue;
 const zz=Z(yy),w=1.82;
 const offset=side===310?1:-1,xx=X(side)+offset*.035,dir=offset*Math.PI/2;
 wingPlane('photo-classroom-glass',xx,1.42,zz,w,2.65,dir,frost);
 for(let k=0;k<10;k++)wingPlane('photo-classroom-frost-stripe',xx+offset*.02,.45+k*.18,zz,w,.045,dir,stripe);
 for(const sg of [-1,1])wingPart('photo-classroom-window-post',xx+offset*.04,1.42,zz+sg*w/2,.055,2.72,.045,labMetal);
 wingPart('photo-classroom-window-crossrail',xx+offset*.04,.86,zz,.055,.045,w,labMetal);
}
wingPlaque('photo-5330-plaque',354,1328,'w',['Classroom','5.330'],.20,.48);
// Far testing-center doors close the southern sightline.
wingBox('photo-testing-yellow-end',310,1496,354,1498,0,H,gold,false);
wingDoor(332,1495.5,'Testing Center','n',{double:true,lines:['Testing','Center']});
function sign(name,mx,my,lines,color,w,h,dir){
 const [c,x]=cvs(640,240);x.fillStyle='#f0ede3';x.fillRect(0,0,640,240);x.strokeStyle='#302f28';x.lineWidth=14;x.strokeRect(0,0,640,240);x.fillStyle=color;x.font='500 60px Rubik';x.textAlign='center';lines.forEach((t,i)=>x.fillText(t,320,95+i*82));
 wingPlane(name,X(mx),2.35,Z(my),w,h,dir,new THREE.MeshBasicMaterial({map:tex(c)}));
}
sign('photo-testing-center-sign',338,1493,['McCombs','Testing Center'],'#222222',1.0,.36,Math.PI);
sign('photo-north-exit-sign',332,995.5,['EXIT'],'#cf2026',.46,.19,0);
sign('photo-south-exit-sign',326,1493,['EXIT'],'#cf2026',.4,.17,Math.PI);
// Yellow sculptural panel beside the lounge opening, on the viewer's left
// looking north. Relief petals are native geometry, not a photo decal.
wingPart('photo-relief-panel-frame',X(310)+.06,1.44,Z(1104),.08,2.18,.66,westCream);
for(let row=0;row<7;row++)for(const sg of [-1,1]){
 const petal=wingMesh('photo-yellow-relief-petal',new THREE.SphereGeometry(.13,12,8),gold,X(310)+.13,.52+row*.29,Z(1104)+sg*.15);petal.scale.set(.38,1,.94);petal.rotation.x=sg*.55;
}
wingBox('photo-north-tile-threshold',310,1044.7,354,1045.3,.016,.03,westHardware,false);
seed=saved;
}

// ---------- Continuous south gallery to the existing glass doors ----------
{
const saved=seed;
const [c,x]=cvs(512,512);x.fillStyle='#d0cec3';x.fillRect(0,0,512,512);
for(let i=0;i<12000;i++){x.fillStyle=rnd()<.5?'rgba(90,91,84,.14)':'rgba(255,255,245,.25)';x.fillRect(rnd()*512,rnd()*512,.6+rnd()*1.4,.6+rnd()*1.4);}
x.strokeStyle='rgba(120,120,110,.15)';x.strokeRect(0,0,512,512);
const t=tex(c,true);t.repeat.set((1000-310)*S/.6,50*S/.6);
const floor=wingMesh('south-vinyl-floor',new THREE.PlaneGeometry(690*S,50*S),std({map:t,roughness:.26}),X(655),.018,Z(1453));floor.rotation.x=-Math.PI/2;
// Solid north return before the atrium windows; south offices stay closed.
wingBox('south-north-wall-return',354,1427,545.25,1428,0,H,westCream,false);
for(const [mx,label,dept]of [[405,'5.324A','Accounting'],[490,'5.324B','Management'],[635,'5.324C','IROM'],[780,'5.324D','Finance'],[935,'5.324E','Ph.D.']]){
 wingDoor(mx,1478,label,'n',{lines:[label]});
 const [c,x]=cvs(720,130);x.fillStyle='#242621';x.fillRect(0,0,720,130);x.fillStyle='#eee5cc';x.font='500 50px Rubik';x.textAlign='center';x.fillText(dept+' Ph.D. Office',360,84);
 wingPlane('south-office-door-sign',X(mx),1.57,Z(1478)-.08,.68,.125,Math.PI,std({map:tex(c)}));
}
wingDoor(425,1428,'5.332','s',{lines:['Classroom','5.332']});
wingDoor(510,1428,'5.336','s',{lines:['Classroom','5.336']});
// Rounded laminate desks tuck under the windows with a scallop at each pier.
const deskLaminate=std({color:0xdcd0b5,roughness:.48});
const deskEdge=std({color:0xb7a98d,roughness:.54});
const furnitureSteel=std({color:0x292a26,metalness:.27,roughness:.48});
const chairShell=std({color:0x232a2c,roughness:.56});
const chairFabric=std({color:0x394e4e,roughness:.96});
const tableOutline=new THREE.Shape();
tableOutline.moveTo(-.68,-.027);tableOutline.lineTo(-.52,-.027);
tableOutline.bezierCurveTo(-.41,-.027,-.46,-.151,-.32,-.151);
tableOutline.lineTo(.29,-.151);tableOutline.bezierCurveTo(.43,-.151,.42,-.043,.52,-.043);
tableOutline.lineTo(.69,-.043);tableOutline.quadraticCurveTo(.77,-.043,.77,-.143);
tableOutline.bezierCurveTo(.77,-.25,.78,-.43,.74,-.52);
tableOutline.quadraticCurveTo(.703,-.57,.62,-.597);
tableOutline.bezierCurveTo(.28,-.646,-.15,-.751,-.58,-.763);
tableOutline.quadraticCurveTo(-.77,-.767,-.77,-.615);
tableOutline.lineTo(-.77,-.118);tableOutline.quadraticCurveTo(-.77,-.027,-.68,-.027);
const tableGeometry=new THREE.ExtrudeGeometry(tableOutline,{
 depth:.022,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:8
});
tableGeometry.rotateX(-Math.PI/2);

const tubeGeometry=new THREE.CylinderGeometry(1,1,1,8);
function galleryTube(parent,name,from,to,radius,material){
 const axis=to.clone().sub(from),tube=new THREE.Mesh(tubeGeometry,material);
 tube.name=name;tube.position.copy(from).addScaledVector(axis,.5);
 tube.scale.set(radius,axis.length(),radius);
 tube.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());parent.add(tube);
}
const chairTemplate=new THREE.Group();
chairTemplate.name='atrium-south-study-chair';
const chairSeat=upholsteryMesh(.425,.40,.054,.060,chairFabric);
chairSeat.name='south-chair-cushion';chairSeat.position.set(0,.459,.016);
chairSeat.rotation.x=-Math.PI/2;chairTemplate.add(chairSeat);
const seatPan=upholsteryMesh(.454,.418,.027,.059,chairShell);
seatPan.position.set(0,.422,.014);seatPan.rotation.x=-Math.PI/2;chairTemplate.add(seatPan);

// Curve the molded shell and form the ribs on its rear face.
const chairBack=new THREE.BoxGeometry(.47,.346,.028,12,40,1);
const backVerts=chairBack.attributes.position;
for(let i=0;i<backVerts.count;i++){
 const x=backVerts.getX(i),y=backVerts.getY(i),z=backVerts.getZ(i);
 const across=x/.235,curve=across*across;
 const tip=Math.max(0,(Math.abs(y)-.141)/.032);
 const rib=z<0&&y>-.136&&y<.03?.0045*(.5+.5*Math.cos((y+.130)*2*Math.PI/.035))**3:0;
 backVerts.setXYZ(i,x*(.96+.15*y-.06*tip*tip),y+.014*curve,z+.038*curve-rib*(1-.46*curve));
}
chairBack.computeVertexNormals();
const chairBackMesh=new THREE.Mesh(chairBack,chairShell);
chairBackMesh.name='south-chair-ribbed-back';chairBackMesh.position.set(0,.692,-.190);
chairBackMesh.rotation.x=-.20;chairTemplate.add(chairBackMesh);
for(const side of [-1,1]){
 galleryTube(chairTemplate,'south-chair-front-leg',new THREE.Vector3(side*.235,.030,.220),
             new THREE.Vector3(side*.190,.43,.147),.012,furnitureSteel);
 galleryTube(chairTemplate,'south-chair-rear-leg',new THREE.Vector3(side*.232,.03,-.232),
             new THREE.Vector3(side*.201,.800,-.207),.012,furnitureSteel);
 const arm=new THREE.CatmullRomCurve3([[.198,.453,-.152],[.244,.608,-.155],[.249,.655,-.094],
  [.249,.655,.107],[.236,.602,.164],[.197,.446,.164]].map(([x,y,z])=>new THREE.Vector3(side*x,y,z)));
 chairTemplate.add(new THREE.Mesh(new THREE.TubeGeometry(arm,12,.013,6,false),furnitureSteel));
 const pad=upholsteryMesh(.050,.23,.024,.023,chairShell);
 pad.name='south-chair-arm-pad';pad.position.set(side*.249,.661,.014);
 pad.rotation.x=-Math.PI/2;chairTemplate.add(pad);
}

const windowFurnitureZ=Z(1430),furnitureFloor=.019;
function galleryChair(x,z,heading){
 const chair=chairTemplate.clone();
 chair.position.set(x,furnitureFloor,z);chair.rotation.y=heading;scene.add(chair);
 const {min,max}=new THREE.Box3().setFromObject(chair);
 addCollider(min.x,min.z,max.x,max.z);
}
for(const [i,mx] of [568,596,624,680,708,764,792,848].entries()){
 const x=X(mx),z=windowFurnitureZ;
 wingMesh('south-student-table',tableGeometry,[deskLaminate,deskEdge],x,.738,z);
 for(const [dx,dz] of [[-.61,.119],[.61,.120],[-.61,.589],[.61,.483]]){
  wingPart('south-table-leg',x+dx,.369+furnitureFloor/2,z+dz,.041,.738-furnitureFloor,.041,furnitureSteel);
  wingPart('south-table-glide',x+dx,furnitureFloor+.009,z+dz,.047,.018,.047,chairShell);
 }
 wingPart('south-table-underframe',x,.705,z+.124,1.225,.043,.029,furnitureSteel);
 addCollider(x-.778,z+.025,x+.778,z+.771);
 galleryChair(x+.09,z+.965,Math.PI+(i%3-1)*.055);
 galleryChair(x-.93,z+.448,Math.PI*.55);
}

// The tall potted tree sits in the gap between the window desks.
{
 const x=X(728),z=windowFurnitureZ+.29;
 const tree=new THREE.Group();tree.name='atrium-south-window-tree';tree.position.set(x,furnitureFloor,z);scene.add(tree);
 const [weave,ink]=cvs(256,128);
 ink.fillStyle='#4c3825';ink.fillRect(0,0,256,128);
 for(let row=0;row<16;row++)for(let col=-1;col<32;col++){
  const x=col*8+(row%2)*4,y=row*8;
  ink.fillStyle=['#624930','#755637','#685038'][(row+col+3)%3];ink.fillRect(x+1,y+1,7,6);
  ink.fillStyle='#846548';ink.fillRect(x+2,y+1,5,1);
 }
 const basket=std({map:tex(weave),roughness:.88}),twig=std({color:0x66503a,roughness:.87});
 const pot=new THREE.Mesh(new THREE.CylinderGeometry(.194,.144,.30,20),basket);
 pot.position.y=.15;tree.add(pot);
 const soil=new THREE.Mesh(new THREE.CircleGeometry(.178,20),std({color:0x2a251b,roughness:1}));
 soil.position.y=.301;soil.rotation.x=-Math.PI/2;tree.add(soil);
 const trunkTop=new THREE.Vector3(.065,2.31,.022);
 galleryTube(tree,'south-tree-trunk',new THREE.Vector3(-.04,.27,.025),trunkTop,.027,twig);
 galleryTube(tree,'south-tree-trunk',new THREE.Vector3(.05,.28,-.045),new THREE.Vector3(-.072,1.89,-.032),.020,twig);
 const palette=[0x4a5c3a,0x324940,0x455444,0x6c713e,0x50363b,0x69454a];
 const leaves=palette.map(()=>[]);
 for(let i=0;i<9;i++){
  const angle=i*2.40,reach=.24+Math.sin((i+1)*.29)*.26;
  const start=new THREE.Vector3(.005,.72+i*.165,0);
  const end=new THREE.Vector3(Math.cos(angle)*reach,start.y+.22,Math.sin(angle)*reach*.62);
  galleryTube(tree,'south-tree-branch',start,end,.010,twig);
  for(const side of [-1,1]){
   const fork=start.clone().lerp(end,side<0?.45:.73),forkAngle=angle+side*.91;
   const forkTip=fork.clone().add(new THREE.Vector3(Math.cos(forkAngle)*.17,.11,Math.sin(forkAngle)*.145));
   galleryTube(tree,'south-tree-twig',fork,forkTip,.004,twig);
   for(let j=0;j<10;j++){
    const base=fork.clone().lerp(forkTip,.12+j*.093);
    const heading=forkAngle+(j%2?1:-1)*(.56+rnd()*.89),length=.108+rnd()*.101;
    const tip=base.clone().add(new THREE.Vector3(Math.cos(heading)*length,-.065+rnd()*.093,Math.sin(heading)*length*.82));
    const middle=base.clone().lerp(tip,.47);
    const cross=new THREE.Vector3(-Math.sin(heading)*length*.28,.012,Math.cos(heading)*length*.28);
    const left=middle.clone().add(cross),right=middle.clone().sub(cross);middle.y+=.023;
    const batch=leaves[(i+j*3+(rnd()*6|0))%palette.length];
    for(const p of [base,left,middle,middle,left,tip,base,middle,right,middle,tip,right])batch.push(p.x,p.y,p.z);
   }
  }
 }
 const canopy=new THREE.BufferGeometry();
 let first=0;
 for(const [i,vertices] of leaves.entries()){
  const count=vertices.length/3;canopy.addGroup(first,count,i);first+=count;
 }
 canopy.setAttribute('position',new THREE.Float32BufferAttribute(leaves.flat(),3));canopy.computeVertexNormals();
 tree.add(new THREE.Mesh(canopy,palette.map(color=>std({color,side:THREE.DoubleSide,roughness:.86}))));
 addCollider(x-.195,z-.195,x+.195,z+.195);
}
wingBox('south-green-bench-base',901,1430,919,1438,0,.39,westOak);
wingBox('south-green-bench-cushion',901,1430,919,1438,.39,.46,std({color:0x477a70,roughness:.8}),false);
// High study table against the office wall, leaving the central route open.
wingBox('south-high-study-table',530,1466,551,1476,1.0,1.05,labMetal);
for(const mx of [532,549])for(const my of [1467,1475])wingPart('south-high-table-leg',X(mx),.50,Z(my),.027,1,.027,westHardware);
for(const mx of [535,547]){
 wingPart('south-high-stool-seat',X(mx),.73,Z(1462),.37,.05,.35,tableCream);
 wingPart('south-high-stool-back',X(mx),.95,Z(1460),.37,.38,.04,tableCream);
 for(const sg of [-1,1])wingPart('south-high-stool-leg',X(mx)+sg*.14,.36,Z(1462),.025,.72,.025,westHardware);
}
// Existing glass doors: two open leaves plus fixed side panes, with a clear
// central passage and native transparent glazing in the original location.
const glass=std({color:0xd5e2db,transparent:true,opacity:.12,roughness:.15,side:THREE.DoubleSide,depthWrite:false});
for(const sg of [-1,1]){
 const zz=Z(1453)+sg*1.35;
 wingPlane('south-fixed-glass-pane',X(1000),1.40,zz,.70,2.72,Math.PI/2,glass);
 wingPart('south-glass-door-post',X(1000),1.40,Z(1453)+sg*1.72,.06,2.80,.055,westTrim);
 const leafStart=scene.children.length;
 const leaf=new THREE.Group();leaf.name='south-open-glass-door';leaf.position.set(X(1000),0,Z(1453)+sg*1.0);leaf.rotation.y=sg*.98;scene.add(leaf);
 const part=(g,m,xx,yy,zz)=>{const o=new THREE.Mesh(g,m);o.position.set(xx,yy,zz);leaf.add(o);};
 part(new THREE.BoxGeometry(.025,2.65,.92),glass,0,1.36,-sg*.46);
 for(const yy of [.04,2.70])part(new THREE.BoxGeometry(.05,.04,.94),westTrim,0,yy,-sg*.46);
 part(new THREE.BoxGeometry(.045,.06,.58),westTrim,.045,1,-sg*.46);
 part(new THREE.BoxGeometry(.07,.23,.04),westHardware,.065,1.05,-sg*.77);
 preserveDoorParts(leafStart,[X(1000),Z(1453)+sg*1.0],[Math.sin(sg*.98),Math.cos(sg*.98)]);
 // Conservative bounds around the open leaves keep the central aisle clear.
 addCollider(X(1000)-.10,Z(1453)+sg*1.0-.12,X(1000)+.83,Z(1453)+sg*1.0+.12);
}
wingPart('south-glass-door-header',X(1000),2.78,Z(1453),.10,.16,3.48,westTrim);
wingPart('south-glass-threshold',X(1000),.025,Z(1453),.11,.025,3.48,westTrim);
// A double-sided clock and hanging EXIT signs along the gallery.
const clock=scene.children.find(o=>o.name==='atrium-corridor-clock');
if(clock)for(const sg of [-1,1])wingPlane('south-corridor-clock',X(790)+sg*.012,2.22,Z(1468),.43,.43,sg*Math.PI/2,clock.material);
for(const mx of [375,490,605,720,835,950]){
 const p=wingMesh('south-ceiling-panel',new THREE.PlaneGeometry(1.2,.6),M.light,X(mx),H-.025,Z(1453));p.rotation.x=Math.PI/2;
}
for(const mx of [390,740,985]){
 const [c,x]=cvs(320,120);x.fillStyle='#eeeade';x.fillRect(0,0,320,120);x.fillStyle='#d82726';x.font='700 95px Rubik';x.textAlign='center';x.fillText('EXIT',160,96);
 for(const sg of [-1,1])wingPlane('south-exit-sign',X(mx)+sg*.02,2.48,Z(1453),.44,.17,sg*Math.PI/2,new THREE.MeshBasicMaterial({map:tex(c)}));
}
// Bin and extinguisher cabinet near the turn, outside the walking centerline.
for(const [mx,col]of [[360,0x949d9b],[371,0x235a91]])wingMesh('south-sorting-bin',new THREE.CylinderGeometry(.24,.24,.78,24),std({color:col,roughness:.6}),X(mx),.39,Z(1473));
wingPart('south-fire-cabinet',X(387),1.23,Z(1478)-.07,.29,.70,.09,westCream);
wingPart('south-fire-cabinet-window',X(387),1.23,Z(1478)-.12,.21,.58,.012,frost);
wingPart('south-extinguisher',X(387),1.16,Z(1478)-.14,.09,.37,.02,std({color:0xc32c24}));
seed=saved;
}

// ---------- Photo-referenced oak, vinyl, painted walls and terminal doors ----------
{
const saved=seed;
// Flush oak veneer: broad cathedral figures over a fine, low-contrast grain.
// One full texture spans one leaf, so the pattern never stretches along a hall.
const [c,x]=cvs(768,1536),data=x.createImageData(768,1536);
for(let y=0;y<1536;y++)for(let u=0;u<768;u++){
 const wave=u+2*Math.sin(y*.004)+1.4*Math.sin(y*.013+u*.024);
 const grain=3*Math.sin(wave*1.65)+2*Math.sin(wave*.57)+1.2*Math.sin(wave*3.2)+(rnd()-.5)*5;
 const slow=3*Math.sin(u*.018)+2*Math.cos(y*.002+u*.005),i=(y*768+u)*4;
 data.data[i]=190+grain+slow;data.data[i+1]=155+grain+slow;data.data[i+2]=111+grain*.75+slow;data.data[i+3]=255;
}
x.putImageData(data,0,0);
for(const [cx,cy]of [[123,390],[356,1060],[592,640]])for(let ring=0;ring<28;ring++){
 const w=7+ring*2.65,h=28+ring*15.5,tip=cy-h;
 x.strokeStyle=ring%5===0?'rgba(91,63,36,.28)':'rgba(102,72,43,.15)';x.lineWidth=ring%5===0?1.5:.7;
 x.beginPath();x.moveTo(cx-w,cy+580);x.bezierCurveTo(cx-w*1.15,cy+100,cx-w*.32,tip+10,cx,tip);
 x.bezierCurveTo(cx+w*.32,tip+10,cx+w*1.15,cy+100,cx+w,cy+580);x.stroke();
}
const oak=std({map:tex(c),roughness:.48,color:0xffffff});
const black=std({color:0x171815,roughness:.48}),cream=std({color:0xeee9dd,roughness:.7});
// New CBA door leaves receive the corrected finish; the established GSB bays
// retain their own materials and calibrated proportions.
scene.traverse(o=>{if(!o.isMesh||!o.name.startsWith('atrium-'))return;
 if(o.material===westOak)o.material=oak;
 if(o.material===westTrim)o.material=black;
});
// A restrained cream paint texture gives the long wall a fine surface rather
// than a large flat gray field. There are no fake highlight stripes baked in.
const [pc,px]=cvs(256,256);px.fillStyle='#eee9dd';px.fillRect(0,0,256,256);
for(let i=0;i<9000;i++){px.fillStyle=rnd()<.5?'rgba(150,142,126,.035)':'rgba(255,255,255,.06)';px.fillRect(rnd()*256,rnd()*256,1,1);}
const paintTex=tex(pc,true);paintTex.repeat.set(12,1);const paint=std({map:paintTex,roughness:.7});
wingPlane('finish-south-office-wall',X(677),H/2,Z(1478)-.006,646*S,H,Math.PI,paint);
wingBox('finish-south-black-base',354,1477.75,1000,1478,0,.105,black,false);
// Photo vinyl: pale warm-gray square tiles with faint marbling and restrained
// seams. UV coordinates are in metres, preserving a 30 cm physical tile size.
const [fc,fx]=cvs(1024,1024);fx.fillStyle='#c9c7ba';fx.fillRect(0,0,1024,1024);
for(let row=0;row<4;row++)for(let col=0;col<4;col++){
 const shade=194+Math.floor(rnd()*9);fx.fillStyle=`rgb(${shade+5},${shade+4},${shade-6})`;fx.fillRect(col*256,row*256,256,256);
 for(let k=0;k<240;k++){
  const xx=col*256+rnd()*256,yy=row*256+rnd()*256;
  fx.strokeStyle=k%2?'rgba(244,241,224,.10)':'rgba(115,112,98,.045)';fx.lineWidth=.6+rnd()*1.4;fx.beginPath();fx.moveTo(xx,yy);fx.bezierCurveTo(xx+10,yy-2,xx+22,yy+3,xx+38,yy+1);fx.stroke();
 }
 fx.strokeStyle='rgba(125,122,107,.12)';fx.lineWidth=.7;fx.strokeRect(col*256,row*256,256,256);
}
for(let i=0;i<22000;i++){fx.fillStyle=i%2?'rgba(255,254,237,.09)':'rgba(91,89,79,.05)';fx.fillRect(rnd()*1024,rnd()*1024,.5,.5);}
const floor=scene.children.find(o=>o.name==='atrium-south-vinyl-floor');
if(floor){const t=tex(fc,true);t.repeat.set(690*S/1.2,50*S/1.2);floor.material=std({map:t,roughness:.24,metalness:.025});}
// Yellow wall returns flank the glass door bays at the testing-center end.
const yellow=std({color:0xe5c524,roughness:.66}),metal=std({color:0xb3b4aa,metalness:.65,roughness:.31});
for(const side of [310,354]){
 classroomWall('terminal-yellow-wall',side,side-.9,side+.9,1370,1427,yellow,H,false);
 classroomWall('terminal-black-base',side,side-1,side+1,1370,1427,black,.12,false);
}
// The striped wood corner is horizontal veneered panels, with irregular grain
// and staggered joints, rather than stacked brick-like rectangles.
const [tc,tx]=cvs(1024,1024);tx.fillStyle='#a77643';tx.fillRect(0,0,1024,1024);
for(let row=0;row<8;row++){
 const y0=row*128;tx.fillStyle=row%2?'rgba(239,190,111,.12)':'rgba(70,40,17,.09)';tx.fillRect(0,y0,1024,128);
 for(let j=0;j<95;j++){
  const yy=y0+rnd()*128;tx.strokeStyle=j%3?'rgba(228,181,107,.42)':'rgba(76,45,23,.40)';tx.lineWidth=.5+rnd()*3;
  tx.beginPath();tx.moveTo(-10,yy);for(let u=0;u<=1040;u+=24)tx.lineTo(u,yy+Math.sin(u*.013+j)*3+Math.sin(u*.04+j)*1.4);tx.stroke();
 }
 tx.fillStyle='rgba(64,40,23,.25)';tx.fillRect(0,y0,1024,1);tx.fillRect((row%3)*341,y0,1,128);
}
const tiger=std({map:tex(tc),roughness:.48});
wingBox('terminal-tiger-corner',310.95,1370,311.45,1394,0,H,tiger,false);
wingPart('terminal-tiger-handrail',X(310)+.17,.93,Z(1387),.045,.045,.82,metal);
seed=saved;
}

// ---------- Visible, labeled classroom entrance bays ----------
{
const remove=[];
scene.traverse(o=>{
 if(o.name==='atrium-photo-relief-panel-frame'||o.name==='atrium-photo-yellow-relief-petal'||o.name==='atrium-photo-5330-plaque')remove.push(o);
 if(o.name==='atrium-photo-yellow-pier'&&Math.abs(o.position.z-Z(1320))<.9&&o.position.x>X(340))remove.push(o);
});
for(const o of remove){scene.remove(o);const i=camBlockers.indexOf(o);if(i>=0)camBlockers.splice(i,1);}
const metal=std({color:0xa5aaa1,roughness:.32,metalness:.57});
const glazing=std({color:0xc6dddf,roughness:.17,metalness:.06,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false});
const film=std({color:0xdbebeb,roughness:.60,transparent:true,opacity:.64,side:THREE.DoubleSide,depthWrite:false});
const header=std({color:0xebe6d8,roughness:.84}),recessFloor=std({color:0x8c9092,roughness:.98});
const roomTop=std({map:westOak.map,color:0xd2bf9f,roughness:.74});
function glassBay({wall,y,label}){
 const firstMesh=scene.children.length;
 const sg=wall===310?1:-1,r=sg*Math.PI/2;
 const wx=X(wall),xx=wx+sg*.035,zz=Z(y);
 const span=2*CLASSROOM_BAY_HALF*S,door=.96,side=(span-door)/2;
 const height=2.24,total=2.66;
 wingPart(label+'-entrance-bay-header',wx, (H+total)/2,zz,.22,H-total,span,header);
 const leaf=wingPlane(label+'-entrance-leaf',xx,1.179,zz,door-.083,2.015,r,glazing);
 leaf.userData.roomLabel=label;
 for(const s of [-1,1]){
  const center=zz+s*(door+side)/2;
  wingPlane(label+'-entrance-sidelight',xx,1.14,center,side-.044,2.13,r,glazing);
  for(const [y,h] of [[.39,.39],[.74,.048],[.89,.034],[1.26,.061],[1.52,.14]]){
   wingPlane(label+'-sidelight-film',xx+sg*.012,y,center,side-.053,h,r,film);
  }
  for(const edge of [door/2,span/2-.015]){
   wingPart(label+'-entrance-jamb',xx,1.325,zz+s*edge,.076,2.65,.038,metal);
  }
 }
 wingPlane(label+'-entrance-transom',xx,(height+total)/2,zz,span-.06,total-height-.068,r,glazing);
 for(const cy of [.046,height,total])wingPart(label+'-entrance-frame-rail',xx,cy,zz,.073,.050,span,metal);
 for(const [cy,h] of [[.11,.184],[2.181,.054]])wingPart(label+'-entrance-leaf-rail',xx+sg*.013,cy,zz,.054,h,door-.028,metal);
 for(const s of [-1,1])wingPart(label+'-entrance-leaf-stile',xx+sg*.012,1.13,zz+s*(door/2-.034),.049,2.204,.048,metal);
 for(const [cy,h] of [[.38,.35],[.72,.047],[.86,.038],[1.10,.043],[1.26,.057],[1.51,.14],[1.68,.041]]){
  wingPlane(label+'-entrance-frost-band',xx+sg*.016,cy,zz,door-.087,h,r,film);
 }
 wingPart(label+'-entrance-pull',xx+sg*.091,1.06,zz-.323,.031,.57,.031,metal);
 for(const cy of [.79,1.33])wingPart(label+'-entrance-pull-mount',xx+sg*.055,cy,zz-.323,.087,.023,.023,metal);
 for(const cy of [.29,1.81])wingPart(label+'-entrance-hinge',xx+sg*.033,cy,zz+.42,.032,.09,.024,metal);
 addCollider(wx-.058,Z(y-CLASSROOM_BAY_HALF),wx+.058,Z(y+CLASSROOM_BAY_HALF));
 preserveDoorParts(firstMesh,[xx,zz],[0,1]);
 const lines=label==='Testing Center'?['Testing','Center']:['Classroom',label];
 wingPlaque(label+'-entrance-plaque',wall,y-CLASSROOM_BAY_HALF-2,sg===1?'e':'w',lines,.21,.43);
 if(label!=='5.322'){
  // Shallow furnished views give the clear parts of the glass real depth.
  const depth=(39*S),inside=wx-sg*depth/2;
  const floor=wingPlane(label+'-entrance-recess-floor',inside,.008,zz,depth,span,0,recessFloor);
  floor.rotation.x=-Math.PI/2;
  wingPart(label+'-behind-glass-table',wx-sg*1.61,.74,zz+.19,.78,.058,1.03,roomTop);
  for(const z of [-.24,.62])wingPart(label+'-behind-glass-leg',wx-sg*1.61,.36,zz+z,.035,.72,.035,westHardware);
  wingPart(label+'-behind-glass-chair-back',wx-sg*2.04,.72,zz+.21,.067,.42,.41,westTrim);
  wingPart(label+'-behind-glass-chair-seat',wx-sg*2.00,.46,zz+.21,.39,.049,.41,westTrim);
  const lamp=new THREE.PointLight(0xffefd8,.49,4.1,1.6);lamp.position.set(inside,H-.34,zz);scene.add(lamp);
 }
}
for(const bay of CBA_CLASSROOM_BAYS)glassBay(bay);
}

// ---------- Peggy Drake Holland lounge / east landing photo alignment ----------
const PEGGY_SHIFT=Z(PEGGY_NORTH)-Z(686);
const PEGGY_FRONT={north:PEGGY_NORTH,south:planY(Z(814)+PEGGY_SHIFT)};
PEGGY_FRONT.door=planY((Z(PEGGY_FRONT.north)+Z(PEGGY_FRONT.south))/2);
{
const saved=seed;
const cream=std({color:0xeee9da,roughness:.85}),orange=std({color:0xbd623d,roughness:.9}),oak=std({color:0xb68b51,roughness:.6});
const black=westTrim,glass=std({color:0xc5d3d1,transparent:true,opacity:.13,roughness:.15,side:THREE.DoubleSide,depthWrite:false});
function part(n,x,y,z,w,h,d,m){return wingPart('peggy-'+n,x,y,z,w,h,d,m);}
function panel(n,x,y,z,w,h,r,mat){return wingPlane('peggy-'+n,x,y,z,w,h,r,mat);}
function lettering(n,x,y,z,w,h,r,lines,font='Arial',bg=null,ink='#202222'){
 const [c,k]=cvs(1536,Math.round(1536*h/w));if(bg){k.fillStyle=bg;k.fillRect(0,0,c.width,c.height);}
 k.fillStyle=ink;k.textAlign='center';k.textBaseline='middle';const size=Math.floor(c.height/(lines.length+1));k.font=`500 ${size}px ${font}`;
 lines.forEach((t,i)=>k.fillText(t,768,c.height*(i+1)/(lines.length+1),1450));
 return panel(n,x,y,z,w,h,r,new THREE.MeshBasicMaterial({map:tex(c),transparent:!bg,depthWrite:!!bg,side:THREE.DoubleSide}));
}
function nativeSign(n,mx,my,dir,cols,w=3.6,h=.70){
 const [c,k]=cvs(1800,350);k.fillStyle='#f2f0e7';k.fillRect(0,0,1800,350);k.strokeStyle='#303435';k.lineWidth=12;k.strokeRect(6,6,1788,338);
 const cw=1800/cols.length;
 cols.forEach((col,i)=>{if(i){k.fillStyle='#303435';k.fillRect(i*cw,35,3,280);}k.fillStyle='#242625';k.font='500 66px Arial';k.fillText(col[0],i*cw+20,87);k.font='500 39px Arial';col.slice(1).forEach((t,j)=>k.fillText(t,i*cw+92,77+j*55,cw-110));});
 const r=dir==='w'?-Math.PI/2:dir==='e'?Math.PI/2:Math.PI;
 const p=panel(n+'-face',X(mx),2.43,Z(my),w,h,r,new THREE.MeshBasicMaterial({map:tex(c),side:THREE.DoubleSide}));p.userData.nativeSign=true;
 for(const s of [-1,1]){const along=dir==='s';part(n+'-hanger',X(mx)+(along?s*w*.4:0),2.80,Z(my)+(along?0:s*w*.4),.014,.20,.014,M.steel);}
 return p;
}
nativeSign('landing-wayfinding',1265,760,'w',[
 ['←','Development &','External Relations'],['↑','Peggy Drake Holland','Student Lounge'],['→','Information Risk','Operations & Management','PhD Lounge · Mod Labs']]);
const westLobbyMidpoint=planY((Z(C142.front)+Z(ELEVATOR_BANK_START))/2);
nativeSign('west-wayfinding',800,westLobbyMidpoint,'e',[['←','Active Learning','Classrooms · Mod Labs','PhD Lounge'],['→','Development &','External Relations']],3.2,.66);
// Lounge occupies the old plan's Special Events Room I footprint. No changes
// to the preserved reference-map bitmap or the calibrated escalator widths.
function shiftLounge(meshStart,colliderStart){
 for(const o of scene.children.slice(meshStart))o.position.z+=PEGGY_SHIFT;
 for(const c of colliders.slice(colliderStart)){c.minZ+=PEGGY_SHIFT;c.maxZ+=PEGGY_SHIFT;}
}
const loungeMeshStart=scene.children.length,loungeColliderStart=colliders.length;
wingBox('peggy-north-wall-west',1330,684,galleryEnd(EAST_GALLERY.south)[0],686,0,H,cream);
wingBox('peggy-north-wall-east',galleryEnd(EAST_GALLERY.north)[0],684,1542,686,0,H,cream);
wingBox('peggy-south-wall',1330,814,1542,816,0,H,cream);
wingBox('peggy-orange-back-wall',1540,686,1542,814,0,H,orange);
const x=X(1330),lo=Z(686),hi=Z(814),z=(lo+hi)/2,doorW=1.96;
// Low, mixed-charcoal carpet tiles with a continuous linear weave.
const [cc,ck]=cvs(512,512);
for(const [ox,oy,color] of [[0,0,'#53565a'],[256,0,'#585c60'],[0,256,'#55595d'],[256,256,'#505458']]){
 ck.save();ck.translate(ox,oy);ck.fillStyle=color;ck.fillRect(0,0,256,256);
 for(let i=0;i<11000;i++){
  ck.fillStyle=['#9ca1a46a','#c7c8c53b','#303136a3','#2024295a'][i%4];
  ck.fillRect(rnd()*256,rnd()*256,.5+rnd()*.8,2+rnd()*13);
 }
 ck.restore();
}
const ct=tex(cc,true);ct.repeat.set(11,7);const floor=panel('carpet',X(1435),.012,(lo+hi)/2,14.7,hi-lo,0,std({map:ct,roughness:1}));floor.rotation.x=-Math.PI/2;
const peggyFrontStart=scene.children.length;
const baseTop=.09,headBottom=2.24,postWidth=.055;
const northJamb=z-doorW/2,southJamb=z+doorW/2;
for(const [a,b] of [[lo,northJamb],[southJamb,hi]]){
 const beforeDoor=b===northJamb;
 const start=beforeDoor?a+postWidth/2:a,end=beforeDoor?b:b-postWidth/2;
 const steps=Math.ceil((end-start)/1.1),bayWidth=(end-start)/steps;
 for(let i=0;i<=steps;i++){
  const at=i===steps?end:start+bayWidth*i;
  const doorJamb=i===(beforeDoor?steps:0),bottom=doorJamb?0:baseTop;
  part(doorJamb?'door-jamb':'glass-mullion',x,(bottom+headBottom)/2,at,
       doorJamb?.10:.075,headBottom-bottom,postWidth,black);
 }
 for(let i=0;i<steps;i++){
  const at=start+bayWidth*(i+.5),width=bayWidth-postWidth;
  panel('front-glass',x,(baseTop+headBottom)/2,at,width,headBottom-baseTop,-Math.PI/2,glass);
  part('glass-crossbar',x,.61,at,.075,.05,width,black);
 }
 addCollider(x-.06,beforeDoor?a:a-postWidth/2,x+.06,beforeDoor?b+postWidth/2:b);
 const baseStart=beforeDoor?a:a+postWidth/2,baseEnd=beforeDoor?b-postWidth/2:b;
 part('front-base',x,baseTop/2,(baseStart+baseEnd)/2,.09,baseTop,baseEnd-baseStart,black);
}
part('front-head',x,2.29,(lo+hi)/2,.10,.10,hi-lo,black);
part('carpet-threshold',x,.015,z,.13,.018,doorW-postWidth,seatBlack);
wingBox('peggy-front-header',1329.5,686,1330.5,814,2.34,H,cream,false);
const peggyLeaves=[];
// Both oak-framed leaves stand open into the lounge, beside the clear doorway.
for(const side of [-1,1]){
 const firstMesh=scene.children.length;
 const w=doorW/2-.018,cx=x+w/2+.025,hinge=z+side*doorW/2;
 for(const edge of [-1,1])part('open-door-stile',cx+edge*(w/2-.045),1.078,hinge,.090,2.128,.061,oak);
 for(const [y,h] of [[.168,.306],[2.063,.148]])part('open-door-rail',cx,y,hinge,w,h,.061,oak);
 panel('open-door-glass',cx,1.162,hinge,w-.172,1.68,0,glass);
 part('open-door-kickplate',cx,.149,hinge-side*.038,w-.06,.24,.016,black);
 for(const depth of [-.076,.076])part('open-door-pull',cx+w/2-.13,1.03,hinge+depth,.035,.31,.035,black);
 peggyLeaves.push({firstMesh,lastMesh:scene.children.length,center:[cx,hinge+PEGGY_SHIFT]});
 addCollider(x+.025,hinge-.04,x+w+.025,hinge+.04);
}
preserveDoorParts(peggyFrontStart,[x,z+PEGGY_SHIFT],[0,1]);
doorAssemblies.at(-1).bounds=[lo-z,hi-z];
doorAssemblies.at(-1).halfWidth=doorW/2+.06;
// Preserve the open leaves along their new horizontal direction as well as
// keeping the surrounding entrance and sidelights at their corrected widths.
for(const {firstMesh,lastMesh,center} of peggyLeaves){
 preserveDoorParts(firstMesh,center,[1,0],lastMesh);
}
lettering('wall-title',x-.045,2.58,z,3.65,.43,-Math.PI/2,['PEGGY DRAKE HOLLAND','STUDENT LOUNGE'],'Georgia');
wingPlaque('peggy-5130-plaque',1329,planY(z+1.14),'w',['Student','Lounge','5.130'],.21,.43);
nativeSign('lounge-hanging',1307,785,'s',[['','PEGGY DRAKE HOLLAND','STUDENT LOUNGE']],1.9,.44);
// Layout points follow the lounge from its north threshold to its south wall.
const interiorZ=y=>THREE.MathUtils.lerp(lo,hi,(y-PEGGY_NORTH)/(750-PEGGY_NORTH));
const photo=new Image();
let photoReady=false;
try{photo.src=CAMPUS_ASSETS.peggy;await photo.decode();photoReady=photo.naturalWidth===1024;}catch{}
const portrait=[810,0,214,160],archive=[0,624,1024,328];
function artwork(name,xx,y,zz,w,h,rotation,pixelW,pixelH,paint,lit=false){
 const [c,k]=cvs(pixelW,pixelH);
 paint(k);
 const options={map:tex(c)};
 return panel(name,xx,y,zz,w,h,rotation,
              lit?new THREE.MeshBasicMaterial(options):std({...options,roughness:.67}));
}
function photoDetail(k,crop,x,y,w,h){
 if(photoReady)k.drawImage(photo,...crop,x,y,w,h);
}
const mark=(k,text,x,y,size,ink='#f5e7d4',font='Arial',max)=>{
 k.font=`700 ${size}px ${font}`;k.fillStyle=ink;
 if(max)k.fillText(text,x,y,max);else k.fillText(text,x,y);
};
const dotLine=(k,x,z,y)=>{
 k.fillStyle='#efe0cd';
 for(let dx=x;dx<=z;dx+=13){k.beginPath();k.arc(dx,y,2,0,Math.PI*2);k.fill();}
};
const muralOrange=std({color:0xb45431,roughness:.66}),warmWood=std({map:westOak.map,color:0xe1c3a5,roughness:.58});
const slate=std({color:0x4d5054,roughness:.94}),felt=std({color:0x85898b,roughness:1});
const lime=std({color:0x879b35,roughness:.91}),blue=std({color:0x315c6d,roughness:.93});
const tangerine=std({color:0xd27a29,roughness:.92}),satin=std({color:0xa2a7a5,metalness:.52,roughness:.43});
const ivory=std({color:0xe5e0d8,roughness:.59});

// North side, from the west entrance through the quote, relief letters and windows.
artwork('entry-quote',X(1346.3),1.47,lo+.091,1.89,1.91,0,560,560,k=>{
 k.fillStyle='#eee6d2';k.fillRect(0,0,560,560);
 mark(k,'“',48,142,108,'#ae6145','Georgia');
 ['Despite a number of unexpected','negative experiences, I continue to','believe that the good persons I’ve met',
  'and the positive experiences I’ve had','at The University of Texas greatly','outweigh the negatives.”']
  .forEach((line,i)=>mark(k,line,49,181+i*36,26,'#a2583e','Barlow Condensed',465));
 mark(k,'PEGGY DRAKE HOLLAND',49,432,23,'#a2583e');
 mark(k,'Business School’s First Black Graduate',49,468,18,'#805747');
 mark(k,'BBA, University of Texas at Austin, 1963',49,494,18,'#805747');
});
part('entry-orange-wall',X(1377.5),H/2,lo+.083,2.16,H,.035,muralOrange);
artwork('raised-values',X(1377.5),1.57,lo+.106,1.95,1.62,0,660,552,k=>{
 k.fillStyle='#af5738';k.fillRect(0,0,660,552);
 ['RESILIENCE','PERSEVERANCE','DETERMINATION','COURAGE'].forEach((label,i)=>{
  k.shadowColor='#66351e';k.shadowBlur=8;k.shadowOffsetX=4;k.shadowOffsetY=8;
  mark(k,label,[97,52,41,133][i],113+i*113,77,'#e58d4c','Barlow Condensed',578);
 });
});
part('display-orange-return',X(1448),H/2,lo+.08,1.20,H,.04,muralOrange);
part('video-display-frame',X(1447),1.70,lo+.138,.74,.51,.052,black);
artwork('video-display',X(1447),1.70,lo+.169,.69,.46,0,366,244,k=>{
 k.fillStyle='#263943';k.fillRect(0,0,366,244);photoDetail(k,portrait,9,8,348,202);
 k.fillStyle='#183344';k.fillRect(0,198,366,46);
 mark(k,'PEGGY DRAKE HOLLAND',17,229,22);
},true);
const windowStart=1457,windowEnd=1540,windowZ=lo+.112;
for(const [i,crop] of [[0,[352,0,256,624]],[1,[0,0,352,624]],[2,[608,0,202,624]],[3,[42,20,265,593]]]){
 const a=windowStart+(windowEnd-windowStart)*i/4,b=windowStart+(windowEnd-windowStart)*(i+1)/4;
 artwork('window-view',X((a+b)/2),1.43,windowZ,(b-a)*S,2.72,0,332,624,k=>{
  const daylight=k.createLinearGradient(0,0,0,624);
  daylight.addColorStop(0,'#bedcef');daylight.addColorStop(.60,'#a4c0c7');daylight.addColorStop(1,'#648881');
  k.fillStyle=daylight;k.fillRect(0,0,332,624);
  photoDetail(k,crop,0,0,332,624);
 },true);
 part('window-mullion',X(a),1.44,windowZ+.055,.067,2.82,.122,black);
}
part('window-last-mullion',X(windowEnd)-.035,1.44,windowZ+.055,.070,2.82,.122,black);
for(const y of [.046,2.819])part('window-frame',X((windowStart+windowEnd)/2),y,windowZ+.053,(windowEnd-windowStart)*S,.085,.133,black);
part('window-wood-rail',X((windowStart+windowEnd)/2),.87,windowZ+.135,(windowEnd-windowStart)*S,.142,.112,warmWood);
wingBox('peggy-orange-ceiling-beam',1519,687,1526,813,2.54,H,muralOrange,false);

// Printed exhibits on the east and south walls.
artwork('blazing-a-path',X(1539.66),1.53,interiorZ(683),6.9,2.67,-Math.PI/2,1416,484,k=>{
 k.fillStyle='#b75b36';k.fillRect(0,0,1416,484);
 k.fillStyle='#d2774c';k.beginPath();k.moveTo(0,0);k.lineTo(294,0);k.lineTo(118,484);k.lineTo(0,484);k.fill();
 dotLine(k,22,370,77);
 photoDetail(k,portrait,70,135,436,326);
 mark(k,'BLAZING A PATH',557,136,83,'#f9ead6','Barlow Condensed',820);
 k.fillStyle='#514648';k.fillRect(560,155,600,10);
 mark(k,'PEGGY DRAKE HOLLAND',560,220,46,'#fff1de','Barlow Condensed',600);
 mark(k,'Business School’s First Black Graduate',563,285,30,'#f5e7d4','Arial',570);
 mark(k,'BBA, University of Texas at Austin, 1963',563,334,24,'#f5e7d4','Arial',570);
});
part('fire-hose-cabinet',X(1539.51),1.50,interiorZ(727),.105,.86,.81,black);
lettering('fire-hose-label',X(1538.71),1.65,interiorZ(727),.71,.20,-Math.PI/2,['FIRE HOSE'],'Arial','#252629','#e1ac83');
artwork('then-and-now',X(1377),1.51,hi-.079,6.30,2.49,Math.PI,1190,470,k=>{
 k.fillStyle='#ad593c';k.fillRect(0,0,1190,470);
 dotLine(k,25,1150,68);
 mark(k,'THEN & NOW',60,166,88,'#f7e8d2','Barlow Condensed');
 photoDetail(k,archive,0,190,1190,280);
});
artwork('legacy-display',X(1454),1.55,hi-.079,4.38,2.10,Math.PI,980,470,k=>{
 k.fillStyle='#eee7d9';k.fillRect(0,0,980,470);
 k.fillStyle='#ad593c';k.fillRect(0,0,980,61);
 mark(k,'PEGGY DRAKE HOLLAND',42,42,31,'#fff3e1','Barlow Condensed');
 photoDetail(k,portrait,42,109,300,225);
 mark(k,'1963',388,187,73,'#ae5938','Barlow Condensed');
 mark(k,'Business School’s First Black Graduate',395,242,30,'#684838','Barlow Condensed',542);
 mark(k,'BBA, University of Texas at Austin',395,286,28,'#684838','Barlow Condensed');
});
for(const [ax,bx,y] of [[1331,1392.7,622],[1439.2,1539.9,622],[1331,1539.8,750]]){
 part('interior-baseboard',X((ax+bx)/2),.054,interiorZ(y)+(y===622?.10:-.047),(bx-ax)*S,.108,.044,black);
}
const columnZ=interiorZ(666.7);
wingMesh('peggy-round-column',new THREE.CylinderGeometry(.31,.31,H,48),cream,X(1353),H/2,columnZ,true);
wingMesh('peggy-column-base',new THREE.CylinderGeometry(.318,.325,.108,48),black,X(1353),.066,columnZ);
addCollider(X(1353)-.32,columnZ-.32,X(1353)+.32,columnZ+.32);

function chair(xx,zz,rot,mat){
 const g=new THREE.Group();g.name='peggy-upholstered-chair';g.position.set(xx,0,zz);g.rotation.y=rot;scene.add(g);
 for(const [w,h,d,a,b,c,m]of [[.49,.11,.48,0,.46,0,mat],[.49,.39,.09,0,.70,-.20,mat],[.04,.42,.04,-.20,.22,0,black],[.04,.42,.04,.20,.22,0,black]]){const p=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);p.position.set(a,b,c);g.add(p);}
 addCollider(xx-.25,zz-.25,xx+.25,zz+.25);
}
const gray=std({color:0x6d7476,roughness:.95});
function swivel(name,mx,my,angle,mat,lounge=false){
 const xx=X(mx),zz=interiorZ(my);
 const group=new THREE.Group();group.name='peggy-'+name;group.position.set(xx,0,zz);group.rotation.y=angle;
 const w=lounge?.76:.48,height=lounge?.52:.49,seatY=lounge?.365:.464;
 const back=upholsteryMesh(w,height,.101,.105,lounge?mat:slate);
 back.rotation.x=-.19;back.position.set(0,seatY+height*.47,-w*.44);group.add(back);
 if(!lounge){
  const cushion=upholsteryMesh(w*.84,height*.84,.042,.088,mat);
  cushion.position.z=.048;back.add(cushion);
 }
 const pad=upholsteryMesh(w*.93,.10,w*.85,.040,mat===tangerine?slate:mat);
 pad.position.set(0,seatY,.024);group.add(pad);
 for(const side of [-1,1]){
  const arm=upholsteryMesh(.058,.093,w*.65,.026,lounge?mat:satin);
  arm.position.set(side*w*.456,seatY+.10,0);group.add(arm);
 }
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.04,seatY-.05,12),satin);
 stem.position.y=(seatY-.05)/2+.028;group.add(stem);
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5,r=lounge?.20:.14;
  const spoke=new THREE.Mesh(new THREE.BoxGeometry(.032,.032,2*r),satin);
  spoke.rotation.y=angle;spoke.position.set(Math.sin(angle)*r,.054,Math.cos(angle)*r);group.add(spoke);
 }
 scene.add(group);
 const clearance=lounge?.39:.265;
 addCollider(xx-clearance,zz-clearance,xx+clearance,zz+clearance);
}
function studyTable(mx,my,w,d){
 const xx=X(mx),zz=interiorZ(my);
 part('study-table',xx,.744,zz,w,.055,d,warmWood);
 for(const sx of [-1,1])for(const sz of [-1,1]){
  part('study-table-leg',xx+sx*(w/2-.071),.36,zz+sz*(d/2-.11),.046,.72,.046,black);
 }
 addCollider(xx-w/2,zz-d/2,xx+w/2,zz+d/2);
}
for(const [mx,my,mat] of [[1359,732,blue],[1394,733,lime],[1490,731,blue]]){
 studyTable(mx,my,.78,1.86);
 for(const side of [-1,1])for(const depth of [-5.5,5.5]){
  swivel('study-chair',mx+side*10,my+depth,-side*Math.PI/2,mat);
 }
}
studyTable(1530,697,.73,4.48);
for(const my of [672,684,696,708,720])swivel('east-table-chair',1519,my,Math.PI/2,blue);
studyTable(1443,730,.72,1.65);
for(const side of [-1,1]){
 const xx=X(1443+side*12),zz=interiorZ(733);
 part('booth-seat',xx,.35,zz,.57,.25,1.29,slate);
 part('booth-back',xx+side*.24,.63,zz,.122,.60,1.29,slate);
 addCollider(xx-.29,zz-.65,xx+.29,zz+.65);
}
swivel('orange-lounge-chair',1371,639,.07,tangerine,true);
swivel('lime-lounge-chair',1454,637,-.22,lime,true);
swivel('lime-lounge-chair',1473,646,-.56,lime,true);
function roundPart(name,mx,my,y,rTop,rBottom,h,mat){
 return wingMesh('peggy-'+name,new THREE.CylinderGeometry(rTop,rBottom,h,32),mat,X(mx),y,interiorZ(my));
}
roundPart('orange-chair-side-table-stem',1362,642,.255,.034,.04,.51,satin);
roundPart('orange-chair-side-table-top',1362,642,.528,.265,.265,.035,ivory);
addCollider(X(1362)-.23,interiorZ(642)-.23,X(1362)+.23,interiorZ(642)+.23);
roundPart('coffee-table-taper',1460,655,.245,.174,.272,.49,warmWood);
roundPart('coffee-table-top',1460,655,.504,.38,.38,.032,ivory);
addCollider(X(1460)-.38,interiorZ(655)-.38,X(1460)+.38,interiorZ(655)+.38);
roundPart('window-table-base',1502,650,.36,.058,.058,.69,satin);
roundPart('window-table-foot',1502,650,.028,.28,.28,.034,satin);
roundPart('window-table-top',1502,650,.728,.59,.59,.044,ivory);
addCollider(X(1502)-.59,interiorZ(650)-.59,X(1502)+.59,interiorZ(650)+.59);
for(const [mx,my] of [[1495,662],[1509,662],[1502,637]]){
 roundPart('gray-ottoman',mx,my,.22,.31,.31,.40,felt);
 roundPart('ottoman-cushion',mx,my,.435,.305,.31,.063,felt);
 addCollider(X(mx)-.31,interiorZ(my)-.31,X(mx)+.31,interiorZ(my)+.31);
}
for(const [mx,my] of [[1352,645],[1367,714],[1404,651],[1426,701],[1460,673],[1499,707],[1531,690]]){
 const zz=interiorZ(my);
 const panel=wingMesh('peggy-ceiling-troffer',new THREE.PlaneGeometry(1.2,.58),M.light,X(mx),H-.016,zz);
 panel.rotation.x=Math.PI/2;
}
for(const [mx,my,color] of [[1352,653,0xffecda],[1415,702,0xffebd7],[1478,648,0xc9eaff],[1516,698,0xffe3cf]]){
 const lamp=new THREE.PointLight(color,.64,7.3,1.48);
 lamp.position.set(X(mx),H-.29,interiorZ(my));scene.add(lamp);
}
shiftLounge(loungeMeshStart,loungeColliderStart);
// Closed service rooms behind a real chamfer rather than a rectangular block.
const serviceCorner=[[975,822],[1262,822],[1262,883],[1220,933],[1220,945],[975,945]];
const serviceShape=new THREE.Shape(serviceCorner.map(([x,y])=>new THREE.Vector2(X(x),Z(y))));
const serviceShell=wingMesh('gsb-service-block',new THREE.ExtrudeGeometry(serviceShape,{depth:H,bevelEnabled:false}),cream,0,H,0,true);
serviceShell.rotation.x=Math.PI/2;
addCollider(X(975),Z(822),X(1220),Z(945));
addCollider(X(1220),Z(822),X(1262)+.11,Z(883));
// The movement system uses rectangular colliders. Short strips follow the
// chamfer without restoring the old corner's invisible rectangular barrier.
for(let y=883;y<933;y+=2){
 const edge=1262-(y-883)*42/50;
 addCollider(X(1220),Z(y),X(edge)+.085,Z(y+2));
}

function serviceFace([ax,ay],[bx,by]){
 const startX=X(ax),startZ=Z(ay),dx=X(bx)-startX,dz=Z(by)-startZ;
 const length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length,rotation=Math.atan2(nx,nz);
 const position=(at,offset)=>[startX+dx*at/length+nx*offset,startZ+dz*at/length+nz*offset];
 const box=(name,at,y,offset,w,h,d,mat)=>{
  const [xx,zz]=position(at,offset),mesh=part(name,xx,y,zz,w,h,d,mat);
  mesh.rotation.y=rotation;return mesh;
 };
 const surface=(name,at,y,offset,w,h,mat)=>{
  const [xx,zz]=position(at,offset);return panel(name,xx,y,zz,w,h,rotation,mat);
 };
 const wood=restroomDesign.restroomCladding(length,H);
 function veneer(a,b,bottom=0){
  const mesh=surface('diagonal-oak-service-wall',(a+b)/2,(bottom+H)/2,.11,b-a,H-bottom,wood);
  const uv=mesh.geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(b-uv.getX(i)*(b-a))/length,(bottom+uv.getY(i)*(H-bottom))/H);
  if(!bottom)box('service-baseboard',(a+b)/2,.048,.126,b-a,.096,.034,black);
 }
 return {length,position,box,surface,veneer,wood};
}
const landingFace=serviceFace(serviceCorner[0],[1262+.11/S,822]);
// This finish sits behind the original bulletin board on the escalator run.
{
 landingFace.surface('diagonal-oak-landing-wall',landingFace.length/2,H/2,.012,landingFace.length,H,landingFace.wood);
 landingFace.box('escalator-wood-baseboard',landingFace.length/2,.047,.023,landingFace.length,.094,.024,black);
}
const doorFace=serviceFace(serviceCorner[1],serviceCorner[2]);
const angledFace=serviceFace(serviceCorner[2],serviceCorner[3]);
const storageDoor=angledFace.length*.79;
function serviceDoor(face,label,at,width,leaves,finish){
 const firstMesh=scene.children.length;
 const high=2.15,leafW=width/leaves;
 for(const edge of [at-width/2,at+width/2])face.box(label+'-jamb',edge,high/2,.074,.035,high,.107,black);
 face.box(label+'-head',at,high+.012,.074,width+.035,.029,.107,black);
 for(let i=0;i<leaves;i++){
  const center=at-width/2+leafW*(i+.5);
  face.box(label+'-leaf',center,1.077,.038,leafW-.012,2.134,.054,finish).userData.roomLabel=label;
  const handle=leaves===2?at+(i===0?-.095:.095):center-leafW*.32;
  face.box(label+'-lever',handle,1.01,.108,.115,.028,.057,black);
  face.box(label+'-lever-mount',handle,1.01,.077,.039,.049,.039,black);
  const hinge=center+(i===0?-.46:.46)*leafW;
  for(const y of [.24,1.05,1.93])face.box(label+'-hinge',hinge,y,.069,.029,.10,.025,black);
 }
 const a=face.position(at),b=face.position(at+1);
 preserveDoorParts(firstMesh,a,[b[0]-a[0],b[1]-a[1]]);
}
// Mount the Level 4 assembly against the existing service block.
const restroomBay=restroomDesign.cladRestroomBay(doorFace.length,H,'5.118','5.120');
const [restroomX,restroomZ]=doorFace.position(doorFace.length/2,.205);
restroomBay.position.set(restroomX,0,restroomZ);
restroomBay.rotation.y=Math.PI/2;
const restroomMeshStart=scene.children.length;scene.add(restroomBay);
preserveDoorParts(restroomMeshStart,[restroomX,restroomZ],[0,1]);
const marker=restroomBay.getObjectByName('Women’s accessible restroom projecting sign').clone(true);
const [markerX,markerZ]=landingFace.position(landingFace.length-.21,.018);
marker.position.set(markerX,2.55,markerZ);marker.rotation.y=Math.PI;scene.add(marker);
angledFace.veneer(-.043,storageDoor-.48);
angledFace.veneer(storageDoor+.48,angledFace.length);
angledFace.veneer(storageDoor-.48,storageDoor+.48,2.18);
angledFace.box('angled-wood-end-return',angledFace.length-.012,H/2,.055,.026,H,.112,angledFace.wood);
// Carry the service-wall base around the white return and the 5.302 corner.
{
 const returnX=X(1220),cornerX=X(1262),north=Z(945),south=Z(994),depth=.020;
 const junction=Z(933)+.11;
 const outline=[
  angledFace.position(angledFace.length,.109),
  [returnX,junction],[returnX,north],[cornerX,north],[cornerX,south],
  [cornerX+depth,south],[cornerX+depth,north-depth],[returnX+depth,north-depth],
  [returnX+depth,junction],angledFace.position(angledFace.length,.143)
 ];
 const profile=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x,-z)));
 const trim=new THREE.ExtrudeGeometry(profile,{depth:.096,bevelEnabled:false});
 wingMesh('service-corner-baseboard',trim,black,0,0,0).rotation.x=-Math.PI/2;
}
serviceDoor(angledFace,'5.122',storageDoor,.93,1,westOak);
const fountainAt=angledFace.length*.32;
const fountainFixture=restroomDesign.hallwayFixtures.makeDrinkingFountain();
const [fountainMountX,fountainMountZ]=angledFace.position(fountainAt,.12);
fountainFixture.position.set(fountainMountX,0,fountainMountZ);
fountainFixture.rotation.y=Math.atan2(
  angledFace.position(fountainAt,1)[0]-fountainMountX,
  angledFace.position(fountainAt,1)[1]-fountainMountZ);
scene.add(fountainFixture);
const [fountainX,fountainZ]=angledFace.position(fountainAt,.30);
addCollider(fountainX-.35,fountainZ-.35,fountainX+.35,fountainZ+.35);

function servicePlaque(face,name,at,lines){
 const [xx,zz]=face.position(at,.138);
 const rotation=face.surface(name+'-plaque-mount',at,1.43,.134,.18,.34,black).rotation.y;
 lettering(name+'-plaque',xx,1.43,zz,.165,.30,rotation,lines,'Arial','#222321','#eee5d0');
}
servicePlaque(angledFace,'5.122',storageDoor-.66,['STORAGE','5.122']);
for(const [mx,color]of [[1245,0x82888b],[1254,0x224b7a]]){
 const bx=X(mx),bz=Z(817),binMat=std({color,roughness:.62});
 wingMesh('gsb-wood-wall-bin',new THREE.CylinderGeometry(.26,.24,.77,28),binMat,bx,.385,bz,true);
 const rim=wingMesh('gsb-bin-rim',new THREE.TorusGeometry(.204,.055,10,28),std({color:0xbfc7c5,roughness:.55}),bx,.78,bz);
 rim.rotation.x=-Math.PI/2;
 const hole=wingMesh('gsb-bin-opening',new THREE.CircleGeometry(.205,24),black,bx,.769,bz);
 hole.rotation.x=-Math.PI/2;
 addCollider(bx-.26,bz-.26,bx+.26,bz+.26);
}
// Study alcove outside the lounge, south of its doorway, leaves a clear path.
const alcoveMeshStart=scene.children.length,alcoveColliderStart=colliders.length;
const ax=X(1317),az=Z(802);
part('alcove-study-table',ax,.74,az,.68,.055,1.95,oak);for(const s of [-1,1])part('alcove-table-leg',ax,.36,az+s*.75,.50,.72,.035,black);
addCollider(ax-.35,az-.99,ax+.35,az+.99);chair(ax-.77,az-.5,Math.PI/2,gray);chair(ax-.77,az+.5,Math.PI/2,gray);
// Red exit text over lounge glazing.
const [ec,ek]=cvs(384,140);ek.fillStyle='#eeeadd';ek.fillRect(0,0,384,140);ek.fillStyle='#dd2424';ek.font='700 110px Arial';ek.textAlign='center';ek.fillText('EXIT',192,110);
panel('exit',x-.06,2.84,z,.41,.15,-Math.PI/2,new THREE.MeshBasicMaterial({map:tex(ec)}));
shiftLounge(alcoveMeshStart,alcoveColliderStart);
seed=saved;
}

// Finance Centers hallway and the west end of the 5.142 frontage.
let paintFinanceDirectory;
{
 const {west,east,center,alcoveBack}=FINANCE_HALL;
 const {west:classWest,front,partition,insideWidth}=C142;
 const innerRight=classWest+insideWidth,north=FINANCE_WEST.landing,cross=356;
 const cream=std({color:0xf1ede2,roughness:.84});
 const orange='#a64722',navy='#142238';
 const developmentDoor=487,developmentWidth=1.81,developmentHeight=2.16;
 const developmentNorth=developmentDoor-developmentWidth/(2*S);
 const developmentSouth=developmentDoor+developmentWidth/(2*S);
 const receptionNorth=developmentDoor-21,receptionSouth=developmentDoor+21,receptionBack=west-32;

 wingBox('finance-north-offices',FINANCE_WEST.mural,205,CLASSROOM_BEND.officeEnd,north,0,H,cream);
 wingBox('finance-development-offices-north',640,cross,west,receptionNorth,0,H,cream);
 wingBox('finance-development-offices',640,receptionSouth,west,front,0,H,cream);
 wingBox('development-reception-back',640,receptionNorth,receptionBack,receptionSouth,0,H,cream);
 wingBox('development-entry-north-return',receptionBack,receptionNorth,west,developmentNorth,0,H,cream);
 wingBox('development-entry-south-return',receptionBack,developmentSouth,west,receptionSouth,0,H,cream);
 camBlockers.push(wingBox('development-entry-header',west-2,developmentNorth,west,developmentSouth,developmentHeight,H,cream,false));
 // The closed entrance admits a view into reception through the glass.
 addCollider(X(west)-.10,Z(developmentNorth),X(west)+.035,Z(developmentSouth));
 carpetRect(receptionBack,developmentNorth,west,developmentSouth);
 wingBox('finance-classrooms-north',east,cross,CLASSROOM_BEND.southCorner,420,0,H,cream);
 wingBox('finance-5136-north-return',CLASSROOM_BEND.southCorner,CLASSROOM_BEND.office136Start,1127,420,0,H,cream);
 wingBox('finance-5142b-back',alcoveBack,420,1127,451,0,H,cream);
 wingBox('finance-classrooms-south',east,451,1127,520,0,H,cream);
 wingBox('finance-classroom-side',east,520,classWest,front,0,H,cream);
 wingBox('finance-5142a-header',classWest,648,innerRight,partition,2.16,H,westOak,false);
 carpetRect(east,420,alcoveBack,451);
 carpetRect(classWest,648,innerRight,partition);

 const frontTrim=std({color:0x1a1a19,roughness:.66});
 for(const [name,start,end] of [['north',cross,developmentNorth],['south',developmentSouth,front]]){
  wingBox('development-base-'+name,west,start,west+.035/S,end,0,.12,frontTrim,false);
 }
 for(const [name,x1,z1,x2,z2] of [
  ['east-north',east-1,cross,east,420],
  ['east-south',east-1,451,east,front],
  ['cross-north',FINANCE_WEST.mural,north,CLASSROOM_BEND.officeEnd,north+1],
  ['cross-south',east,cross-1,CLASSROOM_BEND.southCorner,cross],
  ['alcove-north',east,420,alcoveBack,421],['alcove-south',east,450,alcoveBack,451]
 ])wingBox('finance-base-'+name,x1,z1,x2,z2,0,.12,westTrim,false);
 wingBox('finance-base-south',east,front,classWest,front+.02/S,0,.10,frontTrim,false);

 function graphic(name,mx,my,dir,w,h,y,paint,off=.02){
  const [c,ctx]=cvs(Math.ceil(w*210),Math.ceil(h*210));
  ctx.scale(c.width/1000,c.height/600);
  paint(ctx);
  const p=decal(mx,my,dir,w,h,y,std({map:tex(c),transparent:true,roughness:.7,depthWrite:false}),off);
  p.name='finance-'+name;
  return p;
 }

 function polygon(ctx,color,points){
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();
 }

 const centerNames=[
   ['AIM INVESTMENT CENTER',0],
   ['HICKS, MUSE, TATE & FURST CENTER',1.7],
   ['FOR PRIVATE EQUITY FINANCE',2.8],
   ['KAY BAILEY HUTCHISON ENERGY CENTER',4.5],
   ['FOR BUSINESS, LAW, AND POLICY',5.6],
   ['REAL ESTATE CENTER',7.3]
 ];
 // Paint at the same scale along both axes so the lettering keeps its proportions.
 const muralWidth=(classWest-east)*S;
 const [muralCanvas,mural]=cvs(muralWidth*200,H*200);
 const wedge=[[0,0],[324,0],[0,335]];
 mural.save();
 polygon(mural,'#aa4935',wedge);
 mural.clip();
 mural.fillStyle='#3c201e';
 mural.beginPath();
 for(let y=2;y<335;y+=4.5)for(let x=2+(Math.floor(y/4.5)%2)*2.25;x<324;x+=4.5){
  mural.moveTo(x+1.03,y);
  mural.ellipse(x,y,1.03,.9,0,0,2*Math.PI);
 }
 mural.fill();
 mural.restore();
 polygon(mural,'#19222e',[[0,335],[190,560],[0,560]]);
 for(let i=0;i<4;i++){
  const x=23+i*22;
  polygon(mural,'#b54b2d',[[x,335],[x+12,315],[x+22,315],[x+10,335],[x+22,355],[x+12,355]]);
 }
 const muralFont='"Barlow Condensed","Arial Narrow",sans-serif';
 mural.font=`700 38px ${muralFont}`;
 mural.fillStyle='#171c26';
 mural.fillText('THIS WAY TO THE',163,252,237);
 mural.fillStyle='#ac422c';
 mural.fillText('FINANCE CENTERS',163,291,250);
 mural.fillStyle='#20242a';
 mural.font=`700 18px ${muralFont}`;
 centerNames.forEach(([line,offset])=>mural.fillText(line,163,326+offset*18,320));
 const muralMaterial=std({map:tex(muralCanvas),transparent:true,roughness:.78,depthWrite:false});
 decal((east+classWest)/2,front,'s',muralWidth,H,H/2,muralMaterial,.008).name='finance-5148-finance-centers-mural';

 const directoryOffset=2.86;
 const directory=graphic('5148-floor-directory',east+directoryOffset/S,front,'s',.50,.51,1.48,ctx=>{
  ctx.fillStyle='#bcb7a8';ctx.fillRect(0,0,1000,600);
  ctx.fillStyle='#202225';ctx.fillRect(24,20,952,560);
  polygon(ctx,'#c86a2a',[[155,56],[474,56],[563,214],[680,328],[800,328],[800,508],[209,508],[209,287],[398,287]]);
  ctx.fillStyle='#2588b8';ctx.fillRect(208,300,115,193);ctx.fillRect(370,122,86,120);
  ctx.fillStyle='#f7ddba';ctx.fillRect(326,319,201,146);ctx.fillRect(554,360,155,148);
  ctx.fillStyle='#faf4e7';ctx.textAlign='center';ctx.font=`700 43px ${SIGNF}`;
  ctx.fillText('CBA/GSB FLOOR PLAN · FIFTH FLOOR',500,556,904);
 });
 const directoryTexture=directory.material.map;
 paintFinanceDirectory=plan=>{
  const ctx=directoryTexture.image.getContext('2d');
  ctx.fillStyle='#202225';ctx.fillRect(60,38,880,476);
  const scale=plan.naturalWidth/1448;
  ctx.drawImage(plan,220*scale,22*scale,1018*scale,1035*scale,108,39,784,473);
  directoryTexture.needsUpdate=true;
 };

 const faceZ=Z(front);
 const strobeHousing=std({color:0xdad5c9,roughness:.68});
 const strobeLens=std({color:0xb9b9ae,roughness:.24,metalness:.38});
 const strobeX=X(east)+4.07;
 wingPart('finance-strobe-housing',strobeX,2.12,faceZ+.023,.14,.135,.048,strobeHousing);
 wingPart('finance-strobe-lens',strobeX,2.10,faceZ+.051,.107,.039,.017,strobeLens);
 graphic('5148-outlet',east+2.31/S,front,'s',.079,.126,.30,ctx=>{
  ctx.fillStyle='#55534c';ctx.fillRect(0,0,1000,600);
  for(const y of [160,435]){
   ctx.fillStyle='#d2cabc';ctx.beginPath();ctx.ellipse(500,y,255,108,0,0,2*Math.PI);ctx.fill();
   ctx.fillStyle='#403e38';ctx.fillRect(386,y-55,52,70);ctx.fillRect(562,y-55,52,70);
   ctx.fillRect(466,y+43,68,30);
  }
 });

 const benchOak=std({map:westOak.map,color:0xac9276,roughness:.55});
 const benchGrain=westOak.map.clone();
 benchGrain.center.set(.5,.5);benchGrain.rotation=Math.PI/2;benchGrain.needsUpdate=true;
 const benchRail=std({map:benchGrain,color:0xac9276,roughness:.55});
 const benchBack=std({map:benchGrain,color:0x80684f,roughness:.67});
 const vinyl=std({color:0x285b55,roughness:.48});
 function financeBench(name,x,wallZ,seatMaterial=vinyl){
  const width=1.74,depth=.51,height=.46,side=.044,bevel=.017;
  const z=wallZ+.043+depth/2;
  for(const edge of [-1,1])wingPart(name+'-end',x+edge*(width-side)/2,.216,z,side,.432,depth,benchOak);
  wingPart(name+'-seat-board',x,.348,z,width-2*side,.036,depth-.018,benchRail);
  wingPart(name+'-recessed-board',x,.167,z-.151,width-2*side,.30,.046,benchBack);
  const halfWidth=(width-2*side)/2-bevel,halfDepth=(depth-.046)/2-bevel;
  const profile=new THREE.Shape();
  profile.moveTo(-halfWidth,-halfDepth);profile.lineTo(halfWidth,-halfDepth);
  profile.lineTo(halfWidth,halfDepth);profile.lineTo(-halfWidth,halfDepth);profile.closePath();
  const cushion=new THREE.ExtrudeGeometry(profile,{
   depth:height-.366-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3
  });
  cushion.rotateX(-Math.PI/2);
  wingMesh(name+'-cushion',cushion,seatMaterial,x,.366+bevel,z);
  addCollider(x-width/2,z-depth/2,x+width/2,z+depth/2);
 }
 financeBench('finance-front-bench-west',X(east)+1.18,faceZ);
 financeBench('finance-front-bench-east',X(east)+3.15,faceZ);

 // A pane in a built-up oak leaf leaves a real sightline into 5.142 and 5.142A.
 const glass=std({color:0xadc4cf,transparent:true,opacity:.17,roughness:.22,depthWrite:false});
 const closedPane=new THREE.MeshBasicMaterial({color:0xb8bab0});
 const kick=std({color:0x342b22,roughness:.64,metalness:.16});
 function oakLeaf(name,x,z,angle,width,liteWidth,backed=false,bottom=.84,oak=westOak){
  const firstMesh=scene.children.length;
  const group=new THREE.Group();group.name='finance-'+name;group.position.set(x,0,z);group.rotation.y=angle;
  scene.add(group);
  function piece(mat,cx,y,cz,w,h,d){
   const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   m.position.set(cx,y,cz);group.add(m);return m;
  }
  const height=2.11,left=.13,right=left+liteWidth,top=1.86;
  piece(oak,width/2,bottom/2,0,width,bottom,.046);
  piece(oak,width/2,(top+height)/2,0,width,height-top,.046);
  piece(oak,left/2,(top+bottom)/2,0,left,top-bottom,.046);
  piece(oak,(right+width)/2,(top+bottom)/2,0,width-right,top-bottom,.046);
  for(const edge of [left,right])piece(westTrim,edge,(top+bottom)/2,0,.018,top-bottom,.055);
  for(const edge of [bottom,top])piece(westTrim,(left+right)/2,edge,0,liteWidth,.018,.055);
  piece(backed?closedPane:glass,(left+right)/2,(top+bottom)/2,0,liteWidth-.016,top-bottom-.016,.011);
  if(backed)piece(cream,(left+right)/2,1.16,.006,liteWidth-.021,.34,.004);
  for(const side of [-1,1]){
   piece(kick,width/2,.12,side*.025,width-.045,.21,.008);
   piece(westHardware,width-.064,1.01,side*.034,.05,.14,.019);
   piece(westHardware,width-.115,1,side*.052,.134,.025,.043);
  }
  preserveDoorParts(firstMesh,[x+Math.cos(angle)*width/2,z-Math.sin(angle)*width/2],[Math.cos(angle),-Math.sin(angle)]);
  return group;
 }

 function closedLeaves(name,left,right,z,count){
  const firstMesh=scene.children.length;
  const span=right-left,width=span/count;
  for(let i=0;i<count;i++)oakLeaf(name,left+i*width+.008,z,0,width-.016,.24);
  addCollider(left,z-.05,right,z+.05);
  preserveDoorParts(firstMesh,[(left+right)/2,z],[1,0]);
 }
 closedLeaves('5142-front-door',X(C142.door-C142.jamb),X(C142.door+C142.jamb),Z(front),1);
 const innerDoorStart=scene.children.length;
 wingPart('5142a-frame-head',X((classWest+innerRight)/2),2.145,Z(partition),insideWidth*S,.065,.11,westTrim);
 for(const mx of [classWest,innerRight])wingPart('5142a-frame-jamb',X(mx),1.07,Z(partition),.071,2.14,.11,westTrim);
 closedLeaves('5142a-leaf',X(classWest)+.03,X(innerRight)-.03,Z(partition),2);
 preserveDoorParts(innerDoorStart,[X((classWest+innerRight)/2),Z(partition)],[1,0]);
 wingBox('5142-low-cabinet',classWest,672,classWest+7.8,691,0,.65,westTrim);
 wingPart('5142-side-wall-screen',X(classWest)+.048,1.56,Z(681),.086,.57,1.02,westTrim);
 wingPart('5142-side-wall-screen-face',X(classWest)+.094,1.56,Z(681),.007,.50,.95,std({color:0x344149,roughness:.37}));

 function sideDoor(name,mx,my,dir){
  const firstMesh=scene.children.length;
  const d=DIR[dir],normal=d.n[0],x=X(mx)+normal*.042,z=Z(my),w=.91;
  wingPart(name+'-head',x,2.15,z,.085,.065,w+.12,westTrim);
  for(const offset of [-w/2,w/2])wingPart(name+'-jamb',x,1.075,z+offset,.085,2.15,.058,westTrim);
  oakLeaf(name+'-door',x+normal*.012,z+normal*(w/2-.027),d.r,w-.054,.20,true);
  preserveDoorParts(firstMesh,[x,z],[0,1]);
 }
 for(const [tag,my] of [['5.148',665],['5.146',595],['5.144',526]]){
  sideDoor(tag,east,my,'w');
  wingPlaque(tag+'-room-plaque',east,my-10,'w',tag==='5.144'?['Conference','Room',tag]:[tag],.17,.34);
 }
 sideDoor('5.142B',alcoveBack,435,'w');
 wingPlaque('5.142B-alcove-plaque',east,454,'w',['Classroom','5.142 / 5.142B','64 seated'],.24,.43);
 {
  const x=X(west),z=Z(developmentDoor),leafWidth=.90,half=developmentWidth/2;
  const frame=std({color:0x201e1c,roughness:.52});
  const doorOak=std({map:westOak.map,color:0xd49b72,roughness:.49});
  const leaf=oakLeaf('5.175-door',x+.003,z-leafWidth/2,-Math.PI/2,leafWidth,.61,false,.51,doorOak);
  camBlockers.push(...leaf.children);
  wingPart('development-frame-head',x,developmentHeight-.036,z,.095,.072,developmentWidth,frame,true);
  for(const side of [-1,1]){
   const jamb=z+side*(half-.030),doorJamb=z+side*(leafWidth/2+.031);
   const lightZ=(jamb+doorJamb)/2,lightWidth=Math.abs(jamb-doorJamb)+.012;
   for(const at of [jamb,doorJamb])wingPart('development-frame-jamb',x,1.06,at,.097,2.12,.062,frame,true);
   for(const y of [.036,.68,1.36])wingPart('development-sidelight-rail',x,y,lightZ,.081,.071,lightWidth,frame,true);
   for(const [bottom,top] of [[.072,.645],[.715,1.325],[1.395,2.124]]){
    wingPart('development-sidelight-pane',x-.013,(bottom+top)/2,lightZ,.012,top-bottom,lightWidth-.065,glass,true);
   }
  }
  for(const y of [.28,1.13,1.89])wingPart('development-door-hinge',x+.028,y,z-leafWidth/2+.009,.034,.087,.023,frame);
  wingPlaque('5.175-room-plaque',west,503,'e',['5.175','Development &','External Relations'],.145,.31);

  const paper=std({color:0xe9e4d8,roughness:.84});
  for(const y of [.92,1.165]){
   wingPart('development-sidelight-notice',x-.006,y,z+.67,.004,.184,.21,paper);
   for(const [dy,w] of [[.04,.13],[.006,.16],[-.02,.13],[-.041,.105]]){
    wingPart('development-sidelight-notice-print',x-.003,y+dy,z+.67,.001,.006,w,westHardware);
   }
  }

  const fabric=std({color:0x9b8972,roughness:.95});
  wingPart('development-reception-seat-base',x-1.66,.19,z+.19,.62,.37,1.15,fabric);
  const cushion=upholsteryMesh(.61,.10,1.14,.04,fabric);
  cushion.name='atrium-development-reception-seat';cushion.position.set(x-1.64,.39,z+.19);scene.add(cushion);
  wingPart('development-reception-seat-back',x-1.96,.63,z+.19,.15,.58,1.14,fabric);
  for(const side of [-1,1])wingPart('development-reception-seat-arm',x-1.65,.50,z+.19+side*.52,.58,.13,.12,fabric);
  wingPart('development-reception-desk',x-.86,.43,z-.47,.50,.86,.58,doorOak);
  wingPart('development-reception-counter',x-.86,.88,z-.47,.59,.06,.65,M.tabletop);
  wingPart('development-reception-monitor',x-.98,1.018,z-.46,.035,.215,.31,M.dark);

  graphic('development-lettering',west,developmentDoor,'e',2.18,.47,2.49,ctx=>{
   ctx.scale(1000/218,600/47);
   ctx.fillStyle='#201a18';ctx.textAlign='center';
   ctx.shadowColor='rgba(20,14,12,.39)';ctx.shadowOffsetX=1;ctx.shadowOffsetY=1.5;
   for(const [label,y] of [['DEVELOPMENT AND',16],['EXTERNAL RELATIONS',36]]){
    fitText(ctx,label,212,18,'700','Georgia');ctx.fillText(label,109,y);
   }
  },.015);
 }

 function scholarshipPlaque(ctx,x,y,w,h,caption,portrait=false){
  ctx.fillStyle='rgba(34,26,21,.23)';ctx.fillRect(x+.34,y+.52,w,h);
  ctx.fillStyle='#9c553e';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#d39572';ctx.fillRect(x+.22,y+.21,w-.44,h-.42);
  const metal=ctx.createLinearGradient(x,y,x+w,y+h);
  metal.addColorStop(0,'#b5b9b8');metal.addColorStop(.42,'#dedfd9');metal.addColorStop(1,'#a4a9a8');
  ctx.fillStyle=metal;ctx.fillRect(x+.65,y+.66,w-1.30,h-1.32);
  ctx.strokeStyle='rgba(96,101,99,.58)';ctx.lineWidth=.17;ctx.strokeRect(x+1.02,y+1.08,w-2.04,h-2.16);
  ctx.fillStyle='#4e5351';ctx.textAlign='center';
  if(portrait){
   ctx.beginPath();ctx.arc(x+w/2,y+h*.24,h*.071,0,Math.PI*2);
   ctx.arc(x+w/2,y+h*.24,h*.046,0,Math.PI*2,true);ctx.fill('evenodd');
  }
  if(caption){
   ctx.font=`600 ${Math.min(2.7,h*.25)}px Georgia`;
   ctx.fillText(caption,x+w/2,y+h*(portrait?.43:.58),w-3.4);
  }
  if(!caption&&!portrait)for(const [start,length] of [[.16,.17],[.35,.23],[.60,.12],[.74,.10]]){
   ctx.fillRect(x+w*start,y+h*.51,w*length,.46);
  }
  if(portrait||h>=17)for(let i=0;i<5;i++){
   const span=w*[.60,.69,.54,.63,.40][i];
   ctx.fillRect(x+(w-span)/2,y+h*(.49+i*.071),span,.19);
  }
  ctx.fillStyle='rgba(255,255,255,.17)';ctx.fillRect(x+.90,y+.87,w-1.8,.65);
 }
 for(const {id,my,title,subtitle,rows,w,h,gap} of [
  {id:'presidents',my:647,title:'Endowed President’s Scholarship',rows:[15,14,15,6],w:.197,h:.242,gap:.017},
  {id:'scholars',my:587,title:'McCombs Scholars',subtitle:'Forty Acres Scholarship',rows:[5,4,5,4,2],w:.435,h:.096,gap:.017},
  {id:'deans',my:532,title:'Endowed Dean’s Scholarship',rows:[15,14,15,5],w:.197,h:.242,gap:.017}
 ]){
  const width=rows[0]*(w+gap)-gap+.035,height=1.66;
  const firstTop=subtitle?70:51;
  graphic('development-donor-wall-'+id,west,my,'e',width,height,1.575,ctx=>{
   // Use the same units on both axes so engraved text and metal frames retain their proportions.
   ctx.scale(1000/(width*100),600/(height*100));
   const cx=width*50;
   ctx.textAlign='center';ctx.fillStyle='#211b18';
   ctx.font=`700 ${subtitle?16:11.4}px Georgia`;
   ctx.fillText(title,cx,16,width*95);
   if(subtitle){
    ctx.font='500 12.7px Georgia';ctx.fillText(subtitle,cx,32,width*94);
   }
   scholarshipPlaque(ctx,cx-36,subtitle?38:22,72,23,subtitle||title);
   for(const [row,count] of rows.entries()){
    const inset=1.75+(row%2?(w+gap)*50:0);
    for(let col=0;col<count;col++){
     scholarshipPlaque(ctx,inset+col*(w+gap)*100,firstTop+row*(h+gap)*100,
      w*100,h*100,null,!subtitle);
    }
   }
  },.018);
 }
 graphic('development-adams-scholar-plaque',west,467,'e',.31,.50,1.52,ctx=>{
  ctx.scale(1000/31,600/50);
  scholarshipPlaque(ctx,1,1,29,48,'John L. Adams Scholar of the Year',true);
 },.019);

 const seam=std({color:0x413838,roughness:.66,transparent:true,opacity:.38,depthWrite:false});
 for(const my of [691,657,623,589,555,521,487,453,419,385]){
  const joint=wingMesh('development-terrazzo-joint',new THREE.PlaneGeometry((east-west)*S,.004),seam,X(center),.0015,Z(my));
  joint.rotation.x=-Math.PI/2;
 }
 const ventEdge=std({color:0xbab7ae,roughness:.49,metalness:.30});
 const ventDark=std({color:0x595955,roughness:.77});
 for(const my of [648,535,473]){
  const x=X(center+7),z=Z(my);
  wingPart('development-ceiling-diffuser-frame',x,H-.021,z,.577,.035,.577,ventEdge);
  wingPart('development-ceiling-diffuser-recess',x,H-.042,z,.51,.012,.51,ventDark);
  for(const size of [.49,.36,.23]){
   for(const side of [-1,1]){
    wingPart('development-ceiling-diffuser-louver',x,H-.047,z+side*(size-.037)/2,size,.018,.037,ventEdge);
    wingPart('development-ceiling-diffuser-louver',x+side*(size-.037)/2,H-.047,z,.037,.018,size-.074,ventEdge);
   }
  }
 }
 const ceilingIvory=std({color:0xe1dcd1,roughness:.72});
 for(const my of [686,567,507]){
  const x=X(center-6),z=Z(my);
  wingMesh('development-ceiling-device-ring',new THREE.CylinderGeometry(.066,.066,.019,20),ceilingIvory,x,H-.014,z);
  wingMesh('development-ceiling-device-cap',new THREE.CylinderGeometry(.032,.046,.026,20),ventEdge,x,H-.034,z);
 }

 function financeTrail(start,end,markers){
  const span=end-start;
  graphic('wayfinding-trail-'+start,east,(start+end)/2,'w',span*S,.42,1.43,ctx=>{
   ctx.save();ctx.translate(0,300);ctx.scale(1,span*S*.6/.42);
   const y=0;
   const step=3.3/span*1000;
   ctx.fillStyle='#b4b2a9';
   for(let x=step/2;x<1000;x+=step){ctx.beginPath();ctx.arc(x,y,step*.14,0,7);ctx.fill();}
   for(const [my,icon] of markers){
    const x=(my-start)/span*1000,r=2.45/span*1000;
    ctx.fillStyle=orange;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    ctx.fillStyle='#f7f0df';ctx.strokeStyle='#f7f0df';ctx.lineWidth=.10;
    if(icon==='buildings'){
     ctx.strokeRect(-.56,-.34,.28,.81);ctx.strokeRect(-.17,-.62,.31,1.08);ctx.strokeRect(.25,-.22,.29,.69);
     for(const column of [-.48,-.06,.34])for(const row of [-.15,.04,.23])ctx.fillRect(column,row,.07,.065);
    }else if(icon==='pie'){
     ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,.54,-1.55,0,true);ctx.closePath();ctx.fill();
     ctx.beginPath();ctx.moveTo(.09,-.1);ctx.arc(.09,-.1,.51,-1.55,0);ctx.closePath();ctx.fill();
    }else{
     for(const [i,bar] of [.22,.43,.65].entries())ctx.fillRect(-.52+.37*i,.48-bar,.22,bar);
     ctx.beginPath();ctx.moveTo(-.57,.09);ctx.lineTo(-.19,-.16);ctx.lineTo(.13,-.18);ctx.lineTo(.51,-.58);ctx.stroke();
    }
    ctx.restore();
   }
   ctx.restore();
  });
 }
 financeTrail(457,518,[[478,'buildings']]);
 financeTrail(535,587,[[557,'pie']]);
 financeTrail(605,655,[[632,'chart']]);
 financeTrail(674,699,[]);

 for(const [my,color] of [[470,0x264870],[480,0x424748]]){
  const x=X(east)-.35,z=Z(my),r=.246;
  const body=std({color,roughness:.72,metalness:.18});
  const lid=std({color:0x9da1a1,roughness:.44});
  wingMesh('finance-receptacle-body',new THREE.CylinderGeometry(r,r*.96,.58,28),body,x,.29,z,true);
  wingMesh('finance-receptacle-lid',new THREE.CylinderGeometry(r+.02,r+.015,.09,28),lid,x,.615,z);
  wingMesh('finance-receptacle-opening',new THREE.CylinderGeometry(.11,.11,.006,22),westTrim,x,.662,z);
  addCollider(x-r,z-r,x+r,z+r);
 }

 const sign=wingPart('development-hanging-sign',X(center),2.49,Z(495),1.38,.37,.052,westTrim);
 for(const side of [-1,1])wingPart('development-sign-hanger',sign.position.x+side*.56,2.79,sign.position.z,.018,.23,.018,westHardware);
 for(const dir of ['n','s'])graphic('development-hanging-label-'+dir,center,495,dir,1.31,.31,2.49,ctx=>{
  ctx.fillStyle='#f4f0e4';ctx.fillRect(0,0,1000,600);
  ctx.scale(1000/131,600/31);
  ctx.fillStyle='#292724';ctx.font='600 10px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('Development &',65.5,10,115);
  ctx.fillText('External Relations',65.5,21,115);
 },.03);

 const {upper,lower,bend,mural:muralWest,threshold,branchLeft,branchRight,branchTop,returnBottom,
        officeA,loopWest,loopEast,stairsWest,stairsNorth,returnRecessLeft,returnRecessRight,returnRecessBack}=FINANCE_WEST;
 const lane=(upper+lower)/2,branchCenter=(branchLeft+branchRight)/2;
 const wallThickness=.14;
 function wallSpan(name,a,b,y0,y1,mat,depth=wallThickness,collide=false){
  const dx=(b[0]-a[0])*S,dz=(b[1]-a[1])*S;
  const length=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
  const x=X(a[0]),z=Z(a[1]);
  wingPart(name,x+dx/2,(y0+y1)/2,z+dz/2,length,y1-y0,depth,mat,collide).rotation.y=angle;
  if(!collide)return;
  const slices=dx===0||dz===0?1:Math.ceil(length/.18);
  for(let i=0;i<slices;i++){
   const t=i/slices,u=(i+1)/slices;
   addCollider(Math.min(x+dx*t,x+dx*u)-depth/2,Math.min(z+dz*t,z+dz*u)-depth/2,
               Math.max(x+dx*t,x+dx*u)+depth/2,Math.max(z+dz*t,z+dz*u)+depth/2);
  }
 }
 function hallWall(name,a,b){
  wallSpan('finance-'+name,a,b,0,H,cream,wallThickness,true);
  wallSpan('finance-'+name+'-base',a,b,0,.10,frontTrim,.165);
 }
 const upperOfficeWall=[[officeA,190],[346,190],[354,branchTop],[branchRight,branchTop]];
 const officeIsland=[[branchLeft,returnBottom],[360,returnBottom],[loopEast,263],[loopEast,upper]];
 const officeAlcove=[[officeA,190],[officeA,218],[305,218],[305,231],[loopWest,upper]];
 for(const [name,points] of [['upper-offices',upperOfficeWall],['office-island',officeIsland],['office-alcove',officeAlcove]]){
  for(let i=1;i<points.length;i++)hallWall(name,points[i-1],points[i]);
 }
 hallWall('west-north',[loopEast,upper],[branchLeft,upper]);
 hallWall('west-map-wall',[branchRight,upper],[bend,upper]);
 hallWall('west-approach-return',[640,lower],[bend,lower]);
 hallWall('west-approach-south',[bend,lower],[west,cross]);
 hallWall('branch-west',[branchLeft,upper],[branchLeft,returnBottom]);
 hallWall('branch-east',[branchRight,upper],[branchRight,branchTop]);
 hallWall('stair-landing-north',[stairsWest,stairsNorth],[loopWest,stairsNorth]);
 hallWall('stair-landing-return',[loopWest,stairsNorth],[loopWest,upper]);
 hallWall('gray-door-recess-west',[returnRecessLeft,lower],[returnRecessLeft,returnRecessBack]);
 hallWall('gray-door-recess-east',[returnRecessRight,lower],[returnRecessRight,returnRecessBack]);
 for(const [a,b] of [[stairsWest,returnRecessLeft],[returnRecessRight,bend]]){
  wingBox('finance-west-south-base',a,lower-.2,b,lower+.5,0,.10,frontTrim,false);
 }

 // Gray carpet starts at the cabinet and blue carpet marks the branch.
 carpetRect(stairsWest,upper,threshold,lower,0x858994);
 carpetRect(stairsWest,stairsNorth,loopWest,upper,0x858994);
 carpetRect(returnRecessLeft,lower,returnRecessRight,returnRecessBack,0x858994);
 carpetRect(branchLeft,branchTop,branchRight,upper,0x456282);
 const blueCorridor=[...upperOfficeWall.slice(0,-1),[branchLeft,branchTop],...officeIsland,
                     ...officeAlcove.slice(1).reverse()];
 office176Halls.push(blueCorridor,rectangle([branchLeft,branchTop,branchRight,upper]));
 const corridorShape=new THREE.Shape(blueCorridor.map(([x,z])=>new THREE.Vector2(X(x),-Z(z))));
 const corridorCarpet=carpetTex.clone();corridorCarpet.repeat.setScalar(1/1.5);corridorCarpet.needsUpdate=true;
 const corridorCeiling=ceilTex.clone();corridorCeiling.repeat.setScalar(1/1.2);corridorCeiling.needsUpdate=true;
 wingMesh('finance-office-loop-carpet',new THREE.ShapeGeometry(corridorShape),
          std({map:corridorCarpet,color:0x456282,roughness:1}),0,.005,0).rotation.x=-Math.PI/2;
 const ceilingFinish=std({map:corridorCeiling,roughness:1,side:THREE.BackSide});
 wingMesh('finance-office-loop-ceiling',new THREE.ShapeGeometry(corridorShape),ceilingFinish,0,H-.006,0).rotation.x=-Math.PI/2;
 {
  const ceiling=new THREE.PlaneGeometry((branchRight-branchLeft)*S,(250-branchTop)*S);
  const uv=ceiling.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(branchRight-branchLeft)*S,uv.getY(i)*(250-branchTop)*S);
  wingMesh('finance-branch-ceiling',ceiling,ceilingFinish,
           X(branchCenter),H-.006,Z((250+branchTop)/2)).rotation.x=-Math.PI/2;
 }
 wingBox('finance-west-carpet-threshold',threshold-.65,upper,threshold+.65,lower,0,.016,frontTrim,false);
 wingBox('finance-branch-threshold',branchLeft,upper-.5,branchRight,upper+.5,0,.016,frontTrim,false);
 for(const door of OFFICE_176_DOORS){
  const firstMesh=scene.children.length;
  const tag='5.176'+door.room, name=tag+(door.secondary?'-east':'')+'-door';
  const [nx,nz]=OFFICE_176_NORMAL[door.face];
  const group=new THREE.Group();group.name='finance-'+name;
  group.position.set(X(door.center[0]),0,Z(door.center[1]));group.rotation.y=Math.atan2(nx,nz);
  scene.add(group);
  const piece=(part,x,y,z,w,h,d,mat)=>{
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   mesh.name=name+'-'+part;mesh.position.set(x,y,z);group.add(mesh);
  };
  const width=.92,height=2.12;
  piece('leaf',0,height/2,.105,width,height,.048,westOak);
  piece('head',0,height+.026,.094,width+.103,.054,.074,frontTrim);
  for(const end of [-1,1])piece('jamb',end*(width/2+.026),height/2,.095,.052,height,.078,frontTrim);
  piece('kick',0,.11,.132,width-.029,.18,.012,frontTrim);
  const latch=-door.hinge;
  piece('lock',latch*.35,1.025,.143,.041,.086,.028,westHardware);
  piece('lever',latch*.297,.975,.172,.148,.028,.055,westHardware);
  if(door.lite){
   piece('lite-frame',door.hinge*.223,1.46,.136,.204,.84,.018,frontTrim);
   piece('lite',door.hinge*.223,1.46,.148,.158,.797,.012,closedPane);
  }
  const [labelCanvas,ink]=cvs(360,150);
  ink.fillStyle='#202120';ink.fillRect(0,0,360,150);
  ink.fillStyle='#f4efe3';ink.font='700 74px Arial';ink.textAlign='center';ink.textBaseline='middle';
  ink.fillText(tag,180,76,329);
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.29,.12),std({map:tex(labelCanvas),roughness:.7}));
  plaque.name=tag+'-plaque';
  // Some paired doors share a partition jamb. Keep their plates on the leaf when
  // there is too little wall beside the latch, and away from the vision lite.
  plaque.position.set(latch*.117,1.57,.163);group.add(plaque);
  preserveDoorParts(firstMesh,[X(door.center[0]),Z(door.center[1])],[nz,-nx]);
 }
 wingDoor((returnRecessLeft+returnRecessRight)/2,returnRecessBack,'gray-corridor-door','n',{plaque:false});

 const stairMeshStart=scene.children.length;
 const stairX=244,stairZ=Z(stairsNorth)+.081;
 for(const side of [-1,1]){
  const x=X(stairX)+side*.43;
  wingPart('stair-3-leaf',x,1.055,stairZ,.85,2.11,.056,westOak);
  wingPart('stair-3-pushbar',x,.96,stairZ+.057,.68,.052,.061,westHardware);
  for(const end of [-1,1])wingPart('stair-3-pushbar-mount',x+end*.30,.96,stairZ+.034,.052,.112,.058,westHardware);
 }
 for(const dx of [-.88,0,.88])wingPart('stair-3-jamb',X(stairX)+dx,1.08,stairZ,.05,2.16,.10,frontTrim);
 wingPart('stair-3-head',X(stairX),2.135,stairZ,1.80,.069,.10,frontTrim);
 preserveDoorParts(stairMeshStart,[X(stairX),stairZ],[1,0]);
 wingPart('stair-3-sign-blade',X(257),2.41,stairZ+.24,.042,.24,.31,frontTrim);
 for(const dir of ['e','w'])graphic('stair-3-floor-sign-'+dir,257,stairsNorth+4.9,dir,.29,.22,2.41,ctx=>{
  ctx.fillStyle='#eae6dc';ctx.fillRect(0,0,1000,600);
  ctx.fillStyle='#292724';ctx.font='500 160px Arial';ctx.textAlign='center';
  ctx.fillText('STAIR 3',500,250);ctx.fillText('Floor 5',500,443);
 },.023);
 wingPart('stair-3-valve-cabinet',X(261.5),1.22,stairZ+.025,.49,.60,.091,cream);
 graphic('stair-3-valve-lettering',261.5,stairsNorth,'s',.40,.52,1.22,ctx=>{
  ctx.fillStyle='#d1cfc6';ctx.fillRect(0,0,1000,600);
  ctx.strokeStyle='#aaa79b';ctx.lineWidth=13;ctx.strokeRect(32,24,936,552);
  ctx.fillStyle='#9c3f3d';ctx.font='700 91px Arial';ctx.textAlign='center';
  ['FIRE','DEPARTMENT','VALVE'].forEach((line,i)=>ctx.fillText(line,500,205+i*93));
 },.154);
 wingPart('stair-3-fire-alarm',X(261.5),.80,stairZ+.028,.088,.132,.057,std({color:0xac2630,roughness:.69}));

 function exitSign(name,x,z,dir,color='#ff2c32'){
  const p=graphic(name,x,z,dir,.37,.17,2.48,ctx=>{
   ctx.fillStyle='#29292b';ctx.fillRect(0,0,1000,600);
   ctx.fillStyle=color;ctx.font='700 465px Arial';
   ctx.textAlign='center';ctx.fillText('EXIT',500,467,890);
  },.034);
  p.material=new THREE.MeshBasicMaterial({map:p.material.map,toneMapped:false});
  return p;
 }
 wingPart('office-loop-exit-sign-housing',X(339),2.48,Z(203),.065,.19,.39,frontTrim);
 exitSign('office-loop-exit-sign',339,203,'e');
 exitSign('gray-return-exit-sign',threshold-4,lane,'w');

 const windowTop=H-.04,windowStart=263,windowEnd=297,windowCenter=(windowStart+windowEnd)/2;
 hallWall('stair-window-north',[stairsWest,stairsNorth],[stairsWest,windowStart]);
 hallWall('stair-window-south',[stairsWest,windowEnd],[stairsWest,lower]);
 addCollider(X(stairsWest)-.04,Z(windowStart),X(stairsWest)+.04,Z(windowEnd));
 const view=graphic('stair-window-view',stairsWest,windowCenter,'e',(windowEnd-windowStart)*S,windowTop,
                    windowTop/2,ctx=>{
  const sky=ctx.createLinearGradient(0,0,0,390);
  sky.addColorStop(0,'#64b8e9');sky.addColorStop(1,'#d3e9ef');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1000,600);
  for(const [x,y,w,h] of [[12,202,237,174],[201,166,313,239],[485,195,243,227],[697,158,185,258]]){
   ctx.fillStyle='#b8a6a2';ctx.fillRect(x,y,w,h);
   polygon(ctx,'#928587',[[x,y+5],[x+w*.26,y-12],[x+w*.26,y+h],[x,y+h]]);
   ctx.fillStyle='#cbbdb2';ctx.fillRect(x+w*.54,y+14,w*.16,h-14);
   ctx.fillStyle='#75889b';
   for(let yy=y+30;yy<y+h-12;yy+=20){
    for(let xx=x+w*.37;xx<x+w-4;xx+=Math.max(w*.23,30))ctx.fillRect(xx,yy,13,11);
   }
  }
  polygon(ctx,'#b2beca',[[690,321],[1000,300],[1000,511],[690,521]]);
  polygon(ctx,'#8397ac',[[750,338],[1000,321],[1000,518],[750,508]]);
  ctx.fillStyle='#e1d3bc';ctx.fillRect(0,420,674,102);ctx.fillRect(302,395,92,114);
  polygon(ctx,'#9f6e59',[[0,420],[131,380],[252,420],[303,409],[420,428],[563,392],[673,420]]);
  ctx.fillStyle='#70848b';
  for(let x=24;x<660;x+=46)ctx.fillRect(x,437,18,30);
  ctx.fillStyle='#748378';ctx.fillRect(0,531,1000,69);
  for(let i=0;i<41;i++){
   const x=i*27,y=520+Math.sin(i*3.41)*18;
   ctx.fillStyle=['#738b7e','#5a7770','#85998b','#627e78'][i%4];
   ctx.beginPath();ctx.ellipse(x,y,39+10*Math.sin(i*1.7),18,0,0,Math.PI*2);ctx.fill();
  }
 },.013);
 view.material=new THREE.MeshBasicMaterial({map:view.material.map,toneMapped:false});
 for(const z of [windowStart,windowEnd])wingPart('stair-window-jamb',X(stairsWest)+.027,windowTop/2,Z(z),.09,windowTop,.056,frontTrim);
 for(const h of [.035,windowTop-.015])wingPart('stair-window-track',X(stairsWest)+.027,h,Z(windowCenter),.09,.064,(windowEnd-windowStart)*S,frontTrim);
 wingPart('stair-window-oak-rail',X(stairsWest)+.056,.83,Z(windowCenter),.11,.157,(windowEnd-windowStart)*S,westOak);
 const stairDaylight=new THREE.PointLight(0xb2d9ff,.96,6.5,1.2);
 stairDaylight.position.set(X(stairsWest+8),1.82,Z(windowCenter));scene.add(stairDaylight);

 // The 5.170J door and sidelight occupy the diagonal before the straight map wall.
 const a=[bend,upper],b=[muralWest,north];
 const dx=X(b[0])-X(a[0]),dz=Z(b[1])-Z(a[1]),length=Math.hypot(dx,dz);
 const angle=-Math.atan2(dz,dx),tx=dx/length,tz=dz/length;
 const at=u=>[a[0]+tx*u/S,a[1]+tz*u/S];
 const diagonalDoorStart=scene.children.length;
 const frameStart=1.35,frameEnd=2.91,doorWidth=.96;
 hallWall('5170j-angle-west',a,at(frameStart));
 hallWall('5170j-angle-east',at(frameEnd),b);
 wallSpan('finance-5170j-header',at(frameStart),at(frameEnd),2.16,H,cream);
 wallSpan('finance-5170j-frame-head',at(frameStart),at(frameEnd),2.111,2.159,frontTrim,.085,true);
 const [doorX,doorZ]=at(frameStart+.04);
 oakLeaf('5170j-office-door',X(doorX),Z(doorZ),angle,doorWidth,.62,false,.40);
 const sideStart=frameStart+doorWidth+.055;
 for(const u of [frameStart,sideStart,frameEnd]){
  const [x,z]=at(u);
  wingPart('finance-5170j-jamb',X(x),1.08,Z(z),.065,2.16,.085,frontTrim).rotation.y=angle;
 }
 wallSpan('finance-5170j-sidelight',at(sideStart),at(frameEnd),.055,2.10,glass,.019);
 for(const h of [.03,.71,1.43])wallSpan('finance-5170j-sidelight-rail',at(sideStart),at(frameEnd),h,h+.057,frontTrim,.072);
 const frameCenter=at((frameStart+frameEnd)/2);
 preserveDoorParts(diagonalDoorStart,[X(frameCenter[0]),Z(frameCenter[1])],[tx,tz]);
 const roomPlaque=graphic('5170j-office-plaque',...at(frameEnd+.35),'s',.17,.32,1.47,ctx=>{
  ctx.fillStyle='#202025';ctx.fillRect(0,0,1000,600);ctx.fillStyle='#e7decb';
  ctx.font='500 178px Arial';ctx.textAlign='center';ctx.fillText('5.170J',500,327,890);
  ctx.fillRect(0,402,1000,5);
 },0);
 roomPlaque.rotation.y=angle;
 roomPlaque.position.x-=tz*.08;roomPlaque.position.z+=tx*.08;
 wingBox('finance-5170j-office-back',bend,216,muralWest,233,0,H,cream);
 wingBox('finance-5170j-office-west',bend-2,233,bend,upper,0,H,cream);
 const officeFloor=new THREE.Shape([[bend,233],[muralWest,233],b,a].map(([x,z])=>new THREE.Vector2(X(x),-Z(z))));
 const officeCarpet=carpetTex.clone();officeCarpet.repeat.set(.67,.67);officeCarpet.needsUpdate=true;
 wingMesh('finance-5170j-carpet',new THREE.ShapeGeometry(officeFloor),std({map:officeCarpet,color:0x929182}),0,.006,0).rotation.x=-Math.PI/2;
 wingPart('finance-5170j-table',X(675),.75,Z(257),1.38,.065,.75,benchRail);
 for(const x of [669,681])wingPart('finance-5170j-table-leg',X(x),.36,Z(257),.045,.72,.045,westHardware);
 chair(669,264,0,false);chair(681,264,0,true);
 wingPart('finance-5170j-writing-board',X(679),1.56,Z(233)+.025,1.28,.66,.039,strobeHousing);

 // Navy and stippled orange wedges frame the screen and compact wordmark beneath the soffit.
 const northWidth=(810-muralWest)*S,northHeight=2.53;
 const [northArt,ink]=cvs(northWidth*200,northHeight*200);
 polygon(ink,navy,[[0,0],[345,0],[0,268]]);
 const lowerWedge=[[0,268],[288,486],[0,486]];
 ink.save();polygon(ink,'#aa4935',lowerWedge);ink.clip();
 ink.fillStyle='#49221e';ink.beginPath();
 for(let y=269;y<486;y+=4.5)for(let x=2+(Math.floor(y/4.5)%2)*2.25;x<288;x+=4.5){
  ink.moveTo(x+1.03,y);ink.ellipse(x,y,1.03,.9,0,0,2*Math.PI);
 }
 ink.fill();ink.restore();
 ink.strokeStyle='#984224';ink.lineWidth=2;
 ink.beginPath();ink.moveTo(318,161);ink.lineTo(345,161);ink.lineTo(344,183);ink.quadraticCurveTo(332,198,319,183);ink.closePath();ink.stroke();
 ink.fillStyle='#984224';ink.font='20px Georgia';ink.fillText('★',322,182);
 ink.font='46px Georgia';ink.fillText('TEXAS',354,194);
 ink.fillStyle='#201e1a';ink.fillText('McCombs',503,194);
 ink.font='700 16px Arial';ink.fillStyle='#201f20';
 centerNames.forEach(([line,offset])=>ink.fillText(line,355,241+offset*18,375));
 decal((muralWest+810)/2,north,'s',northWidth,northHeight,northHeight/2,
       std({map:tex(northArt),transparent:true,roughness:.78,depthWrite:false}),.012).name='finance-north-mural';
 wingBox('finance-north-mural-soffit',muralWest,north,810,north+5,2.53,H,cream,false);
 const screenX=muralWest+.83/S;
 wingPart('finance-north-display-frame',X(screenX),1.42,Z(north)+.032,.66,1.09,.065,frontTrim);
 const display=graphic('north-digital-display',screenX,north,'s',.62,1.05,1.42,ctx=>{
  ctx.fillStyle='#77bbff';ctx.fillRect(0,0,1000,600);
  ctx.fillStyle='#173b70';ctx.font=`700 77px ${SIGNF}`;
  ctx.fillText('EXPLORE THE',69,91);ctx.fillText('INDUSTRY',69,162);
  ctx.fillStyle='#215d99';ctx.fillRect(64,194,872,205);
  polygon(ctx,'#4f8cc9',[[64,385],[64,301],[312,245],[542,298],[787,224],[936,274],[936,385]]);
  for(let n=0;n<17;n++){
   const x=105+n*46,y=320+Math.sin(n*4)*12;
   ctx.fillStyle=n%3?'#a5cd6c':'#deecf5';ctx.fillRect(x,y,28,49);
   ctx.fillStyle='#184765';ctx.fillRect(x+1,y+45,10,25);ctx.fillRect(x+16,y+45,10,25);
   ctx.fillStyle='#e0c4a9';ctx.beginPath();ctx.ellipse(x+14,y-4,12,7,0,0,2*Math.PI);ctx.fill();
  }
  ctx.fillStyle='#183e70';ctx.font=`700 40px ${SIGNF}`;ctx.fillText('SHAPING TOMORROW’S',69,456);ctx.fillText('ENERGY LEADERS',69,497);
  ctx.font='500 36px Georgia';ctx.fillText('TEXAS McCombs',69,565);
 },.066);
 display.material.emissive.setHex(0x8abaff);display.material.emissiveMap=display.material.map;display.material.emissiveIntensity=.45;
 const displayGlow=new THREE.PointLight(0x5ca2ff,.26,2.3,1.55);displayGlow.position.set(X(screenX),1.40,Z(north)+.40);scene.add(displayGlow);
 financeBench('finance-north-bench',X(733),Z(north),std({color:0x182631,roughness:.46}));

 // The dotted stripe leads past the door to the wall map and an oak cabinet.
 const mapWall=upper+wallThickness/2/S;
 graphic('west-dot-trail',633,mapWall,'s',2.18,.072,1.34,ctx=>{
  ctx.fillStyle='#a6a49c';
  for(let x=19;x<1000;x+=65){ctx.beginPath();ctx.ellipse(x,300,12,240,0,0,2*Math.PI);ctx.fill();}
 });
 decal(614,mapWall,'s',.50,.51,1.48,directory.material,.021).name='finance-west-floor-directory';
 const cabinetX=X(603),cabinetZ=Z(mapWall);
 const cabinetOak=std({map:westOak.map,color:0xdfcdb4,roughness:.62});
 for(const side of [-1,1]){
  wingPart('finance-west-cabinet-upright',cabinetX+side*.32,1.13,cabinetZ+.082,.058,2.26,.15,cabinetOak);
  wingPart('finance-west-cabinet-leaf',cabinetX+side*.145,1.71,cabinetZ+.071,.284,1.10,.12,cabinetOak);
 }
 wingPart('finance-west-cabinet-lock',cabinetX+.036,1.48,cabinetZ+.14,.021,.035,.019,westHardware);
 addCollider(cabinetX-.35,cabinetZ,cabinetX+.35,cabinetZ+.16);
 wingBox('finance-west-threshold-soffit',threshold-4,upper,threshold+4,lower,2.33,H,cream,false);
 wingPlaque('5.176-corridor-plaque',branchLeft-7,mapWall,'s',['5.176'],.18,.32);
 function officesSign(name,x,z,height,straight){
  graphic(name,x,z,'e',.49,.34,height,ctx=>{
   ctx.fillStyle='#211e1b';ctx.fillRect(0,0,1000,600);
   ctx.fillStyle='#efe0bf';ctx.font='700 153px Georgia';ctx.textAlign='center';
   ctx.fillText('Offices',500,211);ctx.fillText('GSB 5.176',500,381);
   const arrow=straight?[[500,422],[431,485],[472,485],[472,558],[528,558],[528,485],[569,485]]
                       :[[252,481],[634,481],[634,442],[747,504],[634,566],[634,526],[252,526]];
   polygon(ctx,'#efe0bf',arrow);
  },.025);
 }
 officesSign('west-offices-wayfinding',threshold+4,lane,2.53,true);
 officesSign('main-hall-offices-wayfinding',west,378,1.38,false);
 const hangingX=643;
 wingPart('finance-west-hanging-sign',X(hangingX),2.51,Z(lane),.047,.39,1.60,frontTrim);
 for(const side of [-1,1])wingPart('finance-west-sign-hanger',X(hangingX),2.80,Z(lane)+side*.62,.014,.21,.014,westHardware);
 graphic('west-hanging-lettering',hangingX,lane,'e',1.53,.33,2.51,ctx=>{
  ctx.fillStyle='#eae7df';ctx.fillRect(0,0,1000,600);
  ctx.fillStyle='#252627';ctx.font='500 94px Arial';
  [
   'AIM Investment Center',
   'Center for Energy Finance Education and Research',
   'HMTF Center for Private Equity Finance',
   'Real Estate Center',
   'McCombs Energy Initiative'
  ].forEach((line,i)=>ctx.fillText(line,42,116+i*109,916));
 },.025);

 // The east cross-corridor turns past the oak-clad classroom entrances.
 const classroom=CLASSROOM_BEND;
 const officeTip=[1010,278],capStart=[981,269],southTurn=[classroom.southCorner,cross];
 const office136Wall=[1127,classroom.office136Start];
 hallWall('east-office-chamfer',[classroom.officeEnd,north],officeTip);
 hallWall('east-office-tip',officeTip,capStart);
 hallWall('east-office-tip-return',capStart,[classroom.officeEnd,268]);
 hallWall('east-classroom-south-wall',southTurn,office136Wall);
 hallWall('east-classroom-carpet-return',alcoveP(108,-35),classroom.southHall);

 for(const [x,number,hasLite] of [[832,'5.140',true],[854,'5.139',false],[948,'5.138',true],[1042,'5.137',false]]){
  const firstMesh=scene.children.length;
  wingDoor(x,cross-.6,number,'n');
  if(hasLite){
   wingPart(number+'-lite-frame',X(x)+.22,1.47,Z(cross)-.126,.29,.87,.018,frontTrim);
   wingPart(number+'-lite',X(x)+.22,1.47,Z(cross)-.137,.245,.82,.012,closedPane);
  }
  preserveDoorParts(firstMesh,[X(x),Z(cross-.6)],[1,0]);
 }

 function classroomFace(a,b){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])*S;
  const tx=(b[0]-a[0])*S/length,tz=(b[1]-a[1])*S/length,angle=-Math.atan2(tz,tx);
  const at=(u,v=0)=>[a[0]+(tx*u-tz*v)/S,a[1]+(tz*u+tx*v)/S];
  return {length,tx,tz,angle,at};
 }
 function faceBox(face,name,u,v,y,w,h,d,material){
  const [x,z]=face.at(u,v);
  const piece=wingPart(name,X(x),y,Z(z),w,h,d,material);
  piece.rotation.y=face.angle;
  return piece;
 }
 function classroomSign(face,tag,u){
  const [x,z]=face.at(u,.26);
  const back=wingPart(tag+'-blade-bracket',X(x),2.43,Z(z),.042,.28,.38,frontTrim);
  back.rotation.y=face.angle;
  for(const side of [-1,1]){
   const [mx,my]=face.at(u+side*.024,.26);
   const sign=graphic(tag+'-blade-sign',mx,my,'s',.35,.25,2.43,ctx=>{
    ctx.fillStyle='#efebe1';ctx.fillRect(0,0,1000,600);
    ctx.fillStyle='#1f2428';ctx.font='500 151px Arial';
    ctx.fillText('Classroom',110,258,800);ctx.fillText(tag,110,449);
   },0);
   sign.rotation.y=face.angle+side*Math.PI/2;
  }
 }
 function classroomEntrance(face,tag,u,lite,plaqueU){
  const firstMesh=scene.children.length;
  const depth=.54,half=.70,first=u-half,last=u+half,leafWidth=.97;
  const doorAt=u-leafWidth/2;
  hallWall(tag+'-recess-left',face.at(first),face.at(first,-depth));
  hallWall(tag+'-recess-right',face.at(last),face.at(last,-depth));
  wallSpan(tag+'-recess-header',face.at(first),face.at(last),2.27,H,cream);
  faceBox(face,tag+'-recess-ceiling',u,-depth/2,2.28,half*2,.04,depth,cream);
  const recessFloor=new THREE.Shape([
   face.at(first),face.at(last),face.at(last,-depth),face.at(first,-depth)
  ].map(([x,z])=>new THREE.Vector2(X(x),-Z(z))));
  wingMesh(tag+'-recess-floor',new THREE.ShapeGeometry(recessFloor),M.floor,0,.002,0).rotation.x=-Math.PI/2;
  hallWall(tag+'-left-jamb-wall',face.at(first,-depth),face.at(doorAt-.028,-depth));
  hallWall(tag+'-right-jamb-wall',face.at(doorAt+leafWidth+.028,-depth),face.at(last,-depth));
  wallSpan(tag+'-door-header',face.at(doorAt,-depth),face.at(doorAt+leafWidth,-depth),2.10,H,cream);
  wallSpan(tag+'-closed-door',face.at(doorAt,-depth),face.at(doorAt+leafWidth,-depth),0,2.1,westOak,.04,true);
  // Set the oak face and inset lite just in front of the recessed doorway.
  const [x,z]=face.at(doorAt,-depth+.037);
  oakLeaf(tag+'-door',X(x),Z(z),face.angle,leafWidth,lite,true,1.17);
  const [gx,gz]=face.at(doorAt+.13+lite/2,-depth+.064);
  const view=graphic(tag+'-door-lite',gx,gz,'s',lite-.023,.66,1.515,ctx=>{
   ctx.fillStyle='#b5c6ca';ctx.fillRect(0,0,1000,600);
   ctx.fillStyle='#d9edf0';ctx.fillRect(70,25,860,535);
   ctx.fillStyle='#8db9c8';ctx.fillRect(120,66,760,435);
   ctx.fillStyle='#3d4b52';ctx.fillRect(125,70,750,230);ctx.fillRect(476,70,30,440);
   ctx.fillStyle='#657780';
   for(let y=100;y<288;y+=33)ctx.fillRect(140,y,722,8);
   ctx.fillStyle='#eaece6';ctx.fillRect(144,203,504,151);
   ctx.fillStyle='#27343e';ctx.font='500 62px Arial';
   ctx.fillText('Instructional',184,263);ctx.fillText('Innovation',184,323);
  },0);
  view.rotation.y=face.angle;
  for(const d of [-1,1])faceBox(face,tag+'-door-frame',u+d*(leafWidth/2+.03),-depth+.037,1.078,.059,2.16,.075,frontTrim);
  faceBox(face,tag+'-door-frame-head',u,-depth+.037,2.14,leafWidth+.118,.06,.075,frontTrim);
  const [px,pz]=face.at(plaqueU,.079);
  const plaque=wingPlaque(tag+'-room-plate',px,pz,'s',[tag],.155,.28);
  plaque.rotation.y=face.angle;plaque.position.set(X(px),1.41,Z(pz));
  const center=face.at(u,-depth);
  preserveDoorParts(firstMesh,[X(center[0]),Z(center[1])],[face.tx,face.tz]);
 }
 const entrance153=classroomFace(capStart,classroom.northTurn);
 const offset153=(classroom.room153[0]-capStart[0])*S/entrance153.tx;
 hallWall('5.153-approach-wall',entrance153.at(0),entrance153.at(offset153-.70));
 hallWall('5.153-far-wall',entrance153.at(offset153+.70),entrance153.at(entrance153.length));
 classroomEntrance(entrance153,'5.153',offset153,.63,offset153-.88);
 // Mount the blade on the corridor side of the wall at the mouth of the recess.
 const signWall153=classroomFace([classroom.officeEnd,north],officeTip);
 classroomSign(signWall153,'5.153',signWall153.length-.24);
 const classroomFront=classroomFace(classroom.northTurn,alcoveP(0,0));
 hallWall('5.154-frontage',classroom.northTurn,alcoveP(0,0));
 classroomSign(classroomFront,'5.154',classroomFront.length-.58);
 const oakLength=classroomFront.length-1.82,oakHeight=H-.105;
 const [planks,oakPaint]=cvs(oakLength*180,oakHeight*180);
 oakPaint.fillStyle='#ab753b';oakPaint.fillRect(0,0,planks.width,planks.height);
 oakPaint.translate(planks.width/2,planks.height/2);oakPaint.rotate(-Math.PI/3.7);
 const diagonalSpan=Math.hypot(planks.width,planks.height)/2;
 for(let row=Math.floor(-diagonalSpan/16);row<diagonalSpan/16;row++){
  for(let x=-diagonalSpan-240+(row*89%217);x<diagonalSpan;x+=223){
   const shade=13*Math.sin(row*7.17+x*.13)+9*Math.sin(x*.291);
   oakPaint.fillStyle='rgb('+Math.round(173+shade)+','+Math.round(119+shade)+','+Math.round(62+shade*.75)+')';
   oakPaint.fillRect(x,row*16,223,16);
   oakPaint.fillStyle='rgba(67,35,14,.36)';oakPaint.fillRect(x,row*16,223,.9);oakPaint.fillRect(x,row*16,1,16);
   for(let grain=1;grain<8;grain++){
    oakPaint.fillStyle=grain%2?'rgba(242,201,130,.16)':'rgba(89,49,18,.12)';
    oakPaint.fillRect(x+2,row*16+grain*1.8,219,.8);
   }
  }
 }
 const [oakX,oakZ]=classroomFront.at(oakLength/2,.076);
 wingPlane('classroom-diagonal-oak',X(oakX),.105+oakHeight/2,Z(oakZ),oakLength,oakHeight,
           classroomFront.angle,std({map:tex(planks),roughness:.46}));
 const [seamA,seamB]=classroom.carpetEdge;
 const bendFloor=[[west,north],[classroom.officeEnd,north],officeTip,capStart,classroom.northTurn,seamB,seamA,
                  southTurn,[east,cross],[west,cross]];
 const bendShape=new THREE.Shape(bendFloor.map(([x,z])=>new THREE.Vector2(X(x),-Z(z))));
 // The bend and recess extend north of the main slab. Align their UVs with it.
 wingMesh('classroom-bend-terrazzo',new THREE.ShapeGeometry(bendShape),M.floor,0,.002,0).rotation.x=-Math.PI/2;
 const bendCeiling=ceilTex.clone();bendCeiling.repeat.setScalar(1/1.2);bendCeiling.needsUpdate=true;
 const alcoveCeiling=std({map:bendCeiling,side:THREE.BackSide,roughness:.94});
 wingMesh('classroom-bend-ceiling',new THREE.ShapeGeometry(bendShape),
          alcoveCeiling,0,H-.006,0).rotation.x=-Math.PI/2;
 wallSpan('classroom-carpet-threshold',seamA,seamB,.002,.014,frontTrim,.027);

 function alcoveDoor(number,a,b,offset,{exit=false}={}){
  const firstMesh=scene.children.length;
  const face=classroomFace(alcoveP(...a),alcoveP(...b));
  const u=offset*S,width=exit?1.35:number==='5.154'?1.25:.92,height=2.12;
  const left=u-width/2-.032,right=u+width/2+.032;
  const label=number==='5.154'?['Seminar','Room',number,'25 seated']:['Office',number];
  hallWall(number+'-wall-left',face.at(0),face.at(left));
  hallWall(number+'-wall-right',face.at(right),face.at(face.length));
  wallSpan(number+'-header',face.at(left),face.at(right),height,H,cream);
  for(const jamb of [left,right])faceBox(face,number+'-jamb',jamb,0,height/2,.058,height,.16,frontTrim);
  faceBox(face,number+'-head',u,.024,height+.015,right-left+.058,.056,.144,frontTrim);
   wallSpan(number+'-closed-door',face.at(left),face.at(right),0,height,westOak,.056,true);
  faceBox(face,number+'-leaf-kick',u,.039,.114,width-.024,.22,.018,frontTrim);
  faceBox(face,number+'-keyhole',u-.35,.044,1.028,.042,.061,.024,westHardware);
  faceBox(face,number+'-handle',u-.31,.074,.97,.145,.029,.059,westHardware);

  const center=face.at(u);
  preserveDoorParts(firstMesh,[X(center[0]),Z(center[1])],[face.tx,face.tz]);
  doorAssemblies.at(-1).bounds=[-u,face.length-u];
  doorAssemblies.at(-1).halfWidth=width/2+.062;
  if(exit){
   faceBox(face,number+'-exit-housing',u,.115,2.48,.40,.192,.066,frontTrim);
   const signPoint=face.at(u,.153);
   const sign=exitSign(number+'-exit',...signPoint,'s');
   sign.rotation.y=face.angle;
   sign.position.set(X(signPoint[0]),2.48,Z(signPoint[1]));
   const [lx,lz]=face.at(u,-.09);
   const backSign=wingPlaque(number+'-offices',lx,lz,'n',['Offices','5.158–5.167'],.40,.19);
   backSign.rotation.y=face.angle+Math.PI;
   backSign.position.set(X(lx),2.48,Z(lz));
   return;
  }
  const [px,pz]=face.at(left-.14,.081);
  const plaque=wingPlaque(number+'-plaque',px,pz,'s',label,.175,.32);
  plaque.rotation.y=face.angle;plaque.position.set(X(px),1.39,Z(pz));
 }
 alcoveDoor('5.154',[0,0],[0,22],10.5);
 alcoveDoor('5.155',[47,22],[47,57],17);
 alcoveDoor('5.156',[47,57],[68,57],10.5);
 alcoveDoor('5.157',[68,57],[68,0],46.5);
 hallWall('5.155-short-return',alcoveP(0,22),alcoveP(47,22));
 hallWall('5.157-cabinet-wall',alcoveP(68,0),alcoveP(107,0));
 hallWall('east-gallery-chamfer',alcoveP(107,0),alcoveP(111,-5));
 const gallery=EAST_GALLERY;
 const gallerySouthOutline=[CLASSROOM_BEND.southHall,[1161,513],[1268,PEGGY_NORTH],galleryEnd(gallery.south)];
 const galleryRun=([x,z])=>((x-CLASSROOM_ALCOVE_ORIGIN[0])*8+(z-CLASSROOM_ALCOVE_ORIGIN[1])*7)/ALCOVE_UNIT;
 const southBackAt=u=>{
  const index=gallerySouthOutline.findIndex(p=>galleryRun(p)>=u);
  const a=gallerySouthOutline[index-1],b=gallerySouthOutline[index];
  const t=(u-galleryRun(a))/(galleryRun(b)-galleryRun(a));
  return [THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)];
 };
 const galleryWall=(name,a,b)=>hallWall(name,alcoveP(...a),alcoveP(...b));
 for(const {depth,rooms} of GALLERY_OFFICES){
  const north=depth===gallery.north;
  rooms.forEach(([number,start,door],i)=>{
   const end=rooms[i+1]?.[1]??galleryEndRun(depth);
   if(north){
    alcoveDoor(number,[start,depth],[end,depth],door-start);
    galleryWall(number+'-partition',[start,depth],[start,gallery.outer]);
   }else{
    alcoveDoor(number,[end,depth],[start,depth],end-door);
    hallWall(number+'-partition',alcoveP(start,depth),southBackAt(start));
   }
  });
 }
 galleryWall('east-gallery-exterior',[gallery.start,gallery.outer],[galleryEndRun(gallery.outer),gallery.outer]);
 hallWall('east-gallery-northeast-return',galleryEnd(gallery.north),galleryEnd(gallery.outer));
 hallWall('east-gallery-southwest-exterior',gallerySouthOutline[1],gallerySouthOutline[2]);
 hallWall('east-gallery-southwest-return',gallerySouthOutline[2],gallerySouthOutline[3]);
 alcoveDoor('gallery-to-peggy',[gallery.endDoor,gallery.north],[gallery.endDoor,gallery.south],
            gallery.north-gallery.center,{exit:true});
 wallSpan('east-gallery-soffit',alcoveP(112,-5),alcoveP(112,-35),2.31,H,cream,.24);

 const officeFloorTex=carpetTex.clone();officeFloorTex.repeat.setScalar(1/1.5);officeFloorTex.needsUpdate=true;
 const galleryOfficeCarpet=std({map:officeFloorTex,roughness:1});
 const officeFootprints=[
  [alcoveP(gallery.start,gallery.north),alcoveP(gallery.start,gallery.outer),galleryEnd(gallery.outer),galleryEnd(gallery.north)],
  [alcoveP(108,gallery.south),southBackAt(108),...gallerySouthOutline.slice(1)]
 ];
 for(const outline of officeFootprints){
  const floorShape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(X(x),-Z(z))));
  wingMesh('east-gallery-office-carpet',new THREE.ShapeGeometry(floorShape),galleryOfficeCarpet,0,.005,0).rotation.x=-Math.PI/2;
 }
 const ceilingStart=112;
 const galleryCeilingCorners=[
  [ceilingStart,gallery.north],[galleryEndRun(gallery.north),gallery.north],
  [galleryEndRun(gallery.south),gallery.south],[ceilingStart,gallery.south]
 ];
 const galleryCeilingShape=new THREE.Shape(galleryCeilingCorners.map(([u,v])=>
  new THREE.Vector2((u-ceilingStart)*S,(v-gallery.center)*S)));
 const galleryCeilingGeometry=new THREE.ShapeGeometry(galleryCeilingShape);
 const ceilingUV=galleryCeilingGeometry.attributes.uv;
 for(let i=0;i<ceilingUV.count;i++)ceilingUV.setY(i,ceilingUV.getY(i)+.30);
 const [ceilingX,ceilingZ]=alcoveP(ceilingStart,gallery.center);
 const galleryCeiling=wingMesh('east-gallery-ceiling',galleryCeilingGeometry,alcoveCeiling,X(ceilingX),H-.007,Z(ceilingZ));
 galleryCeiling.rotation.set(-Math.PI/2,-Math.atan2(7,8),0,'YXZ');

 const galleryLightPanel=new THREE.PlaneGeometry(.59,1.18);
 for(const distance of [1.2,3.6,6,9,12,14.4,16.8]){
  const [x,z]=alcoveP(ceilingStart+distance/S,gallery.center);
  const fixture=wingMesh('east-gallery-ceiling-light',galleryLightPanel,M.light,X(x),H-.013,Z(z));
  fixture.rotation.set(Math.PI/2,0,-Math.atan2(8,7));
  const lamp=new THREE.PointLight(0xfff5e9,.45,6.5,1.45);
  lamp.position.set(X(x),H-.22,Z(z));scene.add(lamp);
 }

 const counterFace=classroomFace(alcoveP(68,0),alcoveP(107,0));
 function alcoveCabinets(face){
  const length=face.length-.46,center=face.length/2;
  wallSpan('alcove-base-cabinets',face.at(.23,.31),face.at(face.length-.23,.31),
           .055,.86,westOak,.48,true);
  faceBox(face,'alcove-cabinet-toekick',center,.28,.039,length,.078,.47,frontTrim);
  faceBox(face,'alcove-countertop',center,.31,.878,length+.061,.053,.54,strobeHousing);
  faceBox(face,'alcove-upper-cabinet',center,.241,2.13,length,.65,.33,westOak);
  for(let panel=0;panel<4;panel++){
   const x=.23+length*(panel+.5)/4;
   faceBox(face,'alcove-lower-door',x,.561,.48,length/4-.019,.65,.04,westOak);
   faceBox(face,'alcove-upper-door',x,.419,2.13,length/4-.019,.63,.033,westOak);
   for(const [y,z] of [[.72,.604],[1.93,.449]]){
    faceBox(face,'alcove-cabinet-pull',x-.14,z,y,.027,.092,.027,westHardware);
   }
  }
 }
 alcoveCabinets(counterFace);
 // Set the cabinet backs into the gallery wall so the center of the passage stays clear.
 const galleryCabinetBack=gallery.south-2.4;
 alcoveCabinets(classroomFace(alcoveP(133,galleryCabinetBack),alcoveP(113,galleryCabinetBack)));

 // The real opening looks into the furnished seminar room shown in the photo.
 const seminarOutline=[[-101,0],[0,0],[0,97],[-101,97]];
 const seminarShape=new THREE.Shape(seminarOutline.map(([u,v])=>{
  const [x,z]=alcoveP(u,v);return new THREE.Vector2(X(x),-Z(z));
 }));
 const seminarCarpet=carpetTex.clone();seminarCarpet.repeat.setScalar(1/1.45);seminarCarpet.needsUpdate=true;
 wingMesh('5.154-seminar-carpet',new THREE.ShapeGeometry(seminarShape),
          std({map:seminarCarpet,color:0x98928b,roughness:.95}),0,.008,0).rotation.x=-Math.PI/2;
 wingMesh('5.154-seminar-ceiling',new THREE.ShapeGeometry(seminarShape),alcoveCeiling,0,H-.008,0).rotation.x=-Math.PI/2;
 for(const [a,b] of [[[-101,0],[-101,97]],[[-101,97],[0,97]],[[0,97],[0,22]]]){
  hallWall('5.154-seminar-wall',alcoveP(...a),alcoveP(...b));
 }
 const seatingFace=classroomFace(alcoveP(-96,0),alcoveP(-2,0));
 for(const v of [25,45,65]){
  for(const u of [-61,-30]){
   const along=(u+96)*S,depth=-v*S;
   faceBox(seatingFace,'5.154-seminar-table',along,depth,.735,1.86,.057,.48,benchRail);
   for(const side of [-1,1]){
    faceBox(seatingFace,'5.154-table-leg',along+side*.81,depth,.36,.046,.69,.40,frontTrim);
    const [cx,cz]=alcoveP(u+side*6,v-8);chair(cx,cz,seatingFace.angle,true);
   }
   wallSpan('5.154-table-clearance',alcoveP(u-13,v),alcoveP(u+13,v),.703,.758,benchRail,.46,true);
  }
 }
 const [projectorX,projectorZ]=alcoveP(-40,57);
 wingPart('5.154-projector-mount',X(projectorX),H-.13,Z(projectorZ),.045,.25,.05,frontTrim);
 faceBox(seatingFace,'5.154-projector',56*S,-57*S,H-.25,.34,.12,.25,strobeHousing);
 for(const [x,z] of [[-72,22],[-24,22],[-71,64],[-22,65],[27,10],[57,41],[91,-18]].map(p=>alcoveP(...p))){
  lightPanel(x,z);
  const light=new THREE.PointLight(0xfff6e9,.42,6,1.45);light.position.set(X(x),H-.27,Z(z));scene.add(light);
 }

 for(const [u,v,color,label] of [[19,17,0xa8abad,'LANDFILL'],[28,17,0x1d4a7c,'RECYCLE']]){
  const [x,z]=alcoveP(u,v);
  const [bx,bz]=[X(x),Z(z)];
  wingMesh('classroom-'+label+'-bin',new THREE.CylinderGeometry(.255,.237,.68,28),
           std({color,roughness:.56}),bx,.34,bz,true);
  wingMesh('classroom-'+label+'-lid',new THREE.CylinderGeometry(.267,.255,.071,28),
           std({color:0xadb5b8,roughness:.37}),bx,.70,bz);
  addCollider(bx-.25,bz-.25,bx+.25,bz+.25);
  const sticker=graphic('classroom-'+label+'-label',x,z,'w',.17,.25,.46,ctx=>{
   ctx.fillStyle='#efeee9';ctx.fillRect(0,0,1000,600);ctx.fillStyle='#263342';ctx.fillRect(0,0,1000,118);
   ctx.fillStyle='#fff';ctx.font='700 110px Arial';ctx.textAlign='center';ctx.fillText(label,500,94,870);
   for(let y=167;y<580;y+=122)for(let x=143;x<900;x+=249){
    ctx.fillStyle=y%3===0?'#5a7d93':'#998367';ctx.fillRect(x,y,102,84);
   }
  },.251);
  sticker.rotation.y=-Math.PI/2;
 }
 const cabinetFace=classroomFace([west,cross],[bend,lower]);
 const cabinetAt=2.44,fireRed=std({color:0x9d2529,roughness:.53});
 faceBox(cabinetFace,'east-hall-fire-cabinet',cabinetAt,.082,1.41,.52,.71,.046,fireRed);
 const [fireX,fireZ]=cabinetFace.at(cabinetAt,.11);
 const badge=graphic('east-hall-fire-cabinet-label',fireX,fireZ,'s',.18,.25,1.44,ctx=>{
  ctx.fillStyle='#eee1cb';ctx.fillRect(75,0,850,165);ctx.fillRect(382,168,236,410);
 },0);
 badge.rotation.y=cabinetFace.angle;
 wingBox('finance-east-soffit',738,north,741,cross,2.45,H,cream,false);
 for(const [x,z,dir,color] of [[741,333,'e','#26f18b'],[1106,357,'w','#ff2c32']]){
  wingPart('classroom-hanging-exit-fixture',X(x),2.57,Z(z),.064,.18,.39,frontTrim);
  exitSign('classroom-hanging-exit-'+dir,x,z,dir,color).position.y=2.57;
 }
 for(const [x,z] of [[1013,282],[1059,319],[1106,358],[1151,387],[1143,441]])lightPanel(x,z);
 for(const [x,z] of [[1009,282],[1066,323],[1111,356],[1147,391]]){
  const fixture=new THREE.PointLight(0xfff2df,.63,8.5,1.45);
  fixture.position.set(X(x),H-.33,Z(z));scene.add(fixture);
 }

 for(const my of [676,632,588,544,500,456,412,367,331])lightPanel(center,my);
 for(const mx of [717,828,884,940,996,1052,1108])lightPanel(mx,331);
 for(const mx of [291,330,373,417,461,506,550,587,628])lightPanel(mx,lane);
 for(const my of [254,224,196])lightPanel(branchCenter,my);
 for(const mx of [280,320])lightPanel(mx,204);
 for(const mx of [365,400,436,471,510])lightPanel(mx,(branchTop+returnBottom)/2);
 for(const [mx,my] of [[243,277],[309,248]])lightPanel(mx,my);
 lightPanel(678,308);
 for(const [mx,my] of [[center,655],[center,557],[center,459],[center,361],[683,306],[610,lane],[535,lane],[442,lane],[340,lane],[branchCenter,230],[476,195.5],[394,195.5],[302,204],[305,257],[903,331],[1040,331]]){
  const light=new THREE.PointLight(0xfff6e7,.62,9,1.35);light.position.set(X(mx),H-.29,Z(my));scene.add(light);
 }
}

const ZONES=[
 [[FINANCE_HALL.west,356,FINANCE_HALL.east,C142.front],'Finance Centers hallway · 5.148 / 5.175'],
 [[FINANCE_WEST.stairsWest,FINANCE_WEST.stairsNorth,FINANCE_WEST.loopWest,FINANCE_WEST.lower],'GSB · Stair 3 landing'],
 [[FINANCE_WEST.loopWest,FINANCE_WEST.upper,FINANCE_WEST.bend,FINANCE_WEST.lower],'Finance Centers · gray return corridor'],
 [[FINANCE_WEST.bend,FINANCE_WEST.upper,FINANCE_HALL.west,356],'Finance Centers · GSB 5.170J'],
 [[FINANCE_WEST.branchLeft,FINANCE_WEST.branchTop,FINANCE_WEST.branchRight,FINANCE_WEST.upper],'Offices · 5.176H / 5.176J'],
 [[FINANCE_WEST.officeA,FINANCE_WEST.branchTop,FINANCE_WEST.branchLeft,FINANCE_WEST.returnBottom],'GSB 5.176 · upper corridor'],
 [[FINANCE_WEST.officeA,FINANCE_WEST.returnBottom,360,FINANCE_WEST.upper],'GSB 5.176 · Stair 3 approach'],
 [[1009,251,1144,373],'GSB · classrooms 5.153 and 5.154'],
 [[1135,324,1221,420],'GSB · 5.154 and offices 5.155–5.157'],
 [[FINANCE_HALL.west,306,CLASSROOM_BEND.southCorner,356],'Finance Centers · east cross-corridor'],
 [[1330,620,1542,736.1],'Peggy Drake Holland Student Lounge · 5.130'],
 [[354,SOUTH_LANDING.north,SOUTH_LANDING.glass,SOUTH_LANDING.south],'South gallery · Ph.D. offices and glass-door connection'],
 [[149,916,310,1114],'CBA 5.322 · study lounge'],
  [[310,994,690,1045],'Atrium overlook · 5.327 / Projects Labs'],
  [[310,1045,354,1498],'Active Learning Classrooms'],
  [[1330,831,1540,859],'Faculty offices · 5.126 corridor'],
  [[1330,1005,1540,1033],'Faculty offices · 5.124 corridor'],
  [[1100,566,1127,596],'Alcove · 5.133 · 5.134 · 5.135'],
  [[C142.west,520,C142.roomEast,648],'5.142A · classroom behind 5.142'],
  [[C142.west,C142.partition,C142.east,C142.front],'5.142 · lobby behind the glass front'],
  [[1127,373,1161,454],'Carpeted bend outside 5.154'],
  [[1127,454,1161,513],'Narrow hallway · 5.136 on the left'],
  [[820,944,864,994],'Vending room · 5.308'],
  [[SOUTH_LANDING.glass,SOUTH_LANDING.north,SOUTH_LANDING.turn,SOUTH_LANDING.south],'Passage to the south gallery · Mod Lab side door'],
  [[SOUTH_LANDING.turn,SOUTH_LANDING.north,SOUTH_LANDING.office,SOUTH_LANDING.south],'Stair landing · PhD offices and south gallery'],
  [[1063,1172,1117,1428],'North hallway · 5.304 on the right'],
 [[PHD_LOUNGE.front,PHD_LOUNGE.start,PHD_LOUNGE.back,PHD_LOUNGE.end],'Ph.D. Lounge · CBA 5.336A'],
 [[1063,1045,1117,1172],'North hallway · Ph.D. Lounge glass'],
  [[1063,994,1117,1045],'T junction · corridor goes on, hallway turns north'],
  [[1117,994,1262,1045],'Corridor beyond the T · leads to the east connector'],
  [[1262,945,1330,1045],'Connector · CBA corridor to the GSB east corridor'],
  [[935,973,975,994],'CBA elevator recess'],
 [[WEST_CONNECTOR.west,WEST_CONNECTOR.start,WEST_CONNECTOR.east,WEST_CONNECTOR.end],'Connector · GSB to CBA'],
  [[690,994,893,1045],'CBA corridor · atrium glass ahead'],
  [[893,994,1063,1045],'CBA corridor · lockers and rooms 5.306 – 5.312'],
 [[WEST_CORRIDOR_WALL,C142.front,WEST_CONNECTOR.east,WEST_CONNECTOR.start],'West corridor · rooms 5.102 – 5.112'],
  [[875,822,975,875],'Stair 1 recess · white double door'],
  [[752,700,975,822],'Elevator lobby · Stair 1'],
  [[975,700,1187,822],"Escalators · men's restroom behind the wood wall"],
  [[1127,470,1268,700],'Seating area · carpet beside 5.142'],
  [[1262,822,1330,945],'Corridor to CBA'],
];
function zoneAt([x,z]){const mx=x/S+1000,my=planY(z);for(const [r,n] of ZONES)if(mx>=r[0]&&mx<=r[2]&&my>=r[1]&&my<=r[3])return n;return 'GSB Level 5'}

const ROOM_DB={
  '5142':{name:'GSB 5.142 A & B',full:'Classroom · single wood door',dest:[850,722],beacon:[850,716],tag:'5.142',say:'The 5.142 door is'},
  '5142a':{name:'GSB 5.142A',full:'Classroom behind 5.142 · double doors',dest:[900,610],beacon:[900,606],tag:'5.142A',say:'Classroom 5.142A is'},
  '5142b':null,
  'elevator':{name:'Elevators',full:'Level 5 elevator lobby',dest:[810,805],beacon:[810,810],tag:'ELEV',say:'The elevators are'},
  'stair':{name:'Stair 1',full:'Exit stair · Floor 5',dest:[897,860],beacon:[897,866],tag:'STAIR 1',say:'Stair 1 is'},
  'escalator':{name:'Escalators',full:'Down to Level 4',dest:[959,803],beacon:[957,803],tag:'ESC',say:'The escalators are'},
  'printer':{name:'Level 5 print station',full:'On the terrazzo side of the blue-lamp column beside 5.142',
             dest:SEATING_PRINTER.approach,beacon:SEATING_PRINTER.desk,tag:'PRINTER',say:'The printer is'},
  'cba':{name:'CBA (west connector)',full:'Corridor with rooms 5.102 – 5.112',dest:[WEST_CORRIDOR_CENTER,935],beacon:[WEST_CORRIDOR_CENTER,930],tag:'CBA',say:'The corridor to CBA is'},
  'vending':{name:'Vending room',full:'CBA 5.308 · drinks and snacks',dest:[841,985],beacon:[841,980],tag:'VENDING',say:'The vending room is'},
  '5310':{name:'CBA 5.310',full:'Telephone Equipment',dest:[797,1004],beacon:[797,1000],tag:'5.310',say:'The 5.310 door is'},
  '5312':{name:'CBA 5.312',full:'Door on the connector wall',dest:[736,CONNECTOR_DOOR_Z],beacon:[740,CONNECTOR_DOOR_Z],tag:'5.312',say:'The 5.312 door is'},
  '5306':{name:'CBA 5.306',full:'Room off the CBA corridor',dest:[903,1004],beacon:[903,1000],tag:'5.306',say:'The 5.306 door is'},
  'cbaelevator':{name:'CBA elevator',full:'Level 5 · in the small recess',dest:[955,986],beacon:[955,981],tag:'ELEV',say:'The CBA elevator is'},
  'lockers':{name:'Lockers',full:'Locker bank J',dest:[960,1034],beacon:[960,1038],tag:'LOCKERS',say:'The lockers are'},
  'mod':{name:'Mod Lab West',full:'Sign near the T intersection',dest:[1060,1019],beacon:[1060,1015],tag:'MOD LAB W',say:'Mod Lab West is'},
  '5304':{name:'CBA 5.304',full:'Double door on the north hallway',dest:[1085,1148],beacon:[1080,1148],tag:'5.304',say:'The 5.304 doors are'},
  '5304side':{name:'CBA 5.304 · side door',full:'In the vestibule before the glass doors',dest:[1030,1445],beacon:[1030,1440],tag:'5.304',say:'The 5.304 side door is'},
  '5336a':{name:'Ph.D. Lounge · CBA 5.336A',full:'Black-framed glass entrance beside the north hallway',
           dest:[PHD_LOUNGE.front-13,PHD_LOUNGE.door],beacon:[PHD_LOUNGE.front,PHD_LOUNGE.door],tag:'5.336A',say:'The Ph.D. Lounge is'},
  '5334':{name:'PhD offices',full:'CBA 5.334 · door by the stair landing',dest:[1100,SOUTH_LANDING.suiteDoor],beacon:[1106,SOUTH_LANDING.suiteDoor],tag:'5.334',say:'The 5.334 door is'},
  'glassdoors':{name:'Glass doors',full:'East end of the vestibule',dest:[1010,1453],beacon:[1008,1453],tag:'GLASS',say:'The glass doors are'},
  'modlabeast':{name:'Mod Lab East sign',full:'Double doors at the stair landing',dest:[SOUTH_LANDING.stairDoor,SOUTH_LANDING.south-12],beacon:[SOUTH_LANDING.stairDoor,SOUTH_LANDING.south-7],tag:'MOD E',say:'The double doors are'},
  '5126':{name:'Faculty offices · 5.126',full:'Glass door on the east corridor',dest:[1350,845],beacon:[1345,845],tag:'5.126',say:'The 5.126 glass door is'},
  '5124':{name:'Faculty offices · 5.124',full:'Glass door at the east end of the CBA corridor',dest:[1350,1019],beacon:[1345,1019],tag:'5.124',say:'The 5.124 glass door is'},
  '5133':{name:'GSB 5.133',full:'Office · door in the small alcove',dest:[1113.5,589],beacon:[1113.5,592],tag:'5.133',say:'The 5.133 door is'},
  '5134':{name:'GSB 5.134',full:'Electrical · door at the back of the alcove',dest:[1113.5,581],beacon:[1105,581],tag:'5.134',say:'The 5.134 door is'},
  '5135':{name:'GSB 5.135',full:'Office · door in the small alcove',dest:[1113.5,573],beacon:[1113.5,570],tag:'5.135',say:'The 5.135 door is'},
  '5136':{name:'GSB 5.136',full:'Office · door on the narrow hallway',dest:[1140,410],beacon:[1136,410],tag:'5.136',say:'The 5.136 door is'},
  'tintersection':{name:'T junction',full:'Corridor goes on, hallway turns north',dest:[1090,1019],beacon:[1090,1015],tag:'T',say:'The T junction is'},
  'cbaeast':{name:'CBA (east connector)',full:'Corridor south to the CBA corridor',dest:[1296,935],beacon:[1296,930],tag:'CBA',say:'The connector to CBA is'},
};
ROOM_DB['5142b']=ROOM_DB['5142'];ROOM_DB['elevators']=ROOM_DB['lift']=ROOM_DB['elevator'];ROOM_DB['stairs']=ROOM_DB['stair1']=ROOM_DB['stair'];ROOM_DB['escalators']=ROOM_DB['escalator'];
for(const [lab,my] of ROOMS){const k=lab.replace('.','');ROOM_DB[k]={name:'GSB '+lab,full:'Room on the corridor to CBA',dest:[WEST_CORRIDOR_CENTER,my],beacon:[WEST_CORRIDOR_WALL+15,my],tag:lab,say:`The ${lab} door is`}}

const ATRIUM_DESTINATIONS={
 '5327':{name:'CBA 5.327',full:'Sliding glass door under the curved yellow soffit',dest:[405,1028],beacon:[405,1041],tag:'5.327',say:'The 5.327 door is'},
 '5326':{name:'CBA 5.326 · Projects Labs',full:'Sliding glass door under the curved yellow soffit',dest:[495,1028],beacon:[495,1041],tag:'5.326',say:'The Projects Labs entrance is'},
 '5320':{name:'CBA 5.320 · Electrical',full:'Service door beside the stair/restroom block',dest:[475,1007],beacon:[475,998],tag:'5.320',say:'The electrical door is'},
 '5318':{name:'CBA 5.318 · Men',full:'Restroom on the north side of the overlook corridor',dest:[540,1007],beacon:[540,998],tag:'5.318',say:'The restroom door is'},
 '5314':{name:'CBA 5.314 · Women',full:'Restroom toward the GSB connector',dest:[640,1007],beacon:[640,998],tag:'5.314',say:'The restroom door is'},
 'stair5s8':{name:'Stair 5.3S8',full:'Double oak doors with wired-glass windows',dest:[332,1007],beacon:[332,998],tag:'STAIR',say:'The stair doors are'},
 'atrium':{name:'Atrium overlook',full:'Clear atrium windows and window seating',dest:[705,1020],beacon:[705,1040],tag:'ATRIUM',say:'The atrium overlook is'},
 'lockeri':{name:'Locker I',full:'Locker bank beside Projects Labs',dest:[566,1028],beacon:[566,1040],tag:'LOCKER I',say:'Locker I is'},
 '5322':{name:'CBA 5.322 · Study lounge',full:'Open glass doors at the west end of the atrium corridor',dest:[267,1019],beacon:[310,1019],tag:'5.322',say:'The study lounge is'},
 '5328':{name:'CBA 5.328',full:'Glass door on the west side of the classroom corridor',dest:[332,1270],beacon:[314,1270],tag:'5.328',say:'The 5.328 door is'},
 '5330':{name:'CBA 5.330',full:'Glass door on the east side of the classroom corridor',dest:[332,1320],beacon:[350,1320],tag:'5.330',say:'The 5.330 door is'}
};
Object.assign(ROOM_DB,ATRIUM_DESTINATIONS);
ROOM_DB.phdlounge=ROOM_DB.phd=ROOM_DB['5336']=ROOM_DB['5336a'];
ROOM_DB.print=ROOM_DB.printing=ROOM_DB.printstation=ROOM_DB.printer;
ROOM_DB['projects']=ROOM_DB['projectslabs']=ROOM_DB['5326'];ROOM_DB['locker1']=ROOM_DB['lockeri'];
Object.assign(ROOM_DB,{
 '5324a':{name:'Accounting Ph.D. Office · 5.324A',full:'South gallery',dest:[405,1465],beacon:[405,1475],tag:'5.324A',say:'The office is'},
 '5324b':{name:'Management Ph.D. Office · 5.324B',full:'South gallery',dest:[490,1465],beacon:[490,1475],tag:'5.324B',say:'The office is'},
 '5324c':{name:'IROM Ph.D. Office · 5.324C',full:'South gallery',dest:[635,1465],beacon:[635,1475],tag:'5.324C',say:'The office is'},
 '5324d':{name:'Finance Ph.D. Office · 5.324D',full:'South gallery',dest:[780,1465],beacon:[780,1475],tag:'5.324D',say:'The office is'},
 '5324e':{name:'Ph.D. Office · 5.324E',full:'Beside the existing glass-door connection',dest:[935,1465],beacon:[935,1475],tag:'5.324E',say:'The office is'}
 });
 ROOM_DB['5338']={name:'Classroom 5.338',full:'Glass door in the yellow bay before the south turn',dest:[332,1408],beacon:[351,1408],tag:'5.338',say:'The classroom door is'};
ROOM_DB['5322lounge']={...ROOM_DB['5322']};
 ROOM_DB['5322']={name:'CBA 5.322',full:'Glass door on the west side of the classroom corridor',dest:[332,1100],beacon:[312,1100],tag:'5.322',say:'The 5.322 door is'};
 ROOM_DB['5130']={name:'Peggy Drake Holland Student Lounge · 5.130',full:'Entrances from the escalator landing and the 5.158–5.167 office hallway',dest:[1380,PEGGY_FRONT.door],beacon:[1332,PEGGY_FRONT.door],tag:'5.130',say:'The student lounge is'};
 ROOM_DB['peggy']=ROOM_DB['peggydrakeholland']=ROOM_DB['studentlounge']=ROOM_DB['5130'];
 ROOM_DB['5118']={name:'GSB 5.118 · Women’s Restroom',full:'Accessible white door around the wood corner',dest:[1283,839],beacon:[1265,839],tag:'5.118',say:'The women’s restroom is'};
 ROOM_DB['5120']={name:'GSB 5.120 · Electrical',full:'White double doors beside the women’s restroom',dest:[1283,859],beacon:[1265,859],tag:'5.120',say:'The electrical door is'};
 ROOM_DB['5122']={name:'GSB 5.122 · Storage',full:'Oak door in the angled wall beside the fountain',dest:[1247,930],beacon:[1233,923],tag:'5.122',say:'The storage door is'};
 Object.assign(ROOM_DB['5142'],{dest:[C142.door,729],beacon:[C142.door,715]});
 Object.assign(ROOM_DB['5142a'],{dest:ROOM_DB['5142'].dest,beacon:ROOM_DB['5142'].beacon});
 for(const [key,label,tag,dest,beacon] of [
  ['5148','GSB 5.148','5.148',[FINANCE_HALL.center,665],[FINANCE_HALL.east-2,665]],
  ['5146','GSB 5.146','5.146',[FINANCE_HALL.center,595],[FINANCE_HALL.east-2,595]],
  ['5144','GSB 5.144 · Conference Room','5.144',[FINANCE_HALL.center,526],[FINANCE_HALL.east-2,526]],
  ['5142b','GSB 5.142B · Classroom','5.142B',[FINANCE_HALL.alcoveBack-16,435],[FINANCE_HALL.alcoveBack-1,435]],
  ['5175','Development & External Relations','5.175',[FINANCE_HALL.center,487],[FINANCE_HALL.west+2,487]],
  ['5170j','GSB 5.170J · Office','5.170J',[677,307],[677,293]],
  ['5176','GSB 5.176 · Office corridor','5.176',[556.5,252],[556.5,252]],
  ['stair3','GSB Stair 3 · Floor 5','STAIR 3',[245,266],[245,254]],
  ['5153','GSB 5.153 · Classroom','5.153',[1018,271],CLASSROOM_BEND.room153],
  ['financecenters','Finance Centers mural','FINANCE',[FINANCE_HALL.center,331],[FINANCE_HALL.center,308]]
 ])ROOM_DB[key]={name:label,full:'Finance Centers hallway',dest,beacon,tag,say:label+' is'};
 for(const door of CLASSROOM_ALCOVE_DOORS){
  const tag=door.number,name='GSB '+tag+' · '+door.tag;
  ROOM_DB[tag.replace('.','')]={name,tag,full:'Carpeted alcove off the Finance Centers hallway',
                               dest:alcoveP(...door.approach),beacon:alcoveP(...door.door),say:name+' is'};
 }
 for(const {depth,rooms} of GALLERY_OFFICES){
  for(const [tag,,door] of rooms){
   const name='GSB '+tag+' · Office';
   ROOM_DB[tag.replace('.','')]={name,tag,full:'Office hallway leading to Peggy Drake Holland Student Lounge',
                                dest:galleryApproach(door,depth),beacon:alcoveP(door,depth),say:name+' is'};
  }
 }
 for(const door of OFFICE_176_DOORS){
  if(door.secondary)continue;
  const tag='5.176'+door.room;
  const name='GSB '+tag+(door.room==='AA'?' · Storage':' · Office');
  ROOM_DB['5176'+door.room.toLowerCase()]={name,full:'GSB 5.176 corridor',tag,
                                         dest:office176Point(door,11),beacon:office176Point(door,2.5),say:name+' is'};
 }
 ROOM_DB['der']=ROOM_DB['developmentexternalrelations']=ROOM_DB['developmentandexternalrelations']=ROOM_DB['5175'];
const NODES=[
 ...[760,716,675,537,425,331].map(y=>[FINANCE_HALL.center,y]),[905,331],
 ...[740,830,880,930].map(y=>[WEST_CORRIDOR_CENTER,y]),
 [WEST_CONNECTOR_CENTER,960],
 [1038,331],[1041,302],[1018,271],[1080,342],[1110,355],[1133,380],[1144,393],[1144,415],
 ...[[3,-19],[11,-3],[11,8],[34,-7],[52,9],[57,22],[57,35],[57.5,45],[88,-19],[110,-16],[120,-16],
     [145,-17],[-6,10],[-18,10]].map(([u,v])=>alcoveP(u,v)),
 ...[158,195,240,285,330,362,375].map(u=>alcoveP(u,EAST_GALLERY.center)),
 galleryLoungeEntry,[galleryLoungeEntry[0],643],[1380,664],
 SEATING_PRINTER.approach,[1283,670],
 ...FINANCE_WEST_NODES,
 [1100,PHD_LOUNGE.door],[1125,PHD_LOUNGE.door],[1142,PHD_LOUNGE.door],
 [1142,1104],[1168,1104],[1196,1104],[1172,1138],
 [FINANCE_HALL.east-8,435],
 ...[680,660,640,613].map(y=>[C142.west+C142.insideWidth/2,y]),[1296,PEGGY_FRONT.door],[1348,PEGGY_FRONT.door],[1380,PEGGY_FRONT.door],[1485,PEGGY_FRONT.door],[332,1453],[385,1453],[440,1453],[495,1453],[550,1453],[620,1453],[690,1453],[760,1453],[830,1453],[900,1453],[970,1453],[1000,1453],[267,1019],[290,1019],[230,1019],[180,1019],[185,977],[185,1047],[267,1079],[332,1019],[375,1019],[405,1019],[450,1019],[495,1019],[540,1019],[590,1019],[640,1019],[675,1019],[705,1019],[332,1080],[332,1150],[332,1220],[332,1300],[332,1380],[332,1450],[1296,845],[1350,845],[1450,845],[1350,1019],[1450,1019],[C142.door,724],[C142.door,680],[1000,680],[1100,677],[1140,677],[1140,620],[1140,430],[1090,1019],[1090,1080],[1090,1160],[1090,1250],[1090,1340],[1090,1410],[1085,1453],[1030,1453],[1010,1453],[SOUTH_LANDING.stairDoor,SOUTH_LANDING.south-12],[1150,1019],[729,1019],[760,1019],[800,1019],[841,1019],[841,985],[903,1019],[955,1019],[955,990],[1000,1019],[1050,1019],[960,1030],[775,740],[810,790],[860,790],[897,790],[897,835],[897,860],[900,740],[960,750],[1000,740],[1100,740],[1195,750],[1230,790],[1296,790],[1296,830],[1296,880],[1296,930],[1137,560],[1137,690],[1160,705],[1240,705],[1230,1019],[1296,1019],[1296,970],[1092,722],[C142.door,750]].map(([a,b])=>[X(a),Z(b)]);
const ENTRANCES=[
 {id:'escalatorwest',name:'Escalators · west landing looking toward the lounge',pos:[957,793],look:[1170,809]},
 {id:'escalatoreast',name:'Escalators · east landing looking toward Stair 1',pos:[1202,814],look:[994,801]},
 {id:'financefront',name:'Finance Centers · 5.148 wall and corridor entrance',pos:[FINANCE_HALL.center,785],look:[FINANCE_HALL.center+34,700]},
 {id:'financehall',name:'Finance Centers · hallway toward Development & External Relations',pos:[FINANCE_HALL.center,680],look:[FINANCE_HALL.center,340]},
 {id:'financewall',name:'Finance Centers · end-wall mural and 5.170J turn',pos:[FINANCE_HALL.center,393],look:[FINANCE_HALL.center+7,306]},
 {id:'financeclassrooms',name:'Finance Centers · looking toward 5.153 and 5.154',pos:[746,333],look:[1067,324]},
 {id:'financeclassrooms-reverse',name:'Classroom bend · looking back to the Finance Centers',pos:[1038,345],look:[747,329]},
 {id:'classroom153',name:'GSB 5.153 · recessed classroom entrance',pos:[1026,280],look:CLASSROOM_BEND.room153},
 {id:'classroom154',name:'GSB 5.154 · seminar room across from 5.157',pos:alcoveP(30,5),look:alcoveP(0,10.5)},
 {id:'offices155',name:'GSB 5.155–5.157 · view into the recessed office alcove',pos:alcoveP(57,-10),look:alcoveP(57.5,57)},
 {id:'officegallery',name:'GSB 5.158–5.167 · office hallway toward Peggy Drake Holland',pos:alcoveP(108,-19),look:alcoveP(335,-20)},
 {id:'financewest',name:'Finance Centers · west corridor toward 5.176',pos:[646,287.5],look:[550,287.5]},
 {id:'offices5176',name:'GSB 5.176 · passage toward 5.176J and 5.176H',pos:[556.5,285],look:[556.5,209]},
 {id:'office5176a',name:'GSB 5.176 · toward 5.176A and Stair 3',pos:[389,195.5],look:[275,204]},
 {id:'stair3',name:'GSB Stair 3 · window landing',pos:[287,287.5],look:[227,279]},
 {id:'peggy',name:'Peggy Drake Holland · lounge entrance',pos:[1296,PEGGY_FRONT.door],look:[1390,PEGGY_FRONT.door]},
 {id:'peggyinside',name:'Inside Peggy Drake Holland · 5.130',pos:[1380,PEGGY_FRONT.door],look:[1500,PEGGY_FRONT.door]},
 {id:'peggygallery',name:'Peggy Drake Holland · north door to the offices',pos:[galleryLoungeEntry[0],642],look:alcoveP(351,-20)},
 {id:'peggyservices',name:'East connector · 5.118 / 5.120 / 5.122',pos:[1305,916],look:[1244,892]},
 {id:'door5322',name:'5.322 · door beside classroom junction',pos:[332,1100],look:[310,1100]},
 {id:'door5328',name:'5.328 · classroom door',pos:[332,1270],look:[310,1270]},
 {id:'door5330',name:'5.330 · frosted glass classroom door',pos:[332,1320],look:[354,1320]},
 {id:'south-turn',name:'South turn · classroom corridor to Ph.D. offices',pos:[332,1453],look:[650,1453]},
 {id:'south-gallery',name:'Ph.D. office hallway · toward existing glass doors',pos:[420,1453],look:[1000,1453]},
 {id:'south-glass',name:'Glass-door connection · looking back toward classrooms',pos:[1030,1453],look:[600,1453]},
 {id:'red-north',name:'Photo view 1 · red portal toward stair exit',pos:[332,1110],look:[332,994]},
 {id:'lounge-out',name:'Photo view 2 · 5.322 looking into atrium corridor',pos:[278,1020],look:[322,1016.5],eyeHeight:1.64},
 {id:'red-south',name:'Photo view 3 · red portal toward classrooms',pos:[332,1020],look:[332,1300]},
 {id:'yellow-south',name:'Photo view 4 · yellow corridor toward testing center',pos:[332,1160],look:[332,1498]},
 {id:'lounge5322',name:'5.322 · study lounge beside the red portal',pos:[290,1019],look:[180,1019]},
 {id:'atrium-west',name:'Atrium overlook · toward Projects Labs / 5.327',pos:[750,1017],look:[490,1017]},
 {id:'atrium-east',name:'Atrium overlook · reverse view toward GSB',pos:[445,1017],look:[750,1017]},
 {id:'projects',name:'Projects Labs · shared yellow soffit and sliding doors',pos:[548,1002],look:[449,1045]},
 {id:'r327',name:'5.327 · sliding glass door',pos:[405,1017],look:[405,1045]},
 {id:'classrooms',name:'Active Learning Classrooms · junction',pos:[332,1090],look:[332,1350]},
  {id:'esc',name:'Escalators · top landing',pos:[955,758],look:[1250,775]},
  {id:'lift',name:'Recess · facing Stair 1 door',pos:[897,832],look:[897,875]},
 {id:'cba',name:'CBA corridor · atrium glass ahead',pos:[WEST_CONNECTOR_CENTER,1005],look:[WEST_CONNECTOR_CENTER,1045]},
  {id:'cbaw',name:'CBA corridor · west end (Mod Lab West)',pos:[1050,1019],look:[729,1019]},
  {id:'tint',name:'CBA corridor · approaching the T',pos:[1010,1019],look:[1130,1019]},
  {id:'phd',name:'North hallway · PhD Lounge glass',pos:[1090,1060],look:[1090,1500]},
  {id:'phdloungeinside',name:'Inside the Ph.D. Lounge · 5.336A',pos:[1134,1091],look:[1198,1115]},
  {id:'hend',name:'Stair landing · facing the PhD offices and south gallery turn',pos:[1090,1426],look:[1085,SOUTH_LANDING.south]},
  {id:'vest',name:'Vestibule · glass doors ahead',pos:[1058,1453],look:[1000,1453]},
  {id:'vend',name:'CBA · vending room',pos:[841,1012],look:[841,946]},
  {id:'celev',name:'CBA · elevator recess',pos:[955,1012],look:[955,973]},
  {id:'seat',name:'Seating area · carpet beside 5.142',pos:[1200,640],look:[1252,620]},
  {id:'printer',name:'Print station · beside the 5.142 seating area',pos:[1283,663],look:SEATING_PRINTER.desk},
  {id:'alc',name:'Seating · facing the 5.133–5.135 alcove',pos:[1170,590],look:[1100,581]},
  {id:'r142',name:'Inside 5.142 · behind the glass',pos:[C142.west+64,680],look:[C142.west+15,652]},
  {id:'r142a',name:'Inside 5.142A · the classroom',pos:[C142.west+15,610],look:[C142.west+15,660]},
  {id:'nh',name:'Narrow hallway · looking north',pos:[1144,500],look:[1144,330]},
  {id:'fac',name:'East corridor · faculty offices doors',pos:[1298,905],look:[1330,845]},
  {id:'fac1',name:'Inside 5.126 · blue carpet corridor',pos:[1350,845],look:[1540,845]},
  {id:'fac2',name:'Inside 5.124 · blue carpet corridor',pos:[1350,1019],look:[1540,1019]},
  {id:'inter',name:'East intersection · looking into GSB (from CBA)',pos:[1296,958],look:[1296,800]},
 {id:'west',name:'West corridor · rooms 5.102–5.112',pos:[WEST_CORRIDOR_CENTER,900],look:[WEST_CORRIDOR_CENTER,770]},
  {id:'east',name:'East corridor · doors to CBA',pos:[1296,935-14],look:[1296,800]},
];
const point=([x,z])=>[X(x),Z(z)];

// Keep door leaves at their authored width after the floor is fitted to the
// shared shafts. Positions still follow the campus plan. Closed door facades
// sit on solid walls; bounded alcove remaps leave their outer corners in place.
function alignArchitecture(toWorld){
 const maps=new WeakMap();
 for(const assembly of doorAssemblies){
  const {center,tangent,meshes,bounds,halfWidth,unscaledCenter}=assembly;
  const length=Math.hypot(...tangent),tx=tangent[0]/length,tz=tangent[1]/length;
  const target=toWorld(center),next=toWorld([center[0]+tx*.01,center[1]+tz*.01]);
  const stretch=Math.hypot(next[0]-target[0],next[1]-target[1]);
  const wx=(next[0]-target[0])/stretch,wz=(next[1]-target[1])/stretch;
  const map=point=>{
   const aligned=toWorld(point),native=unscaledCenter??center;
   const nativeZ=unscaledCenter?RAW_Z(planY(point[1])):point[1];
   const u=(point[0]-native[0])*tx+(nativeZ-native[1])*tz;
   const projected=(aligned[0]-target[0])*wx+(aligned[1]-target[1])*wz;
   let weight=1;
   if(bounds&&Math.abs(u)>halfWidth){
    const edge=u<0?-bounds[0]:bounds[1];
    weight=Math.max(0,(edge-Math.abs(u))/(edge-halfWidth));
   }
   const correction=(u-projected)*weight;
   return [aligned[0]+wx*correction,aligned[1]+wz*correction];
  };
  for(const mesh of meshes)maps.set(mesh,map);
 }
 // Equal-width west doors need equal widths after both hallway calibration
 // and campus registration. Compress only the cream panels between jambs.
 const knots=[[westBegin,toWorld([westFaceX,westBegin])[1]]];
 for(const [,my] of ROOMS){
  const z=Z(my),worldZ=toWorld([westFaceX,z])[1],half=WEST_CORRIDOR_STYLE.doorWidth/2+.05;
  knots.push([z-half,worldZ-half],[z+half,worldZ+half]);
 }
 knots.push([westEnd,toWorld([westFaceX,westEnd])[1]]);
 const westMap=point=>{
  const mapped=toWorld(point),z=point[1];
  if(z<knots[0][0]||z>knots.at(-1)[0])return mapped;
  const i=Math.max(1,knots.findIndex(k=>k[0]>=z)),a=knots[i-1],b=knots[i];
  mapped[1]=a[1]+(z-a[0])/(b[0]-a[0])*(b[1]-a[1]);return mapped;
 };
 scene.traverse(o=>{if(o.userData.westFrontage)maps.set(o,westMap);});
 // Repaint door faces at 100 pixels per final meter. Other wall details keep
 // their existing proportions; only leaves compensate for the wall scale.
 for(const face of paintedFaces){
  const {dir,a,b,at,c,mesh,draw,firstSeed}=face;
  const alongX=dir==='s'||dir==='n',start=point(alongX?[a,at]:[at,a]),end=point(alongX?[b,at]:[at,b]);
  const wa=toWorld(start),wb=toWorld(end),width=Math.hypot(wb[0]-wa[0],wb[1]-wa[1]);
  c.width=Math.max(2,Math.round(width*100));
  const reverse=dir==='n'||dir==='e',u=m=>(reverse?b-m:m-a)*K;
  const savedSeed=seed;seed=firstSeed;paintScale=c.width/((b-a)*K);draw(u,paintScale);paintScale=1;seed=savedSeed;
  mesh.material.map.needsUpdate=true;
  mesh.userData.doorTextureMeters=width;
 }
 return (object,p)=>(maps.get(object)??toWorld)(p);
}

return {scene,H,colliders,segs:[],camBlockers,point,zoneAt,ROOM_DB,NODES,ENTRANCES,alignArchitecture,
  atriumWallFinish:westCream,elevatorFace:[point([752,822]),point([875,822])],
  mapPlan:level5Plan(point,{c142:C142,peggy:PEGGY_FRONT,finance:FINANCE_HALL,alcoveP,
    gallery:GALLERY_OFFICES,office176:OFFICE_176_DOORS,office176Halls,westRooms:ROOMS,westWall:WEST_CORRIDOR_WALL}),
  floor,floorShape:levelShell([PIT,atriumOpening]),ceiling,ceilingShape:levelShell([atriumOpening]),
  bounds:[point([BOUNDS.x1,BOUNDS.y1]),point([BOUNDS.x2,BOUNDS.y2])],
  // The modeled office corridor extends north of the original floor rectangle.
  footprint:[rectangle([BOUNDS.x1,BOUNDS.y1,BOUNDS.x2,BOUNDS.y2]),...office176Halls].map(polygon=>polygon.map(point)),
  atrium:[X(546),Z(1045),X(893),Z(1428)],gsb:[X(PIT[0]),Z(PIT[1]),X(PIT[2]),Z(PIT[3])],
  eastAnchor:X(1540),cbaMouth:[X(1262),X(1330)],cbaJunction:[X(1296),Z(1019)],cbaHallStart:[X(1296),Z(806)],
  cbaLoungeRear:[X(PHD_LOUNGE.back),Z(PHD_LOUNGE.end)]};
}
