// Level 4 architecture and room directory. The campus runtime owns input and rendering.
async function buildLevel4(ANISO) {
const scene=new THREE.Group();
const swingDoors=makeSwingDoors();
const S=0.07, H=2.9;
const X=m=>(m-1300)*S, Z=m=>(m-980)*S;
const V=p=>[X(p[0]),Z(p[1])];
const planPoint=([x,z])=>[x/S+1300,z/S+980];

// ---------- helpers ----------
let seed=11;
const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function tex(c,rep){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANISO;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
const std=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
const basic=(t,o)=>new THREE.MeshBasicMaterial(Object.assign({map:t},o||{}));
const colliders=[], camBlockers=[], segs=[];
function addCollider(x1,z1,x2,z2){colliders.push({minX:Math.min(x1,x2),maxX:Math.max(x1,x2),minZ:Math.min(z1,z2),maxZ:Math.max(z1,z2)})}
function box(mx1,my1,mx2,my2,y0,y1,mat,o={}){
  const x1=X(mx1),x2=X(mx2),z1=Z(my1),z2=Z(my2);
  const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2-x1),y1-y0,Math.abs(z2-z1)),mat);
  m.position.set((x1+x2)/2,(y0+y1)/2,(z1+z2)/2);scene.add(m);
  if(o.collide)addCollider(x1,z1,x2,z2);
  if(o.cam)camBlockers.push(m);
  return m;
}
function fitText(ctx,txt,max,size,weight,family){let s=size;do{ctx.font=`${weight} ${s}px ${family}`;s-=2}while(ctx.measureText(txt).width>max&&s>10);}
const SIGNF='"Barlow Condensed",sans-serif';
function inPoly(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
// A wall line from A to B (plan px). `toward` is any plan point on the side you look at it from.
// put() places an object whose local +z points out of the wall and local x runs along it.
function wall(A,B,toward){
  const a=V(A),b=V(B),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);let nx=-dz/L,nz=dx/L;
  const tw=V(toward),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if((tw[0]-mx)*nx+(tw[1]-mz)*nz<0){nx=-nx;nz=-nz}
  return {a,b,L,nx,nz,rot:Math.atan2(nx,nz),
    at(t,out=0){return [a[0]+dx*t+nx*out,a[1]+dz*t+nz*out]},
    put(obj,t,y=0,out=0){const p=this.at(t,out);obj.position.set(p[0],y,p[1]);obj.rotation.y=this.rot;scene.add(obj);return obj}};
}
function plane(w,h,mat){return new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat)}
function grp(){return new THREE.Group()}
function B(g,w,h,d,x,y,z,m){const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);g.add(k);return k}

// ---------- textures ----------
// polished terrazzo: mauve-brown with white, grey and black chips, dark divider strips on a diagonal grid
const [tc,tx]=cvs(1024,1024);
tx.fillStyle='#5d4a47';tx.fillRect(0,0,1024,1024);
for(let i=0;i<2400;i++){tx.fillStyle=`rgba(${110+rnd()*50|0},${80+rnd()*40|0},${80+rnd()*35|0},.22)`;tx.beginPath();tx.arc(rnd()*1024,rnd()*1024,4+rnd()*14,0,7);tx.fill()}
const chips=['#e9e1d6','#b9a69b','#231a18','#7e5f59','#3f2f2c','#a68a80','#2b2523','#7a7774','#946d63'];
for(let i=0;i<38000;i++){tx.fillStyle=chips[rnd()*chips.length|0];const s=.7+rnd()*2.4;tx.fillRect(rnd()*1024,rnd()*1024,s,s*(.6+rnd()*.8))}
tx.fillStyle='#1c1614';tx.fillRect(0,0,1024,4);tx.fillRect(0,0,4,1024);
const floorTex=tex(tc,true);floorTex.repeat.set(1/3.6,1/3.6);floorTex.rotation=Math.PI/4;

// 2x4 acoustic ceiling tiles (texture covers 1.2 x 1.2 m: two 0.6 x 1.2 tiles)
const [cc,cx]=cvs(256,256);
cx.fillStyle='#ebe8e1';cx.fillRect(0,0,256,256);
for(let i=0;i<3200;i++){cx.fillStyle=`rgba(110,104,95,${.08+rnd()*.2})`;const w=1+rnd()*3;cx.fillRect(rnd()*256,rnd()*256,w,1+rnd()*1.2)}
cx.fillStyle='#cfcac0';cx.fillRect(0,0,3,256);cx.fillRect(128,0,3,256);cx.fillRect(0,0,256,3);
const ceilTex=tex(cc,true);ceilTex.repeat.set(1/1.2,1/1.2);

// diagonal wood paneling (the wall beside the escalators)
const [wc,wx]=cvs(512,512);
wx.fillStyle='#a8692e';wx.fillRect(0,0,512,512);
wx.save();wx.translate(256,256);wx.rotate(-0.62);
for(let y=-520;y<520;){const h=16+rnd()*18;wx.fillStyle=['#b4773a','#9c602a','#bd8243','#a56a31','#ad7036'][rnd()*5|0];wx.fillRect(-520,y,1040,h);wx.fillStyle='rgba(60,30,8,.4)';wx.fillRect(-520,y,1040,1.4);y+=h}
for(let i=0;i<500;i++){wx.fillStyle=`rgba(70,35,10,${rnd()*.12})`;wx.fillRect(-520+rnd()*1040,-520+rnd()*1040,40+rnd()*120,1)}
wx.restore();
const woodTex=tex(wc,true);

// light oak (MPA portal, Ford Career Center counter)
const [oc,ox]=cvs(256,256);
ox.fillStyle='#c39058';ox.fillRect(0,0,256,256);
for(let i=0;i<220;i++){ox.fillStyle=`rgba(${120+rnd()*40|0},${70+rnd()*30|0},30,${rnd()*.25})`;ox.fillRect(rnd()*256,0,1+rnd()*3,256)}
const oakTex=tex(oc,true);
// darker raised-panel wood (Ford Career Center counter)
const [fc,fx]=cvs(256,128);fx.fillStyle='#6e4127';fx.fillRect(0,0,256,128);for(let i=0;i<4;i++){fx.fillStyle='#5a331d';fx.fillRect(i*64+8,14,48,100);fx.fillStyle='#82502f';fx.fillRect(i*64+12,18,40,92);fx.fillStyle='rgba(255,220,180,.12)';fx.fillRect(i*64+12,18,40,4)}
const fordTex=tex(fc,true);

// orange-brown laminate door leaf
function leafTex(base){
  const [c,x]=cvs(128,256);x.fillStyle=base||'#a5642f';x.fillRect(0,0,128,256);
  for(let i=0;i<2600;i++){x.fillStyle=`rgba(${rnd()<.5?60:200},${rnd()<.5?30:120},${rnd()<.5?10:60},${rnd()*.18})`;x.fillRect(rnd()*128,rnd()*256,1+rnd()*3,1+rnd()*3)}
  return tex(c);
}
const doorTex=leafTex();

// board-formed concrete (balcony parapet)
const [kc,kx]=cvs(512,128);
kx.fillStyle='#cfccc4';kx.fillRect(0,0,512,128);
for(let y=0;y<128;y+=16){kx.fillStyle=`rgba(90,88,80,${.08+rnd()*.1})`;kx.fillRect(0,y,512,1.5);for(let i=0;i<40;i++){kx.fillStyle=`rgba(255,255,255,${rnd()*.15})`;kx.fillRect(rnd()*512,y+rnd()*16,20+rnd()*60,1)}}
for(let i=0;i<3000;i++){kx.fillStyle=`rgba(70,70,64,${rnd()*.15})`;kx.fillRect(rnd()*512,rnd()*128,1.5,1.5)}
const concTex=tex(kc,true);

// tan concrete pavers (balcony floor)
const [pc,px]=cvs(256,256);
px.fillStyle='#b9ab95';px.fillRect(0,0,256,256);
for(let r=0;r<8;r++)for(let k=0;k<4;k++){const o=(r%2)*32;px.fillStyle=`hsl(${32+rnd()*8},${16+rnd()*10}%,${58+rnd()*10}%)`;px.fillRect((k*64+o)%256+1,r*32+1,62,30);if(k===3&&o){px.fillRect(1,r*32+1,30,30)}}
for(let i=0;i<4000;i++){px.fillStyle=`rgba(60,50,40,${rnd()*.15})`;px.fillRect(rnd()*256,rnd()*256,1.5,1.5)}
const paverTex=tex(pc,true);paverTex.repeat.set(1/2.4,1/2.4);

function plaqueTex(top,sub,w=256,h=140){
  const [c,x]=cvs(w,h);x.fillStyle='#17191b';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textBaseline='middle';
  fitText(x,top,w-28,sub?50:58,700,SIGNF);x.fillText(top,14,sub?48:h/2);
  if(sub){x.fillStyle='#c9cbcd';fitText(x,sub,w-28,26,500,SIGNF);x.fillText(sub,14,104)}
  return tex(c);
}
function hangTex(lines,o={}){
  const w=o.w||1024,h=o.h||220,[c,x]=cvs(w,h);
  x.fillStyle='#232528';x.fillRect(0,0,w,h);x.fillStyle='#f3f1ec';x.fillRect(8,8,w-16,h-16);x.fillStyle='#232528';
  x.textBaseline='middle';
  if(o.split){
    x.fillRect(w/2-2,30,4,h-60);
    const L=o.split[0],R=o.split[1];
    x.font=`700 46px ${SIGNF}`;x.fillText('←',28,46);
    L.forEach((t,i)=>{x.font=`500 34px ${SIGNF}`;x.fillText(t,86,46+i*40)});
    x.font=`700 46px ${SIGNF}`;x.textAlign='right';x.fillText('→',w-28,46);
    R.forEach((t,i)=>{x.font=`500 34px ${SIGNF}`;x.fillText(t,w-86,46+i*40)});
  }else{
    x.textAlign='center';lines.forEach((t,i)=>{fitText(x,t,w-60,o.size||64,500,SIGNF);x.fillText(t,w/2,h/2+(i-(lines.length-1)/2)*(o.size||64)*1.1)});
  }
  return tex(c);
}

// ---------- materials ----------
const M={
  wall:std({color:0xece4d3,roughness:.92}),
  floor:std({map:floorTex,roughness:.2}),
  ceil:std({map:ceilTex,roughness:1}),
  base:std({color:0x161616,roughness:.6}),
  steel:std({color:0xb7babd,roughness:.35,metalness:.7}),
  brushed:std({color:0xa9adb1,roughness:.42,metalness:.75}),
  dark:std({color:0x2a2d30,roughness:.6}),
  black:std({color:0x141414,roughness:.4}),
  bronze:std({color:0x2b2622,roughness:.45,metalness:.4}),
  glass:new THREE.MeshStandardMaterial({color:0xd6ebf2,transparent:true,opacity:.16,roughness:.05,metalness:.2,side:THREE.DoubleSide,depthWrite:false}),
  red:std({color:0xb3221c,roughness:.5}),
  light:new THREE.MeshBasicMaterial({color:0xfffdf3}),
  pit:std({color:0x8a7f76,roughness:.9}),
  wood:std({map:woodTex,roughness:.6}),
  oak:std({map:oakTex,roughness:.55}),
  oakDark:std({color:0x8a5a2e,roughness:.5}),
  ford:std({map:fordTex,roughness:.55}),cherryF:std({color:0x2a0f05,roughness:.6}),fordDark:std({color:0x4a2a17,roughness:.5}),
  door:std({map:doorTex,roughness:.6}),
  stairDoor:std({map:oakTex,color:0xf0d6ae,roughness:.55}),
  conc:std({map:concTex,roughness:.95}),
  locker:std({color:0x3c3f43,roughness:.55,metalness:.3}),
};

const stoolMat=std({color:0x121c2a,roughness:.6});

const lightPanelLater=[];
const LANE_AIM=1016,ESC_WEST_BOARDING=[1042.86,1016];
// ---------- floor plan (plan px) ----------
const PIT=[1060,1004,1194,1047];   // west end extends toward the men's-room bulletin board
const INTERIOR=[[780,850],[1430,850],[1600,1020],[1600,1270],[1547,1270],[1547,1610],[530,1610],[530,1140],[780,1140]];
const ATR=[712,1232,980,1528];   // the atrium: open to the floors below, not part of this floor   // NE edge = the balcony glass line (x - y = 580)
const SHAFT=PIT;   // ceiling opening for the runs to and from the 5th floor
const PIT2=[1336,1353,1500,1396];   // both lower runs in the CBA escalator well
const SHAFT2=PIT2;                // the two upper runs cross the same footprint
let floor;
function shapeOf(pts,flip){const s=new THREE.Shape();pts.forEach((p,i)=>{const x=X(p[0]),z=flip?Z(p[1]):-Z(p[1]);i?s.lineTo(x,z):s.moveTo(x,z)});return s}
{
  const fs=shapeOf(INTERIOR);const h=new THREE.Path();[[PIT[0],PIT[1]],[PIT[2],PIT[1]],[PIT[2],PIT[3]],[PIT[0],PIT[3]]].forEach((p,i)=>i?h.lineTo(X(p[0]),-Z(p[1])):h.moveTo(X(p[0]),-Z(p[1])));fs.holes.push(h);
  {const h2=new THREE.Path();[[PIT2[0],PIT2[1]],[PIT2[2],PIT2[1]],[PIT2[2],PIT2[3]],[PIT2[0],PIT2[3]]].forEach((p,i)=>i?h2.lineTo(X(p[0]),-Z(p[1])):h2.moveTo(X(p[0]),-Z(p[1])));fs.holes.push(h2);}
  {const h3=new THREE.Path();[[ATR[0],ATR[1]],[ATR[2],ATR[1]],[ATR[2],ATR[3]],[ATR[0],ATR[3]]].forEach((p,i)=>i?h3.lineTo(X(p[0]),-Z(p[1])):h3.moveTo(X(p[0]),-Z(p[1])));fs.holes.push(h3);}
  const fg=new THREE.ShapeGeometry(fs);fg.rotateX(-Math.PI/2); floor=new THREE.Mesh(fg,M.floor);scene.add(floor);
  const cs=shapeOf(INTERIOR,true),ch=new THREE.Path();[[SHAFT[0],SHAFT[1]],[SHAFT[2],SHAFT[1]],[SHAFT[2],SHAFT[3]],[SHAFT[0],SHAFT[3]]].forEach((p,i)=>i?ch.lineTo(X(p[0]),Z(p[1])):ch.moveTo(X(p[0]),Z(p[1])));cs.holes.push(ch);
  {const c2=new THREE.Path();[[SHAFT2[0],SHAFT2[1]],[SHAFT2[2],SHAFT2[1]],[SHAFT2[2],SHAFT2[3]],[SHAFT2[0],SHAFT2[3]]].forEach((p,i)=>i?c2.lineTo(X(p[0]),Z(p[1])):c2.moveTo(X(p[0]),Z(p[1])));cs.holes.push(c2);}
  {const c3=new THREE.Path();[[ATR[0],ATR[1]],[ATR[2],ATR[1]],[ATR[2],ATR[3]],[ATR[0],ATR[3]]].forEach((p,i)=>i?c3.lineTo(X(p[0]),Z(p[1])):c3.moveTo(X(p[0]),Z(p[1])));cs.holes.push(c3);}
  const cg=new THREE.ShapeGeometry(cs);cg.rotateX(Math.PI/2);cg.translate(0,H,0);scene.add(new THREE.Mesh(cg,M.ceil));
}

// Solid blocks: extruded floor-plan polygons. Every edge collides and gets a black rubber base + ceiling trim.
function solid(pts,mat,o={}){
  const P=pts.map(V),y0=o.y0||0,y1=o.y1===undefined?H:o.y1;
  const g=new THREE.ExtrudeGeometry(shapeOf(pts),{depth:y1-y0,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y0,0);
  const m=new THREE.Mesh(g,[mat,mat]);scene.add(m);if(o.cam!==false)camBlockers.push(m);
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length];
    if(o.collide!==false)segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h:.02});
    if(o.trim===false)continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.05)continue;
    let nx=-dz/L,nz=dx/L;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(inPoly(mx+nx*.05,mz+nz*.05,P)){nx=-nx;nz=-nz}
    const bb=plane(L,.1,M.base);bb.position.set(mx+nx*.006,.05,mz+nz*.006);bb.rotation.y=Math.atan2(nx,nz);scene.add(bb);
    const tt=plane(L,.035,M.base);tt.position.set(mx+nx*.006,H-.018,mz+nz*.006);tt.rotation.y=Math.atan2(nx,nz);scene.add(tt);
  }
  return m;
}
const westWingPlan=([x,z])=>[x-12,z];
const FORD_WEST_EXTENSION=28,FORD_EAST_EXTENSION=37;
const FORD_BACK_Z=860,FORD_HALL_END=817,FORD_LEFT=945-FORD_WEST_EXTENSION,FORD_RIGHT=1115+FORD_EAST_EXTENSION;
const FORD_WEST_BACK=[FORD_LEFT+13,FORD_BACK_Z],FORD_WEST_RETURN=[FORD_LEFT,878];
const FORD_CORE_LEFT=FORD_WEST_BACK[0]+31,FORD_CORE_RIGHT=1084+FORD_EAST_EXTENSION;
const NRG_FRONT_START=[832,994],NRG_FRONT_JOIN=[945,940];
const nrgFrontCut=FORD_WEST_EXTENSION/(NRG_FRONT_JOIN[0]-NRG_FRONT_START[0]);
const nrgFrontT=t=>(t-nrgFrontCut)/(1-nrgFrontCut);
const NRG_FORD_CORNER=[FORD_LEFT,NRG_FRONT_JOIN[1]+(NRG_FRONT_START[1]-NRG_FRONT_JOIN[1])*nrgFrontCut];
const NRG_PAIRED_ROOMS_WALL=[880,861],NRG_PAIRED_ROOMS_END=[880,793],NRG_ALCOVE_BACK=[916,793];
const NRG_WHITEBOARD_WALL=[892,744],NRG_GAMMA_WALL=[868,768];
const NRG_IOTA_END=[684,584];
const NRG_LAYOUT=[NRG_FRONT_START,NRG_FORD_CORNER,FORD_WEST_RETURN,FORD_WEST_BACK,NRG_PAIRED_ROOMS_WALL,
  NRG_PAIRED_ROOMS_END,NRG_ALCOVE_BACK,[916,756],
  NRG_WHITEBOARD_WALL,NRG_GAMMA_WALL,NRG_IOTA_END,[621,648],[580,608],[639,549],[623,533],
  [564,592],[523,550],[486,512],[420,582]];
const NRG_ROOM=NRG_LAYOUT.map(westWingPlan);
const [NRG_FRONT_LEFT,NRG_FRONT_RIGHT]=NRG_ROOM;
const WNRG=wall(NRG_FRONT_RIGHT,NRG_FRONT_LEFT,westWingPlan([930,1000]));
const NRG_PORTAL=nrgFrontT(.382)+.27/WNRG.L,NRG_DOOR_WIDTH=1.68,NRG_DOOR_HEIGHT=2.22,NRG_DOOR_DEPTH=.24,NRG_FRONT_DEPTH=.26;
const NRG_RECESS_LEFT=NRG_PORTAL+NRG_DOOR_WIDTH/2/WNRG.L,NRG_RECESS_RIGHT=NRG_PORTAL-NRG_DOOR_WIDTH/2/WNRG.L;
const nrgPoint=(t,depth)=>planPoint(WNRG.at(t,depth));
const NRG_ENTRY=nrgPoint(NRG_PORTAL,-3.15);
const NRG_STUDY_ENTRIES=[];
const NRG_AISLE_NODES=[];
const NRG_PRINT_ROOM=[];
const CONNECTOR_WEST=[NRG_FRONT_LEFT,[838,998],[838,1135],[832,1140]];
const WEST=[[780,994],...CONNECTOR_WEST,[780,1140]];                    // 4.102, 4.106, 4.108, 4.110
const CONNECTOR_EAST=[[885,1047],[880,1081],[880,1193]];
const CONNECTOR_OFFICES={'4.110':1011,'4.108':1033,'4.106':1086,'4.102':1108};
const CONNECTOR_ELECTRICAL_Z=1100;
const GSB_ELEVATORS={left:885,right:955,front:1047,back:1050.4,halfWidth:6.8,centers:[904.5,935]};
const GSB_STAIR1={left:955,woodX:999,front:1047,hallNorth:1050,face:1075,end:1053,
  stairX:971,custodialX:1037,mensZ:1062.5};
const GSB_MENS_SPOT=[GSB_STAIR1.end-11,GSB_STAIR1.mensZ];
const GSB_MENS_BEACON=[GSB_STAIR1.end-6,GSB_STAIR1.mensZ];
const GSB_ELEVATOR_BAYS=GSB_ELEVATORS.centers.map(x=>[x-GSB_ELEVATORS.halfWidth,x+GSB_ELEVATORS.halfWidth]);
// elevators, 4.116, restrooms, 4.120-4.124 (wood-clad), then Storage 4.302 below them on the CBA side
const RESTROOM_BAY={wallX:1292,backX:1289.4,start:1053,end:1099.5,height:2.3};
const RESTROOM_CORNER=[1292,1104],FOUNTAIN_RETURN=[1268,1129],PASSAGE_CORNER=[1288,1129];
const CBA_ELEVATOR={left:1013,right:1053,front:1193,back:1179,soffit:2.48};
const CBA_STAIR7=1143;
const SOUTH=[CONNECTOR_EAST[0],
  ...GSB_ELEVATOR_BAYS.flatMap(([a,b])=>[[a,GSB_ELEVATORS.front],[a,GSB_ELEVATORS.back],[b,GSB_ELEVATORS.back],[b,GSB_ELEVATORS.front]]),
  [GSB_STAIR1.left,GSB_STAIR1.front],[GSB_STAIR1.left,GSB_STAIR1.face],[GSB_STAIR1.end,GSB_STAIR1.face],
  [GSB_STAIR1.end,GSB_STAIR1.hallNorth],[GSB_STAIR1.woodX,GSB_STAIR1.hallNorth],
  [GSB_STAIR1.woodX,GSB_STAIR1.front],[RESTROOM_BAY.wallX,1047],
  [RESTROOM_BAY.wallX,RESTROOM_BAY.start],[RESTROOM_BAY.backX,RESTROOM_BAY.start],
  [RESTROOM_BAY.backX,RESTROOM_BAY.end],[RESTROOM_BAY.wallX,RESTROOM_BAY.end],
  RESTROOM_CORNER,FOUNTAIN_RETURN,PASSAGE_CORNER,[PASSAGE_CORNER[0],1193],
  [CBA_ELEVATOR.right,CBA_ELEVATOR.front],[CBA_ELEVATOR.right,CBA_ELEVATOR.back],
  [CBA_ELEVATOR.left,CBA_ELEVATOR.back],[CBA_ELEVATOR.left,CBA_ELEVATOR.front],
  [970,1193],[970,1150],[928,1150],[928,1193],CONNECTOR_EAST[2],CONNECTOR_EAST[1]];
const fordEastPlan=([x,z])=>[x+FORD_EAST_EXTENSION,z];
const FORD_AIM_CORNER=westWingPlan(fordEastPlan([1123,924]));
const AIM_WALL_START=fordEastPlan([1115,916]),AIM_WALL_END=fordEastPlan([1158,959]);
const WAIM=wall(AIM_WALL_START,AIM_WALL_END,fordEastPlan([1132,962])),AIM_PORTAL=.35,AIM_OPENING=.93,AIM_SETBACK=.56;
const aimT=offset=>AIM_PORTAL+offset/WAIM.L;
const aimPlan=(offset,depth=0)=>planPoint(WAIM.at(aimT(offset),-depth));
const AIM_VIEW=[aimPlan(AIM_OPENING),aimPlan(AIM_OPENING,.45+AIM_SETBACK),aimPlan(1.27,.95+AIM_SETBACK),
  aimPlan(1.27,3.1+AIM_SETBACK),aimPlan(-1.27,3.1+AIM_SETBACK),aimPlan(-1.27,.95+AIM_SETBACK),
  aimPlan(-AIM_OPENING,.45+AIM_SETBACK),aimPlan(-AIM_OPENING)];
const NORTH=[westWingPlan([FORD_RIGHT,850]),[1430,850],[1475,895],[1425,945],fordEastPlan([1172,945]),
  AIM_WALL_END,...AIM_VIEW,AIM_WALL_START,FORD_AIM_CORNER];
const B100=[[1342,987],[1500,987],[1500,1053],[1342,1053]];                 // 4.100A-H + 4.128A/C/E/G
const B126=[[1342,1081],[1507,1081],[1507,1065],[1600,1065],[1600,1180],[1342,1180]]; // 4.128B/D/F/H/J, 4.126B/D/F/H/K
const B126E=[[1560,1180],[1600,1180],[1600,1206],[1560,1206]];             // east end of the 4.126 corridor
const B126S=[[1342,1206],[1600,1206],[1600,1262],[1547,1262],[1547,1268],[1342,1268]]; // 4.126A/C/E/G/J
const RECEND=[[1500,1053],[1507,1053],[1507,1081],[1500,1081]];             // east end of the Recruiting Operations corridor
const WSW=[[530,1140],[832,1140],[832,1193],[530,1193]];                    // CBA: stair, Electrical 4.320, men's, women's
const CL=[[572,1230],[712,1230],[712,1530],[572,1530]];                     // 4.322, tiered 4.328, Storage 4.334 (west of the atrium)
const OUTW=[[420,1193],[530,1193],[530,1610],[420,1610]];                   // 4.324, 4.326, 4.330, 4.332 (outer west row)
const SWST=[[530,1572],[572,1572],[572,1610],[530,1610]];                   // south-west exit stair
const SROW=[[572,1572],[1122,1572],[1122,1610],[572,1610]];                 // 4.336-4.346 (south row) + chases
const CW=[[980,1230],[1122,1230],[1122,1530],[980,1530]];                   // classrooms 4.304, TA room 4.304A, 4.344
const LOUNGE=[[1170,1230],[1280,1230],[1280,1610],[1170,1610]];             // MPA Lounge 4.352, Green Room, classroom 4.350
const SEND=[[1122,1572],[1170,1572],[1170,1610],[1122,1610]];               // Stair 10 by the MPA Lounge
const HAMMER_ALCOVE={left:1280,right:1320,front:1396,back:1413};
const DESK_ALCOVE={left:1516,right:1547,front:1396,back:1414};
const SKYB=[[HAMMER_ALCOVE.left,HAMMER_ALCOVE.back],[HAMMER_ALCOVE.right,HAMMER_ALCOVE.back],
  [HAMMER_ALCOVE.right,HAMMER_ALCOVE.front],[DESK_ALCOVE.left,DESK_ALCOVE.front],
  [DESK_ALCOVE.left,DESK_ALCOVE.back],[DESK_ALCOVE.right,DESK_ALCOVE.back],[1547,1610],[1280,1610]];
const EAST=[[1530,950],[1600,1020],[1600,1065],[1565,1065],[1565,990],[1530,990]]; // 4.132/4.130 + Stair 2
for(const p of [WEST,SOUTH,NORTH,B100,B126,B126E,B126S,RECEND,EAST,WSW,CL,OUTW,SWST,SROW,CW,LOUNGE,SEND])solid(p,M.wall);
solid(SKYB,std({color:0xc9cac7,roughness:.85}));
box(DESK_ALCOVE.right,DESK_ALCOVE.front,1550,DESK_ALCOVE.back,0,H,M.wall,{collide:true,cam:true});
box(DESK_ALCOVE.right-.08,DESK_ALCOVE.front,1550,DESK_ALCOVE.back,0,.09,M.base);

function railing(ax,az,bx,bz){
  const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
  const g=grp();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=-ang;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(len,1.0),M.glass);p.position.y=.55;g.add(p);
  const top=new THREE.Mesh(new THREE.BoxGeometry(len,.05,.07),M.steel);top.position.y=1.07;g.add(top);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(len,.08,.08),M.steel);shoe.position.y=.04;g.add(shoe);
  const n=Math.max(1,Math.round(len/1.4));for(let i=0;i<=n;i++){const post=new THREE.Mesh(new THREE.BoxGeometry(.05,1.07,.05),M.steel);post.position.set(-len/2+i*len/n,.535,0);g.add(post)}
  scene.add(g);
}

// white bulkhead over the escalators and the wood wall behind them
// diagonal wood boards wrap the restroom block (north face behind the escalators, east face on the CBA passage)
function restroomCladding(width,height){
 const texture=woodTex.clone();texture.needsUpdate=true;texture.repeat.set(width/2.6,height/2.6);
 return std({map:texture,roughness:.6});
}
function woodFace(A,Bp,toward,y0=0){
 const face=wall(A,Bp,toward),height=H-y0;
 face.put(plane(face.L,height,restroomCladding(face.L,height)),.5,(H+y0)/2,.008);
 return face;
}
// Extend the panels to meet at the outside corner of the cladding.
const claddingCorner=.01/S;
woodFace([1000,1047],[RESTROOM_BAY.wallX+claddingCorner,1047],[1150,1000]);
{const {wallX,backX,start,end,height}=RESTROOM_BAY,toward=[1320,1060];
 woodFace([wallX,1047-claddingCorner],[wallX,start],toward);
 box(backX,start,wallX,end,height,H,M.wall,{cam:true});
 woodFace([wallX,start],[wallX,end],toward,height);
 woodFace([backX,start],[wallX+claddingCorner,start],[wallX,start+1]);
 woodFace([backX,end],[wallX+claddingCorner,end],[wallX,end-1]);
 woodFace([wallX,end],[wallX,RESTROOM_CORNER[1]+claddingCorner],toward);}
const WF=woodFace([RESTROOM_CORNER[0]+claddingCorner,RESTROOM_CORNER[1]-claddingCorner],FOUNTAIN_RETURN,[1320,1130]);

const exitTex=(()=>{const [c,x]=cvs(256,96);x.fillStyle='#e9e7e2';x.fillRect(0,0,256,96);x.fillStyle='#ff2d22';x.font=`700 74px ${SIGNF}`;x.textAlign='center';x.textBaseline='middle';x.fillText('EXIT',128,52);return tex(c)})();
// ---------- doors, plaques, signs ----------
function doorObj(o={}){
  const w=o.w||.92,h=o.h||2.15,g=grp(),fr=o.frame||M.black;
  B(g,.06,h+.06,.05,-w/2-.03,(h+.06)/2,.025,fr);B(g,.06,h+.06,.05,w/2+.03,(h+.06)/2,.025,fr);B(g,w+.12,.06,.05,0,h+.03,.025,fr);
  const lf=plane(w,h,o.leaf||M.door);lf.position.set(0,h/2,.013);g.add(lf);
  const s=o.hinge==='r'?-1:1;
  B(g,.04,.05,.06,s*(w/2-.1),1.02,.04,M.steel);B(g,.13,.025,.025,s*(w/2-.1)-s*.055,1.02,.075,M.steel);
  return g;
}
function doubleDoor(o={}){
  const w=o.w||.9,h=o.h||2.15,g=grp(),fr=o.frame||M.black,W2=w*2+.03;
  B(g,.07,h+.07,.06,-W2/2-.035,(h+.07)/2,.03,fr);B(g,.07,h+.07,.06,W2/2+.035,(h+.07)/2,.03,fr);B(g,W2+.14,.07,.06,0,h+.035,.03,fr);
  for(const s of [-1,1]){
    const lf=plane(w,h,o.leaf||M.door);lf.position.set(s*(w/2+.015),h/2,.014);g.add(lf);
    if(o.glassLeaf){B(g,w,.08,.03,s*(w/2+.015),h-.04,.02,fr);B(g,w,.1,.03,s*(w/2+.015),.05,.02,fr);B(g,.06,h,.03,s*(w+.015),h/2,.02,fr)}
    if(o.pull)B(g,.035,.9,.035,s*.1,1.1,.09,M.steel),B(g,.03,.03,.07,s*.1,.7,.05,M.steel),B(g,.03,.03,.07,s*.1,1.5,.05,M.steel);
    else if(o.hardware!==false)B(g,w*.7,.05,.06,s*(w/2+.015),1.02,.05,M.steel);
  }
  return g;
}
// Stair 9's door assembly, shared by the solid stair entrances.
const stairWindow=std({color:0x454f50,roughness:.29,metalness:.15});
function stairDoubleDoor(number){
  const h=2.25,w=.95,g=doubleDoor({leaf:M.stairDoor,frame:M.black,w,h,hardware:false});
  g.name='Stair '+number+' doors';
  B(g,.03,h,.014,0,h/2,.012,M.dark);
  for(const s of [-1,1]){
    const x=s*(w/2+.015);
    B(g,.246,.246,.027,x,1.63,.026,M.black);
    B(g,.186,.186,.013,x,1.63,.044,stairWindow);
    B(g,.159,.013,.007,x,1.698,.052,M.brushed);
    for(const y of [.24,1.14,2.02])B(g,.044,.080,.022,s*.954,y,.038,M.dark);
    B(g,.75,.046,.071,s*.489,1.053,.063,M.black);
    B(g,.089,.155,.054,s*.093,1.052,.047,M.dark);
    B(g,.041,.076,.031,s*.092,1.064,.088,M.brushed);
  }
  return g;
}
function signObj(t,w,h){const p=plane(w,h,basic(t));return p}
function plaque(W,t,txt,sub){W.put(signObj(plaqueTex(txt,sub),.3,.165),t,1.55,.012)}
const MMI={x0:300,y0:440,x1:1800,y1:1720,s:1,img:new Image(),ok:false};
MMI.img.onload=()=>{
  MMI.s=MMI.img.naturalWidth/(MMI.x1-MMI.x0);
  MMI.ok=true;
};
MMI.img.src=CAMPUS_ASSETS.directory;
function directoryTexture(width,height){
  const [c,x]=cvs(width,height);
  x.fillStyle='#171a1e';x.fillRect(0,0,width,height);
  const map=tex(c);
  const draw=()=>{
    const img=MMI.img,scale=Math.min((width-24)/img.naturalWidth,(height-24)/img.naturalHeight);
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    x.drawImage(img,(width-w)/2,(height-h)/2,w,h);map.needsUpdate=true;
  };
  if(MMI.ok)draw();
  else MMI.img.addEventListener('load',draw,{once:true});
  return map;
}
function lockerSignTex(letter){
  const [c,x]=cvs(200,218);x.fillStyle='#141519';x.fillRect(0,0,200,218);
  x.fillStyle='#e5e7e6';x.fillRect(13,13,174,192);x.fillStyle='#111';x.textAlign='center';
  x.font='700 44px Arial,sans-serif';x.fillText('Locker',100,72);
  x.font='700 124px Arial,sans-serif';x.fillText(letter,100,181);
  return tex(c);
}
const tOf=(W,p)=>{const q=V(p),dx=W.b[0]-W.a[0],dz=W.b[1]-W.a[1];return((q[0]-W.a[0])*dx+(q[1]-W.a[1])*dz)/(W.L*W.L)};

// North corridor wall: 4.112CB, TV, MPA Program Office portal
const WN=wall([1172,945],[1425,945],[1300,970]);
WN.put(doorObj({leaf:std({map:oakTex,color:0xe6c9a0,roughness:.5}),frame:M.wall}),tOf(WN,[1262,945]));
{const g=grp();B(g,1.25,.74,.06,0,0,.03,M.black);
 const [c,x]=cvs(256,150);const gr=x.createLinearGradient(0,0,256,150);gr.addColorStop(0,'#1d3557');gr.addColorStop(1,'#3d6e9e');x.fillStyle=gr;x.fillRect(0,0,256,150);
 x.fillStyle='#bf5700';x.fillRect(0,0,256,10);x.fillStyle='#e9c46a';x.font=`700 24px ${SIGNF}`;x.fillText('MPA STUDENT SPOTLIGHT',14,40);x.fillStyle='#c9d6e3';x.fillRect(14,54,60,74);x.fillStyle='#fff';x.font='400 11px Rubik,sans-serif';['“The MPA program pushed me','to ask better questions.”','Class of 2026','Stop by 4.112CA'].forEach((t,i)=>x.fillText(t,84,68+i*17));
 const sc=plane(1.18,.67,basic(tex(c),{toneMapped:false}));sc.position.z=.061;g.add(sc);WN.put(g,tOf(WN,[1288,945]),1.75)}
// MPA Program Office: oak portal with carved lettering and glass doors
{const g=grp(),pw=.34,dw=1.9,h=2.3;
 for(const s of [-1,1]){B(g,pw,h+.02,.16,s*(dw/2+pw/2),(h+.02)/2,.08,M.oak);B(g,pw+.06,.2,.2,s*(dw/2+pw/2),.1,.1,M.oak);
   for(const y of [.55,1.35])B(g,pw-.12,.6,.02,s*(dw/2+pw/2),y+.3,.165,M.oakDark)}
 B(g,dw+pw*2+.16,.5,.22,0,h+.25,.11,M.oak);B(g,dw+pw*2+.26,.07,.28,0,h+.53,.14,M.oak);
 const [c,x]=cvs(1024,128);x.fillStyle='#c39058';x.fillRect(0,0,1024,128);for(let i=0;i<120;i++){x.fillStyle=`rgba(120,70,30,${rnd()*.2})`;x.fillRect(rnd()*1024,0,2,128)}
 x.fillStyle='#3a2414';x.font='700 66px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText('MPA PROGRAM OFFICE',512,68);
 const lt=plane(dw+pw*2,.42,std({map:tex(c),roughness:.6}));lt.position.set(0,h+.25,.222);g.add(lt);
 const [dc,dx]=cvs(256,512);dx.fillStyle='#1b1a19';dx.fillRect(0,0,256,512);dx.fillStyle='#4a3a2c';dx.fillRect(14,14,228,484);
 dx.fillStyle='#7b5a3c';dx.fillRect(14,300,228,198);dx.fillStyle='rgba(255,240,220,.18)';dx.beginPath();dx.moveTo(20,20);dx.lineTo(120,20);dx.lineTo(20,220);dx.fill();
 dx.fillStyle='#9ea2a6';dx.fillRect(0,0,256,10);dx.fillRect(0,502,256,10);dx.fillRect(0,0,10,512);dx.fillRect(246,0,10,512);
 const dm=std({map:tex(dc),roughness:.15,metalness:.2});
 for(const s of [-1,1]){const d=plane(dw/2-.01,h-.02,dm);d.position.set(s*(dw/4),h/2,.02);g.add(d);
   B(g,.035,.85,.035,s*.12,1.05,.1,M.steel);B(g,.03,.03,.08,s*.12,.65,.06,M.steel);B(g,.03,.03,.08,s*.12,1.45,.06,M.steel)}
 WN.put(g,tOf(WN,[1322,945]));}
function makeBin(col,label,perforated=false){
  const g=grp();const m=std({color:col,roughness:.45,metalness:.35});
  if(perforated){
    const [dots,ctx]=cvs(512,360);
    ctx.fillStyle='#ece9e2';ctx.fillRect(0,0,512,360);
    ctx.fillStyle='#353537';
    for(let row=0;row<26;row++)for(let i=0;i<32;i++){
      ctx.beginPath();ctx.arc(i*16+(row%2)*8,8+row*13,3.2,0,Math.PI*2);ctx.fill();
    }
    m.map=tex(dots);
  }
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.27,.25,.86,22),m);c.position.y=.43;g.add(c);
  const lidMaterial=std({color:col===0x1f4fa8?0xe8e8e4:0x8e9296,roughness:.4,metalness:.4});
  if(perforated){
    const rim=[[.286,.84],[.292,.89],[.284,.921],[.252,.935],[.207,.927],[.18,.899],[.18,.855]];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(rim.map(([r,y])=>new THREE.Vector2(r,y)),32),lidMaterial));
    const opening=new THREE.Mesh(new THREE.CircleGeometry(.192,28),M.black);
    opening.rotation.x=-Math.PI/2;opening.position.y=.865;g.add(opening);
  }else{
    const lid=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.08,22),lidMaterial);lid.position.y=.88;g.add(lid);
  }
  const [lc,lx]=cvs(128,160);lx.fillStyle='#fff';lx.fillRect(0,0,128,160);lx.fillStyle='#222';lx.font=`700 22px ${SIGNF}`;lx.textAlign='center';lx.fillText(label,64,28);
  for(let i=0;i<9;i++){lx.fillStyle=['#e76f51','#2a9d8f','#264653','#e9c46a','#8ab17d'][i%5];lx.fillRect(14+(i%3)*36,44+(i/3|0)*36,30,30)}
  const p=plane(.3,.38,basic(tex(lc)));p.position.set(0,.55,.275);g.add(p);
  return g;
}
function bin(mx,my,col,label){
  const g=makeBin(col,label);
  g.position.set(X(mx),0,Z(my));scene.add(g);addCollider(X(mx)-.27,Z(my)-.27,X(mx)+.27,Z(my)+.27);return g;
}
function makeDrinkingFountain(){
  const g=grp();
  B(g,.59,.69,.025,0,1.03,.015,M.brushed);
  B(g,.51,.37,.36,0,.80,.204,M.brushed);B(g,.53,.072,.43,0,1.021,.224,M.steel);
  B(g,.37,.009,.286,0,1.06,.223,M.dark);B(g,.327,.009,.24,0,1.064,.229,M.brushed);
  B(g,.036,.045,.038,.15,1.09,.14,M.steel);
  for(let i=0;i<7;i++)B(g,.005,.009,.225,.257,.93-i*.018,.216,M.dark);
  return g;
}
function makeFireCabinet(){
  const cabinet=grp();
  B(cabinet,.25,.54,.035,0,0,.018,M.brushed);
  B(cabinet,.198,.473,.017,0,0,.036,std({color:0x696962,roughness:.6}));
  const bottle=new THREE.Mesh(new THREE.CylinderGeometry(.038,.042,.23,14),M.red);
  bottle.position.set(.019,-.069,.049);cabinet.add(bottle);
  B(cabinet,.057,.048,.024,.018,.069,.052,M.dark);
  const cover=plane(.191,.467,M.glass);cover.position.z=.075;cabinet.add(cover);
  return cabinet;
}
bin(1414,950.5,0x1f4fa8,'RECYCLE');

// AIM Reading Room: recessed glass doors in a paneled oak surround.
{
  const portal=grp(),width=2.68,doorZ=-.24;
  portal.name='AIM recessed entrance';
  const panel=std({map:oakTex,color:0x74432c,roughness:.63});
  for(const side of [-1,1]){
    const x=side*1.13;
    B(portal,.42,2.39,.25,x,1.195,.12,M.oak);
    B(portal,.29,1.44,.022,x,1.57,.256,panel);
    B(portal,.29,.51,.022,x,.37,.256,panel);
    B(portal,.045,2.26,.24,side*.922,1.13,-.114,M.oak);
    for(const [y,h,w,d] of [[.055,.11,.46,.29],[.133,.045,.445,.27],[.664,.05,.45,.28],[.718,.045,.47,.30]]){
      B(portal,w,h,d,x,y,d/2+.008,M.oak);
    }
  }
  B(portal,width,.19,.26,0,2.47,.10,M.oak);
  B(portal,width+.03,.051,.30,0,2.405,.115,M.oak);
  B(portal,1.87,.065,.48,0,2.329,-.01,panel);
  const roomNumber=signObj(plaqueTex('4.112B','',128,200),.105,.18);
  roomNumber.position.set(1.13,1.46,.272);portal.add(roomNumber);

  const [title,tx]=cvs(1024,140);tx.fillStyle='#222321';tx.textAlign='center';tx.textBaseline='middle';
  fitText(tx,'AIM READING ROOM',976,95,700,'Georgia,serif');tx.fillText('AIM READING ROOM',512,70);
  const nameplate=grp();nameplate.name='AIM Reading Room nameplate';
  B(nameplate,2.47,.303,.054,0,0,0,M.oak);
  B(nameplate,2.39,.248,.014,0,0,.029,std({color:0xe2cfb2,roughness:.67}));
  const lettering=plane(1.83,.249,basic(tex(title),{transparent:true,depthWrite:false}));
  lettering.position.z=.038;nameplate.add(lettering);
  WAIM.put(nameplate,AIM_PORTAL,2.54,.066);
  for(const x of [-.48,.48]){
    const puck=new THREE.Mesh(new THREE.CylinderGeometry(.071,.071,.013,16),M.light);
    puck.position.set(x,2.29,-.055);portal.add(puck);
    const light=new THREE.PointLight(0xffd498,.38,2.4,1.6);
    light.position.set(x,2.22,-.05);portal.add(light);
  }

  B(portal,1.87,.065,.08,0,2.235,doorZ,M.black);
  B(portal,1.85,.018,.13,0,.011,doorZ,M.brushed);
  for(const side of [-1,1]){
    const center=side*.448;
    B(portal,.105,2.21,.064,side*.861,1.106,doorZ,M.black);
    B(portal,.73,.20,.063,center,.106,doorZ,M.black);
    B(portal,.73,.165,.063,center,2.114,doorZ,M.black);
    B(portal,.112,2.21,.069,side*.061,1.106,doorZ,M.brushed);
    const glass=plane(.718,1.828,M.glass);
    glass.position.set(center,1.118,doorZ);portal.add(glass);camBlockers.push(glass);

    const curve=new THREE.CatmullRomCurve3([
      [.094,1.27,.04],[.181,1.24,.09],[.245,1.125,.12],[.237,1.015,.09],[.094,.977,.04],
    ].map(([x,y,z])=>new THREE.Vector3(side*x,y,doorZ+z)));
    portal.add(new THREE.Mesh(new THREE.TubeGeometry(curve,18,.016,8,false),M.steel));
    const [notice,nx]=cvs(432,116);nx.fillStyle='#eae9db';nx.fillRect(0,0,432,116);
    nx.fillStyle='#3d3831';nx.textAlign='center';nx.font='600 23px Rubik,sans-serif';
    nx.fillText(side<0?'McCombs School of Business':'This space is for SILENT STUDY',216,46);
    nx.font='600 16px Rubik,sans-serif';nx.fillText(side<0?'AIM READING ROOM':'NO FOOD OR DRINK, PLEASE',216,80);
    const strip=signObj(tex(notice),.715,.195);strip.position.set(center,1.52,doorZ+.006);portal.add(strip);
  }

  // The glass reveals a short furnished interior behind the closed leaves.
  const carpet=std({map:concTex,color:0x536478,roughness:.89});
  const insetFloor=new THREE.ShapeGeometry(shapeOf(AIM_VIEW));insetFloor.rotateX(-Math.PI/2);insetFloor.translate(0,.004,0);
  scene.add(new THREE.Mesh(insetFloor,carpet));
  const seatMat=std({color:0xb3b7b6,roughness:.73});
  B(portal,1.63,.07,.54,0,.756,-1.97,M.oak);
  for(const x of [-.65,.65])B(portal,.05,.72,.46,x,.37,-1.97,M.steel);
  for(const [x,z,yaw] of [[-.51,-1.20,.22],[.51,-1.30,-.24],[-.56,-2.57,Math.PI]]){
    const chair=grp();chair.position.set(x,0,z);chair.rotation.y=yaw;portal.add(chair);
    B(chair,.41,.045,.39,0,.452,0,seatMat);
    B(chair,.04,.43,.04,0,.225,0,M.steel);
    for(const a of [0,Math.PI/3,-Math.PI/3]){B(chair,.47,.025,.028,0,.047,0,M.steel).rotation.y=a}
    for(let i=-3;i<=3;i++)B(chair,.037,.31,.033,i*.057,.62,.18,seatMat).rotation.x=.10;
    B(chair,.43,.035,.045,0,.775,.177,seatMat);
  }
  WAIM.put(portal,AIM_PORTAL,0,-AIM_SETBACK);
  const a=WAIM.at(aimT(-AIM_OPENING),doorZ-AIM_SETBACK),b=WAIM.at(aimT(AIM_OPENING),doorZ-AIM_SETBACK);
  segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h:.035});
  lightPanelLater.push([...aimPlan(0,1.66+AIM_SETBACK),H-.014,0]);
}

// 4.112CF wall (angled) with the bins from the balcony photo
const WCF=wall([1425,945],[1475,895],[1470,950]);
WCF.put(doorObj({leaf:std({map:leafTex('#7b3f22'),roughness:.5}),frame:M.wall}),.24);plaque(WCF,.40,'4.112CF');
{const p=WCF.at(.62,.32),q=WCF.at(.76,.32);bin(p[0]/S+1300,p[1]/S+980,0x8a8e92,'LANDFILL');bin(q[0]/S+1300,q[1]/S+980,0x1f4fa8,'RECYCLE');}
WCF.put(plane(.08,.12,std({color:0xf2f2ee})),.5,1.15,.01);
WCF.put(signObj(plaqueTex('Thermostat'),.1,.08),.47,1.5,.01);

// 4.100A–C are changing rooms and 4.100H is the Quiet/Lactation Room.
const W100=wall([1342,987],[1500,987],[1400,960]);
const DOOR100=[];
const changingRoomTex=(()=>{const [c,x]=cvs(220,150);x.fillStyle='#17191b';x.fillRect(0,0,220,150);
 x.fillStyle='#fff';x.font='700 31px Georgia,serif';x.textAlign='center';x.textBaseline='middle';
 x.fillText('CHANGING',110,54);x.fillText('ROOM',110,96);return tex(c);})();
for(let i=0;i<8;i++){
  const mx=1342+(i+.5)*(158/8),L='ABCDEFGH'[i];DOOR100.push(mx);
  const door=doorObj({w:.86,h:2.2});
  if(i<3){const sign=signObj(changingRoomTex,.24,.16);sign.position.set(0,1.58,.024);door.add(sign)}
  W100.put(door,tOf(W100,[mx-1.5,987]));
  W100.put(signObj(plaqueTex('4.100'+L,'',128,150),.11,.13),tOf(W100,[mx+8.375,987]),1.65,.012);
}
{const [c,x]=cvs(256,384);x.fillStyle='#111';x.fillRect(0,0,256,384);x.fillStyle='#fff';x.textAlign='center';x.font='700 44px Georgia,serif';
 x.fillText('Quiet/',128,62);x.fillText('Lactation',128,112);x.fillText('Room',128,162);x.fillStyle='#777';x.fillRect(16,190,224,3);
 x.font='700 24px Georgia,serif';['PLEASE CALL','MSB','DEAN\'S OFFICE','512-471-5921','TO ACCESS','THIS ROOM'].forEach((t,i)=>x.fillText(t,128,230+i*26));
 W100.put(signObj(tex(c),.3,.45),tOf(W100,[1490.3,987]),1.6,.03);
 const [q,qx]=cvs(128,256);qx.fillStyle='#c4161c';qx.beginPath();qx.roundRect?qx.roundRect(0,0,128,256,14):qx.rect(0,0,128,256);qx.fill();qx.strokeStyle='#fff';qx.lineWidth=8;qx.beginPath();qx.arc(64,80,40,0,7);qx.stroke();
 qx.fillStyle='#fff';qx.fillRect(52,52,24,56);qx.beginPath();qx.moveTo(36,52);qx.lineTo(92,108);qx.stroke();qx.font=`700 30px ${SIGNF}`;qx.textAlign='center';qx.fillText('QUIET',64,170);qx.fillText('PLEASE',64,206);
 W100.put(signObj(tex(q),.15,.3),tOf(W100,[1496.4,987]),1.2,.02);}
// Recruiting Operations: TV and bench on the hall wall before the 4.128 entrance.
{const WRec=wall([1342,987],[1342,1053],[1310,1020]);
 const tv=grp();B(tv,1.07,.64,.065,0,0,.038,M.black);
 const [c,x]=cvs(512,288),blue=x.createLinearGradient(0,0,512,288);
 blue.addColorStop(0,'#a9dcfb');blue.addColorStop(1,'#4eade6');
 x.fillStyle=blue;x.fillRect(0,0,512,288);x.textAlign='center';
 x.fillStyle='#243649';x.font='600 22px Rubik,sans-serif';x.fillText('TEXAS McCOMBS',256,60);
 x.fillStyle='#9b390f';fitText(x,'ADVANCING THE WORLD,',458,49,700,SIGNF);x.fillText('ADVANCING THE WORLD,',256,140);x.fillText('TOGETHER.',256,195);
 const screen=plane(1.02,.59,basic(tex(c),{toneMapped:false}));screen.position.z=.073;tv.add(screen);
 WRec.put(tv,tOf(WRec,[1342,1033]),1.61);
 const bench=grp(),width=1.7,depth=.46,benchZ=1006;
 for(const s of [-1,1])B(bench,.065,.41,depth,s*(width-.065)/2,.205,depth/2,M.oak);
 B(bench,width,.06,depth,0,.39,depth/2,M.oak);B(bench,width-.11,.06,depth-.05,0,.11,depth/2,M.oak);
 B(bench,width-.06,.09,depth-.025,0,.46,depth/2,std({color:0x4f9a96,roughness:.8}));
 WRec.put(bench,tOf(WRec,[1342,benchZ]));
 addCollider(X(1342)-depth,Z(benchZ)-width/2,X(1342),Z(benchZ)+width/2);}

function chairAt(mx,my,rot){const g=grp();const m=std({color:0x4a3c33,roughness:.9});B(g,.5,.08,.5,0,.45,0,m);B(g,.5,.5,.08,0,.78,-.22,m);for(const [a,b] of [[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22]])B(g,.03,.45,.03,a,.22,b,M.black);g.position.set(X(mx),0,Z(my));g.rotation.y=rot;scene.add(g);addCollider(X(mx)-.3,Z(my)-.3,X(mx)+.3,Z(my)+.3)}
// Suite entrances off the CBA passage (Recruiting Operations 4.128, and 4.126 which is laid out the same way):
// bronze-framed glass, a closed glass door at the north end, poster on the sidelight.
function suiteEntrance(z0,z1,poster){
  const W_=wall([1342,z0],[1342,z1],[1320,(z0+z1)/2]),g=grp(),w=(z1-z0)*S,dw=1.1;
  B(g,w,.08,.09,0,2.36,0,M.bronze);B(g,.08,2.4,.09,-w/2,1.2,0,M.bronze);B(g,.08,2.4,.09,w/2,1.2,0,M.bronze);B(g,.08,2.4,.09,-w/2+dw,1.2,0,M.bronze);
  const sl=plane(w-dw,2.32,M.glass);sl.position.set(dw/2,1.16,0);g.add(sl);
  const lf=grp();lf.position.set(-w/2+.05,0,0);g.add(lf);
  const lg=plane(dw-.1,2.28,M.glass);lg.position.set((dw-.1)/2,1.14,0);lf.add(lg);for(const [x,y,ww,hh] of [[(dw-.1)/2,2.26,dw-.1,.06],[(dw-.1)/2,.05,dw-.1,.1],[.02,1.14,.05,2.28],[dw-.12,1.14,.05,2.28]])B(lf,ww,hh,.05,x,y,0,M.bronze);
  B(lf,.03,.6,.03,dw-.2,1.05,.05,M.steel);B(lf,.03,.6,.03,dw-.2,1.05,-.05,M.steel);
  if(poster){const pt=poster();for(const z of [.006,-.006]){const pp=plane(.42,.56,basic(pt));pp.position.set(dw/2+.05,1.35,z);if(z<0)pp.rotation.y=Math.PI;g.add(pp)}}
  const hd=new THREE.Mesh(new THREE.BoxGeometry(w,H-2.4,.2),M.wall);hd.position.y=(H+2.4)/2;g.add(hd);
  W_.put(g,.5);
  const q1=V([1342,z0]),q2=V([1342,z1]);segs.push({ax:q1[0],az:q1[1],bx:q2[0],bz:q2[1],h:.05});
}
suiteEntrance(1053,1081,()=>{const [c,x]=cvs(300,400);x.fillStyle='#c1561d';x.fillRect(0,0,300,400);x.fillStyle='#fff';x.fillRect(16,18,72,72);x.fillRect(16,104,72,72);x.fillStyle='#222';for(let i=0;i<60;i++){x.fillRect(20+((i*7)%64),22+((i*13)%64),6,6);x.fillRect(20+((i*11)%64),108+((i*5)%64),6,6)}
 x.fillStyle='#fff';x.font=`600 15px ${SIGNF}`;x.fillText('HEADSHOTS AT McCOMBS',100,34);x.fillText('QUESTIONS',100,120);x.font='400 11px Rubik,sans-serif';x.fillText('Book at the Ford Career Center',100,52);x.fillText('Scan to email the team',100,138);
 x.font=`500 18px ${SIGNF}`;x.fillText('Ford Career Center',16,236);x.font=`700 40px ${SIGNF}`;x.fillText('Recruiting Operations',16,280);x.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<4;i++)x.fillRect(16,304+i*16,220+(i%2)*40,4);return tex(c)});
// inside: carpet, office doors, benches with teal cushions, literature pockets, window at the far end
{const cp=plane((1500-1342)*S,(1081-1053)*S,std({color:0x6f6d68,roughness:1}));cp.rotation.x=-Math.PI/2;cp.position.set(X(1421),.004,Z(1067));scene.add(cp);
 const RN=wall([1342,1053],[1500,1053],[1420,1070]),RS=wall([1342,1081],[1500,1081],[1420,1060]);
 const oakLeaf=std({map:leafTex('#a9773f'),roughness:.55});
 for(const [mx,L] of [[1365,'A'],[1405,'C'],[1445,'E'],[1485,'G']]){RN.put(doorObj({leaf:oakLeaf,frame:M.dark}),tOf(RN,[mx,1053]));plaque(RN,tOf(RN,[mx+11,1053]),'4.128'+L)}
 for(const [mx,L] of [[1352,'B'],[1432,'D'],[1462,'F'],[1492,'H']]){RS.put(doorObj({leaf:oakLeaf,frame:M.dark,w:.86}),tOf(RS,[mx,1081]));plaque(RS,tOf(RS,[mx+(L==='B'?11:-11),1081]),'4.128'+L)}
 for(const mx of [1378,1405]){const g=grp();B(g,1.5,.4,.45,0,.2,.225,M.oak);B(g,1.5,.1,.45,0,.45,.225,std({color:0x4f9a96,roughness:.8}));RS.put(g,tOf(RS,[mx,1081]));
   const pk=grp();for(let i=0;i<3;i++){B(pk,.3,.32,.1,-.4+i*.4,0,.05,M.oak);B(pk,.26,.2,.02,-.4+i*.4,.08,.11,std({color:[0xe9e2d0,0xbf5700,0x1d3557][i]}))}RS.put(pk,tOf(RS,[mx,1081]),1.25);}
 const RE=wall([1500,1053],[1500,1081],[1450,1067]);
 RE.put(doorObj({leaf:oakLeaf,frame:M.dark}),tOf(RE,[1500,1067]));plaque(RE,tOf(RE,[1500,1056]),'4.128J');
 const bk=new THREE.Mesh(new THREE.CylinderGeometry(.17,.14,.4,14),M.black);bk.position.set(X(1350),.2,Z(1076));scene.add(bk);
 const l=new THREE.PointLight(0xfff4e2,.55,10,1.5);l.position.set(X(1420),H-.4,Z(1067));scene.add(l);
 for(const mx of [1370,1420,1470])lightPanelLater.push([mx,1067,H-.012,1]);}
// CBA passage, east side: 4.128 plaque, display cases, bench, the 4.126 entrance
const WP=wall([1342,1081],[1342,1265],[1316,1150]);
WP.put(signObj(plaqueTex('4.128','',128,180),.16,.22),tOf(WP,[1342,1084.5]),1.6,.012);
function displayCase(W_,t,w,h){const g=grp();B(g,w+.08,h+.08,.12,0,0,.06,M.brushed);const [c,x]=cvs(256,256);x.fillStyle='#2c3a3a';x.fillRect(0,0,256,256);
  for(let i=0;i<6;i++){x.fillStyle=['#f2efe8','#bf5700','#e9c46a','#d9d9d9'][i%4];x.fillRect(20+(i%3)*78,24+(i/3|0)*110,64,90)}
  const p=plane(w,h,std({map:tex(c),roughness:.3}));p.position.z=.121;g.add(p);const gl=plane(w,h,M.glass);gl.position.z=.125;g.add(gl);B(g,.02,h,.02,0,0,.13,M.brushed);W_.put(g,t,1.5)}
displayCase(WP,tOf(WP,[1342,1104]),.9,.95);WP.put(plane(.36,.6,std({color:0x7a1f2b,roughness:.6})),tOf(WP,[1342,1118]),1.45,.012);displayCase(WP,tOf(WP,[1342,1131]),.65,.8);
{const g=grp();B(g,1.3,.4,.45,0,.2,.225,M.oak);B(g,1.3,.1,.45,0,.45,.225,std({color:0x4f9a96,roughness:.8}));WP.put(g,tOf(WP,[1342,1150]));
 const p=V([1338,1150]);addCollider(p[0]-.5,p[1]-.7,p[0]+.05,p[1]+.7);}
{const t=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.75,16),std({color:0xe2dccb,roughness:.5}));const p=V([1336,1164]);t.position.set(p[0],.375,p[1]);scene.add(t);addCollider(p[0]-.2,p[1]-.2,p[0]+.2,p[1]+.2);}
suiteEntrance(1180,1206,null);
WP.put(signObj(plaqueTex('4.126','',128,180),.16,.22),tOf(WP,[1342,1176.5]),1.6,.012);
// inside 4.126: grey carpet, office doors on both sides, wood benches with navy cushions, end door
{const cp=plane((1560-1342)*S,(1206-1180)*S,std({color:0x2b2f33,roughness:1}));cp.rotation.x=-Math.PI/2;cp.position.set(X(1451),.004,Z(1193));scene.add(cp);
 const KN=wall([1342,1180],[1560,1180],[1450,1195]),KS=wall([1342,1206],[1560,1206],[1450,1195]),KE=wall([1560,1180],[1560,1206],[1500,1193]);
 const oakLeaf=std({map:leafTex('#a9773f'),roughness:.55});
 for(const [mx,L] of [[1365,'B'],[1405,'D'],[1445,'F'],[1485,'H'],[1530,'K']]){KN.put(doorObj({leaf:oakLeaf,frame:M.dark,w:.86}),tOf(KN,[mx,1180]));plaque(KN,tOf(KN,[mx+11,1180]),'4.126'+L)}
 for(const [mx,L] of [[1365,'A'],[1405,'C'],[1445,'E'],[1485,'G'],[1530,'J']]){KS.put(doorObj({leaf:oakLeaf,frame:M.dark,w:.86,hinge:'r'}),tOf(KS,[mx,1206]));plaque(KS,tOf(KS,[mx-11,1206]),'4.126'+L)}
 const navy=std({color:0x1f2a44,roughness:.7});
 for(const mx of [1385,1425,1465]){const g=grp();B(g,1.2,.4,.45,0,.2,.225,M.oak);B(g,1.2,.1,.45,0,.45,.225,navy);KS.put(g,tOf(KS,[mx,1206]));const q=V([mx,1203]);addCollider(q[0]-.6,q[1]-.25,q[0]+.6,q[1]+.25)}
 chairAt(1508,1201,Math.PI);
 const tc=new THREE.Mesh(new THREE.CylinderGeometry(.17,.14,.4,14),M.black);tc.position.set(X(1352),.2,Z(1201));scene.add(tc);
 KE.put(doorObj({leaf:oakLeaf,frame:M.dark}),.5);
 for(const mx of [1370,1420,1470,1520])lightPanelLater.push([mx,1193,H-.012,1]);
 const l=new THREE.PointLight(0xfff4e2,.5,10,1.5);l.position.set(X(1450),H-.4,Z(1193));scene.add(l);}

// 4.132 / 4.130
const W132=wall([1530,950],[1530,990],[1510,970]);
// both rooms by the balcony are Quiet/Lactation rooms: window in the door with the sign on it, access notice below,
// and on the wall to the right of each door the room plaque with a red QUIET PLEASE sign under it (no overlaps)
{const lacTex=(()=>{const [c,x]=cvs(256,256);x.fillStyle='#111';x.fillRect(0,0,256,256);x.fillStyle='#fff';x.textAlign='center';x.font='700 54px Georgia,serif';['Quiet/','Lactation','Room'].forEach((t,i)=>x.fillText(t,128,72+i*66));return tex(c)})();
 const callTex=(()=>{const [c,x]=cvs(256,180);x.fillStyle='#111';x.fillRect(0,0,256,180);x.fillStyle='#fff';x.textAlign='center';x.font='700 25px Georgia,serif';['PLEASE CALL','MSB','DEAN\'S OFFICE','512-471-5921','TO ACCESS','THIS ROOM'].forEach((t,i)=>x.fillText(t,128,28+i*27));return tex(c)})();
 const quietTex=(()=>{const [q,qx]=cvs(128,180);qx.fillStyle='#c4161c';qx.beginPath();qx.roundRect?qx.roundRect(0,0,128,180,12):qx.rect(0,0,128,180);qx.fill();qx.strokeStyle='#fff';qx.lineWidth=7;qx.beginPath();qx.arc(64,58,36,0,7);qx.stroke();
   qx.strokeStyle='#fff';qx.lineWidth=5;qx.strokeRect(52,36,24,44);qx.lineWidth=7;qx.beginPath();qx.moveTo(40,34);qx.lineTo(88,82);qx.stroke();qx.fillStyle='#fff';qx.font=`700 26px ${SIGNF}`;qx.textAlign='center';qx.fillText('QUIET',64,128);qx.fillText('PLEASE',64,160);return tex(q)})();
 const leaf=std({map:leafTex('#8a5a36'),roughness:.6});
 for(const [y,num] of [[958,'4.132'],[977,'4.130']]){
   const g=doorObj({w:.9,leaf});B(g,.5,.62,.03,0,1.55,.025,M.frame);const gl=plane(.42,.54,std({color:0x9fb2bb,roughness:.15}));gl.position.set(0,1.55,.042);g.add(gl);
   const ls=plane(.24,.2,basic(lacTex));ls.position.set(0,1.52,.046);g.add(ls);const cs=plane(.24,.17,basic(callTex));cs.position.set(0,1.1,.03);g.add(cs);
   W132.put(g,tOf(W132,[1530,y]));
   W132.put(signObj(plaqueTex('Lactation Room',num,256,190),.18,.24),tOf(W132,[1530,y+9.75]),1.62,.012);
   W132.put(signObj(quietTex,.2,.28),tOf(W132,[1530,y+9.75]),1.2,.012);}}

// Stair 2 lobby: fire hose cabinet, stair doors, lockers
const WST=wall([1565,990],[1565,1065],[1540,1030]);
{const g=grp();B(g,.75,1.05,.06,0,0,.03,M.red);const [c,x]=cvs(128,48);x.fillStyle='#fff';x.fillRect(0,0,128,48);x.fillStyle='#b3221c';x.font=`700 30px ${SIGNF}`;x.textAlign='center';x.fillText('FIRE HOSE',64,36);
 const p=plane(.4,.15,basic(tex(c)));p.position.set(0,.36,.062);g.add(p);WST.put(g,tOf(WST,[1565,999]),1.5);}
WST.put(stairDoubleDoor(2),tOf(WST,[1565,1030]));
{const [c,x]=cvs(256,160);x.fillStyle='#f1f0ec';x.fillRect(0,0,256,160);x.fillStyle='#17191b';x.fillRect(6,6,244,148);x.fillStyle='#fff';x.font=`700 54px ${SIGNF}`;x.textAlign='center';x.fillText('STAIR 2',128,70);x.font=`500 40px ${SIGNF}`;x.fillText('Floor 4',128,122);
 const t=tex(c);const g=grp();B(g,.04,.32,.5,0,0,.25,M.dark);for(const s of [-1,1]){const p=plane(.48,.3,basic(t));p.position.set(s*.021,0,.25);p.rotation.y=s*Math.PI/2;g.add(p)}
 WST.put(g,tOf(WST,[1565,1038]),2.6);
 WST.put(signObj(plaqueTex('STAIR 2','Floor 4',128,180),.14,.2),tOf(WST,[1565,1048]),1.65,.03);}
{const WSE2=wall([1507,1065],[1565,1065],[1535,1030]);WSE2.put(new THREE.Mesh(new THREE.BoxGeometry(.1,.14,.05),M.red),tOf(WSE2,[1532,1065]),1.25,.025);WSE2.put(plane(.07,.11,std({color:0xf2f2ee})),tOf(WSE2,[1550,1065]),1.2,.01);}
// Recess the locker casing just inside the back of the 4.128J wall to avoid coplanar faces.
{const lk=[1500.6,1003,1507,1062];box(lk[0],lk[1],lk[2],lk[3],0,2.1,M.locker,{collide:true,cam:true});
 box(lk[0],lk[1],lk[2],lk[3],2.1,H,M.wall,{cam:true});
 const WLocker=wall([lk[2],lk[1]],[lk[2],lk[3]],[1540,1030]);
 const [c,x]=cvs(768,384);x.fillStyle='#926841';x.fillRect(0,0,c.width,c.height);
 for(let row=0;row<4;row++)for(let col=0;col<8;col++){
   const px=col*96,py=row*96;x.fillStyle='#847f75';x.fillRect(px+2,py+2,92,92);
   x.fillStyle='#b0a076';x.beginPath();x.arc(px+14,py+14,6,0,Math.PI*2);x.fill();
   x.fillStyle='#38342d';x.font='8px sans-serif';x.textAlign='center';x.fillText(row*8+col+1,px+14,py+17);
   x.fillStyle='#4b4945';x.fillRect(px+11,py+49,14,6);x.fillStyle='#c1c1bc';x.fillRect(px+14,py+49,5,2);
 }
 WLocker.put(plane(WLocker.L,2.1,std({map:tex(c),roughness:.5,metalness:.3})),.5,1.05,.006);
 WLocker.put(signObj(lockerSignTex('K'),.4,.436),.5,2.34,.012);}

// Recessed GSB elevator bank and Stair 1 alcove.
const WS=wall([832,1047],[1290,1047],[1000,1000]);
const gsbElevatorReturn=wall([GSB_STAIR1.left,GSB_STAIR1.front],[GSB_STAIR1.left,GSB_STAIR1.face],[971,1055]);
{
 const {left,right,front,back}=GSB_ELEVATORS,h=2.34;
 const [[a,b],[c,d]]=GSB_ELEVATOR_BAYS;
 const frontWall=wall([left,front],[right,front],[920,1000]);
 const cladding=std({color:0x272621,roughness:.59,metalness:.25});
 const frame=std({color:0x161a1c,roughness:.56});
 const bronze=std({color:0x837553,roughness:.52,metalness:.42});
 const [dc,dx]=cvs(128,384),satin=dx.createLinearGradient(0,0,60,384);
 satin.addColorStop(0,'#3a3d3f');satin.addColorStop(.32,'#303235');satin.addColorStop(1,'#202225');
 dx.fillStyle=satin;dx.fillRect(0,0,128,384);
 const doorMat=std({map:tex(dc),roughness:.54,metalness:.13});
 for(const [x1,x2] of [[left,a],[b,c],[d,right]]){
   const panel=wall([x1,front],[x2,front],[920,1000]);
   panel.put(plane(panel.L,h,cladding),.5,h/2,.011);
   panel.put(plane(panel.L,.042,M.bronze),.5,.021,.014);
   panel.put(plane(.008,h,M.bronze),.5,h/2,.014);
 }
 const [hc,hx]=cvs(512,64);
 hx.fillStyle='#3b3935';hx.fillRect(0,0,512,64);
 for(const x of [83,249,410]){
   const glow=hx.createRadialGradient(x,12,0,x,12,52);
   glow.addColorStop(0,'rgba(227,214,184,.25)');glow.addColorStop(1,'rgba(227,214,184,0)');
   hx.fillStyle=glow;hx.fillRect(x-52,0,104,64);
 }
 frontWall.put(plane(frontWall.L,H-h,std({map:tex(hc),roughness:.51,metalness:.15})),.5,(H+h)/2,.012);
 frontWall.put(plane(frontWall.L,.009,M.bronze),.5,h,.016);
 gsbElevatorReturn.put(plane(gsbElevatorReturn.L,H,cladding),.5,H/2,.011);
 gsbElevatorReturn.put(plane(gsbElevatorReturn.L,.009,M.bronze),.5,h,.016);
 gsbElevatorReturn.put(plane(.008,h,M.bronze),.49,h/2,.016);

 const [lc,lx]=cvs(96,180);
 lx.fillStyle='#8e7d57';lx.fillRect(0,0,96,180);lx.textAlign='center';lx.font='45px sans-serif';
 lx.fillStyle='#f6dfab';lx.fillText('▲',48,78);lx.fillStyle='#c8bc9c';lx.fillText('▼',48,136);
 const directionTex=tex(lc);
 for(const [i,[x1,x2]] of GSB_ELEVATOR_BAYS.entries()){
   const width=(x2-x1)*S,recess=wall([x1,back],[x2,back],[920,front]);
   const doors=grp();doors.name='GSB elevator '+(i+1)+' doors';
   B(doors,width,h,.018,0,h/2,.01,frame);
   for(const side of [-1,1]){
     const leaf=plane(width/2-.017,2.289,doorMat);
     leaf.position.set(side*width/4,1.157,.026);doors.add(leaf);
   }
   B(doors,.009,2.289,.008,0,1.157,.032,M.black);
   recess.put(doors,.5);
   box(x1,front,x2,back,h,H,frame,{cam:true});
   box(x1,front,x2,back,.001,.013,M.bronze);
   for(const [x,normal] of [[x1,1],[x2,-1]]){
     const jamb=wall([x,front],[x,back],[x+normal,front]);
     jamb.put(plane(jamb.L,h,frame),.5,h/2,.007);
     frontWall.put(new THREE.Mesh(new THREE.BoxGeometry(.045,h,.045),frame),tOf(frontWall,[x,front]),h/2,.015);
   }
   frontWall.put(signObj(directionTex,.09,.171),tOf(frontWall,[x1-2.6,front]),2.10,.021);
 }
 const call=grp();call.name='GSB elevator call panel';
 B(call,.16,.53,.037,0,0,.02,frame);B(call,.12,.485,.018,0,0,.043,bronze);
 const [ic,ix]=cvs(96,96);ix.strokeStyle='#e53622';ix.lineWidth=7;
 ix.beginPath();ix.moveTo(48,80);ix.bezierCurveTo(14,67,17,44,33,27);ix.lineTo(42,47);
 ix.quadraticCurveTo(58,24,51,10);ix.bezierCurveTo(83,43,86,68,48,80);ix.stroke();
 const fire=plane(.10,.10,basic(tex(ic),{transparent:true}));fire.position.set(0,.15,.054);call.add(fire);
 for(const y of [-.092,-.168]){
   const button=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,.012,16),basic(null,{color:0xffd67f}));
   button.rotation.x=Math.PI/2;button.position.set(0,y,.059);call.add(button);
 }
 frontWall.put(call,.5,1.14,.009);
 const [pc,px]=cvs(280,335);px.fillStyle='#c96630';px.fillRect(0,0,280,335);
 px.fillStyle='#f2eee7';px.fillRect(6,6,268,323);
 px.textAlign='center';px.fillStyle='#292825';px.font='600 13px '+SIGNF;px.fillText('WE ARE TEXAS McCOMBS.',140,46);
 px.fillStyle='#aa471d';px.font='700 45px '+SIGNF;
 ['POWERING','POSITIVE','CHANGE.'].forEach((line,i)=>px.fillText(line,140,132+i*46));
 frontWall.put(signObj(tex(pc),.58,.694),tOf(frontWall,[892,front]),1.54,.028);
 for(const [x,color,label] of [[951,0x8a8e92,'LANDFILL'],[943,0x1f4fa8,'RECYCLE']]){
   const waste=bin(x,front-5,color,label);
   waste.rotation.y=Math.PI;
   const opening=new THREE.Mesh(new THREE.CircleGeometry(.117,24),M.black);
   opening.rotation.x=-Math.PI/2;opening.scale.y=.80;opening.position.y=.921;waste.add(opening);
 }
}

function stairOneCard(level){
 const [c,x]=cvs(240,126);x.fillStyle='#181817';x.fillRect(0,0,240,126);
 x.fillStyle='#eee5cb';x.textAlign='center';x.font='700 37px Georgia,serif';
 x.fillText('STAIR 1',120,53);x.font='700 28px Georgia,serif';x.fillText('Floor '+level,120,98);
 return tex(c);
}
function stairOneMenPlaque(number){
 const [c,x]=cvs(164,250);x.fillStyle='#171817';x.fillRect(0,0,164,250);
 menSymbols(x,40,51,80,'#e5dfcd');wheelchairIcon(x,113,51,75,'#e5dfcd');
 x.fillStyle='#e5dfcd';x.textAlign='center';x.font='600 31px '+SIGNF;x.fillText(number,82,155);
 x.fillRect(20,174,124,2);x.fillText('MEN',82,216);
 return tex(c);
}
const stairHallStart=scene.children.length,stairHallBoxes=colliders.length;
{
 const {left,woodX,front,hallNorth,face,end,stairX,mensZ,custodialX}=GSB_STAIR1;
 const stairFace=wall([left,face],[end,face],[stairX,front]);
 const rear=wall([end,hallNorth],[end,face],[stairX,mensZ]);
 const utility=wall([woodX,hallNorth],[end,hallNorth],[1015,mensZ]);
 woodFace([woodX,front],[woodX,hallNorth],[980,front+1]);
 const ivory=std({color:0xf1eee4,roughness:.67});
 const brass=std({color:0x716142,roughness:.51,metalness:.43});
 const h=2.29,stair=doubleDoor({leaf:ivory,w:.85,h,hardware:false});
 stair.name='Stair 1 doors';
 B(stair,.034,h,.02,0,h/2,.023,M.black);
 for(const s of [-1,1]){
   B(stair,.044,.046,.057,s*.114,1.00,.052,brass);
   B(stair,.136,.024,.032,s*.169,1.00,.083,brass);
 }
 const card=signObj(stairOneCard(4),.294,.154);
 card.name='Stair 1 door card';card.position.set(-.44,1.59,.026);stair.add(card);
 stairFace.put(stair,tOf(stairFace,[stairX,face]));
 stairFace.put(plane(stairFace.L,.009,M.base),.5,2.367,.013);
 const exit=grp();B(exit,.31,.16,.063,0,0,.032,M.brushed);
 const exitFace=plane(.294,.145,basic(exitTex,{toneMapped:false}));exitFace.position.z=.065;exit.add(exitFace);
 stairFace.put(exit,tOf(stairFace,[stairX,face]),2.61,.015);
 hanging(976,1043,Math.PI/2,exitTex,null,.29,.137,2.756);
 const blade=projSign(gsbElevatorReturn,[left,front+3],'Floor 4',2.52,'STAIR 1');
 blade.children.slice(1).forEach(face=>{face.name='Stair 1 projecting sign face';});

 const hose=grp();hose.name='Stair 1 fire hose cabinet';
 B(hose,.634,.84,.026,0,0,.014,M.bronze);
 B(hose,.609,.815,.022,0,0,.034,std({color:0x690d10,roughness:.54}));
 B(hose,.011,.116,.018,-.272,-.034,.052,M.bronze);
 const [fc,fx]=cvs(240,96);fx.fillStyle='#edddbc';fx.fillRect(0,0,240,96);fx.fillStyle='#a56040';
 fx.textAlign='center';fitText(fx,'FIRE HOSE',218,54,700,SIGNF);fx.fillText('FIRE HOSE',120,68);
 const hoseLabel=signObj(tex(fc),.25,.081);hoseLabel.position.set(0,.208,.046);hose.add(hoseLabel);
 B(hose,.086,.14,.004,0,.078,.047,M.wall);
 stairFace.put(hose,tOf(stairFace,[991.65,face]),1.28,.012);
 stairFace.put(signObj(plaqueTex('Stair','4.1S1',128,200),.108,.205),tOf(stairFace,[985.8,face]),1.43,.011).name='Stair 1 wall plaque';

 const mens=grp();mens.name="Men's restroom 4.118 door";
 const mw=.87,mh=2.21;
 B(mens,mw+.106,mh+.068,.038,0,(mh+.068)/2,.021,M.black);
 B(mens,mw,mh,.019,0,mh/2,.052,ivory);
 B(mens,mw-.01,.218,.012,0,.119,.068,M.brushed);
 B(mens,mw-.01,.151,.011,0,mh-.084,.069,M.brushed);
 B(mens,mw+.128,.136,.138,0,mh+.126,.079,M.brushed);
 B(mens,.019,.32,.023,.35,mh+.346,.022,M.wall);
 B(mens,.247,.022,.03,-.079,mh-.031,.1,M.dark).rotation.z=.25;
 B(mens,.042,.019,.011,.353,mh+.115,.151,M.dark);
 const [ac,ax]=cvs(140,188);
 ax.fillStyle='#f3cc42';ax.beginPath();ax.arc(70,70,64,0,2*Math.PI);ax.fill();
 ax.fillStyle='#161717';ax.textAlign='center';ax.font='700 23px '+SIGNF;
 ['AUTOMATIC','CAUTION','DOOR'].forEach((t,i)=>ax.fillText(t,70,48+i*27));
 ax.fillStyle='#205689';ax.fillRect(4,125,132,60);
 ax.fillStyle='#fff';ax.font='600 17px '+SIGNF;ax.fillText('ACTIVATE SWITCH',70,149);ax.fillText('TO OPERATE',70,172);
 const notice=plane(.136,.182,basic(tex(ac),{transparent:true}));notice.position.set(-.136,1.045,.064);mens.add(notice);
 rear.put(mens,tOf(rear,[end,mensZ]));
 const menLabelZ=1053.7;
 rear.put(signObj(stairOneMenPlaque('4.118'),.121,.185),tOf(rear,[end,menLabelZ]),1.45,.021).name='Stair 1 men’s plaque';
 const press=grp();
 for(const [r,d,z,mat] of [[.085,.029,.015,M.black],[.054,.017,.035,M.brushed]]){
   const part=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d,24),mat);
   part.rotation.x=Math.PI/2;part.position.z=z;press.add(part);
 }
 rear.put(press,tOf(rear,[end,menLabelZ]),.98,.012);

 const closet=doorObj({leaf:ivory,w:.77,h:2.19,hinge:'r'});
 closet.name='Custodial 4.116 closed door';
 stairFace.put(closet,tOf(stairFace,[custodialX,face]));
 stairFace.put(signObj(plaqueTex('Custodial','4.116',140,212),.114,.188),tOf(stairFace,[custodialX-8,face]),1.43,.022).name='Stair 1 custodial plaque';
 const utilityMetal=std({color:0xa8a7a3,roughness:.57,metalness:.13});
 for(const [x,width,height] of [[1011,.86,1.67],[1027,.66,1.38]]){
   const cab=grp();cab.name='Stair 1 utility cabinet';
   B(cab,width,height,.102,0,0,.052,utilityMetal);
   B(cab,width-.049,height-.044,.014,0,0,.105,utilityMetal);
   B(cab,width-.071,.041,.004,0,height/2-.035,.115,M.brushed);
   B(cab,.016,.079,.016,-(width/2-.046),-.025,.12,M.brushed);
   utility.put(cab,tOf(utility,[x,hallNorth]),1.18,.012);
   addCollider(X(x)-width/2,Z(hallNorth),X(x)+width/2,Z(hallNorth)+.141);
 }
 const [bc,bx]=cvs(200,150);bx.fillStyle='#f4f2e9';bx.fillRect(0,0,200,150);
 menSymbols(bx,56,75,104,'#252526');wheelchairIcon(bx,141,75,101,'#252526');
 bladeSign(WS,[woodX+3,front],tex(bc),2.48,.37,.276);
 lightPanelLater.push([978,1061,H-.012,0],[1009,mensZ,H-.012,0],[1036,mensZ,H-.012,0]);
}
const stairHallObjects=grp();
stairHallObjects.name='Level 4 Stair 1 corridor fixtures';
stairHallObjects.add(...scene.children.slice(stairHallStart));
scene.add(stairHallObjects);
const stairHall={objects:stairHallObjects,boxes:colliders.slice(stairHallBoxes),wall:M.wall,base:M.base,ceiling:M.ceil,
 mouth:V([GSB_STAIR1.left,GSB_STAIR1.front]),end:V([GSB_STAIR1.end,GSB_STAIR1.face]),
 insideCorner:V([GSB_STAIR1.woodX,GSB_STAIR1.hallNorth]),stair:V([GSB_STAIR1.stairX,GSB_STAIR1.mensZ]),
 men:V(GSB_MENS_SPOT),custodial:V([GSB_STAIR1.custodialX,GSB_STAIR1.mensZ]),
 copy(level){
   const objects=stairHallObjects.clone();
   const labels={
     'Stair 1 door card':stairOneCard(level),
     'Stair 1 projecting sign face':projectingSignTexture('STAIR 1','Floor '+level),
     'Stair 1 wall plaque':plaqueTex('Stair 1','Floor '+level,128,200),
     'Stair 1 men’s plaque':stairOneMenPlaque('FLOOR '+level),
     'Stair 1 custodial plaque':plaqueTex('Custodial','Floor '+level,140,212),
   };
   objects.traverse(mesh=>{
     if(labels[mesh.name])mesh.material=basic(labels[mesh.name]);
   });
   objects.getObjectByName("Men's restroom 4.118 door").name="Men's restroom door";
   objects.getObjectByName('Custodial 4.116 closed door').name='Custodial closed door';
   objects.name='Level '+level+' Stair 1 corridor fixtures';
   return objects;
 }};
function menSymbols(x,cx,cy,size,color){
  x.save();x.translate(cx,cy);x.scale(size/64,size/64);x.fillStyle=color;
  x.beginPath();x.arc(0,-23,5.5,0,2*Math.PI);x.fill();
  x.fillRect(-6,-15,12,24);x.fillRect(-12,-13,4,21);x.fillRect(8,-13,4,21);
  x.fillRect(-6,8,4.5,21);x.fillRect(1.5,8,4.5,21);x.restore();
}
// Women 4.120 and Electrical 4.122 share a recessed opening on the CBA passage.
const WE1=wall([RESTROOM_BAY.wallX,1047],RESTROOM_CORNER,[1320,1070]);
function wheelchairIcon(x,cx,cy,size,color){
  x.save();x.translate(cx,cy);x.scale(size/64,size/64);
  x.fillStyle=x.strokeStyle=color;x.lineWidth=5;x.lineCap='round';x.lineJoin='round';
  x.beginPath();x.arc(-6,-23,6,0,Math.PI*2);x.fill();
  x.beginPath();x.arc(-8,10,17,.16,4.45);x.stroke();
  x.beginPath();x.moveTo(-6,-12);x.lineTo(-3,5);x.lineTo(16,5);x.lineTo(25,22);x.lineTo(30,20);x.moveTo(-4,-4);x.lineTo(12,-4);x.stroke();
  x.restore();
}
function womenSymbols(x,color){
  x.fillStyle=color;x.beginPath();x.arc(68,39,15,0,Math.PI*2);x.fill();
  x.beginPath();x.moveTo(62,61);x.lineTo(74,61);x.lineTo(99,125);x.lineTo(37,125);x.fill();
  x.fillRect(55,124,10,47);x.fillRect(71,124,10,47);wheelchairIcon(x,163,103,104,color);
}
function makeRestroomBay(roomNumber,electricalNumber){
 const {start,end,height:h}=RESTROOM_BAY,center=(start+end)/2,width=(end-start)*S;
 const offset=z=>(center-z)*S;
 const recessed=grp(),front=grp();
 const ivory=std({color:0xf1efe9,roughness:.53}),jamb=std({color:0xe8e5df,roughness:.65});
 const place=(group,mesh,x,y,z)=>{
   mesh.position.set(x,y,z);
   group.add(mesh);
 };
 place(recessed,plane(width,h,jamb),0,h/2,.01);
 for(const [a,b,leverSide] of [[1056.5,1070.5,0],[1075.5,1086.6,-1],[1086.6,1098.1,1]]){
   const w=(b-a)*S,leaf=grp();
   leaf.name=leverSide?'Electrical door leaf':'Women’s restroom door leaf';
   B(leaf,w,h-.012,.008,0,(h-.012)/2,.016,M.dark);
   B(leaf,w-.013,h-.025,.035,0,(h-.025)/2,.036,ivory);
   if(!leverSide){
     B(leaf,w-.013,.21,.01,0,.118,.057,M.dark);
     const [c,x]=cvs(128,128);x.fillStyle='#f6cb30';x.beginPath();x.arc(64,64,58,0,Math.PI*2);x.fill();
     x.fillStyle='#151515';x.font=`700 25px ${SIGNF}`;x.textAlign='center';x.fillText('CAUTION',64,59);x.fillText('AUTO DOOR',64,87);
     place(leaf,signObj(tex(c),.125,.125),w*.18,1.18,.057);
     place(leaf,signObj(plaqueTex('PUSH','',128,96),.065,.12),w*.37,1.46,.057);
   }else{
     const handleX=leverSide*(w/2-.08);
     B(leaf,.045,.045,.05,handleX,.94,.075,M.black);
     B(leaf,.12,.024,.035,handleX-leverSide*.045,.94,.102,M.black);
     for(const y of [.23,1.15,2.02])B(leaf,.019,.1,.022,-leverSide*(w/2-.012),y,.06,M.brushed);
   }
   place(recessed,leaf,offset((a+b)/2),0,0);
 }
 const operator=grp();
 B(operator,1,.13,.16,0,0,.08,M.brushed);
 B(operator,.018,.34,.03,.42,.24,.045,M.steel);
 place(front,operator,offset(1063.5),h+.093,0);
 const [pc,px]=cvs(144,250);px.fillStyle='#17191b';px.fillRect(0,0,144,250);
 px.save();px.translate(5,2);px.scale(.56,.56);womenSymbols(px,'#fff');px.restore();
 px.fillStyle='#fff';px.textAlign='center';px.font=`500 30px ${SIGNF}`;px.fillText(roomNumber,72,150);px.fillRect(14,172,116,2);
 px.font=`600 28px ${SIGNF}`;px.fillText('WOMEN',72,215);
 place(recessed,signObj(tex(pc),.126,.22),offset(1054.9),1.29,.018);
 place(front,signObj(plaqueTex('Electrical',electricalNumber,128,200),.115,.2),offset(1101.6),1.35,.016);
 const [ac,ax]=cvs(96,96);ax.fillStyle='#1d3557';ax.fillRect(0,0,96,96);wheelchairIcon(ax,46,46,80,'#fff');
 const buttonX=offset(1049.7);
 place(front,signObj(tex(ac),.13,.13),buttonX,1.33,.016);
 const button=grp();
 for(const [radius,depth,z,material] of [[.115,.045,.023,M.black],[.076,.025,.048,M.brushed]]){
   const disc=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,28),material);
   disc.rotation.x=Math.PI/2;
   place(button,disc,0,0,z);
 }
 const [bc,bx]=cvs(96,96);wheelchairIcon(bx,46,46,80,'#20252a');
 place(button,plane(.09,.09,basic(tex(bc),{transparent:true})),0,0,.063);
 place(front,button,buttonX,1.01,.008);
 const [sc,sx]=cvs(240,200);sx.fillStyle='#f6f6f4';sx.fillRect(0,0,240,200);womenSymbols(sx,'#111');
 const signTexture=tex(sc);
 const projectingSign=()=>{
   const g=grp();
   B(g,.05,.36,.4,0,0,.2,M.black);
   for(const side of [-1,1]){
     const p=plane(.36,.32,basic(signTexture));p.rotation.y=side*Math.PI/2;
     place(g,p,side*.026,0,.21);
   }
   return g;
 };
 return {width,height:h,recessed,front,projectingSign};
}
{
 const {wallX,backX,start,end}=RESTROOM_BAY,center=(start+end)/2;
 const bay=wall([backX,start],[backX,end],[1320,1070]);
 const {recessed,front,projectingSign}=makeRestroomBay('4.120','4.122');
 bay.put(recessed,.5);
 WE1.put(front,tOf(WE1,[wallX,center]));
 for(const [face,pt] of [[WE1,[1292,1049.7]],[WS,[1288.5,1047]]])
   face.put(projectingSign(),tOf(face,pt),2.55);
}

// The wood-clad fountain alcove ends at a square plaster return.
WF.put(doorObj({leaf:std({map:oakTex,color:0xf0dcc0,roughness:.55}),frame:M.wood}),.76);
WF.put(signObj(plaqueTex('4.124','',128,200),.09,.17),.49,1.37,.016);
{const g=grp(),t=.235;
 B(g,.82,.79,.022,0,.97,.015,M.brushed);
 B(g,.47,.37,.38,.075,.84,.213,M.brushed);
 B(g,.51,.065,.4,.075,1.05,.218,M.steel);
 B(g,.37,.012,.29,.075,1.087,.216,M.dark);
 B(g,.34,.012,.26,.075,1.095,.216,M.brushed);
 B(g,.03,.055,.04,.20,1.12,.12,M.steel);
 WF.put(g,t);
 const a=WF.at(t-.175/WF.L,.214),b=WF.at(t+.325/WF.L,.214);
 segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h:.205});}
{const g=grp(),x=X(1278.5),z=Z(1124.7),radius=.16;
 const body=new THREE.Mesh(new THREE.CylinderGeometry(radius,.145,.54,18),std({color:0xd9d4c7,roughness:.8}));
 body.position.y=.27;g.add(body);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.145,.014,6,20),M.brushed);
 rim.rotation.x=-Math.PI/2;rim.position.y=.54;g.add(rim);
 const interior=new THREE.Mesh(new THREE.CircleGeometry(.138,20),M.dark);
 interior.rotation.x=-Math.PI/2;interior.position.y=.542;g.add(interior);
 g.position.set(x,0,z);scene.add(g);addCollider(x-radius,z-radius,x+radius,z+radius);}
// north face by the corner: floor-plan directory, bulletin board, landfill + recycle bins
{const g=grp();B(g,.62,.82,.03,0,0,.015,M.glass);const [mc,mx_]=cvs(180,240);mx_.fillStyle='#111';mx_.fillRect(0,0,180,240);mx_.fillStyle='#e9c8cf';mx_.fillRect(20,30,140,170);
 for(let i=0;i<26;i++){mx_.fillStyle=['#ee6c24','#1e8fd0','#2fa84f','#ee6c24'][i%4];mx_.fillRect(24+rnd()*120,34+rnd()*150,8+rnd()*22,8+rnd()*18)}
 mx_.fillStyle='#fff';mx_.font=`600 12px ${SIGNF}`;mx_.fillText('CBA/GSB FLOOR PLAN',30,222);
 const p=plane(.56,.76,basic(tex(mc)));p.position.z=.034;g.add(p);WS.put(g,tOf(WS,[1284,1047]),1.55,.01);
 const mkBoard=()=>{const bb=grp();B(bb,1.7,1.25,.05,0,0,.025,std({color:0x3a1f14,roughness:.6}));const [c,x]=cvs(512,384);x.fillStyle='#b38a5a';x.fillRect(0,0,512,384);x.fillStyle='#bf5700';x.fillRect(0,0,512,46);x.fillStyle='#fff';x.font=`600 26px ${SIGNF}`;x.fillText('Human-Centered · Future-Focused',14,32);
 for(let i=0;i<16;i++){x.save();x.translate(30+(i%6)*80+rnd()*14,70+(i/6|0)*100+rnd()*10);x.rotate((rnd()-.5)*.1);x.fillStyle=['#fff','#f4d35e','#ee964b','#e9e9e9','#faf0ca','#0d3b66'][i%6];x.fillRect(0,0,62,84);x.fillStyle='rgba(0,0,0,.4)';for(let k=0;k<5;k++)x.fillRect(6,10+k*12,40+rnd()*12,4);x.restore()}
 const bp=plane(1.62,1.17,std({map:tex(c),roughness:.8}));bp.position.z=.052;bb.add(bp);return bb};
 WS.put(mkBoard(),tOf(WS,[1018,1047]),1.55);WS.put(mkBoard(),tOf(WS,[1222,1047]),1.55);}
bin(1286,1041,0x8a8e92,'LANDFILL');bin(1276,1041,0x1f4fa8,'RECYCLE');
// NRG Productivity Center entrance on the angled wall.
{
  const g=grp(),w=NRG_DOOR_WIDTH,h=NRG_DOOR_HEIGHT,depth=-NRG_DOOR_DEPTH;
  const casing=std({map:oakTex,color:0xc5ac8c,roughness:.58});
  const panel=std({map:oakTex,color:0x76533c,roughness:.58});
  const frame=std({color:0x0d0d0d,roughness:.7});
  g.name='NRG Productivity Center portal';
  const leaves=[];
  for(const side of [-1,1]){
    const x=side*(w/2+.25);
    B(g,.50,2.46,.39,x,1.23,-.025,casing);
    B(g,.34,1.59,.026,x,1.57,.181,panel);
    B(g,.33,.54,.028,x,.38,.181,panel);
    for(const [y,height,width] of [[.055,.11,.56],[.126,.043,.54],[.665,.065,.55],[.718,.043,.58]]){
      B(g,width,height,.43,x,y,-.025,casing);
    }
    B(g,.063,h,.075,side*(w/2-.031),h/2,depth,frame);
    const hinge=grp();hinge.name='NRG main door hinge';g.add(hinge);
    const leaf=side*w/4;
    B(hinge,w/2-.055,.205,.064,leaf,.1025,depth,frame);
    B(hinge,w/2-.055,.18,.064,leaf,h-.09,depth,frame);
    B(hinge,.083,h,.064,side*.046,h/2,depth,frame);
    const pane=plane(w/2-.132,h-.385,M.glass);
    pane.name='NRG entry glass';
    pane.position.set(leaf,.205+(h-.385)/2,depth);hinge.add(pane);camBlockers.push(pane);
    B(hinge,.029,.63,.03,side*.075,1.05,depth+.094,M.brushed);
    for(const y of [.747,1.353])B(hinge,.032,.033,.084,side*.075,y,depth+.054,M.brushed);
    B(hinge,w/2-.09,.055,.059,leaf,1.02,depth-.063,M.brushed);
    for(const x of [leaf-.29,leaf+.29])B(hinge,.049,.093,.061,x,1.02,depth-.04,frame);
    B(hinge,.22,.052,.06,leaf+side*.21,h-.14,depth-.065,M.brushed);
    B(hinge,.21,.014,.022,leaf+side*.13,h-.093,depth-.078,M.steel).rotation.z=.05*side;
    const [c,xn]=cvs(420,145);xn.fillStyle='#f3f1e9';xn.fillRect(0,0,420,145);
    xn.fillStyle='#333';xn.textAlign='center';xn.font='600 22px Georgia,serif';
    xn.fillText(side<0?'McCombs School of Business':'NRG Productivity Center',210,59);
    xn.font='600 17px Rubik,sans-serif';
    xn.fillText(side<0?'NRG PRODUCTIVITY CENTER':'THE UNIVERSITY OF TEXAS AT AUSTIN',210,94);
    const notice=signObj(tex(c),w/2-.128,.245);
    notice.position.set(leaf,1.53,depth+.004);hinge.add(notice);
    const frost=plane(w/2-.128,.245,std({color:0xc1c0b6,roughness:.64}));
    frost.rotation.y=Math.PI;frost.position.set(leaf,1.53,depth-.004);hinge.add(frost);
    const offset=new THREE.Vector3(side*(w/2-.053),0,depth);
    hinge.position.copy(offset);
    for(const part of hinge.children)part.position.sub(offset);
    leaves.push({hinge,side});
  }
  B(g,w+1.02,.19,.41,0,2.46,-.02,casing);
  B(g,w+1.08,.053,.47,0,2.369,-.02,casing);
  B(g,w,.14,.44,0,2.276,-.114,panel);
  for(const x of [-.48,.48]){
    const puck=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.012,16),M.light);
    puck.position.set(x,2.2,-.025);g.add(puck);
    const light=new THREE.PointLight(0xffd398,.3,2,1.6);
    light.position.set(x,2.16,.04);g.add(light);
  }
  const number=signObj(plaqueTex('4.112AA','',128,200),.101,.185);
  number.position.set(-1.05,1.54,.199);g.add(number);
  B(g,.056,.11,.025,1.08,1.19,.201,M.black);
  B(g,.023,.009,.007,1.08,1.219,.216,M.red);

  B(g,w+.18,.103,.064,0,h+.09,depth-.051,M.oak);
  for(const side of [-1,1])B(g,.081,h+.09,.09,side*(w/2+.02),(h+.09)/2,depth-.018,M.oak);
  B(g,w,.016,.24,0,.008,depth,M.brushed);
  B(g,.086,.087,.045,0,h+.20,depth-.036,M.steel);
  B(g,.048,.048,.019,0,h+.20,depth-.067,frame);
  B(g,.254,.139,.034,1.37,2.41,-NRG_FRONT_DEPTH-.017,M.brushed);
  const exit=signObj(exitTex,.239,.128);
  exit.rotation.y=Math.PI;exit.position.set(1.37,2.41,-NRG_FRONT_DEPTH-.037);g.add(exit);
  B(g,.067,.093,.037,1.37,2.289,-NRG_FRONT_DEPTH-.018,M.red);
  B(g,.054,.021,.013,1.37,2.302,-NRG_FRONT_DEPTH-.040,M.light);
  WNRG.put(g,NRG_PORTAL);
  swingDoors.add(g,w-.08,leaves,0,depth);

  const [pc,px]=cvs(256,144);px.fillStyle='#ddddd0';px.fillRect(0,0,256,144);
  px.strokeStyle='#f3f2e6';px.lineWidth=7;px.strokeRect(4,4,248,136);
  px.fillStyle='#101211';px.font='700 70px Rubik,sans-serif';px.textAlign='center';px.textBaseline='middle';px.fillText('nrg',114,80);
  for(let i=0;i<6;i++){px.fillStyle=['#e63b2e','#f7a823','#2b9a48','#1f75bc','#8a3f96','#e63b2e'][i];px.beginPath();px.arc(169+Math.cos(i)*16,45+Math.sin(i)*16,4,0,7);px.fill()}
  WNRG.put(signObj(tex(pc),.54,.30),nrgFrontT(.637),1.64,.018);
  WNRG.put(new THREE.Mesh(new THREE.BoxGeometry(.087,.047,.023),M.steel),nrgFrontT(.627),1.22,.014);

  const directory=grp();directory.name='NRG floor directory';
  B(directory,.73,.49,.023,0,0,.013,M.brushed);
  const map=signObj(directoryTexture(640,406),.695,.455);
  map.position.z=.026;directory.add(map);
  for(const x of [-.348,.348])for(const y of [-.226,.226])B(directory,.028,.028,.012,x,y,.028,M.steel);
  WNRG.put(directory,nrgFrontT(.913),1.62);
  for(const [t,color,label] of [[.756,0x8a8e92,'LANDFILL'],[.828,0x1f4fa8,'RECYCLE']]){
    const waste=bin(...nrgPoint(nrgFrontT(t),.34),color,label);
    waste.name='NRG '+label.toLowerCase()+' bin';waste.rotation.y=WNRG.rot;
  }
}

// The NRG entrance opens onto the carpeted study floor.
{
 const wallPaint=std({color:0xc4c2b9,roughness:.84});
 const oak=std({map:oakTex,color:0xe4cca9,roughness:.59});
 const black=std({color:0x141617,roughness:.66});
 const frame=std({color:0x262422,roughness:.53});
 const rail=std({color:0x151719,roughness:.36,metalness:.28});
 const [cc,cx]=cvs(256,256);
 cx.fillStyle='#595a5b';cx.fillRect(0,0,256,256);
 for(let i=0;i<4600;i++){
   cx.fillStyle=i%3===0?'rgba(230,230,223,.15)':'rgba(9,10,12,.15)';
   cx.fillRect(i*97%256,(i*131+Math.floor(i/256)*11)%256,1+i%3,1);
 }
 const carpetMap=tex(cc,true);carpetMap.repeat.set(.73,.73);
 const carpetMaterial=std({map:carpetMap,roughness:.99});
 const carpet=new THREE.ShapeGeometry(shapeOf(NRG_ROOM));
 carpet.rotateX(-Math.PI/2);carpet.translate(0,.007,0);
 const floor=new THREE.Mesh(carpet,carpetMaterial);
 floor.name='NRG study floor';scene.add(floor);
 const ceiling=new THREE.ShapeGeometry(shapeOf(NRG_ROOM,true));
 ceiling.rotateX(Math.PI/2);ceiling.translate(0,H-.004,0);scene.add(new THREE.Mesh(ceiling,M.ceil));

 function guard(a,b,h=.04){segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h});}
 function localPoint(face,t){
   const [x,z]=face.at(t);
   return (u,v)=>[x+face.nz*u+face.nx*v,z-face.nx*u+face.nz*v];
 }
 function partition(face,start,end,front=false,trim=oak){
   const w=face.L*(end-start),depth=front?NRG_FRONT_DEPTH:.14,assembly=grp();
   const skin=B(assembly,w,H,depth,0,H/2,-depth/2,wallPaint);camBlockers.push(skin);
   B(assembly,w,.105,.025,0,.0525,front?-depth-.007:.009,trim);
   B(assembly,w,.021,.032,0,.102,front?-depth-.011:.012,trim);
   if(front){
     B(assembly,w,.093,.023,0,.0465,.009,M.base);
     B(assembly,w,.028,.017,0,H-.014,.004,M.base);
   }
   face.put(assembly,(start+end)/2);
   guard(face.at(start),face.at(end),.057);
 }
 partition(WNRG,0,NRG_RECESS_RIGHT,true);
 partition(WNRG,NRG_RECESS_LEFT,1,true);
 for(const t of [NRG_RECESS_LEFT,NRG_RECESS_RIGHT])guard(WNRG.at(t),WNRG.at(t,-.29),.034);
 const lintel=grp(),lintelBase=NRG_DOOR_HEIGHT+.11;
 const infill=B(lintel,NRG_DOOR_WIDTH,H-lintelBase,NRG_FRONT_DEPTH,0,(H+lintelBase)/2,-NRG_FRONT_DEPTH/2,wallPaint);
 camBlockers.push(infill);WNRG.put(lintel,NRG_PORTAL);

 const edgeOf=point=>NRG_LAYOUT.indexOf(point)-1;
 const gammaEdge=edgeOf(NRG_GAMMA_WALL),rearEdge=edgeOf(NRG_IOTA_END);
 const hallRight=rearEdge+2,printEdge=rearEdge+3,hallLeft=rearEdge+4;
 const exitEdge=NRG_ROOM.length-3,exitT=.82,exitWidth=.92;
 const roomWidth=2.22,roomDepth=3.37,roomWallThickness=.114;
 const pairEdge=edgeOf(NRG_PAIRED_ROOMS_WALL),pairSpan=NRG_PAIRED_ROOMS_WALL[1]-NRG_PAIRED_ROOMS_END[1];
 const betaT=1-16.56/pairSpan;
 const alphaT=betaT-(roomWidth+roomWallThickness)/(S*pairSpan);
 const rooms=[
   [pairEdge,alphaT,'AC','Alpha',1],[pairEdge,betaT,'AD','Beta',-1],
   ...[[847,'AE','Gamma',-1],[822,'AF','Delta',1],[797,'AG','Epsilon',1],[772,'AH','Zeta',-1],
      [747,'AJ','Eta',1],[722,'AK','Theta',-1],[697,'AL','Iota',1]]
     .map(([x,id,name,mirror])=>[gammaEdge,(NRG_GAMMA_WALL[0]-x)/(NRG_GAMMA_WALL[0]-NRG_IOTA_END[0]),id,name,mirror]),
   [hallRight,.24,'AM','Kappa',1],[hallLeft,.76,'AN','Lambda',-1],[hallLeft,.30,'AO','Mu',1],
   [hallRight,.69,'AP','Nu',-1],[rearEdge+6,.37,'AQ','Xi',-1]
 ];
 const interiorWalls=[],openingWidth=1.23,printPassageWidth=1.02;
 for(let i=1;i<NRG_ROOM.length-1;i++){
   const a=NRG_ROOM[i],b=NRG_ROOM[i+1];
   const face=wall(a,b,[a[0]+b[1]-a[1],a[1]-b[0]+a[0]]);
   interiorWalls.push(face);
   const openings=rooms.filter(([edge])=>edge===i-1).map(([,t])=>[t,openingWidth]);
   if(i-1===printEdge)openings.push([.5,printPassageWidth]);
   if(i-1===exitEdge)openings.push([exitT,exitWidth]);
   openings.sort(([a],[b])=>a-b);
   let start=0;
   for(const [t,width] of openings){
     const half=width/(2*face.L);
     partition(face,start,t-half);
     start=t+half;
   }
   partition(face,start,1);
 }
 const farWall=interiorWalls.at(-1);
 const printEntrance=interiorWalls[printEdge],printDepth=3.55,printHalf=1.42;
 const printLocalPoint=localPoint(printEntrance,.5);
 const printPoint=(x,z)=>planPoint(printLocalPoint(x,z));
 const printFloorPlan=[printPoint(-printHalf,0),printPoint(printHalf,0),
   printPoint(printHalf,-printDepth),printPoint(-printHalf,-printDepth)];
 NRG_PRINT_ROOM.push(...printFloorPlan);
 const printCenter=printPoint(0,-1.5);
 const printRight=wall(printFloorPlan[1],printFloorPlan[2],printCenter);
 const printLeft=wall(printFloorPlan[3],printFloorPlan[0],printCenter);
 const printBack=wall(printFloorPlan[2],printFloorPlan[3],printCenter);
 const serviceT=.65,serviceWidth=.92,serviceHalf=serviceWidth/(2*printRight.L);
 partition(printRight,0,serviceT-serviceHalf,false,M.base);
 partition(printRight,serviceT+serviceHalf,1,false,M.base);
 const serviceDoor=doorObj({leaf:oak,frame:black,w:serviceWidth,hinge:'r'});
 serviceDoor.name='NRG unmarked service door';printRight.put(serviceDoor,serviceT);
 camBlockers.push(B(serviceDoor,serviceWidth,H-2.15,.14,0,(H+2.15)/2,-.07,wallPaint));
 guard(printRight.at(serviceT-serviceHalf),printRight.at(serviceT+serviceHalf),.057);
 partition(printLeft,0,1,false,M.base);partition(printBack,0,1,false,M.base);
 const printReturn=(printHalf-printEntrance.L/2)/printEntrance.L;
 partition(printEntrance,-printReturn,0);partition(printEntrance,1,1+printReturn);
 const printFloor=new THREE.ShapeGeometry(shapeOf(printFloorPlan));
 printFloor.rotateX(-Math.PI/2);printFloor.translate(0,.008,0);scene.add(new THREE.Mesh(printFloor,carpetMaterial));
 const printCeiling=new THREE.ShapeGeometry(shapeOf(printFloorPlan,true));
 printCeiling.rotateX(Math.PI/2);printCeiling.translate(0,H-.006,0);scene.add(new THREE.Mesh(printCeiling,M.ceil));
 const printFrame=grp();
 for(const s of [-1,1])B(printFrame,.064,2.215,.129,s*(printPassageWidth/2-.025),1.1075,-.011,black);
 B(printFrame,printPassageWidth,.058,.129,0,2.2,-.011,black);
 B(printFrame,printPassageWidth,H-2.229,.139,0,(H+2.229)/2,-.063,wallPaint);
 printEntrance.put(printFrame,.5);
 printEntrance.put(signObj(plaqueTex('4.112B','',128,200),.099,.184),.5-.66/printEntrance.L,1.48,.014);
 function corridorLight([x,z],width,length){
   const fixture=plane(width,length,M.light);
   fixture.rotation.set(Math.PI/2,printEntrance.rot,0,'YXZ');fixture.position.set(x,H-.016,z);scene.add(fixture);
 }
 for(const t of [.22,.53,.84]){
   corridorLight(interiorWalls[hallRight].at(t,printEntrance.L/2),.55,1.14);
 }
 corridorLight(V(printPoint(.31,-.85)),.56,1.12);
 corridorLight(V(printPoint(-.33,-2.56)),1.12,.56);

 const windowFace=wall(NRG_ROOM[0],NRG_ROOM.at(-1),westWingPlan([830,878]));
 const windowAssembly=grp();windowAssembly.name='NRG window wall';
 const [gc,gx]=cvs(256,256),shade=gx.createLinearGradient(0,0,0,256);
 shade.addColorStop(0,'#252c30');shade.addColorStop(.32,'#384144');shade.addColorStop(.74,'#222b2f');shade.addColorStop(1,'#152025');
 gx.fillStyle=shade;gx.fillRect(0,0,256,256);
 gx.fillStyle='rgba(226,230,218,.09)';gx.fillRect(13,47,81,5);gx.fillRect(146,71,70,4);gx.fillRect(226,105,19,4);
 const nightGlass=std({map:tex(gc),roughness:.37,metalness:.18});
 const bays=Math.round(windowFace.L/1.60),bayWidth=windowFace.L/bays;
 B(windowAssembly,windowFace.L,.09,.14,0,.045,-.035,black);
 B(windowAssembly,windowFace.L,.106,.13,0,H-.053,-.049,black);
 B(windowAssembly,windowFace.L,.13,.117,0,1.06,.033,oak);
 for(let i=0;i<bays;i++){
   const x=(i+.5)*bayWidth-windowFace.L/2;
   const pane=plane(bayWidth,2.78,nightGlass);
   pane.position.set(x,1.45,-.063);windowAssembly.add(pane);camBlockers.push(pane);
 }
 for(let i=0;i<=bays;i++)B(windowAssembly,.077,H,.145,i*bayWidth-windowFace.L/2,H/2,-.044,frame);
 for(let i=3;i<bays;i+=5){
   const x=i*bayWidth-windowFace.L/2;
   const pier=B(windowAssembly,.42,H,.36,x,H/2,.08,wallPaint);camBlockers.push(pier);
   B(windowAssembly,.45,.102,.383,x,.051,.08,oak);
 }
 windowFace.put(windowAssembly,.5);
 guard(windowFace.a,windowFace.b,.156);

 function entranceRails(face,t,direction,name){
   const rails=grp();rails.name=name;
   const [ox,oz]=face.at(t);
   for(const side of [-1,1]){
     const x=side*.91;
     B(rails,.064,.065,2.48,x,.033,direction*1.53,M.brushed);
     for(const y of [.48,.94]){
       const tube=new THREE.Mesh(new THREE.CylinderGeometry(.031,.031,2.43,14),rail);
       tube.rotation.x=Math.PI/2;tube.position.set(x,y,direction*1.50);rails.add(tube);
     }
     for(const z of [.30,1.47,2.70]){
       const post=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.93,14),rail);
       post.position.set(x,.478,direction*z);rails.add(post);
       B(rails,.086,.012,.086,x,.008,direction*z,M.black);
     }
     const endpoint=z=>[ox+face.nz*x+face.nx*direction*z,oz-face.nx*x+face.nz*direction*z];
     guard(endpoint(.27),endpoint(2.77),.047);
   }
   face.put(rails,t);
 }
 entranceRails(WNRG,NRG_PORTAL,-1,'NRG entry railings');

 const insideFront=wall(NRG_FRONT_LEFT,NRG_FRONT_RIGHT,westWingPlan([867,915]));
 const sharedFordWall=interiorWalls[0];
 const entryDoorT=tOf(insideFront,nrgPoint(NRG_PORTAL,0));
 const innerExit=doorObj({leaf:oak,frame:black,w:.84,h:2.16,hinge:'r'});
 const innerExitTag=signObj(plaqueTex('GSB 4.112AA','',256,88),.158,.055);
 innerExitTag.position.set(0,1.48,.024);innerExit.add(innerExitTag);
 sharedFordWall.put(innerExit,.18,0,.011);

 const [rc,rx]=cvs(96,96);
 rx.fillStyle='#f4f1e7';rx.font='75px sans-serif';rx.textAlign='center';rx.textBaseline='middle';rx.fillText('♻',48,51);
 const recycleTex=tex(rc);
 const entryBins=[[sharedFordWall,.35,0],...[-2.23,-2.70].map(offset=>[insideFront,entryDoorT+offset/insideFront.L,NRG_FRONT_DEPTH])];
 for(const [face,t,base] of entryBins){
   const bin=grp();bin.name='NRG entry recycling bin';
   B(bin,.366,.61,.31,0,.305,.155,std({color:0x626665,roughness:.65,metalness:.13}));
   B(bin,.37,.028,.315,0,.62,.157,M.brushed);
   B(bin,.17,.006,.16,0,.638,.15,M.dark);
   const icon=plane(.094,.094,basic(recycleTex,{transparent:true}));
   icon.position.set(0,.457,.313);bin.add(icon);
   face.put(bin,t,0,base+.024);
   const a=face.at(t-.185/face.L,base+.32),b=face.at(t+.185/face.L,base+.32);
   guard(a,b,.056);
 }

 const studyTop=std({color:0xe9e8e1,roughness:.64});
 const teal=std({color:0x225467,roughness:.93});
 const [fabricCanvas,fabric]=cvs(96,96);
 fabric.fillStyle='#245b72';fabric.fillRect(0,0,96,96);
 fabric.strokeStyle='rgba(197,224,218,.46)';fabric.lineWidth=.62;
 for(let i=-96;i<192;i+=7){
   fabric.beginPath();fabric.moveTo(i,0);fabric.lineTo(i+49,96);fabric.stroke();
   fabric.beginPath();fabric.moveTo(i,0);fabric.lineTo(i-49,96);fabric.stroke();
 }
 const tealFabric=std({map:tex(fabricCanvas),roughness:.91});
 const [pc,px]=cvs(96,96),colors=['#e0d6b9','#647a7a','#a9735e','#253f4a','#eee8d6','#9d853f'];
 for(let row=0;row<6;row++)for(let col=0;col<6;col++){
   const x=col*16+(row%2)*-8,y=row*16,i=(row*3+col*5)%colors.length;
   px.fillStyle=colors[i];px.fillRect(x,y,24,16);
   px.fillStyle=colors[(i+2)%colors.length];px.beginPath();px.moveTo(x,y);px.lineTo(x+16,y+8);px.lineTo(x,y+16);px.fill();
   px.fillStyle=colors[(i+4)%colors.length];px.beginPath();px.moveTo(x+16,y+8);px.lineTo(x+24,y);px.lineTo(x+24,y+16);px.fill();
 }
 const textile=tex(pc,true);textile.repeat.set(1,1.4);
 const pattern=std({map:textile,roughness:.91});
 const pos=(along,inset)=>windowFace.at(along/windowFace.L,inset);
 function fixture(g,along,inset,w,d,yaw=0){
   windowFace.put(g,along/windowFace.L,0,inset);
   g.rotation.y+=yaw;
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const points=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
     .map(([x,z])=>pos(along+c*x+s*z,inset-s*x+c*z));
   for(let i=0;i<4;i++)guard(points[i],points[(i+1)%4],.025);
 }
 const loungeUpholstery={
   seat:roundedSlab(.59,.51,.10,.091,.031).rotateX(-Math.PI/2),
   back:roundedSlab(.56,.43,.095,.097,.025),
   arm:roundedSlab(.137,.43,.106,.057,.021).rotateX(-Math.PI/2)
 };
 function cushion(chair,shape,mat,x,y,z){
   const piece=new THREE.Mesh(shape,mat);piece.position.set(x,y,z);chair.add(piece);return piece;
 }
 function loungeChair(g,x,z,yaw,high=false){
   const chair=grp();
   chair.position.set(x,0,z);chair.rotation.y=yaw;g.add(chair);
   if(high){
     for(const dx of [-.31,.31])for(const dz of [-.25,.25]){
       B(chair,.046,.44,.046,dx,.221,dz,oak).rotation.z=-dx*.34;
     }
   }else{
     B(chair,.036,.295,.046,0,.184,0,M.steel);
     for(const a of [Math.PI/4,-Math.PI/4])B(chair,.65,.024,.035,0,.062,0,M.steel).rotation.y=a;
   }
   const fabric=high?teal:tealFabric;
   cushion(chair,loungeUpholstery.seat,teal,0,.415,0).scale.x=high?1.15:1;
   const back=cushion(chair,loungeUpholstery.back,fabric,0,.652,-.232);
   back.scale.x=high?1.13:1;back.rotation.x=-.13;
   for(const s of [-1,1]){
     cushion(chair,loungeUpholstery.arm,fabric,s*(high?.308:.256),.508,.024).rotation.z=s*.21;
   }
   if(high){
     B(chair,.85,1.22,.065,0,.953,-.31,pattern);
     for(const s of [-1,1])B(chair,.056,1.17,.57,s*.416,.932,-.06,pattern).rotation.y=s*.137;
   }
 }
 const [meshCanvas,meshCtx]=cvs(80,80);
 meshCtx.fillStyle='#bfc0bc';meshCtx.fillRect(0,0,80,80);
 meshCtx.fillStyle='#555956';
 for(let y=4;y<80;y+=5)for(let x=4;x<80;x+=5)meshCtx.fillRect(x,y,2,2);
 const chairMesh=std({map:tex(meshCanvas),roughness:.84,side:THREE.DoubleSide});
 const chairPlastic=std({color:0xa6aaa9,roughness:.74});
 const meshChair=grp();meshChair.name='NRG mesh chair';
 B(meshChair,.414,.047,.39,0,.445,0,teal);
 const backFrame=grp();backFrame.rotation.x=-.14;backFrame.position.set(0,.632,-.172);meshChair.add(backFrame);
 backFrame.add(new THREE.Mesh(roundedSlab(.389,.318,.059,.041,.008),chairPlastic));
 for(const z of [-.030,.030]){
   const panel=plane(.331,.253,chairMesh);panel.position.set(0,.003,z);backFrame.add(panel);
 }
 for(const x of [-1,1])for(const z of [-1,1]){
   B(meshChair,.018,.423,.021,x*.184,.225,z*.159,M.steel).rotation.z=x*.13;
   const caster=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.021,10),black);
   caster.rotation.z=Math.PI/2;caster.position.set(x*.212,.023,z*.16);meshChair.add(caster);
 }
 function seat(g,x,z,yaw){
   const chair=meshChair.clone();chair.rotation.y=yaw;chair.position.set(x,0,z);g.add(chair);
 }

 const screenMat=std({color:0x111619,roughness:.28,metalness:.14});
 const whiteboardMat=std({color:0xf1eee2,roughness:.52});
 function whiteboard(g,w,h,x,y,z){
   const board=grp();board.name='NRG whiteboard';
   B(board,w,h,.033,0,0,0,M.brushed);
   B(board,w-.042,h-.042,.017,0,0,.022,whiteboardMat);
   B(board,w-.12,.023,.077,0,-h/2,.036,M.brushed);
   B(board,.071,.023,.039,w*.15,-h/2+.023,.036,black);
   board.position.set(x,y,z);g.add(board);
 }
 const tableProfile=new THREE.Shape();
 tableProfile.moveTo(-1.092,-.473);tableProfile.lineTo(.115,-.473);
 tableProfile.absarc(.115,0,.473,-Math.PI/2,Math.PI/2,false);
 tableProfile.lineTo(-1.092,.473);tableProfile.closePath();
 const roomTable=new THREE.ExtrudeGeometry(tableProfile,{depth:.043,bevelEnabled:false,curveSegments:20});
 roomTable.rotateX(-Math.PI/2);
 const studyContents=grp();
 const top=new THREE.Mesh(roomTable,oak);top.name='NRG study room table';top.position.set(0,.721,-1.91);studyContents.add(top);
 for(const x of [-.91,.38])for(const z of [-2.18,-1.64])B(studyContents,.031,.721,.031,x,.363,z,M.steel);
 B(studyContents,.134,.022,.088,-.23,.777,-1.94,M.dark);
 B(studyContents,.091,.004,.018,-.23,.789,-1.951,M.brushed);
 const wirePath=new THREE.CatmullRomCurve3([
   [-.22,.792,-1.941],[-.07,.773,-1.78],[.09,.771,-1.82],[.036,.768,-2.06],[-.055,.771,-2.11]
 ].map(p=>new THREE.Vector3(...p)));
 studyContents.add(new THREE.Mesh(new THREE.TubeGeometry(wirePath,17,.0045,5,false),black));
 const monitor=grp();monitor.name='NRG study room monitor';
 B(monitor,1.46,.856,.071,0,0,0,black);
 B(monitor,1.412,.806,.013,0,0,.039,screenMat);
 B(monitor,.025,.005,.006,.66,-.402,.047,M.dark);
 monitor.position.set(-roomWidth/2+.041,1.59,-1.994);monitor.rotation.y=Math.PI/2;studyContents.add(monitor);
 whiteboard(studyContents,1.59,.924,.24,1.59,-roomDepth+.029);
 for(const [x,z,r] of [[-.60,-1.04,Math.PI],[.685,-1.69,-Math.PI/2],[-.65,-2.675,0],[-.146,-2.759,0],[.746,-2.677,-.82]])seat(studyContents,x,z,r);

 const [noticeCanvas,noticeCtx]=cvs(160,220);
 noticeCtx.fillStyle='#f5efe2';noticeCtx.fillRect(0,0,160,220);
 noticeCtx.fillStyle='#a85a3b';noticeCtx.fillRect(0,0,160,12);noticeCtx.fillRect(0,209,160,11);
 noticeCtx.fillStyle='#9b452c';noticeCtx.font='700 17px '+SIGNF;noticeCtx.textAlign='center';
 noticeCtx.fillText('McCOMBS STUDY ROOM',80,32);
 noticeCtx.fillStyle='#66635d';
 for(let y=51;y<173;y+=13)noticeCtx.fillRect(19,y,y%3===0?102:122,2);
 const studyNotice=tex(noticeCanvas);
 const portalModel=grp(),doorHeight=2.16;
 const darkGlass=std({color:0xb9c5c5,roughness:.12,transparent:true,opacity:.105,side:THREE.DoubleSide,depthWrite:false});
 for(const x of [-.588,-.337,.586])B(portalModel,.054,doorHeight+.05,.104,x,(doorHeight+.05)/2,-.026,black);
 B(portalModel,openingWidth,.057,.113,0,doorHeight+.02,-.022,black);
 B(portalModel,.211,.046,.061,-.461,.029,-.019,black);
 const studyDoorLeaf=grp(),hingeX=.539;
 studyDoorLeaf.name='NRG study door leaf';studyDoorLeaf.position.x=hingeX;portalModel.add(studyDoorLeaf);
 B(studyDoorLeaf,.84,doorHeight-.018,.042,.119-hingeX,doorHeight/2,.006,oak);
 B(portalModel,1.19,.015,.14,0,.007,-.023,M.brushed);
 const glazing=plane(.209,doorHeight-.074,darkGlass);
 glazing.position.set(-.462,doorHeight/2,-.016);portalModel.add(glazing);
 for(const side of [-1,1]){
   B(studyDoorLeaf,.047,.056,.052,-.236-hingeX,1.014,side*.047,M.steel);
   B(studyDoorLeaf,.136,.026,.031,-.183-hingeX,1.014,side*.077,M.steel);
 }
 for(const y of [.23,1.02,1.947])B(portalModel,.022,.111,.021,.538,y,.038,M.brushed);

 for(const [edge,t,suffix,title,mirrored] of rooms){
   const face=interiorWalls[edge],width=roomWidth/2,point=localPoint(face,t);
   const paired=edge===pairEdge;
   const depth=paired?3:roomDepth+(suffix==='AL'?.34:0);
   const footprint=[[-width,0],[width,0],[width,-depth],[-width,-depth]].map(([x,z])=>planPoint(point(x,z)));
   const nr='4.112'+suffix,suite=grp();suite.name='NRG study room '+title;
   for(const side of [-1,1]){
     const x=side*(width+roomWallThickness/2);
     // Alpha supplies the shared wall; each room gets its own baseboard.
     if(suffix!=='AD'||side!==1){
       camBlockers.push(B(suite,roomWallThickness,H,depth,x,H/2,-depth/2,wallPaint));
       guard(point(x,0),point(x,-depth),.07);
     }
     B(suite,.023,.103,depth,side*(width-.009),.0515,-depth/2,oak);
   }
   camBlockers.push(B(suite,roomWidth+(paired?roomWallThickness:.15),H,.115,0,H/2,-depth-.048,wallPaint));
   B(suite,roomWidth,.103,.022,0,.0515,-depth+.008,oak);
   guard(point(-width,-depth),point(width,-depth),.067);
   B(suite,openingWidth,H-doorHeight-.041,.139,0,(H+doorHeight+.041)/2,-.063,wallPaint);
   const roomFloor=new THREE.ShapeGeometry(shapeOf(footprint));
   roomFloor.rotateX(-Math.PI/2);roomFloor.translate(0,.008,0);
   scene.add(new THREE.Mesh(roomFloor,carpetMaterial));
   const roomCeiling=new THREE.ShapeGeometry(shapeOf(footprint,true));
   roomCeiling.rotateX(Math.PI/2);roomCeiling.translate(0,H-.006,0);
   scene.add(new THREE.Mesh(roomCeiling,M.ceil));

   const contents=studyContents.clone();contents.scale.x=mirrored;suite.add(contents);
   contents.getObjectByName('NRG whiteboard').position.z=-depth+.029;
   if(paired){
     for(const chair of contents.children.filter(o=>o.name===meshChair.name&&o.position.z<-2.5))chair.position.z+=.18;
   }
   const portal=portalModel.clone();portal.scale.x=mirrored;suite.add(portal);
   const leaf=portal.getObjectByName(studyDoorLeaf.name);
   for(const [label,y] of [[title,1.57],['GSB '+nr,1.487]]){
     const plaque=signObj(plaqueTex(label,'',256,92),.148,.065);
     plaque.name=label;plaque.position.set(.119-hingeX,y,.034);plaque.scale.x=mirrored;leaf.add(plaque);
   }
   const notice=signObj(studyNotice,.162,.209);
   notice.position.set(mirrored*-.462,1.126,.013);suite.add(notice);
   guard(point(mirrored*-.615,0),point(mirrored*-.315,0),.048);
   guard(point(mirrored*-.99,-1.48),point(mirrored*.47,-1.48),.046);
   const ceilingLight=plane(.57,1.18,M.light);
   ceilingLight.rotation.x=Math.PI/2;ceilingLight.position.set(0,H-.012,-1.52);suite.add(ceilingLight);
   face.put(suite,t);
   swingDoors.add(portal,.84,[{hinge:leaf,side:1}],.119);
   NRG_STUDY_ENTRIES.push({number:nr,title,footprint,approach:planPoint(point(mirrored*.119,.95)),
     beacon:planPoint(point(mirrored*.119,.55))});
 }

 const printCounter=grp();printCounter.name='NRG print counter';
 const counterWidth=2.36,casework=std({color:0x9a7b59,roughness:.71});
 B(printCounter,counterWidth,.766,.56,0,.423,.28,casework);
 B(printCounter,counterWidth-.058,.092,.516,0,.048,.276,M.dark);
 B(printCounter,counterWidth+.045,.049,.598,0,.812,.295,M.dark);
 B(printCounter,counterWidth+.044,.108,.025,0,.865,.025,M.dark);
 for(let i=0;i<6;i++){
   const x=(i-2.5)*.385;
   B(printCounter,.377,.713,.024,x,.437,.575,casework);
   B(printCounter,.012,.099,.024,x+(i%2?-.132:.132),.599,.60,M.brushed);
 }
 const equipmentShell=std({color:0xc9c8bf,roughness:.61});
 const printer=grp();printer.name='NRG printer';
 for(const [y,h] of [[.868,.088],[.945,.065],[1.055,.149],[1.175,.089]]){
   B(printer,.407,h,.366,0,y,.266,equipmentShell);
   B(printer,.141,.017,.009,-.04,y+.008,.452,M.dark);
 }
 B(printer,.418,.056,.374,0,1.235,.267,M.black);
 B(printer,.285,.056,.186,.054,1.264,.236,M.dark);
 B(printer,.157,.012,.059,-.119,1.267,.386,M.brushed);
 printCounter.add(printer);
 B(printCounter,.31,.23,.041,-.74,1.031,.253,M.black);
 const login=std({color:0x7793b9,emissive:0xa2b9d7,emissiveIntensity:.45,roughness:.56});
 B(printCounter,.279,.203,.007,-.74,1.031,.278,login);
 B(printCounter,.10,.008,.005,-.74,1.051,.283,M.wall);
 B(printCounter,.053,.011,.005,-.74,.995,.283,M.oak);
 B(printCounter,.028,.119,.041,-.74,.898,.25,M.brushed);
 B(printCounter,.172,.023,.124,-.74,.849,.25,M.steel);
 B(printCounter,.221,.017,.095,-.69,.845,.445,black);
 B(printCounter,.031,.013,.059,-.525,.843,.448,black);
 B(printCounter,.21,.004,.272,.68,.838,.37,studyTop);
 printBack.put(printCounter,.51);
 guard(printBack.at(.51-counterWidth/2/printBack.L,.594),printBack.at(.51+counterWidth/2/printBack.L,.594),.045);

 const printSeats=grp();printSeats.name='NRG print room seating';
 B(printSeats,.41,.124,1.18,-1.19,.393,-.86,teal);
 for(const z of [-1.35,-.38])B(printSeats,.032,.331,.031,-1.19,.174,z,M.steel);
 B(printSeats,.30,.69,.31,-1.12,.345,-1.65,frame);
 B(printSeats,.253,.009,.239,-1.12,.696,-1.65,M.brushed);
 seat(printSeats,-.71,-2.12,Math.PI);
 printEntrance.put(printSeats,.5);
 const printNotice=signObj(studyNotice,.158,.211);
 printBack.put(printNotice,.63,1.526,.014);
 const [lampX,lampZ]=V(printCenter),printLight=new THREE.PointLight(0xf9f1df,.37,6,1.48);
 printLight.position.set(lampX,2.61,lampZ);scene.add(printLight);

 const hallMouth=[572,600],hallEnd=[631,541];
 for(const t of [-.25,.13,.35,.59,.82,1.08]){
   NRG_AISLE_NODES.push(V(westWingPlan(hallMouth.map((value,i)=>value+(hallEnd[i]-value)*t))));
 }
 for(const point of [printPoint(0,-.57),printPoint(0,-1.75),printPoint(.24,-2.28)]){
   NRG_AISLE_NODES.push(V(point));
 }

 function roundedSlab(w,d,r,depth,bevel=0){
   const x=w/2,z=d/2,shape=new THREE.Shape();
   shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);
   shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);
   shape.lineTo(-x+r,z);shape.quadraticCurveTo(-x,z,-x,z-r);
   shape.lineTo(-x,-z+r);shape.quadraticCurveTo(-x,-z,-x+r,-z);
   const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,
     bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:7});
   geometry.translate(0,0,-depth/2);return geometry;
 }
 const windowTop=roundedSlab(1.19,.96,.17,.038).rotateX(-Math.PI/2);
 const sideTop=roundedSlab(.44,.31,.09,.038).rotateX(-Math.PI/2);
 function sideTable(g,x,z){
   const top=new THREE.Mesh(sideTop,studyTop);top.position.set(x,.588,z);g.add(top);
   B(g,.033,.58,.033,x,.304,z,M.brushed);
   B(g,.288,.025,.244,x,.016,z,M.brushed);
 }
 const alcoveReturn=interiorWalls[edgeOf(NRG_WHITEBOARD_WALL)];
 const alcoveBack=interiorWalls[edgeOf(NRG_ALCOVE_BACK)];
 const boardWall=grp();boardWall.name='NRG alcove whiteboard wall';
 whiteboard(boardWall,1.66,.89,0,1.58,.033);
 seat(boardWall,-.37,.45,0);seat(boardWall,.27,.45,.06);sideTable(boardWall,.80,.34);
 alcoveReturn.put(boardWall,.49);
 const groupAlcove=grp();groupAlcove.name='NRG alcove seating';
 sharedTable(groupAlcove,1.22,.77);
 for(const [x,z,yaw] of [[-.88,0,Math.PI/2],[.86,0,-Math.PI/2],[-.27,.64,Math.PI],[.32,-.63,0]])seat(groupAlcove,x,z,yaw);
 alcoveBack.put(groupAlcove,.51,0,1.17);
 guard(alcoveBack.at(.51-1.04/alcoveBack.L,1.98),alcoveBack.at(.51+1.04/alcoveBack.L,1.98),.045);
 const accessPanel=grp();
 B(accessPanel,.69,.69,.028,0,0,.017,M.brushed);
 B(accessPanel,.638,.634,.018,0,0,.034,wallPaint);
 B(accessPanel,.02,.068,.014,-.28,0,.05,black);
 const panelLabel=plane(.135,.049,M.red);panelLabel.position.z=.046;accessPanel.add(panelLabel);
 alcoveBack.put(accessPanel,.81,1.25);
 corridorLight(alcoveBack.at(.51,1.15),.63,1.32);
 NRG_AISLE_NODES.push(V(westWingPlan([866,794])),V(westWingPlan([881,783])));
 for(const t of [2.65,5.31]){
   const set=grp();set.name='NRG four-chair window table';
   const top=new THREE.Mesh(windowTop,studyTop);top.position.y=.696;set.add(top);
   for(const x of [-.47,.47])for(const z of [-.37,.37])B(set,.039,.698,.039,x,.349,z,M.steel);
   for(const [x,z,r] of [[-.85,0,Math.PI/2],[.85,0,-Math.PI/2],[0,-.72,0],[0,.75,Math.PI]])loungeChair(set,x,z,r);
   sideTable(set,-.83,-.63);
   fixture(set,t,1.37,2.38,2.08);
 }
 for(let i=0;i<8;i++){
   const set=grp();set.name='NRG patterned study chair';
   loungeChair(set,0,.21,Math.PI+(i%2?-.06:.06),true);
   sideTable(set,.10,-.58);
   fixture(set,7.70+i*1.035,1.54,.94,1.59);
 }
 for(const [t,inset] of [[7.95,3.91],[12.8,4.03],[8.75,8],[16,8.3]]){
   const desk=grp();desk.name='NRG study counter';
   B(desk,2.34,.058,.75,0,1.023,0,oak);
   for(const side of [-1,1]){
     B(desk,.097,1.001,.74,side*1.12,.501,0,oak);
     B(desk,.021,.946,.66,side*1.063,.494,0,studyTop);
   }
   for(const x of [-.40,.40]){
     B(desk,.026,.43,.026,x,1.237,0,M.steel);
     const shade=new THREE.Mesh(new THREE.CylinderGeometry(.17,.235,.085,24),studyTop);
     shade.position.set(x,1.476,0);desk.add(shade);
   }
   for(const x of [-.72,0,.72])for(const side of [-1,1]){
     const chair=grp();chair.name='NRG high chair';chair.position.set(x,0,side*.64);
     B(chair,.375,.054,.35,0,.691,0,studyTop);
     B(chair,.35,.17,.041,0,.772,side*.17,studyTop);
     for(const dx of [-.138,.138])for(const z of [-.13,.13])B(chair,.019,.672,.019,dx,.336,z,M.steel);
     B(chair,.31,.022,.025,0,.303,side*.13,M.steel);desk.add(chair);
   }
   fixture(desk,t,inset,2.39,1.72,.24);
 }
 for(const [along,inset] of [[10.6,7.06],[18.55,7.18]]){
   const column=grp();B(column,.43,H,.43,0,H/2,0,wallPaint);
   B(column,.475,.105,.475,0,.0525,0,oak);
   fixture(column,along,inset,.45,.45);
 }

 function sharedTable(g,w,d){
   B(g,w,.045,d,0,.716,0,studyTop);
   for(const x of [-w/2+.095,w/2-.095])for(const z of [-d/2+.068,d/2-.068]){
     B(g,.052,.70,.052,x,.351,z,M.brushed);
   }
 }
 for(const along of [22.6,25.48]){
   const table=grp();table.name='NRG communal study table';
   sharedTable(table,5.31,.98);
   for(const side of [-1,1])for(const x of [-2.12,-1.27,-.42,.42,1.27,2.12]){
     seat(table,x,side*.765,side>0?Math.PI:0);
   }
   for(const x of [-1.76,0,1.76])B(table,.139,.007,.069,x,.741,0,M.brushed);
   fixture(table,along,8.26,5.48,2.08,Math.PI/2);
 }
 const [dividerCanvas,dividerCtx]=cvs(96,96);
 dividerCtx.fillStyle='#b89a7c';dividerCtx.fillRect(0,0,96,96);
 dividerCtx.fillStyle='rgba(223,206,184,.24)';
 for(let i=0;i<280;i++)dividerCtx.fillRect(i*59%96,(i*83+Math.floor(i/96)*7)%96,1,1);
 const partitionFabric=std({map:tex(dividerCanvas),roughness:.95});
 const [powerCanvas,powerCtx]=cvs(96,128);powerCtx.fillStyle='#ca6e42';powerCtx.fillRect(0,0,96,128);
 powerCtx.fillStyle='#fff2de';powerCtx.font='700 13px '+SIGNF;powerCtx.textAlign='center';
 powerCtx.fillText('McCOMBS',48,34);powerCtx.fillRect(18,50,60,3);powerCtx.fillRect(25,68,46,3);powerCtx.fillRect(24,85,48,3);
 const powerCard=tex(powerCanvas);
 for(const [index,along] of [21.05,24.15,27.25,30.35,33.45].entries()){
   const bank=grp();bank.name='NRG computer study stations';
   sharedTable(bank,3.11,1.25);
   for(const x of [-1.02,0,1.02]){
     const divider=B(bank,1.011,.292,.052,x,.888,0,partitionFabric);divider.name='NRG tan divider';
   }
   for(const side of [-1,1])for(const x of [-1.02,0,1.02]){
     B(bank,.153,.062,.064,x+.27,.774,side*.082,M.brushed);
     for(const dx of [-.039,.039])B(bank,.021,.018,.004,x+.27+dx,.776,side*.116,M.dark);
     const marker=signObj(powerCard,.076,.101);
     marker.position.set(x+.27,.847,side*.049);marker.rotation.y=side<0?Math.PI:0;bank.add(marker);
     if(index>0){
       const display=B(bank,.447,.25,.041,x-.045,1.082,side*.287,black);display.name='NRG desktop monitor';
       B(bank,.415,.221,.009,x-.045,1.082,side*.31,screenMat);
       B(bank,.032,.167,.031,x-.115,.881,side*.115,M.brushed).rotation.x=-side*.28;
       B(bank,.184,.029,.032,x-.087,.966,side*.165,M.steel).rotation.y=side*.42;
       B(bank,.245,.013,.071,x-.045,.746,side*.457,M.dark);
     }
     seat(bank,x,side*.92,side>0?Math.PI:0);
   }
   fixture(bank,along,2.64,3.21,2.42,Math.PI/2);
 }
 const [boothCanvas,boothCtx]=cvs(96,96);
 boothCtx.fillStyle='#547d89';boothCtx.fillRect(0,0,96,96);
 boothCtx.fillStyle='rgba(220,225,212,.13)';
 for(let i=0;i<560;i++)boothCtx.fillRect(i*59%96,(i*83+Math.floor(i/96)*7)%96,1,1);
 const boothWeave=tex(boothCanvas,true);boothWeave.repeat.set(3,3);
 const boothFabric=std({map:boothWeave,roughness:.94});
 const dividerPanel=roundedSlab(1.12,1.12,.09,.104,.019).rotateY(Math.PI/2);
 const rearPanel=roundedSlab(1.49,.971,.077,.067,.018);
 const seatPad=roundedSlab(.405,.857,.07,.109,.021).rotateX(-Math.PI/2);
 const backPad=roundedSlab(.841,.357,.065,.086,.024).rotateY(Math.PI/2);
 const boothTop=roundedSlab(.548,.743,.102,.043).rotateX(-Math.PI/2);
 for(const [along,inset] of [[28.47,5.93],[30.38,5.93],[34.35,5.93],[36.26,5.91]]){
   const booth=grp();booth.name='NRG teal study booth';
   cushion(booth,rearPanel,boothFabric,0,.762,-.527);
   for(const side of [-1,1]){
     cushion(booth,dividerPanel,boothFabric,side*.73,.770,.004);
     B(booth,.436,.194,.898,side*.497,.253,.016,teal);
     cushion(booth,seatPad,teal,side*.469,.411,.011);
     const back=cushion(booth,backPad,teal,side*.645,.605,-.005);
     back.rotation.z=-side*.092;
     for(const z of [-.393,.422]){
       B(booth,.031,.222,.035,side*.654,.111,z,M.brushed);
       B(booth,.042,.012,.046,side*.654,.009,z,black);
     }
   }
   cushion(booth,boothTop,studyTop,0,.724,.028);
   B(booth,.045,.698,.043,0,.353,.144,M.brushed);
   B(booth,.241,.018,.190,0,.018,.137,M.brushed);
   B(booth,.124,.049,.029,0,.822,-.476,M.brushed);
   for(const x of [-.029,.029])B(booth,.014,.015,.006,x,.822,-.459,M.dark);
   fixture(booth,along,inset,1.64,1.29,Math.PI);
 }
 const exitStudy=grp();exitStudy.name='NRG rear window table';
 sharedTable(exitStudy,1.14,.76);
 seat(exitStudy,-.43,.65,Math.PI);seat(exitStudy,.20,.65,Math.PI);
 fixture(exitStudy,38.9,4.12,1.21,1.84);

 const exitDoor=doorObj({leaf:std({map:oakTex,color:0x9f785a,roughness:.62}),frame:black,w:exitWidth,hinge:'r'});
 exitDoor.name='NRG Stair 3 exit door';
 camBlockers.push(B(exitDoor,exitWidth,H-2.15,.14,0,(H+2.15)/2,-.07,wallPaint));
 B(exitDoor,.83,.051,.065,0,1.04,.051,M.brushed);
 B(exitDoor,.65,.021,.018,0,1.048,.093,M.dark);
 B(exitDoor,.24,.038,.052,-.22,2.09,.045,M.dark);
 const exitNotice=signObj(plaqueTex('EMERGENCY EXIT','',200,94),.17,.061);
 exitNotice.position.set(.12,1.48,.025);exitDoor.add(exitNotice);
 farWall.put(exitDoor,exitT);
 const exitHalf=exitWidth/(2*farWall.L);
 guard(farWall.at(exitT-exitHalf),farWall.at(exitT+exitHalf),.057);
 entranceRails(farWall,exitT,1,'NRG rear exit railings');
 const stairSignT=exitT-.64/farWall.L,exitSignT=exitT-.98/farWall.L;
 projSign(farWall,planPoint(farWall.at(stairSignT)),'Floor 4',2.34,'STAIR 3');
 farWall.put(signObj(exitTex,.295,.123),exitSignT,2.46,.024);
 farWall.put(new THREE.Mesh(new THREE.BoxGeometry(.069,.101,.037),M.red),exitSignT,2.27,.022);
 farWall.put(signObj(plaqueTex('PUSH','EXIT',126,92),.117,.079),exitSignT,1.56,.024);
 for(const [along,inset] of [[19.6,5.92],[22.95,4.70],[24.6,4.70],[28.4,4.70],[31.94,4.65],[33.4,4.68],
   [35.5,4.75],[36.93,3.30],[37.60,4.68],[37.58,5.71],[38.5,5.7],[38.7,2.55],[39.6,3.00],[23.8,11.94],[26.57,10.11]]){
   NRG_AISLE_NODES.push(pos(along,inset));
 }

 for(let along=2.3;along<windowFace.L-1;along+=3){
   for(const inset of [1.22,4.84,8.72]){
     const point=planPoint(pos(along,inset));
     if(inPoly(...point,NRG_ROOM))lightPanelLater.push([...point,H-.018,0]);
   }
 }
 for(const [along,inset] of [[3.1,3.1],[10.4,5.7],[18.2,5.8],[25.2,5.9],[34.9,5.5]]){
   const [x,z]=pos(along,inset),light=new THREE.PointLight(0xf9f1df,.45,10,1.4);
   light.position.set(x,2.64,z);scene.add(light);
 }
}

// Storage 4.302 opens onto the CBA north corridor.
const WST2=wall([1150,1193],[PASSAGE_CORNER[0],1193],[1200,1210]);
{const h=2.23,g=doubleDoor({leaf:std({map:oakTex,color:0xf0d7a8,roughness:.62}),w:.8,h,hardware:false});
 const glass=std({color:0x363e3c,roughness:.29});
 for(const side of [-1,1]){
   const x=side*.415;
   B(g,.50,.74,.036,x,1.53,.022,M.black);
   B(g,.43,.67,.012,x,1.53,.047,glass);
   B(g,.39,.08,.007,x,1.25,.056,std({color:0x626763,roughness:.34}));
 }
 B(g,.035,h,.014,0,h/2,.016,M.dark);
 B(g,.04,.072,.05,.10,1.00,.047,M.bronze);B(g,.13,.023,.038,.142,1.00,.080,M.bronze);
 WST2.put(g,tOf(WST2,[1195,1193]));}
WST2.put(signObj(plaqueTex('4.302','Storage',128,200),.10,.19),tOf(WST2,[1181,1193]),1.55,.012);

// ---------- hanging signs (both faces readable) ----------
function hanging(mx,my,rotY,front,back,w,h,y){
  const g=grp();g.position.set(X(mx),y,Z(my));g.rotation.y=rotY;
  B(g,w+.04,h+.04,.05,0,0,0,M.dark);
  const f=plane(w,h,basic(front));f.position.z=.026;g.add(f);
  const b=plane(w,h,basic(back||front));b.position.z=-.026;b.rotation.y=Math.PI;g.add(b);
  for(const s of [-1,1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,H-y-h/2,6),M.steel);r.position.set(s*w*.4,(H-y)/2+h/4,0);g.add(r)}
  scene.add(g);return g;
}
hanging(1298,963,Math.PI/2,hangTex(['MPA','Program Office'],{w:640,h:260,size:72}),null,1.35,.55,2.48);
hanging(1238,981,Math.PI/2,
  hangTex(null,{w:1100,h:200,split:[['Recruiting Operations Offices','MPA Lounge · Green Room','Management / Accounting'],['AIM Reading Room','Ford Career Center','NRG Productivity Center']]}),
  hangTex(null,{w:1100,h:200,split:[['AIM Reading Room','Ford Career Center','NRG Productivity Center'],['Recruiting Operations Offices','MPA Lounge · Green Room','Management / Accounting']]}),
  1.95,.355,2.62);
// CBA passage: the sign from the photo, and the small Faculty Offices sign at the far end
hanging(1316,1063,Math.PI,hangTex(['Recruiting Operations','Offices'],{w:700,h:260,size:72}),null,1.3,.48,2.5);
hanging(1316,1245,Math.PI,hangTex(['←  Faculty Offices'],{w:640,h:120,size:60}),null,.95,.18,2.66);
{const mk=(L,Cn,Rt)=>{const [c,x]=cvs(1400,260);x.fillStyle='#232528';x.fillRect(0,0,1400,260);x.fillStyle='#f3f1ec';x.fillRect(8,8,1384,244);x.fillStyle='#232528';x.fillRect(470,40,3,180);x.fillRect(1040,40,3,180);x.textBaseline='middle';
   const col=(lines,x0,arrow,ax)=>{x.font=`700 46px ${SIGNF}`;if(arrow)x.fillText(arrow,ax,62);x.font=`500 34px ${SIGNF}`;lines.forEach((t,i)=>x.fillText(t,x0,60+i*38))};
   col(L[1],86,L[0],30);col(Cn[1],560,Cn[0],505);x.textAlign='right';col(Rt[1],1310,null);x.font=`700 46px ${SIGNF}`;x.fillText(Rt[0],1372,62);return tex(c)};
 hanging(980,1000,-Math.PI/2,
   mk(['←',['NRG Productivity','Center','Ford Career Center']],['↑',['AIM Reading Room','MPA Program Office','Ford Career Center','Recruiting Operations','Management / Accounting']],['→',['MPA Lounge','Green Room']]),
   mk(['←',['MPA Lounge','Green Room','Management / Accounting']],['↑',['Elevators','Stair 1']],['→',['NRG Productivity','Center','Ford Career Center']]),2.75,.51,2.5);}
const exitMat=basic(exitTex,{toneMapped:false});
hanging(1372,962,Math.PI/2,exitTex,null,.36,.15,2.7).children.forEach(c=>{if(c.material&&c.material.map===exitTex)c.material=exitMat});


// ---------- CBA: MPA Lounge hallway (runs south along the lounge's west side) ----------
const WLE=wall([1170,1230],[1170,1572],[1146,1300]),WLW=wall([1122,1230],[1122,1505],[1140,1300]);
const LOUNGE_DOOR_Z=1318,GREEN_ROOM_DOOR_Z=1361;
const cherry=std({map:oakTex,color:0xa46b57,roughness:.48}),cherryTrim=std({color:0x5f3020,roughness:.48});
const frostedTexture=(()=>{
  const [c,x]=cvs(128,256),shade=x.createLinearGradient(0,0,115,256);
  shade.addColorStop(0,'#a0a69c');shade.addColorStop(.32,'#777d78');shade.addColorStop(1,'#4c524f');
  x.fillStyle=shade;x.fillRect(0,0,c.width,c.height);
  for(let row=0;row<c.height;row+=4)for(let col=0;col<c.width;col+=4){
    const grain=(row*329+col*113+row*col)%19;
    x.fillStyle=grain%3===0?'rgba(0,0,0,.22)':'rgba(245,249,241,.16)';
    x.beginPath();x.ellipse(col+(grain%5),row+(grain%3),.65+grain%4*.31,.75+grain%5*.27,grain*.28,0,Math.PI*2);x.fill();
  }
  return tex(c);
})();
const privacyGlass=color=>std({map:frostedTexture,bumpMap:frostedTexture,bumpScale:.019,color,roughness:.42,metalness:.25});
const loungeGlass=privacyGlass(0x46504f),greenGlass=privacyGlass(0xa8a595);

// The lounge's four hallway windows have the same textured glass and casing as its doors.
for(const [i,mz] of [1239,1257,1283,1297.5].entries()){
  const window=grp(),w=i<2 ? .86 : .91,h=1.89;
  window.name='MPA Lounge window';
  B(window,w,h,.083,0,0,.04,cherry);
  B(window,w-.12,h-.12,.023,0,0,.087,cherryTrim);
  const pane=plane(w-.161,h-.161,loungeGlass);pane.position.z=.103;window.add(pane);
  WLE.put(window,tOf(WLE,[1170,mz]),1.72);
}

function cherryEntry(mz,{title='',leaves=2,glass=greenGlass,name}){
  const door=grp(),w=.84,h=2.22,opening=w*leaves;
  door.name=name;
  for(const side of [-1,1])B(door,.11,2.82,.105,side*(opening/2+.056),1.41,.055,cherry);
  B(door,opening,2.22,.018,0,h/2,.012,M.dark);
  B(door,opening,.61,.106,0,h+.295,.057,cherry);
  B(door,opening-.13,.345,.02,0,h+.303,.114,cherryTrim);
  if(title){
    const [c,x]=cvs(704,150);
    x.fillStyle='#5c3729';x.fillRect(0,0,c.width,c.height);
    x.strokeStyle='#d5b980';x.lineWidth=4;x.strokeRect(4,4,c.width-8,c.height-8);
    x.fillStyle='#e6c787';x.textAlign='center';x.textBaseline='middle';
    fitText(x,title,664,93,700,'Georgia,serif');x.fillText(title,352,78);
    const lettering=signObj(tex(c),opening-.16,.33);lettering.position.set(0,h+.303,.127);door.add(lettering);
  }
  for(let i=0;i<leaves;i++){
    const x=(i-(leaves-1)/2)*w,hinge=i===0&&leaves===2?-1:1;
    B(door,w-.012,h-.018,.043,x,h/2,.039,cherry);
    for(const [y,ph] of [[1.545,.916],[.528,.581]]){
      B(door,w-.202,ph+.036,.014,x,y,.068,cherryTrim);
      const pane=plane(w-.232,ph,glass);pane.position.set(x,y,.080);door.add(pane);
    }
    for(const y of [.225,1.15,2.056])B(door,.039,.087,.033,x+hinge*(w/2-.013),y,.060,M.dark);
  }
  const latch=leaves===2 ? .070 : -.32;
  B(door,.058,.192,.034,latch,1.026,.081,M.black);
  B(door,.126,.029,.048,latch+.050,.989,.104,M.black);
  WLE.put(door,tOf(WLE,[1170,mz]));
}

cherryEntry(LOUNGE_DOOR_Z,{title:'MPA LOUNGE',glass:loungeGlass,name:'MPA Lounge double doors'});
WLE.put(signObj(plaqueTex('MPA Lounge','CBA 4.352',128,200),.12,.2),tOf(WLE,[1170,1335]),1.55,.012);
WLE.put(new THREE.Mesh(new THREE.BoxGeometry(.065,.105,.03),M.black),tOf(WLE,[1170,1306]),1.05,.041);
cherryEntry(GREEN_ROOM_DOOR_Z,{name:'Green Room double doors'});
WLE.put(signObj(plaqueTex('Green Room','',128,200),.12,.2),tOf(WLE,[1170,1378]),1.55,.012);

const oakDoorMat=std({map:oakTex,color:0xf0d6ae,roughness:.5});
cherryEntry(1488,{leaves:1,name:'4.350 single door'});
WLE.put(signObj(plaqueTex('Classroom','4.350',128,200),.111,.21),tOf(WLE,[1170,1476]),1.52,.014);
WLE.put(doorObj({leaf:oakDoorMat,frame:M.black,hinge:'r'}),tOf(WLE,[1170,1545]));
projSign(WLE,[1170,1556],'4.348');
{const [c,x]=cvs(160,280);x.fillStyle='#17191b';x.fillRect(0,0,c.width,c.height);
 x.fillStyle='#e1d9c8';x.font='500 26px Georgia,serif';x.fillText('Classroom',14,37);x.fillText('4.348',14,157);
 x.fillStyle='#746d60';x.fillRect(10,195,140,2);
 const card=signObj(tex(c),.128,.224);card.name='4.348 black classroom card';
 WLE.put(card,tOf(WLE,[1170,1556]),1.52,.013);}
// west side: TA room 4.304A, the bench row, 4.344
WLW.put(doorObj({leaf:oakDoorMat,frame:M.bronze,hinge:'r'}),tOf(WLW,[1122,1376]));WLW.put(signObj(plaqueTex('TA Room','CBA 4.304A',256,140),.3,.165),tOf(WLW,[1122,1365]),1.55,.012);
{const cushion=std({color:0x518276,roughness:.77}),w=1.34,depth=.47;
 for(const mz of [1405,1428,1451,1474,1497]){
   const bench=grp();bench.name='MPA hallway green bench';
   for(const side of [-1,1])B(bench,.055,.433,depth,side*(w-.055)/2,.217,depth/2,M.oak);
   B(bench,w-.075,.068,depth-.022,0,.397,depth/2,M.oak);
   B(bench,w-.102,.082,depth-.038,0,.459,depth/2,cushion);
   WLW.put(bench,tOf(WLW,[1122,mz]));
   addCollider(X(1122),Z(mz)-w/2,X(1122)+depth,Z(mz)+w/2);
 }}
WLW.put(new THREE.Mesh(new THREE.BoxGeometry(.1,.16,.06),M.red),tOf(WLW,[1122,1480]),1.7,.03);
bin(1127,1391,0x1f4fa8,'RECYCLE');
{const WSN=wall([1122,1572],[1170,1572],[1146,1550]);WSN.put(stairDoubleDoor(10),.5);WSN.put(signObj(exitTex,.36,.15),.5,2.55,.02).material=basic(exitTex,{toneMapped:false});
 projSign(WSN,[1128,1572],'Floor 4',2.55,'Stair 10');
 WSN.put(signObj(plaqueTex('STAIR 10','Floor 4',128,180),.125,.21),tOf(WSN,[1128,1572]),1.55,.012);}
hanging(1142,1300,Math.PI,hangTex(['MPA Lounge'],{w:640,h:200,size:64}),null,1.15,.36,2.5);
hanging(1142,GREEN_ROOM_DOOR_Z,Math.PI,hangTex(['Green Room'],{w:640,h:160,size:56}),null,.95,.24,2.6);

// ---------- CBA study area ----------
const studyStart={objects:scene.children.length,boxes:colliders.length,walls:segs.length,camera:camBlockers.length};
const WSA=wall([1342,1268],[1547,1268],[1440,1300]);
const orange=std({color:0xa53720,roughness:.8});
const studyWood=std({map:oakTex,color:0x506678,roughness:.68});
const chairSeat=std({color:0x8d8b7e,roughness:.88});
function studyChair(mx,mz,rotation,seatHeight=.72){
  const chair=grp();
  B(chair,.46,.055,.44,0,seatHeight,0,chairSeat);
  B(chair,.48,.34,.05,0,seatHeight+.16,-.21,stoolMat);
  for(const x of [-.20,.20]){
    for(const z of [-.19,.19])B(chair,.025,seatHeight,.025,x,seatHeight/2,z,M.steel);
    B(chair,.024,.024,.39,x,.3,0,M.steel);
  }
  B(chair,.41,.024,.024,0,.31,.19,M.steel);
  chair.name=seatHeight>.6?'CBA study chair':'CBA desk chair';chair.position.set(X(mx),0,Z(mz));chair.rotation.y=rotation;scene.add(chair);
  addCollider(X(mx)-.24,Z(mz)-.24,X(mx)+.24,Z(mz)+.24);
}

for(const mx of [1363,1409,1455,1501]){
  const table=grp(),width=.94,length=2.62,center=1287.5;
  B(table,width,.065,length,0,1,0,studyWood);
  B(table,.21,.94,length-.12,0,.47,0,studyWood);
  for(const z of [-1.18,1.18])B(table,.84,.94,.055,0,.47,z,studyWood);
  table.name='CBA study table';table.position.set(X(mx),0,Z(center));scene.add(table);
  addCollider(X(mx)-width/2,Z(center)-length/2,X(mx)+width/2,Z(center)+length/2);
  for(const side of [-1,1]){
    for(const z of [1277,1288,1299])studyChair(mx+side*10.6,z,-side*Math.PI/2);
  }
  const tv=grp();B(tv,.86,.52,.065,0,0,.045,M.black);
  const screen=plane(.80,.46,basic(null,{color:0x182632}));screen.position.z=.08;tv.add(screen);
  tv.name='CBA study TV';WSA.put(tv,tOf(WSA,[mx,1268]),1.39);
  lightPanelLater.push([mx,1292,H-.014,0]);
}

// The two locker banks cover the length of the well, between three orange pillars.
{const [west,,east]=PIT2,middle=(west+east)/2;
 const centers=[west,middle,east],front=1336,pillarHalf=3.75,height=1.94;
 const [c,x]=cvs(768,304),columns=12,cell=c.width/columns;
 x.fillStyle='#dcd5b5';x.fillRect(0,0,c.width,c.height);
 for(let i=0;i<columns;i++){
   const left=i*cell;
   x.strokeStyle='#a39b80';x.lineWidth=1.7;x.beginPath();x.moveTo(left,0);x.lineTo(left,c.height);
   x.moveTo(left,148);x.lineTo(left+23,148);x.lineTo(left+23,174);x.lineTo(left+cell,174);x.stroke();
   for(const [offset,y] of [[12,14],[38,160]]){
     x.fillStyle='#514b3d';x.beginPath();x.arc(left+offset,y,2.8,0,Math.PI*2);x.fill();
     x.fillStyle='#494742';x.fillRect(left+offset-3,y+71,6,17);
     x.fillStyle='#aaa99d';x.fillRect(left+offset-2,y+72,4,8);
     x.strokeStyle='#42403c';x.strokeRect(left+offset-3,y+82,6,8);
   }
 }
 const lockerMat=std({map:tex(c),roughness:.55});
 for(let i=0;i<centers.length-1;i++){
   const a=centers[i]+pillarHalf,b=centers[i+1]-pillarHalf;
   box(a,front,b,front+8,0,height,M.base,{collide:true,cam:true});
   const face=wall([a,front],[b,front],[a,1310]);
   face.put(plane(face.L,height-.08,lockerMat),.5,(height+.08)/2,.006);
 }
 for(const mx of centers){
   const pillar=box(mx-pillarHalf,front,mx+pillarHalf,1346,0,H,orange,{collide:true,cam:true});
   pillar.name='CBA locker pillar';
   box(mx-pillarHalf-.08,front-.08,mx+pillarHalf+.08,1346.08,0,.08,M.base);
   if(mx===middle){
     const roomSign=signObj(plaqueTex('CBA 4.200A','',256,100),.31,.12);
     roomSign.name='CBA 4.200A plaque';roomSign.rotation.y=Math.PI;
     roomSign.position.set(0,1.72-H/2,(front-1346)*S/2-.003);pillar.add(roomSign);
   }
 }
}

// Stair 4 glazing ends at solid wall sections and is divided by an orange pier.
{const z0=1268,z1=1396,x0=1547,x1=1622,TOP=4.0;
 const glassStart=1290,glassEnd=1366,pierStart=1323,pierEnd=1330;
 for(const [a,b] of [[z0,glassStart],[glassEnd,z1]]){
   box(x0,a,x0+3,b,0,H,M.wall,{collide:true,cam:true});
   box(x0-.08,a,x0+3,b,0,.09,M.base);
 }
 for(const [a,b] of [[glassStart,pierStart],[pierEnd,glassEnd]]){
   const glazing=wall([x0,a],[x0,b],[1500,1320]);
   segs.push({ax:glazing.a[0],az:glazing.a[1],bx:glazing.b[0],bz:glazing.b[1],h:.05});
   const pane=glazing.put(plane(glazing.L,H-.06,M.glass),.5,H/2);
   pane.name='Stair 4 glazing';camBlockers.push(pane);
   for(const t of [0,.5,1])glazing.put(new THREE.Mesh(new THREE.BoxGeometry(.075,H,.12),M.black),t,H/2,.014);
   for(const y of [.05,1.91,H-.04])glazing.put(new THREE.Mesh(new THREE.BoxGeometry(glazing.L,.08,.10),M.black),.5,y,.016);
 }
 box(x0-1.5,pierStart,x0+3,pierEnd,0,H,orange,{collide:true,cam:true});
 box(x0-1.58,pierStart-.08,x0+3,pierEnd+.08,0,.09,M.base);
 const pier=wall([x0-1.5,pierStart],[x0-1.5,pierEnd],[1500,1320]);
 plaque(pier,.5,'STAIR 4','Floor 4');
 const stairDoor=wall([x0,1357],[x0,glassEnd],[1500,1360]);
 stairDoor.put(new THREE.Mesh(new THREE.BoxGeometry(.055,1.87,.07),M.black),0,.94,.024);
 stairDoor.put(new THREE.Mesh(new THREE.BoxGeometry(.035,.36,.065),M.brushed),.72,1.01,.08);

 const WEast=wall([x0,z0],[x0,glassStart],[1500,1280]);
 const [c,x]=cvs(192,192);x.fillStyle='#eaddad';x.beginPath();x.arc(96,96,89,0,Math.PI*2);x.fill();
 x.strokeStyle='#352d22';x.lineWidth=8;x.stroke();x.fillStyle='#2b271f';x.font='17px sans-serif';x.textAlign='center';x.textBaseline='middle';
 for(let hour=1;hour<=12;hour++){const a=hour*Math.PI/6;x.fillText(hour,96+67*Math.sin(a),96-67*Math.cos(a))}
 x.lineWidth=5;x.beginPath();x.moveTo(74,83);x.lineTo(96,96);x.lineTo(133,76);x.stroke();
 const clock=plane(.32,.32,basic(tex(c),{transparent:true}));
 clock.name='CBA study clock';WEast.put(clock,tOf(WEast,[x0,1286.3]),2.25,.012);
 const board=grp();B(board,1.02,.70,.07,0,0,.038,M.oak);
 for(const side of [-1,1])B(board,.46,.64,.032,side*.24,0,.078,studyWood);
 WEast.put(board,tOf(WEast,[x0,1277]),1.50);
 const trash=bin(1541.4,1336.6,0x96948e,'LANDFILL'),recycling=bin(1541.4,1345.5,0x1f4fa8,'RECYCLE');
 trash.rotation.y=recycling.rotation.y=-Math.PI/2;

 // the double-height stair hall behind the glass
 const fl=plane(X(x1)-X(x0),Z(z1)-Z(z0),M.floor);fl.rotation.x=-Math.PI/2;fl.position.set((X(x0)+X(x1))/2,0,(Z(z0)+Z(z1))/2);scene.add(fl);
 const ce=plane(X(x1)-X(x0),Z(z1)-Z(z0),M.ceil);ce.rotation.x=Math.PI/2;ce.position.set((X(x0)+X(x1))/2,TOP+H,(Z(z0)+Z(z1))/2);scene.add(ce);
 box(x1,z0,x1+4,z1,0,TOP+H,orange);box(x0,z0-4,x1+4,z0,0,TOP+H,M.wall);box(x0,z1,x1+4,z1+4,0,TOP+H,std({color:0xc9cac7,roughness:.85}));
 box(x0-1,z0,x0,z1,H,TOP+H,M.wall);
 const stl=std({color:0x2a2b2d,roughness:.5,metalness:.4});const N=16,run=(z1-12-(z0+48))/N;
 for(let i=0;i<N;i++){const zz=z1-12-(i+1)*run;box(1560,zz,1600,zz+run,(i+1)*TOP/N-.05,(i+1)*TOP/N,stl)}
 for(const sx of [1559,1601]){const a=V([sx,z1-12]),b=V([sx,z0+48]);const L=Math.hypot(b[1]-a[1],TOP),ang=Math.atan2(TOP,a[1]-b[1]);const m=new THREE.Mesh(new THREE.BoxGeometry(.06,.3,L),stl);m.position.set(a[0],TOP/2-.1,(a[1]+b[1])/2);m.rotation.x=ang;scene.add(m);
   const rl=new THREE.Mesh(new THREE.PlaneGeometry(L,.9),M.glass);rl.position.set(a[0],TOP/2+.5,(a[1]+b[1])/2);rl.rotation.set(-ang,Math.PI/2,0,'YXZ');scene.add(rl)}
 box(x0,z0,x1,z0+48,TOP-.3,TOP,M.wall);
 const mr=plane(X(x1)-X(x0),1.0,M.glass);mr.position.set((X(x0)+X(x1))/2,TOP+.5,Z(z0+48));scene.add(mr);
 const l=new THREE.PointLight(0xfff4e2,.6,12,1.4);l.position.set(X(1585),TOP+1.5,Z(1340));scene.add(l);
 lightPanelLater.push([1585,1300,TOP+H-.02,0],[1585,1370,TOP+H-.02,0]);}
// ---------- CBA landings: hammer display and floor directory at the west end, desk at the east end ----------
{const {left,right,front,back}=HAMMER_ALCOVE,hammerX=(left+right)/2;
 const hammerWall=wall([left,back],[right,back],[hammerX,front]);
 const deskX=(DESK_ALCOVE.left+DESK_ALCOVE.right)/2,deskBack=DESK_ALCOVE.back;
 const deskWall=wall([DESK_ALCOVE.left,deskBack],[DESK_ALCOVE.right,deskBack],[deskX,DESK_ALCOVE.front]);
 const [view,vx]=cvs(512,432);
 vx.fillStyle='#d6b9a4';vx.fillRect(0,0,view.width,view.height);
 const brickColors=['#c5937b','#b87e62','#c48466','#d1a18a'];
 for(let row=0;row<24;row++)for(let col=-1;col<12;col++){
   vx.fillStyle=brickColors[((row*17+col*13)%brickColors.length+brickColors.length)%brickColors.length];
   vx.fillRect(col*47+(row%2)*23,18*row,45,16);
 }
 for(const left of [80,295]){
   vx.fillStyle='#916e60';vx.fillRect(left-9,40,123,329);
   vx.fillStyle='#3f444c';vx.fillRect(left,46,105,310);
   const glass=vx.createLinearGradient(left,48,left+105,350);
   glass.addColorStop(0,'#8babbc');glass.addColorStop(1,'#495565');vx.fillStyle=glass;vx.fillRect(left+7,54,91,294);
   vx.fillStyle='#493b36';vx.fillRect(left+4,197,99,7);
 }
 const daylight=vx.createLinearGradient(0,0,0,view.height);
 daylight.addColorStop(0,'rgba(255,246,223,.30)');daylight.addColorStop(1,'rgba(255,220,194,.04)');
 vx.fillStyle=daylight;vx.fillRect(0,0,view.width,view.height);
 const outside=basic(tex(view),{toneMapped:false}),frame=std({color:0x302b25,roughness:.58});
 for(const [landing,mx,mz,w] of [[hammerWall,hammerX,back,1.92],[deskWall,deskX,deskBack,1.72]]){
   const g=grp(),h=1.52;
   for(const side of [-1,1])B(g,.11,h+.18,.18,side*(w+.11)/2,0,.08,M.wall);
   for(const [y,depth] of [[(h+.08)/2,.18],[-(h+.08)/2,.25]])B(g,w+.22,.08,depth,0,y,.09,M.wall);
   const sight=plane(w,h,outside);sight.position.z=.012;g.add(sight);
   for(const x of [-w/2,0,w/2])B(g,.064,h+.06,.095,x,0,.074,frame);
   for(const y of [-h/2,0,h/2])B(g,w+.064,.064,.095,0,y,.074,frame);
   landing.put(g,tOf(landing,[mx,mz]),1.78);
   lightPanelLater.push([mx,mz-17,H-.014,1]);
 }

 const statue=grp(),steel=std({color:0x9ba3a6,metalness:.72,roughness:.34});
 const plinth=std({color:0x1c1612,roughness:.55});
 B(statue,1.84,.29,.72,0,.145,.39,plinth);
 B(statue,1.86,.027,.74,0,.303,.39,studyWood);
 B(statue,1.84,.018,.72,0,.047,.39,studyWood);
 const from=new THREE.Vector3(-.76,.397,.39),to=new THREE.Vector3(.55,.585,.39);
 const axis=to.clone().sub(from);
 const handle=new THREE.Mesh(new THREE.CylinderGeometry(.051,.077,axis.length(),16),oakDoorMat);
 handle.position.copy(from).lerp(to,.5);handle.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());statue.add(handle);
 const claw=new THREE.Shape();
 claw.moveTo(.12,-.14);claw.lineTo(.12,.05);claw.quadraticCurveTo(.12,.15,.022,.177);
 claw.quadraticCurveTo(-.12,.255,-.30,.18);claw.quadraticCurveTo(-.16,.169,-.12,.095);
 claw.quadraticCurveTo(-.104,.055,-.20,.011);claw.quadraticCurveTo(-.105,-.013,-.006,.043);
 claw.lineTo(.022,-.14);claw.closePath();
 const head=new THREE.Mesh(new THREE.ExtrudeGeometry(claw,{depth:.095,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2}),steel);
 head.position.set(.56,.58,.342);statue.add(head);
 const face=new THREE.Mesh(new THREE.CylinderGeometry(.091,.091,.042,16),steel);
 face.position.set(.635,.437,.39);statue.add(face);
 B(statue,.035,.125,.035,.64,.37,.39,M.dark);
 B(statue,.25,.02,.22,.64,.318,.39,steel);
 statue.name='CBA hammer sculpture';hammerWall.put(statue,.5);
 addCollider(X(hammerX)-.93,Z(back)-.76,X(hammerX)+.93,Z(back));

 const WLanding=wall([1280,1320],[1280,back],[1300,1360]);
 benchAt(WLanding,[1280,1385]);
 const directory=grp();B(directory,.59,.51,.035,0,0,.022,M.brushed);
 const mapFace=signObj(directoryTexture(500,430),.55,.47);mapFace.position.z=.042;directory.add(mapFace);
 const [sign,sx]=cvs(180,78);sx.fillStyle='#1b2c4d';sx.fillRect(0,0,180,78);sx.fillStyle='#fff';sx.font='700 29px Georgia,serif';
 sx.textAlign='center';sx.textBaseline='middle';sx.fillText('Floor Map',90,39);
 const label=plane(.35,.151,basic(tex(sign)));label.position.set(0,.35,.014);directory.add(label);
 directory.name='CBA floor directory';WLanding.put(directory,tOf(WLanding,[1280,1358]),1.5);
 const waste=bin(1285,1329,0x96948e,'LANDFILL'),recycle=bin(1285,1338,0x1f4fa8,'RECYCLE');
 waste.rotation.y=recycle.rotation.y=Math.PI/2;

 const desk=grp(),width=1.77,depth=.50;
 B(desk,width,.06,depth,0,.74,.32,studyWood);
 for(const side of [-1,1])B(desk,.038,.72,depth-.08,side*(width-.11)/2,.36,.32,M.dark);
 B(desk,width-.12,.19,.04,0,.58,.115,studyWood);
 desk.name='CBA east landing desk';deskWall.put(desk,.5);
 addCollider(X(deskX)-width/2,Z(deskBack)-.57,X(deskX)+width/2,Z(deskBack));
 for(const dx of [-6,6])studyChair(deskX+dx,deskBack-9,0,.45);
}
const studyFinish=grp();
studyFinish.name='CBA study area furnishings';
studyFinish.add(...scene.children.slice(studyStart.objects));
scene.add(studyFinish);
const cbaStudy={
  objects:studyFinish,boxes:colliders.slice(studyStart.boxes),walls:segs.slice(studyStart.walls),
  camera:camBlockers.slice(studyStart.camera),ceiling:M.ceil,
  bounds:[X(1280),Z(1268),X(1547),Z(1396)],
  hammerRight:X(HAMMER_ALCOVE.right),hammerBack:Z(HAMMER_ALCOVE.back),
  deskLeft:X(DESK_ALCOVE.left),deskBack:Z(DESK_ALCOVE.back),
  connector:{west:X(1280),east:X(1342),center:X(1316),
    mouth:[X(1292),X(1342)],crossing:Z(1232),study:Z(1268)},
};

// ---------- GSB/CBA connector: from the GSB elevator lobby south into the CBA ----------
{const [,officeStart,officeEnd,southReturn]=CONNECTOR_WEST,[start,corner,end]=CONNECTOR_EAST;
 const west=wall(officeStart,officeEnd,[860,1090]);
 const memorialWall=wall(start,corner,[860,1060]),east=wall(corner,end,[860,1100]);
 const [gc,gx]=cvs(64,128),reflection=gx.createLinearGradient(0,0,28,128);
 reflection.addColorStop(0,'#656f70');reflection.addColorStop(.23,'#303638');reflection.addColorStop(1,'#1c2021');
 gx.fillStyle=reflection;gx.fillRect(0,0,64,128);
 const glazing=std({map:tex(gc),roughness:.28});
 const officeDoor=grp(),leaf=doorObj({w:.91,h:2.22});
 leaf.position.x=-.16;officeDoor.add(leaf);
 B(officeDoor,.27,2.22,.018,.49,1.11,.019,glazing);
 B(officeDoor,.06,2.72,.05,.63,1.36,.025,M.black);
 B(officeDoor,.27,.06,.05,.49,1.15,.025,M.black);
 B(officeDoor,.27,.06,.05,.49,2.25,.025,M.black);
 B(officeDoor,1.32,.39,.018,0,2.475,.019,glazing);
 B(officeDoor,.06,.47,.05,-.645,2.485,.025,M.black);
 B(officeDoor,.06,.43,.05,.325,2.485,.025,M.black);
 B(officeDoor,1.335,.06,.05,0,2.69,.025,M.black);
 for(const [room,z] of Object.entries(CONNECTOR_OFFICES)){
   const door=officeDoor.clone();
   door.name=room+' connector door';
   west.put(door,tOf(west,[officeStart[0],z]));
   const labelZ=z+(room==='4.110'||room==='4.106'?-11:11);
   west.put(signObj(plaqueTex(room,'',128,200),.12,.2),tOf(west,[officeStart[0],labelZ]),1.55,.012);
 }

 // The charcoal metal cladding follows the angled return beside 4.104.
 const cladding=std({color:0x333434,roughness:.45,metalness:.19});
 memorialWall.put(plane(memorialWall.L,H-.1,cladding),.5,(H+.1)/2,.007);
 memorialWall.put(plane(memorialWall.L,.009,M.black),.5,2.33,.009);
 memorialWall.put(plane(.009,2.23,M.black),.53,1.215,.009);
 const [mc,mx]=cvs(384,576);
 mx.fillStyle='#74675a';mx.fillRect(0,0,384,576);
 mx.strokeStyle='#b1a18b';mx.lineWidth=5;mx.strokeRect(9,9,366,558);
 mx.fillStyle='#e2d1b8';mx.textAlign='center';mx.font='26px Georgia,serif';
 mx.fillText('IN MEMORY OF',192,198);
 mx.font='36px Georgia,serif';mx.fillText('JOHN EDWARD',192,256);mx.fillText('TRELEVEN',192,301);
 mx.font='22px Georgia,serif';mx.fillText('UNIVERSITY OF TEXAS',192,371);mx.fillText('1913 – 1918',192,409);
 const plaqueMap=tex(mc);
 const photo=new Image();
 photo.onload=()=>{mx.drawImage(photo,0,0,mc.width,mc.height);plaqueMap.needsUpdate=true};
 photo.src=CAMPUS_ASSETS.memorial;
 const memorial=grp();
 memorial.name='John Edward Treleven memorial';
 B(memorial,.48,.72,.025,0,0,.0125,M.bronze);
 const face=plane(.48,.72,std({map:plaqueMap,roughness:.65}));
 face.position.z=.026;memorial.add(face);
 memorialWall.put(memorial,.53,1.55,.01);

 // One electrical opening with two flush white leaves.
 const electrical=grp(),doorWidth=1.6,doorHeight=2.43;
 electrical.name='4.104 electrical doors';
 const enamel=std({color:0xefece4,roughness:.62});
 B(electrical,doorWidth+.025,doorHeight+.017,.02,0,doorHeight/2,.011,M.dark);
 for(const s of [-1,1]){
   B(electrical,doorWidth/2-.008,doorHeight,.018,s*doorWidth/4,doorHeight/2,.027,enamel);
   for(const y of [.27,1.21,2.17])B(electrical,.022,.12,.021,s*(doorWidth/2-.017),y,.042,M.dark);
   B(electrical,.043,.044,.051,s*.073,1.02,.053,M.dark);
   B(electrical,.128,.026,.035,s*.124,1.02,.081,M.dark);
   B(electrical,.026,.032,.012,s*.073,1.12,.041,M.dark);
 }
 east.put(electrical,tOf(east,[corner[0],CONNECTOR_ELECTRICAL_Z]));
 east.put(signObj(plaqueTex('Electrical','4.104',160,220),.15,.21),tOf(east,[corner[0],CONNECTOR_ELECTRICAL_Z-14]),1.55,.012);

 for(const [z,drop] of [[1178,0],[1186,.12]]){const g=grp();B(g,.55,.28,.42,0,0,.21,M.brushed);B(g,.5,.05,.38,0,.15,.21,M.steel);B(g,.35,.35,.3,0,-.3,.15,M.brushed);east.put(g,tOf(east,[end[0],z]),.85-drop)}
 {const p=V([end[0],1182]);addCollider(p[0]-.45,p[1]-.6,p[0],p[1]+.6);}
 east.put(new THREE.Mesh(new THREE.BoxGeometry(.08,.12,.04),M.dark),tOf(east,[end[0],1167]),1.2,.02);
 const westEntry=wall(southReturn,[832,1193],[860,1176]);
 westEntry.put(new THREE.Mesh(new THREE.BoxGeometry(.06,.12,.04),M.red),tOf(westEntry,[832,1176]),1.8,.02);
 const [c,x]=cvs(1100,220);x.fillStyle='#232528';x.fillRect(0,0,1100,220);x.fillStyle='#f3f1ec';x.fillRect(8,26,1084,186);x.fillStyle='#bf5700';x.font='500 16px Georgia,serif';x.textAlign='center';x.fillText('THE UNIVERSITY OF TEXAS AT AUSTIN',550,19);
 x.fillStyle='#232528';x.fillRect(300,60,3,120);x.fillRect(770,60,3,120);x.textAlign='left';x.textBaseline='middle';x.font=`700 48px ${SIGNF}`;x.fillText('↑',330,74);x.font=`500 32px ${SIGNF}`;
 ['AIM Reading Room','MPA Program Office','Ford Career Center','Recruiting Operations'].forEach((t,i)=>x.fillText(t,380,72+i*38));['MPA Lounge','Green Room'].forEach((t,i)=>x.fillText(t,800,92+i*38));x.font=`700 48px ${SIGNF}`;x.fillText('→',1010,110);
 hanging(856,1192,0,tex(c),null,2.6,.52,2.5);}

// ---------- CBA north corridor: service rooms to the north, atrium windows to the south ----------
let lockerBank;
const WNC=wall([530,1193],[1280,1193],[800,1212]),WSC=wall([560,1230],[1122,1230],[800,1212]);
{const oak2=std({map:oakTex,color:0xf0d6ae,roughness:.5});
 const sd=(x_,o)=>WNC.put(doorObj(Object.assign({leaf:oak2,frame:M.black},o||{})),tOf(WNC,[x_,1193]));
 // stair at the west end
 {WNC.put(stairDoubleDoor(8),tOf(WNC,[553,1193]));
  WNC.put(signObj(exitTex,.36,.15),tOf(WNC,[553,1193]),2.55,.02).material=basic(exitTex,{toneMapped:false});
  const [c,x]=cvs(256,160);x.fillStyle='#f1f0ec';x.fillRect(0,0,256,160);x.fillStyle='#17191b';x.fillRect(6,6,244,148);x.fillStyle='#fff';x.font=`700 54px ${SIGNF}`;x.textAlign='center';x.fillText('STAIR 8',128,70);x.font=`500 40px ${SIGNF}`;x.fillText('Floor 4',128,122);
  const t=tex(c),sg=grp();B(sg,.04,.32,.5,0,0,.25,M.dark);for(const s_ of [-1,1]){const pp=plane(.48,.3,basic(t));pp.position.set(s_*.021,0,.25);pp.rotation.y=s_*Math.PI/2;sg.add(pp)}WNC.put(sg,tOf(WNC,[566,1193]),2.55);
  const bn=grp();B(bn,1.4,.4,.45,0,.2,.225,M.oak);B(bn,1.4,.1,.45,0,.45,.225,std({color:0x4f9a96,roughness:.8}));WNC.put(bn,tOf(WNC,[600,1193]));const q=V([600,1197]);addCollider(q[0]-.7,q[1]-.25,q[0]+.7,q[1]+.25);}
 sd(650,{hinge:'r'});WNC.put(signObj(plaqueTex('Electrical','4.320',128,200),.12,.2),tOf(WNC,[660,1193]),1.55,.012);
 sd(697);WNC.put(signObj(plaqueTex('MEN','',128,200),.12,.2),tOf(WNC,[707,1193]),1.55,.012);
 sd(766);WNC.put(signObj(plaqueTex('4.316','',128,200),.105,.18),tOf(WNC,[776,1193]),1.55,.012);
 sd(824,{hinge:'r'});WNC.put(signObj(plaqueTex('WOMEN','',128,200),.12,.2),tOf(WNC,[814,1193]),1.55,.012);
 for(const [x_,w] of [[702,false],[820,true]]){const [c,x]=cvs(128,128);x.fillStyle='#f6f6f4';x.fillRect(0,0,128,128);x.fillStyle='#111';x.beginPath();x.arc(64,30,13,0,7);x.fill();
   if(w){x.beginPath();x.moveTo(64,46);x.lineTo(88,100);x.lineTo(40,100);x.fill()}else x.fillRect(48,46,32,56);x.fillRect(52,98,9,26);x.fillRect(67,98,9,26);
   const t=tex(c),g=grp();B(g,.04,.3,.3,0,0,.15,M.black);for(const s_ of [-1,1]){const p=plane(.27,.27,basic(t));p.position.set(s_*.022,0,.15);p.rotation.y=s_*Math.PI/2;g.add(p)}WNC.put(g,tOf(WNC,[x_,1193]),2.45)}
 {
  const servicePlaque=(mx,title,number)=>{
    const [c,x]=cvs(160,250);x.fillStyle='#17191b';x.fillRect(0,0,c.width,c.height);
    x.fillStyle='#e9e0ce';
    title.forEach((line,i)=>{fitText(x,line,132,26,500,'Georgia,serif');x.fillText(line,12,37+i*26)});
    x.font='500 24px Georgia,serif';x.fillText(number,12,147);
    x.fillStyle='#776c56';x.fillRect(10,172,140,2);
    WNC.put(signObj(tex(c),.113,.181),tOf(WNC,[mx,1193]),1.55,.012);
  };
  const comm=sd(890.5,{hinge:'r'});
  B(comm,.45,.47,.025,0,.365,.031,M.black);
  for(let i=0;i<13;i++)B(comm,.413,.017,.013,0,.163+i*.033,.049,M.dark);
  servicePlaque(881.4,['Communications'],'4.312');
  sd(914,{hinge:'r'});
  servicePlaque(904,['Telephone','Equipment'],'4.310');

  const pantry=sd(987,{hinge:'r'}),[pc,px]=cvs(256,160);
  px.fillStyle='#f0efe9';px.fillRect(6,6,244,115);
  px.fillStyle='#274263';px.textAlign='center';px.font='600 43px Rubik,sans-serif';px.fillText('Pantry',128,46);
  for(const [r,color] of [[46,'#e7e5d7'],[38,'#294f72'],[28,'#65899d']]){
    px.fillStyle=color;px.beginPath();px.arc(128,106,r,0,Math.PI*2);px.fill();
  }
  const pantrySign=plane(.21,.13,basic(tex(pc),{transparent:true}));
  pantrySign.position.set(0,1.70,.021);pantry.add(pantrySign);
  servicePlaque(976.5,['Custodial'],'4.306');
 }
 WNC.put(signObj(plaqueTex('Vending','4.308',128,200),.12,.2),tOf(WNC,[925,1193]),1.55,.012);
 {const door=grp(),w=(970-928)*S;
  for(const side of [-1,1]){
    B(door,w/2-.032,2.24,.074,side*w/4,1.127,0,M.door);
    B(door,.052,2.24,.081,side*(w/2-.018),1.12,.009,M.bronze);
    B(door,.052,.32,.044,side*.105,1.09,.06,M.brushed);
  }
  B(door,w,.071,.10,0,2.283,0,M.bronze);
  WNC.put(door,tOf(WNC,[949,1193]));
  const a=V([928,1193]),b=V([970,1193]);segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h:.049});
 }
 // The elevator sits at the back of a lit recess with plaster side returns.
 {const {left,right,front,back,soffit}=CBA_ELEVATOR;
  const alcove=wall([left,back],[right,back],[1033,front]);
  box(left,back,right,front,soffit,H,M.wall,{cam:true});
  for(const mx of [1024,1042]){
    const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.013,16),M.light);
    lamp.position.set(X(mx),soffit-.007,Z((front+back)/2));scene.add(lamp);
  }
  const door=grp();door.name='CBA recessed elevator';
  B(door,1.20,2.19,.062,0,1.095,.031,M.brushed);
  const [c,x]=cvs(256,400),steelShade=x.createLinearGradient(0,0,0,400);
  steelShade.addColorStop(0,'#969791');steelShade.addColorStop(.35,'#bcbcb6');steelShade.addColorStop(.6,'#92938e');steelShade.addColorStop(1,'#5f605c');
  x.fillStyle=steelShade;x.fillRect(0,0,c.width,c.height);
  const steelDoor=std({map:tex(c),roughness:.40,metalness:.45});
  for(const s of [-1,1]){
    const leaf=plane(.532,2.115,steelDoor);leaf.position.set(s*.269,1.065,.066);door.add(leaf);
    B(door,.043,1.45,.035,s*.644,.73,.041,M.oak);
  }
  B(door,.009,2.13,.015,0,1.067,.069,M.dark);
  const call=grp();B(call,.103,.35,.026,0,0,.014,M.brushed);
  for(const y of [-.055,-.12]){
    const button=new THREE.Mesh(new THREE.CircleGeometry(.012,12),basic(null,{color:0xd2d1bd}));
    button.position.set(0,y,.030);call.add(button);
  }
  B(call,.029,.045,.007,0,.103,.029,M.red);call.position.set(-.79,1.17,.01);door.add(call);
  B(door,.093,.254,.027,-.79,2.0,.024,M.brushed);
  const indicator=signObj(plaqueTex('↓','',80,90),.041,.048);indicator.position.set(-.79,1.967,.040);door.add(indicator);
  const [pc,px]=cvs(250,315);px.fillStyle='#b8654b';px.fillRect(0,0,250,315);
  px.fillStyle='#f1ece2';px.fillRect(6,6,238,303);px.textAlign='center';px.fillStyle='#302e2a';
  px.font=`600 13px ${SIGNF}`;px.fillText('WE ARE TEXAS McCOMBS',125,50);
  px.fillStyle='#ae4b30';fitText(px,'FOR THE CURIOUS.',210,30,700,SIGNF);
  px.fillText('A LABORATORY',125,142);px.fillText('FOR THE CURIOUS.',125,177);
  const poster=signObj(tex(pc),.48,.61);poster.position.set(.94,1.65,.026);door.add(poster);
  alcove.put(door,.5);
 }

 // Stair 7, fountain and fire extinguisher beside the storage doors.
 {WNC.put(stairDoubleDoor(7),tOf(WNC,[CBA_STAIR7,1193]));
  const sx=CBA_STAIR7+16,sign=grp(),[c,x]=cvs(256,175);
  x.fillStyle='#151515';x.fillRect(0,0,256,175);x.fillStyle='#ede9dc';x.fillRect(8,8,240,159);
  x.fillStyle='#232323';x.textAlign='center';x.font=`600 47px ${SIGNF}`;x.fillText('STAIR 7',128,76);
  x.font=`500 42px ${SIGNF}`;x.fillText('Floor 4',128,126);
  const signTex=tex(c);
  B(sign,.052,.28,.35,0,0,.177,M.black);
  for(const side of [-1,1]){
    const face=signObj(signTex,.34,.275);face.position.set(side*.028,0,.176);face.rotation.y=side*Math.PI/2;sign.add(face);
  }
  WNC.put(sign,tOf(WNC,[sx,1193]),2.59);
  WNC.put(signObj(plaqueTex('STAIR 7','Floor 4',128,180),.108,.19),tOf(WNC,[sx,1193]),1.55,.015);
  hanging(CBA_STAIR7-20,1203,Math.PI/2,exitTex,null,.40,.16,2.63);
 }
 {const mx=1166,g=makeDrinkingFountain();
  g.name='Storage drinking fountain';WST2.put(g,tOf(WST2,[mx,1193]));
  addCollider(X(mx)-.28,Z(1193),X(mx)+.28,Z(1193)+.443);
  WST2.put(makeFireCabinet(),tOf(WST2,[1176.5,1193]),1.15);
 }
 // south side, west of the atrium: classroom 4.322, Locker E, bins, bench
 const WCL=wall([560,1230],[712,1230],[640,1212]);
 WCL.put(doorObj({leaf:oak2,frame:M.black}),tOf(WCL,[592,1230]));
 WCL.put(signObj(plaqueTex('Classroom','CBA 4.322',256,140),.3,.165),tOf(WCL,[603.5,1230]),1.55,.012);
 projSign(WCL,[603.5,1230],'4.322');
 const lockMat=std({map:(()=>{const [c,x]=cvs(256,512);x.fillStyle='#7d7b76';x.fillRect(0,0,256,512);for(let i=0;i<4;i++)for(let j=0;j<5;j++){x.fillStyle='#55534f';x.fillRect(i*64,j*102,64,3);x.fillRect(i*64,j*102,3,102);x.fillStyle='#c9b27a';x.fillRect(i*64+8,j*102+34,6,10)}return tex(c)})(),roughness:.5,metalness:.3});
 const wideLockMat=(()=>{
   const [c,x]=cvs(672,480);
   x.fillStyle='#3c3229';x.fillRect(0,0,c.width,c.height);
   for(let row=0;row<4;row++)for(let col=0;col<7;col++){
     const px=col*96,py=row*120;
     x.fillStyle=(row+col)%5===1?'#8e8a7b':'#807e75';
     x.fillRect(px+2,py+2,92,116);
     x.fillStyle='#ae9965';x.beginPath();x.arc(px+13,py+16,5.6,0,Math.PI*2);x.fill();
     x.fillStyle='#514b3e';x.font='8px sans-serif';x.textAlign='center';x.fillText(row*7+col+1,px+13,py+19);
     x.fillStyle='#423f37';x.fillRect(px+11,py+58,13,7);
     x.fillStyle='#b1a385';x.fillRect(px+13,py+59,5,3);
   }
   return std({map:tex(c),roughness:.51,metalness:.21});
 })();
 lockerBank=function(W_,p,w,label,builtIn=false){
   const g=grp(),depth=builtIn ? .17 : .45,t=tOf(W_,p);
   if(label)g.name='Locker '+label;
   B(g,w,2.0,depth,0,1.0,depth/2,std({color:0x6f6d68,roughness:.5,metalness:.3}));
   const f=plane(w,2.0,w>2 ? wideLockMat : lockMat);f.position.set(0,1.0,depth+.002);g.add(f);
   if(builtIn){
     B(g,w+.14,H-2,depth,0,(H+2)/2,depth/2,M.wall);
     for(const s of [-1,1])B(g,.07,H,depth,s*(w/2+.035),H/2,depth/2,M.wall);
     B(g,w+.14,.065,depth+.006,0,.0325,depth/2+.004,M.base);
   }
   if(label){const lb=signObj(lockerSignTex(label),.285,.311);lb.position.set(0,2.215,builtIn ? depth+.008 : .012);g.add(lb)}
   W_.put(g,t);
   const q=W_.at(t,builtIn ? depth/2 : .25),halfWidth=w/2+(builtIn ? .07 : 0),halfDepth=builtIn ? depth/2+.007 : .25;
   addCollider(q[0]-halfWidth,q[1]-halfDepth,q[0]+halfWidth,q[1]+halfDepth);
 };
 lockerBank(WCL,[690,1230],1.4,'E');
 bin(668,1225,0x8a8e92,'LANDFILL');bin(660,1225,0x1f4fa8,'RECYCLE');
 {const g=grp();B(g,1.4,.4,.45,0,.2,.225,M.oak);B(g,1.4,.1,.45,0,.45,.225,std({color:0x4f9a96,roughness:.8}));WCL.put(g,tOf(WCL,[637,1230]));const q=V([637,1227]);addCollider(q[0]-.7,q[1]-.25,q[0]+.7,q[1]+.25);}
 // west end wall: fire extinguisher cabinet + fountain
 const WE_=wall([530,1193],[530,1230],[560,1212]);
 {const g=grp();B(g,.35,.6,.04,0,0,.02,M.wall);B(g,.3,.55,.02,0,0,.04,M.glass);const e=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.4,12),M.red);e.position.set(0,-.02,.0);g.add(e);WE_.put(g,tOf(WE_,[530,1202]),1.3)}
 {const g=grp();B(g,.55,.28,.42,0,0,.21,M.brushed);B(g,.5,.05,.38,0,.15,.21,M.steel);B(g,.35,.35,.3,0,-.3,.15,M.brushed);WE_.put(g,tOf(WE_,[530,1218]),.9)}
 // east of the atrium: locker D and the 4.304 entrance by the elevator corridor
 const WCWN=wall([978,1230],[1122,1230],[1040,1212]);
 lockerBank(WCWN,[993,1230],1.18,'D',true);
 const classroom304=doorObj({leaf:oak2,frame:M.bronze,hinge:'r'});
 classroom304.name='Classroom 4.304 door';
 WCWN.put(classroom304,tOf(WCWN,[1104,1230]));
 projSign(WCWN,[1095,1230],'4.304');
 WCWN.put(signObj(plaqueTex('Classroom','4.304',128,200),.13,.22),tOf(WCWN,[1094,1230]),1.55,.012);
 {const mx=1078,bench=grp();
  B(bench,1.27,.40,.43,0,.20,.215,M.oak);
  B(bench,1.27,.085,.43,0,.44,.215,std({color:0x4f9a96,roughness:.8}));
  WCWN.put(bench,tOf(WCWN,[mx,1230]));
  addCollider(X(mx)-.635,Z(1230)-.43,X(mx)+.635,Z(1230));
 }
 bin(1064,1224.5,0x96948e,'LANDFILL').rotation.y=Math.PI;
 for(const [z,color,label] of [[1238,0x96948e,'LANDFILL'],[1247,0x1f4fa8,'RECYCLE']]){
   bin(1127,z,color,label).rotation.y=Math.PI/2;
 }
 // clock over the corridor by the connector
 {const [c,x]=cvs(128,128);x.fillStyle='#f4efe0';x.beginPath();x.arc(64,64,60,0,7);x.fill();x.fillStyle='#111';x.font='700 15px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=1;i<=12;i++){const a=i/12*Math.PI*2-Math.PI/2;x.fillText(i,64+Math.cos(a)*46,64+Math.sin(a)*46)}
  x.strokeStyle='#111';x.lineWidth=4;x.beginPath();x.moveTo(64,64);x.lineTo(64,30);x.moveTo(64,64);x.lineTo(88,72);x.stroke();
  const t=tex(c),g=grp();const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.12,24),M.black);rim.rotation.x=Math.PI/2;g.add(rim);for(const s_ of [-1,1]){const f=plane(.42,.42,basic(t));f.position.z=s_*.062;if(s_<0)f.rotation.y=Math.PI;g.add(f)}
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.35,6),M.dark);rod.position.y=.4;g.add(rod);g.position.set(X(890),H-.6,Z(1205));g.rotation.y=Math.PI/2;scene.add(g);}}
// vending room 4.308 (walk in)
{const lft=[[934,1158],[934,1176]],rgt=[[964,1156],[964,1174]];
 function vend(mx,my,face,kind){const g=grp();const red=kind==='coke';B(g,1.0,1.85,.8,0,.925,0,std({color:red?0xb3141b:0x2b2d30,roughness:.4}));
   const [c,x]=cvs(128,256);x.fillStyle=red?'#e9f4ff':'#d9e3e8';x.fillRect(0,0,128,256);for(let r=0;r<8;r++)for(let k=0;k<5;k++){x.fillStyle=['#b3141b','#e9c46a','#2a9d8f','#e76f51','#264653'][(r+k)%5];x.fillRect(10+k*20,10+r*28,14,20)}
   if(red){x.fillStyle='#b3141b';x.fillRect(0,214,128,42);x.fillStyle='#fff';x.font='italic 700 22px Georgia,serif';x.fillText('Cola',38,242)}
   const p=plane(.68,1.6,basic(tex(c),{toneMapped:false}));p.position.set(-.1,1.0,.402);g.add(p);B(g,.2,1.5,.04,.38,1.0,.41,M.dark);
   g.position.set(X(mx),0,Z(my));g.rotation.y=face;scene.add(g);addCollider(X(mx)-.45,Z(my)-.5,X(mx)+.45,Z(my)+.5)}
 vend(934,1162,Math.PI/2,'coke');vend(934,1177,Math.PI/2,'drink');vend(964,1160,-Math.PI/2,'snack');vend(964,1175,-Math.PI/2,'snack');
 lightPanelLater.push([949,1168,H-.012,1]);}
// The shared atrium supplies the window wall. Keep its barrier and study tables here.
{
 segs.push({ax:X(ATR[0]),az:Z(ATR[1]),bx:X(ATR[2]),bz:Z(ATR[1]),h:.06});
 const tabletop=std({color:0xd9cbb0,roughness:.53}),tealSeat=std({color:0x245c72,roughness:.78});
 const arm=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
   [0,.45,.17],[0,.56,.18],[0,.61,.06],[0,.60,-.11],[0,.49,-.15],
 ].map(p=>new THREE.Vector3(...p))),14,.018,6,false);
 for(const mx of [734,822.5,912]){
   const tx=X(mx),tz=Z(1223.7),table=grp();
   table.name='CBA atrium table';
   const top=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.04,28),tabletop);top.position.y=.74;table.add(top);
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(.474,.474,.018,28),M.dark);rim.position.y=.721;table.add(rim);
   const stem=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.70,8),M.black);stem.position.y=.36;table.add(stem);
   B(table,.61,.03,.055,0,.026,0,M.black);B(table,.055,.03,.61,0,.026,0,M.black);
   table.position.set(tx,0,tz);scene.add(table);addCollider(tx-.47,tz-.47,tx+.47,tz+.47);
   for(const [dx,dz,yaw] of [[-.72,.025,Math.PI/2],[.70,.13,-Math.PI/2+.2]]){
     const chair=grp();chair.name='CBA atrium chair';
     B(chair,.437,.079,.423,0,.453,0,tealSeat);
     B(chair,.454,.44,.056,0,.665,-.21,M.dark).rotation.x=-.10;
     B(chair,.40,.405,.05,0,.666,-.172,tealSeat).rotation.x=-.10;
     const post=new THREE.Mesh(new THREE.CylinderGeometry(.028,.028,.37,10),M.dark);post.position.y=.237;chair.add(post);
     for(const side of [-1,1]){const rail=new THREE.Mesh(arm,M.black);rail.position.x=side*.235;chair.add(rail)}
     for(let i=0;i<5;i++){
       const feet=grp();feet.rotation.y=i*Math.PI*2/5;chair.add(feet);
       B(feet,.045,.047,.278,0,.055,.139,M.dark);
       const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.032,.032,.036,9),M.black);
       wheel.rotation.z=Math.PI/2;wheel.position.set(0,.029,.264);feet.add(wheel);
     }
     chair.position.set(tx+dx,0,tz+dz);chair.rotation.y=yaw;scene.add(chair);
     addCollider(tx+dx-.27,tz+dz-.27,tx+dx+.27,tz+dz+.27);
   }
 }
}

// ---------- CBA classroom loop: west corridor and south corridor ----------
const oak3=std({map:oakTex,color:0xf0d6ae,roughness:.5});
function bladeSign(W,p,texture,y,w,h){
  const g=grp();B(g,.04,h,w,0,0,w/2,M.dark);
  for(const side of [-1,1]){
    const face=signObj(texture,w-.02,h-.02);
    face.position.set(side*.022,0,w/2);face.rotation.y=side*Math.PI/2;g.add(face);
  }
  return W.put(g,tOf(W,p),y);
}
function projectingSignTexture(label,text){
  const [c,x]=cvs(256,180);x.fillStyle='#f3f1ec';x.fillRect(0,0,256,180);x.fillStyle='#17191b';x.fillRect(0,0,256,10);x.font=`500 46px ${SIGNF}`;x.textBaseline='middle';x.fillText(label,18,64);x.font=`600 46px ${SIGNF}`;x.fillText(text,18,124);
  return tex(c);
}
function projSign(W,p,txt,y=2.45,label='Classroom'){
  return bladeSign(W,p,projectingSignTexture(label,txt),y,.48,.34);
}
function classDoor(W_,p,num,{plaqueSide=1,...door}={}){
  const t=tOf(W_,p),frameWidth=(door.w||.92)+.12;
  W_.put(doorObj({leaf:oak3,frame:M.bronze,...door}),t);
  const offset=(frameWidth/2+.15+.08)/W_.L;
  plaque(W_,t+plaqueSide*offset,'Classroom','CBA '+num);
}
function benchAt(W_,p,len){const g=grp();B(g,len||1.4,.4,.45,0,.2,.225,M.oak);B(g,len||1.4,.1,.45,0,.45,.225,std({color:0x4f9a96,roughness:.8}));W_.put(g,tOf(W_,p));const q=W_.at(tOf(W_,p),.25);addCollider(q[0]-.7,q[1]-.7,q[0]+.7,q[1]+.7)}
// west corridor, west side (outer classrooms)
const WOW=wall([530,1193],[530,1575],[551,1400]),WOE=wall([572,1230],[572,1530],[551,1400]);
classDoor(WOW,[530,1250],'4.324');projSign(WOW,[530,1258],'4.324');
classDoor(WOW,[530,1292],'4.326');projSign(WOW,[530,1300],'4.326');
benchAt(WOW,[530,1322]);benchAt(WOW,[530,1345]);benchAt(WOW,[530,1365]);
classDoor(WOW,[530,1422],'4.330');projSign(WOW,[530,1430],'4.330');
classDoor(WOW,[530,1547],'4.332',{plaqueSide:-1});projSign(WOW,[530,1538],'4.332');
// west corridor, east side: tiered classroom 4.328, bins
classDoor(WOE,[572,1328],'4.328');projSign(WOE,[572,1340],'4.328');
classDoor(WOE,[572,1458],'4.328');
bin(567,1246,0x8a8e92,'LANDFILL');bin(567,1255,0x1f4fa8,'RECYCLE');
WOE.put(new THREE.Mesh(new THREE.BoxGeometry(.1,.16,.06),M.red),tOf(WOE,[572,1240]),1.7,.03);
// Stair 9 at the southwest corner.
{const WS9=wall([530,1572],[572,1572],[551,1550]);
 WS9.put(stairDoubleDoor(9),.5);
 WS9.put(signObj(exitTex,.4,.16),.5,2.6,.02).material=basic(exitTex,{toneMapped:false});
 projSign(WS9,[533,1572],'Floor 4',2.55,'Stair 9');
 WS9.put(signObj(plaqueTex('STAIR 9','Floor 4',128,180),.12,.18),.10,1.6,.012);}
bin(584,1566,0x1f4fa8,'RECYCLE').rotation.y=Math.PI;
// south corridor, north side: Storage 4.334, bench, narrow atrium windows, lockers, study tables, 4.344
const WSN2=wall([572,1530],[1122,1530],[800,1551]),WSS=wall([572,1572],[1122,1572],[800,1551]);
WSN2.put(doubleDoor({leaf:oak3,frame:M.bronze,w:.75}),tOf(WSN2,[590,1530]));
plaque(WSN2,tOf(WSN2,[607,1530]),'Storage','CBA 4.334');
benchAt(WSN2,[640,1530]);
{
 segs.push({ax:X(ATR[0]),az:Z(ATR[3]-1),bx:X(ATR[2]),bz:Z(ATR[3]-1),h:.05});

 // Rounded triangular tops have a notch around each projecting plaster pier.
 const shape=new THREE.Shape();
 shape.moveTo(-.77,.06);shape.lineTo(-.31,.06);
 shape.quadraticCurveTo(-.30,.23,-.18,.23);shape.lineTo(.18,.23);
 shape.quadraticCurveTo(.30,.23,.31,.06);shape.lineTo(.74,.06);
 shape.quadraticCurveTo(.83,.07,.76,.20);shape.lineTo(.23,.77);
 shape.quadraticCurveTo(.01,.99,-.24,.77);shape.lineTo(-.76,.20);
 shape.quadraticCurveTo(-.83,.09,-.77,.06);shape.closePath();
 const desktop=new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false});desktop.rotateX(Math.PI/2);
 const laminate=std({color:0xe3d8bb,roughness:.58}),edge=std({color:0xc2b69c,roughness:.55});
 const upholstery=std({color:0x77685e,roughness:.93});
 const backShape=new THREE.Shape();
 backShape.moveTo(-.19,0);backShape.quadraticCurveTo(-.227,.036,-.215,.20);
 backShape.quadraticCurveTo(-.21,.36,0,.36);backShape.quadraticCurveTo(.21,.36,.215,.20);
 backShape.quadraticCurveTo(.227,.036,.19,0);backShape.closePath();
 const chairBack=new THREE.ExtrudeGeometry(backShape,{depth:.025,bevelEnabled:true,bevelThickness:.013,bevelSize:.014,bevelSegments:2});
 const sledCurve=new THREE.CatmullRomCurve3([
   [0,.46,.17],[0,.07,.24],[0,.027,.20],[0,.028,-.20],[0,.075,-.23],[0,.44,-.21],[0,.76,-.20],
 ].map(p=>new THREE.Vector3(...p)));
 const sled=new THREE.TubeGeometry(sledCurve,26,.014,6,false);
 for(const slot of [1,3,4,6,7]){
   const mx=ATR[0]+(ATR[2]-ATR[0])*slot/ATRIUM_WINDOW_COUNT;
   const pier=box(mx-3.7,1529.95,mx+3.7,1532.55,0,H,M.wall,{collide:true,cam:true});
   pier.name='South corridor study pier';
   box(mx-3.83,1529.95,mx+3.83,1532.67,0,.086,M.base);

   const desk=grp();desk.name='South corridor triangular desk';
   const top=new THREE.Mesh(desktop,[laminate,edge]);top.position.y=.765;desk.add(top);
   for(const [x,z] of [[-.61,.13],[.61,.13],[0,.737]])B(desk,.044,.73,.044,x,.365,z,M.black);
   WSN2.put(desk,tOf(WSN2,[mx,1530]));
   addCollider(X(mx)-.76,Z(1530)+.06,X(mx)+.76,Z(1530)+.84);

   for(const side of [-1,1]){
     const x=X(mx)+side*.57,z=Z(1530)+.845;
     const chair=grp();chair.name='South corridor desk chair';
     B(chair,.414,.078,.413,0,.46,0,upholstery);
     B(chair,.405,.023,.387,0,.415,0,M.black);
     const back=new THREE.Mesh(chairBack,upholstery);back.position.set(0,.485,-.218);back.rotation.x=-.09;chair.add(back);
     for(const s of [-1,1]){const frame=new THREE.Mesh(sled,M.black);frame.position.x=s*.205;chair.add(frame)}
     B(chair,.424,.028,.028,0,.028,.197,M.black);
     chair.position.set(x,0,z);chair.rotation.y=Math.PI+side*.50;scene.add(chair);
     addCollider(x-.27,z-.27,x+.27,z+.27);
   }
 }
}
lockerBank(WSN2,[692,1530],2.14,'F',true);
lockerBank(WSN2,[1004.5,1530],2.24,'G',true);
WSN2.put(doorObj({leaf:oak3,frame:M.black}),tOf(WSN2,[1033,1530]));WSN2.put(doorObj({leaf:oak3,frame:M.bronze,hinge:'r'}),tOf(WSN2,[1098,1530]));
WSN2.put(signObj(plaqueTex('Classroom','CBA 4.344',256,140),.3,.165),tOf(WSN2,[1044,1530]),1.55,.012);projSign(WSN2,[1044,1530],'4.344');
benchAt(WSN2,[1060,1530],1.16);benchAt(WSN2,[1080,1530],1.16);
// south corridor, south side: 4.336-4.346 with benches and a chair
classDoor(WSS,[662,1572],'4.336');projSign(WSS,[670,1572],'4.336');
classDoor(WSS,[698,1572],'4.338');projSign(WSS,[706,1572],'4.338');benchAt(WSS,[735,1572]);chairAt(752,1566,0);
classDoor(WSS,[800,1572],'4.340');projSign(WSS,[808,1572],'4.340');classDoor(WSS,[882,1572],'4.340',{hinge:'r',plaqueSide:-1});
classDoor(WSS,[920,1572],'4.342');projSign(WSS,[928,1572],'4.342');
classDoor(WSS,[1020,1572],'4.346',{hinge:'r',frame:M.black});projSign(WSS,[1028,1572],'4.346');
benchAt(WSS,[850,1572]);
// a wall clock over the south corridor
{const [c,x]=cvs(128,128);x.fillStyle='#f4efe0';x.beginPath();x.arc(64,64,60,0,7);x.fill();x.fillStyle='#111';x.font='700 15px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=1;i<=12;i++){const a=i/12*Math.PI*2-Math.PI/2;x.fillText(i,64+Math.cos(a)*46,64+Math.sin(a)*46)}
 x.strokeStyle='#111';x.lineWidth=4;x.beginPath();x.moveTo(64,64);x.lineTo(64,24);x.moveTo(64,64);x.lineTo(96,64);x.stroke();
 const t=tex(c),g=grp();const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.12,24),M.black);rim.rotation.x=Math.PI/2;g.add(rim);for(const s_ of [-1,1]){const f=plane(.42,.42,basic(t));f.position.z=s_*.062;if(s_<0)f.rotation.y=Math.PI;g.add(f)}
 g.position.set(X(925),H-.55,Z(1560));g.rotation.y=Math.PI/2;scene.add(g);}

// ---------- Ford Career Center 4.114: curved storefront and two walk-through entrances ----------
const [fordX,fordZ]=V(westWingPlan([1030,822]));
const FC={x:fordX,z:fordZ,r:148*S},D2R=Math.PI/180;
const radialPoint=(x,z,r,a)=>[x+Math.cos(a*D2R)*r,z+Math.sin(a*D2R)*r];
const A_S=Math.acos(Math.cos(65*D2R)+FORD_EAST_EXTENSION*S/FC.r)/D2R,A_T=111;
const fordWestStretch=1-FORD_WEST_EXTENSION*S/(FC.r*Math.cos(A_T*D2R));
function fordFrontPoint(r,a){
  const [x,z]=radialPoint(0,0,r,a);
  return [x+Math.min(0,x)*(fordWestStretch-1),z];
}
function fordFrontAngles(start,end,spacing){
  const east=Math.round((90-start)/spacing),west=Math.round((end-90)*fordWestStretch/spacing);
  return [...Array.from({length:east},(_,i)=>start+(90-start)*i/east),
    ...Array.from({length:west+1},(_,i)=>90+(end-90)*i/west)];
}
const FORD_ARC=fordFrontAngles(A_S,A_T,2.875).map(a=>{
  const [x,z]=fordFrontPoint(FC.r,a);return [FC.x+x,FC.z+z];
});
const FORD_POLY_BACK=[FORD_WEST_BACK,[FORD_WEST_BACK[0],FORD_HALL_END],[FORD_CORE_LEFT,FORD_HALL_END],
  [FORD_CORE_LEFT,FORD_BACK_Z],[FORD_CORE_RIGHT,FORD_BACK_Z],[FORD_CORE_RIGHT,FORD_HALL_END],
  [FORD_RIGHT,FORD_HALL_END],[FORD_RIGHT,FORD_BACK_Z]].map(westWingPlan);
const FORDPOLY=[...FORD_POLY_BACK,FORD_AIM_CORNER,...FORD_ARC.map(planPoint),NRG_FRONT_RIGHT,westWingPlan(FORD_WEST_RETURN)];
const fordWall=(p,q,toward=westWingPlan([1030,1000]))=>wall(planPoint(p),planPoint(q),toward);
const FORD_ENTRANCES=[
  ['west',fordWall(V(NRG_FRONT_RIGHT),FORD_ARC.at(-1)),1],
  ['east',fordWall(FORD_ARC[0],V(FORD_AIM_CORNER),westWingPlan(fordEastPlan([1150,990]))),-1]
];
const FORD_AISLE_NODES=[];
const FORD_ROOMS=[];
// Move the diagonal interview rooms and the outside wall behind them together.
const fordDiagonalBack=([x,z])=>[x-8,z+8];
const FORD_INTERIOR=[[918,817],[918,751],[884,717],[872,680],
  ...[[859,675],[835,648],[808,622],[781,594],[754,566],[728,540]].map(fordDiagonalBack),
  [696,531],[696,492],[748,492],[748,467],[1107,467],[1224,585],
  [1169,652],[1140,680],[1140,817]];
function seg3(p,q,h0,h1,t,mat,cam){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),ang=Math.atan2(q[1]-p[1],q[0]-p[0]);const m=new THREE.Mesh(new THREE.BoxGeometry(L+.02,h1-h0,t),mat);m.position.set((p[0]+q[0])/2,(h0+h1)/2,(p[1]+q[1])/2);m.rotation.y=-ang;scene.add(m);if(cam)camBlockers.push(m);return m}
{
 const oakTrim=std({map:oakTex,color:0xe3c7a2,roughness:.57});
 const raisedOak=std({map:oakTex,color:0x855e44,roughness:.58});
 const frame=std({color:0x0e1012,roughness:.66});
 const storefrontGlass=M.glass.clone();
 storefrontGlass.color.set(0xc0c8c2);storefrontGlass.opacity=.11;
 for(let i=0;i<FORD_ARC.length-1;i++){
   const p=FORD_ARC[i],q=FORD_ARC[i+1],front=fordWall(p,q),w=front.L;
   seg3(p,q,0,.81,.21,oakTrim,true);
   seg3(p,q,.015,.08,.26,oakTrim);
   seg3(p,q,.088,.117,.246,oakTrim);
   seg3(p,q,.767,.795,.245,oakTrim);
   seg3(p,q,.795,.838,.28,oakTrim);
   seg3(p,q,2.075,2.123,.077,frame);
   seg3(p,q,2.698,H,.16,frame,true);
   segs.push({ax:p[0],az:p[1],bx:q[0],bz:q[1],h:.116});
   const bay=grp();
   B(bay,w-.087,.566,.023,0,.443,.112,M.fordDark);
   B(bay,w-.135,.500,.026,0,.443,.127,raisedOak);
   const glass=plane(w,1.86,storefrontGlass);glass.position.set(0,1.768,0);bay.add(glass);
   camBlockers.push(glass);
   B(bay,.012,1.862,.015,-w/2,1.768,.005,frame);
   front.put(bay,.5);
 }

 // The center leaves swing independently of the solid jambs and sidelights.
 const silver=std({color:0xcbcaca,roughness:.45,metalness:.25});
 for(const [side,entry,columnSide] of FORD_ENTRANCES){
   const width=entry.L,leafWidth=.90,sideWidth=width/2-leafWidth,h=2.69,portal=grp();
   portal.name='Ford '+side+' entrance';
   B(portal,width+.04,H-h,.12,0,(H+h)/2,0,frame);
   const leaves=[];
   for(const s of [-1,1]){
     const x=s*leafWidth/2,sidelightX=s*(width/2-sideWidth/2);
     const hinge=grp();hinge.name='Ford '+side+' entrance hinge';portal.add(hinge);
     const pane=plane(leafWidth-.188,2.37,storefrontGlass);
     pane.position.set(x+s*.055,1.33,0);pane.name='Ford door glass';hinge.add(pane);camBlockers.push(pane);
     B(hinge,.078,h,.066,s*(leafWidth-.037),h/2,0,frame);
     B(hinge,.107,h,.066,s*.059,h/2,0,frame);
     B(hinge,.099,h,.012,s*.122,h/2,.039,silver);
     B(hinge,leafWidth-.018,.141,.066,x,.0705,0,frame);
     B(hinge,leafWidth-.018,.180,.066,x,h-.09,0,frame);
     B(hinge,leafWidth-.151,.046,.066,x+s*.057,1.985,0,frame);
     const pull=new THREE.CatmullRomCurve3([
       [.143,.76,.069],[.236,.91,.118],[.258,1.10,.142],[.218,1.31,.12],[.143,1.44,.069]
     ].map(([dx,y,z])=>new THREE.Vector3(s*dx,y,z)));
     hinge.add(new THREE.Mesh(new THREE.TubeGeometry(pull,16,.016,8,false),silver));
     const offset=new THREE.Vector3(s*(leafWidth-.04),0,0);
     hinge.position.copy(offset);
     for(const part of hinge.children)part.position.sub(offset);
     leaves.push({hinge,side:s});
     const fixed=plane(sideWidth-.026,2.37,storefrontGlass);
     fixed.position.set(sidelightX,1.33,0);portal.add(fixed);camBlockers.push(fixed);
     B(portal,sideWidth,.135,.08,sidelightX,.0675,0,frame);
     B(portal,sideWidth,.046,.073,sidelightX,1.985,0,frame);
     B(portal,sideWidth,.18,.08,sidelightX,h-.09,0,frame);
     B(portal,.045,h,.09,s*(width/2-.023),h/2,0,frame);
   }
   B(leaves[1].hinge,.036,.067,.027,.035-leaves[1].hinge.position.x,.936,.043,M.steel);
   const columnX=columnSide*(width/2+.025);
   const pier=B(portal,.40,H,.40,columnX,H/2,0,M.wall);
   camBlockers.push(pier);
   B(portal,.24,2.03,.026,columnX,1.791,.211,raisedOak);
   B(portal,.43,.064,.435,columnX,2.856,.013,M.wall);
   B(portal,.414,.7,.42,columnX,.382,.018,oakTrim);
   B(portal,.276,.505,.029,columnX,.391,.235,raisedOak);
   for(const y of [.065,.128,.713,.758])B(portal,.46,.045,.45,columnX,y,.023,oakTrim);
   const plaque=signObj(plaqueTex('4.114','',128,200),.093,.177);
   plaque.position.set(columnX-columnSide*.151,1.49,.208);portal.add(plaque);
   entry.put(portal,.5);
   swingDoors.add(portal,leafWidth*2,leaves);

   const innerEnd=columnSide>0?1:0;
   for(const [start,end] of [[0,sideWidth/width],[1-sideWidth/width,1]]){
     const a=entry.at(start),b=entry.at(end);
     segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h:.06});
   }
   const [cx,cz]=entry.at(innerEnd);
   addCollider(cx-.17,cz-.17,cx+.17,cz+.17);
 }
 const [c,x]=cvs(128,128);
 x.fillStyle='#625953';x.fillRect(0,0,128,128);
 x.fillStyle='rgba(42,33,31,.08)';x.fillRect(0,0,64,64);x.fillRect(64,64,64,64);
 for(let i=0;i<4600;i++){
   x.fillStyle=i%3?'rgba(207,194,176,.13)':'rgba(34,31,31,.18)';
   x.fillRect(i*97%128,(i*131+Math.floor(i/128)*17)%128,1+i%3,1);
 }
 const carpetTex=tex(c,true);carpetTex.repeat.set(1.12,1.12);
 const carpet=new THREE.ShapeGeometry(shapeOf(FORDPOLY));
 carpet.rotateX(-Math.PI/2);carpet.translate(0,.009,0);
 const fordFloor=new THREE.Mesh(carpet,std({map:carpetTex,roughness:.88}));
 fordFloor.name='Ford lobby and passage carpet';scene.add(fordFloor);
 const ceiling=new THREE.ShapeGeometry(shapeOf(FORDPOLY,true));
 ceiling.rotateX(Math.PI/2);ceiling.translate(0,H-.004,0);scene.add(new THREE.Mesh(ceiling,M.ceil));
 const interviewFloor=new THREE.ShapeGeometry(shapeOf(FORD_INTERIOR));
 interviewFloor.rotateX(-Math.PI/2);interviewFloor.translate(0,.009,0);
 scene.add(new THREE.Mesh(interviewFloor,fordFloor.material));
 const interviewCeiling=new THREE.ShapeGeometry(shapeOf(FORD_INTERIOR,true));
 interviewCeiling.rotateX(Math.PI/2);interviewCeiling.translate(0,H-.004,0);
 scene.add(new THREE.Mesh(interviewCeiling,M.ceil));
}
// Ford reception and the two passages around the service core.
{
 const plaster=std({color:0xb7ad9d,roughness:.86});
 const casing=std({color:0xd2c8b7,roughness:.72});
 const joinery=std({map:oakTex,color:0x653c28,roughness:.54});
 const [stoneCanvas,sc]=cvs(192,192);
 sc.fillStyle='#af9173';sc.fillRect(0,0,192,192);
 const grain=['#5e5149','#7c695a','#d5bc98','#ecd7b9'];
 for(let i=0;i<11000;i++){
   sc.fillStyle=grain[Math.floor(i/13)%grain.length];
   sc.fillRect((i*97+Math.floor(i/192)*19)%192,(i*53+Math.floor(i/192)*11)%192,1+i%3,1+(i>>3)%3);
 }
 const stoneMap=tex(stoneCanvas,true);stoneMap.repeat.set(1.6,1.6);
 const stone=std({map:stoneMap,roughness:.44});
 const leather=std({color:0x4d3e3a,roughness:.50});
 const ivory=std({color:0xb6ada2,roughness:.56});
 const blue=std({color:0x254258,roughness:.56});
 const bronze=std({color:0x4b2b20,roughness:.49,metalness:.13});
 const glass=std({color:0xbfd2ca,roughness:.26,metalness:.10,transparent:true,opacity:.24,depthWrite:false});

 function guard(a,b,h=.05){segs.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],h});}
 function guardOutline(points){
   points.forEach((p,i)=>guard(p,points[(i+1)%points.length]));
 }
 function put(g,point,yaw=0){
   const [x,z]=V(westWingPlan(point));g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);
 }
 function furniture(g,point,yaw,width,depth){
   put(g,point,yaw);
   const c=Math.cos(yaw),s=Math.sin(yaw);
   guardOutline([[-width,-depth],[width,-depth],[width,depth],[-width,depth]].map(([x,z])=>
     [g.position.x+(c*x+s*z)/2,g.position.z+(-s*x+c*z)/2]));
 }
 function arcOutline(inner,outer,start,end,count,point=(r,a)=>radialPoint(0,0,r,a)){
   const points=(radius,a,b)=>Array.from({length:count+1},(_,i)=>point(radius,a+(b-a)*i/count));
   return [...points(outer,start,end),...points(inner,end,start)];
 }
 function arcBand(group,inner,outer,start,end,bottom,top,mat,count=18,point){
   const outline=arcOutline(inner,outer,start,end,count,point),shape=new THREE.Shape();
   outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
   const geometry=new THREE.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false});
   geometry.rotateX(-Math.PI/2).translate(0,bottom,0);
   const mesh=new THREE.Mesh(geometry,mat);group.add(mesh);return mesh;
 }
 function cappedWall(a,b){
   const p=V(westWingPlan(a)),q=V(westWingPlan(b));
   seg3(p,q,0,H,.16,plaster,true);
   seg3(p,q,0,.09,.186,casing);
   guard(p,q,.08);
 }
 solid([[FORD_CORE_LEFT,FORD_HALL_END],[FORD_CORE_RIGHT,FORD_HALL_END],
   [FORD_CORE_RIGHT,FORD_BACK_Z],[FORD_CORE_LEFT,FORD_BACK_Z]].map(westWingPlan),plaster,{trim:false});
 cappedWall([FORD_WEST_BACK[0],FORD_HALL_END],FORD_WEST_BACK);
 cappedWall([FORD_RIGHT,FORD_HALL_END],[FORD_RIGHT,850]);
 function fordArch(name,face){
   const arch=grp(),half=face.L/2,opening=.81,spring=2.02,rise=.30;
   arch.name='Ford '+name+' interior arch';
   const outline=new THREE.Shape();
   outline.moveTo(-half,0);outline.lineTo(-opening,0);outline.lineTo(-opening,spring);
   outline.absellipse(0,spring,opening,rise,Math.PI,0,true);
   outline.lineTo(opening,0);outline.lineTo(half,0);outline.lineTo(half,H);outline.lineTo(-half,H);outline.closePath();
   const archGeo=new THREE.ExtrudeGeometry(outline,{depth:.22,bevelEnabled:false,curveSegments:24});
   archGeo.translate(0,0,-.17);
   const surround=new THREE.Mesh(archGeo,plaster);arch.add(surround);camBlockers.push(surround);
   const trim=new THREE.Shape();
   trim.moveTo(-opening-.052,0);trim.lineTo(-opening-.052,spring);
   trim.absellipse(0,spring,opening+.052,rise+.052,Math.PI,0,true);
   trim.lineTo(opening+.052,0);trim.lineTo(opening,0);trim.lineTo(opening,spring);
   trim.absellipse(0,spring,opening,rise,0,Math.PI,false);
   trim.lineTo(-opening,0);trim.closePath();
   const archTrim=new THREE.Mesh(new THREE.ShapeGeometry(trim,16),casing);
   archTrim.position.z=.054;arch.add(archTrim);
   const archWood=new THREE.Shape();
   archWood.moveTo(-opening,spring);archWood.absellipse(0,spring,opening,rise,Math.PI,0,true);archWood.closePath();
   const soffitGeo=new THREE.ExtrudeGeometry(archWood,{depth:.203,bevelEnabled:false,curveSegments:24});
   soffitGeo.translate(0,0,-.184);arch.add(new THREE.Mesh(soffitGeo,joinery));
   const star=new THREE.Shape();
   for(let i=0;i<10;i++){
     const a=Math.PI/2+i*Math.PI/5,r=i%2?.072:.153;
     i?star.lineTo(r*Math.cos(a),r*Math.sin(a)):star.moveTo(0,r);
   }
   star.closePath();
   for(const side of [-1,1]){
     const x=side*(opening+(half-opening)/2),pier=half-opening;
     B(arch,pier,.68,.27,x,.34,-.035,joinery);
     B(arch,pier-.085,.47,.028,x,.338,.111,M.fordDark);
     for(const y of [.064,.658])B(arch,pier+.018,.062,.30,x,y,-.035,M.oak);
     B(arch,.035,1.33,.232,side*(opening+.025),1.366,-.047,joinery);
     const medallion=new THREE.Mesh(new THREE.CircleGeometry(.196,24),casing);
     medallion.position.set(x,2.47,.057);arch.add(medallion);
     const emblem=new THREE.Mesh(new THREE.ShapeGeometry(star),plaster);
     emblem.position.set(x,2.47,.06);arch.add(emblem);
     const puck=new THREE.Mesh(new THREE.CylinderGeometry(.091,.091,.017,18),M.light);
     puck.position.set(side*.68,spring-.006,-.075);arch.add(puck);
   }
   face.put(arch,.5);
   const gap=opening/face.L;
   guard(face.at(0),face.at(.5-gap),.065);guard(face.at(.5+gap),face.at(1),.065);
 }
 for(const [name,left,right] of [['west',FORD_WEST_BACK[0],FORD_CORE_LEFT],['east',FORD_CORE_RIGHT,FORD_RIGHT]]){
   const face=wall(westWingPlan([left,FORD_BACK_Z]),westWingPlan([right,FORD_BACK_Z]),westWingPlan([1030,900]));
   fordArch(name,face);
   const mid=(left+right)/2;
   FORD_AISLE_NODES.push(...[[mid,874],[mid,841]].map(p=>V(westWingPlan(p))));
   lightPanelLater.push([...westWingPlan([mid,841]),H-.014,0]);
 }

 // Read the interview wing from the plan, from the AIM-side corridor around the rear cross hall.
 const roomLayouts=[];
 function interviewRoom(id,x0,z0,x1,z1,door,t=.5){
   roomLayouts.push({id,pts:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],door,t});
 }
 for(const [upper,lower,x0,x1] of [['CB','CA',949,988],['CD','CC',988,1027],
   ['CF','CE',1027,1069],['CH','CG',1069,1108]]){
   interviewRoom(upper,x0,590,x1,635,2,x0%2?.34:.64);
   interviewRoom(lower,x0,662,x1,705,0,x0%2?.64:.34);
 }
 for(const [row,from,front,z0,z1] of [
   [['DG','DH','EB','ED','EF','EH','EK','EM','EP'],754,2,468,512],
   [['EA','EC','EE','EG','EJ','EL','EN'],832,0,546,590]
 ]){
   row.forEach((id,i)=>interviewRoom(id,from+i*39+(id==='DG'?3:0),z0,from+(i+1)*39,z1,front,i%2?.66:.34));
 }
 for(const [id,x0,z0,x1,z1,door,t] of [
   ['AA',949,747,988,790,3,.36],['AB',949,705,988,747,3,.38],
   ['FG',1069,747,1108,790,1,.64],['FF',1069,705,1108,747,1,.62],
   ['AE',877,623,918,663,1,.63]
 ])interviewRoom(id,x0,z0,x1,z1,door,t);
 for(const [id,pts,door,t] of [
   ['AC',[[884,708],[918,708],[918,750],[884,717]],1,.47],
   ['AD',[[872,666],[918,666],[918,706],[899,706],[872,680]],1,.62],
   ['DA',[[836,649],[853,623],[876,623],[876,658],[859,675]],1,.50],
   ['DB',[[809,622],[833,598],[850,622],[835,648]],1,.48],
   ['DC',[[782,595],[806,571],[832,597],[808,622]],1,.28],
   ['DD',[[755,567],[779,543],[805,569],[781,594]],1,.46],
   ['DE',[[728,540],[754,525],[778,542],[754,566]],1,.48],
   ['DF',[[696,496],[729,496],[746,516],[726,537],[696,531]],1,.57],
   ['FA',[[1107,467],[1144,506],[1129,518],[1107,512]],2,.48],
   ['FB',[[1129,518],[1144,506],[1181,543],[1148,576],[1129,560]],3,.50],
   ['FC',[[1150,576],[1183,544],[1224,585],[1191,616]],3,.69],
   ['FD',[[1143,619],[1161,601],[1191,625],[1170,649],[1143,625]],0,.49],
   ['FE',[[1140,630],[1168,653],[1140,680]],2,.56]
 ])roomLayouts.push({id,pts:/^D[A-E]$/.test(id)?pts.map(fordDiagonalBack):pts,door,t});

 const boundary=(a,b,h=.06)=>{
   if(Math.hypot(b[0]-a[0],b[1]-a[1])<.007)return;
   seg3(a,b,0,H,h*2,plaster,true);
   seg3(a,b,0,.084,h*2+.027,casing);
   guard(a,b,h);
 };
 FORD_INTERIOR.slice(0,-1).forEach((p,i)=>boundary(V(p),V(FORD_INTERIOR[i+1]),.083));
 solid([[988,705],[1069,705],[1069,790],[988,790]],plaster);
 const frame=std({color:0x171718,roughness:.51});
 const bronzeGlass=std({color:0x5c514a,transparent:true,opacity:.30,roughness:.23,side:THREE.DoubleSide,depthWrite:false});
 const [ribbedCanvas,rc]=cvs(64,64),ribShades=['#a7a6a1','#c0bfb5','#605d53','#7e796d'];
 for(let x=0;x<64;x++){rc.fillStyle=ribShades[x%4];rc.fillRect(x,0,1,64);}
 const ribbedGlass=std({map:tex(ribbedCanvas),transparent:true,opacity:.57,roughness:.50,side:THREE.DoubleSide,depthWrite:false});
 const doorWood=std({map:oakTex,color:0x8a4c32,roughness:.67});
 const chairBlue=std({color:0x556d82,roughness:.77});
 const doorClear=1.28;
 const windowDoor=grp(),interviewLeaf=grp(),interviewHinge=-.598;
 interviewLeaf.name='Ford interview hinge';interviewLeaf.position.x=interviewHinge;windowDoor.add(interviewLeaf);
 B(interviewLeaf,.91,2.1,.053,-.143-interviewHinge,1.07,-.017,doorWood);
 for(const x of [-.609,.325,.601])B(windowDoor,.058,2.66,.092,x,1.33,0,frame);
 for(const y of [2.167,2.633])B(windowDoor,1.24,.06,.092,0,y,0,frame);
 const sideGlass=plane(.215,.99,bronzeGlass);sideGlass.position.set(.467,1.633,-.005);windowDoor.add(sideGlass);
 const flutedGlass=plane(.215,1.08,ribbedGlass);flutedGlass.position.set(.467,.565,-.007);windowDoor.add(flutedGlass);
 B(windowDoor,.235,.044,.081,.467,1.124,.004,frame);
 const transom=plane(1.16,.423,bronzeGlass);transom.position.set(0,2.406,-.005);windowDoor.add(transom);
 B(interviewLeaf,.035,.052,.045,.239-interviewHinge,1.035,.028,M.brushed);
 B(interviewLeaf,.111,.024,.033,.195-interviewHinge,1.035,.060,M.brushed);
 B(windowDoor,1.24,.014,.11,0,.008,0,M.brushed);

 function sittingChair(group,x,z,yaw){
   const chair=grp();chair.position.set(x,0,z);chair.rotation.y=yaw;group.add(chair);
   B(chair,.410,.049,.383,0,.441,0,chairBlue);
   B(chair,.402,.289,.061,0,.660,-.161,ivory).rotation.x=-.12;
   for(const a of [-.168,.168])for(const b of [-.145,.148]){
     B(chair,.023,.425,.024,a,.215,b,M.brushed).rotation.z=-a*.5;
   }
 }
 function roundSeating(group,r,count,distance){
   const top=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.040,28),ivory);
   top.position.y=.714;group.add(top);
   B(group,.057,.69,.052,0,.346,0,M.brushed);
   for(const y of [0,Math.PI/2])B(group,r*1.52,.032,.052,0,.046,0,M.brushed).rotation.y=y;
   for(let i=0;i<count;i++){
     const a=i*360/count+45,[x,z]=radialPoint(0,0,distance,a);
     sittingChair(group,x,z,-(a+90)*D2R);
   }
 }
 const furnishings=grp();furnishings.name='Ford interview table and chairs';
 const deskShape=new THREE.Shape();
 deskShape.moveTo(-.65,-.26);deskShape.lineTo(.39,-.26);
 deskShape.quadraticCurveTo(.73,-.26,.73,0);deskShape.quadraticCurveTo(.73,.31,.39,.31);
 deskShape.lineTo(-.65,.31);deskShape.closePath();
 const deskGeo=new THREE.ExtrudeGeometry(deskShape,{depth:.04,bevelEnabled:false,curveSegments:12});
 deskGeo.rotateX(-Math.PI/2).translate(0,.712,0);furnishings.add(new THREE.Mesh(deskGeo,ivory));
 for(const [x,z] of [[-.54,-.20],[-.54,.19],[.51,0]])B(furnishings,.045,.71,.044,x,.36,z,M.black);
 for(const [x,z,yaw] of [[-.17,-.55,0],[.56,.47,Math.PI*1.13]]){
   const chair=grp();chair.position.set(x,0,z);chair.rotation.y=yaw;furnishings.add(chair);
   B(chair,.425,.073,.416,0,.459,0,M.dark);
   B(chair,.414,.337,.075,0,.684,-.169,M.black).rotation.x=-.145;
   B(chair,.049,.42,.049,0,.217,0,M.black);
   for(const side of [-1,1]){
     B(chair,.032,.171,.041,side*.213,.538,-.025,M.black);
     B(chair,.048,.031,.226,side*.221,.618,.015,M.dark);
   }
   for(const a of [0,Math.PI/3,-Math.PI/3])B(chair,.419,.045,.038,0,.033,0,M.dark).rotation.y=a;
 }

 // Sponsor cards pair the interview sequence number with the room plaque seen in the walkthrough.
 const interviewSponsors={AC:[3,'EDS'],AD:[4,'PricewaterhouseCoopers'],DB:[6,'JCPenney'],DC:[7,'Freescale|Semiconductor',-1],
   DD:[8,'USAA'],DF:[10,'Wells Fargo',-1],DG:[11,'JPMorgan Chase'],DH:[12,'ExxonMobil',-1],
   EB:[13,'Dow'],EA:[14,'AIM Investments',-1],EE:[18,'Neiman Marcus',-1],EM:[23,'The Saltzman Family',-1],
   FC:[28,'Macy’s'],FD:[29,'Duke Energy'],CD:[32,'ConocoPhillips'],CB:[33,'NRG',-1],CA:[34,'Citi'],
   FF:[38,'Altria Group|Distribution Company'],FG:[39,'P&G']};
 const [horn,hs]=cvs(128,62);
 hs.fillStyle='#fcf1d8';hs.beginPath();hs.moveTo(5,9);hs.quadraticCurveTo(27,6,49,24);
 hs.quadraticCurveTo(64,21,79,24);hs.quadraticCurveTo(101,6,123,9);hs.quadraticCurveTo(103,17,83,35);
 hs.lineTo(76,36);hs.quadraticCurveTo(77,45,69,50);hs.lineTo(68,58);hs.lineTo(60,58);hs.lineTo(59,50);
 hs.quadraticCurveTo(51,45,52,36);hs.lineTo(45,35);hs.quadraticCurveTo(25,17,5,9);hs.fill();
 const hornMaterial=basic(tex(horn),{transparent:true,depthWrite:false});
 function sponsorCard(number,title,mirror){
   const [c,x]=cvs(288,288);
   x.fillStyle='#c6cecf';x.fillRect(0,0,288,288);
   x.fillStyle='#252b2c';x.textAlign='center';x.textBaseline='middle';
   title.split('|').forEach((line,i)=>{
     fitText(x,line,270,43,700,'Georgia,serif');x.fillText(line,144,86+i*45);
   });
   x.font='700 72px '+SIGNF;x.fillText(number,52,230);
   x.font='700 16px '+SIGNF;x.fillText('In Recognition of Their',179,221);x.fillText('Generous Contributions',179,242);
   const card=signObj(tex(c),.208,.242);card.name='Ford sponsor '+title.replace('|',' ');
   card.position.set(.467,1.269,.012);card.scale.x=mirror;
   return card;
 }
 const builtWalls=new Set();
 for(const {id,pts,door,t} of roomLayouts){
   const center=pts.reduce(([x,z],p)=>[x+p[0]/pts.length,z+p[1]/pts.length],[0,0]);
   const a=pts[door],b=pts[(door+1)%pts.length];
   const middle=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   const face=wall(a,b,[2*middle[0]-center[0],2*middle[1]-center[1]]);
   const halfOpening=doorClear/(2*face.L);
   for(let i=0;i<pts.length;i++){
     if(i===door){
       boundary(face.a,face.at(t-halfOpening));boundary(face.at(t+halfOpening),face.b);
     }else{
       const p=pts[i],q=pts[(i+1)%pts.length],key=[p.join(','),q.join(',')].sort().join('|');
       if(!builtWalls.has(key)){boundary(V(p),V(q));builtWalls.add(key);}
     }
   }
   const sponsor=interviewSponsors[id],mirror=sponsor?.[2]||1;
   const portal=windowDoor.clone();portal.name='Ford 4.114'+id+' door';portal.scale.x=mirror;
   B(portal,doorClear,H-2.66,.12,0,(H+2.66)/2,-.044,plaster);
   const roomNumber=signObj(plaqueTex('4.114'+id,'INTERVIEW ROOM',180,266),.152,.216);
   roomNumber.position.set(.75,1.468,.082);roomNumber.scale.x=mirror;portal.add(roomNumber);
   const emblem=plane(.126,.061,hornMaterial);emblem.position.set(.75,1.632,.080);portal.add(emblem);
   const sequence=sponsor?.[0]||({EK:21,FB:27}[id]);
   if(sequence){
     const [c,x]=cvs(128,64);x.fillStyle='#f4f3ec';x.fillRect(0,0,128,64);
     x.fillStyle='#37332d';x.font='36px Georgia,serif';x.textAlign='center';x.fillText(sequence,64,44);
     const slip=signObj(tex(c),.154,.070);slip.position.set(.75,1.323,.088);slip.scale.x=mirror;portal.add(slip);
     B(portal,.162,.013,.015,.75,1.283,.083,M.brushed);
   }
   if(sponsor)portal.add(sponsorCard(sponsor[0],sponsor[1],mirror));
   face.put(portal,t);
   swingDoors.add(portal,.91,[{hinge:portal.getObjectByName(interviewLeaf.name),side:-1}],-.143);
   const doorAxis=mirror*.143/face.L;
   guard(face.at(t-mirror*halfOpening),face.at(t-mirror*.322/face.L),.036);
   const inside=planPoint(face.at(t+doorAxis,-.38));
   const approach=planPoint(face.at(t+doorAxis,id==='DF'?.71:.85));
   FORD_ROOMS.push({number:'4.114'+id,pts,approach,inside,sponsor:sponsor?.[1].replace('|',' ')});
   FORD_AISLE_NODES.push(V(approach));
   if(id!=='FA'&&id!=='FE'){
     const table=furnishings.clone();
     const [cx,cz]=V(center),tx=cx-face.nx*.26,tz=cz-face.nz*.26;
     table.position.set(tx,0,tz);table.rotation.y=face.rot;scene.add(table);
     addCollider(tx-.35,tz-.35,tx+.35,tz+.35);
     lightPanelLater.push([...center,H-.014,0]);
     if(pts.length===4){
       const rear=(door+2)%4,innerWall=wall(pts[rear],pts[(rear+1)%4],center);
       const board=grp();
       B(board,.94,.52,.024,0,0,0,M.brushed);
       B(board,.914,.496,.012,0,0,.016,ivory);
       B(board,.86,.019,.064,0,-.254,.024,M.brushed);
       innerWall.put(board,.52,1.51,.071);
     }
   }
 }

 for(const [l,r,side] of [[918,949,'west'],[1108,1140,'east']]){
   const archPositions=side==='west'?[797,752,708,670]:[797,752,708,670,615];
   for(const z of archPositions){
     fordArch(side+' corridor '+z,wall([l,z],[r,z],[(l+r)/2,z+1]));
     const center=(l+r)/2;
     lightPanelLater.push([center,z-11,H-.014,0]);
     FORD_AISLE_NODES.push(V([center,z]));
   }
 }
 // Leave the center of the cross hall clear at the waiting area.
 const waiting=grp();waiting.name='Ford interview waiting table';
 roundSeating(waiting,.48,4,.652);
 waiting.scale.setScalar(.82);
 furniture(waiting,[897,600],0,1.34,1.34);
 for(const [x,z,yaw] of [[922,767,Math.PI/2],[1136,770,-Math.PI/2],[1136,718,-Math.PI/2],[912,569,0]]){
   const bench=grp();bench.name='Ford upholstered hallway bench';
   B(bench,1.025,.099,.36,0,.445,0,ivory);
   for(const dx of [-.43,.43])for(const dz of [-.133,.133])B(bench,.043,.39,.044,dx,.196,dz,joinery);
   furniture(bench,[x+12,z],yaw,1.03,.37);
 }
 const coatRack=grp();coatRack.name='Ford coat cubbies';
 for(const x of [-.50,-.17,.17,.50])B(coatRack,.025,.39,.283,x,1.99,.141,casing);
 for(const y of [1.805,2.175])B(coatRack,1.023,.028,.29,0,y,.142,casing);
 B(coatRack,1.024,.387,.019,0,1.99,.026,casing);
 B(coatRack,.956,.022,.023,0,1.717,.20,M.brushed);
 for(const x of [-.31,.18,.34]){
   const hanger=grp();hanger.position.set(x,1.663,.203);hanger.rotation.y=Math.PI/2;coatRack.add(hanger);
   for(const s of [-1,1])B(hanger,.151,.013,.019,.055*s,-.061,0,M.fordDark).rotation.z=s*-.39;
   B(hanger,.248,.013,.019,0,-.083,0,M.fordDark);
 }
 wall([918,832],[918,850],[934,840]).put(coatRack,.5,0,.087);
 const frameMap=grp();frameMap.name='Ford framed hallway directory';
 B(frameMap,.71,.86,.038,0,0,0,M.fordDark);
 const mapPanel=signObj(directoryTexture(400,452),.667,.814);
 mapPanel.position.z=.024;frameMap.add(mapPanel);
 wall([1140,826],[1140,850],[1121,838]).put(frameMap,.50,1.54,.093);
 const northExit=windowDoor.clone();northExit.name='Ford rear exit doors';
 const exitFace=wall([748,469],[748,492],[767,482]);
 exitFace.put(northExit,.52);
 exitFace.put(signObj(exitTex,.255,.125),.52,2.63,.062);
 guard(exitFace.a,exitFace.b);
 for(const p of [[933,804],[1100,804],[1030,804],[1124,804],[933,651],[1015,650],[1120,651],
   [1122,585],[1135,598],[1117,559],[1117,532],[1060,528],[984,528],[906,529],[825,530],
   [769,535],[764,519],[757,518],[751.5,514],[749,508],[738,540],[794,578],
   [823,555],[824,591],[833,600],[851,608],
   [923,616],[908,616],[880,616],[868,616],[864,606]]){
   FORD_AISLE_NODES.push(V(p));
 }
 for(const [x,z] of [[930,526],[856,531],[795,536],[745,515],[1080,529],[1130,541],[1119,597],[1000,648],[1005,807]]){
   lightPanelLater.push([x,z,H-.015,0]);
 }

 const back=wall(westWingPlan([FORD_CORE_LEFT,FORD_BACK_Z]),westWingPlan([FORD_CORE_RIGHT,FORD_BACK_Z]),westWingPlan([1030,900]));
 const [wallCanvas,wc]=cvs(1024,426);
 for(let i=0;i<7;i++){
   wc.fillStyle=i%2?'#9b8d7d':'#e8d5aa';wc.fillRect(0,i*61,1024,61);
   wc.fillStyle='#6e5e4c';wc.fillRect(0,i*61+59,1024,2);
 }
 const wash=wc.createLinearGradient(0,0,0,180);
 wash.addColorStop(0,'rgba(255,231,177,.68)');wash.addColorStop(1,'rgba(255,231,177,0)');
 wc.fillStyle=wash;wc.fillRect(0,0,1024,180);
 wc.fillStyle='#342d24';wc.font='700 54px Georgia,serif';wc.textAlign='center';
 wc.shadowColor='#67523b';wc.shadowOffsetY=2;wc.fillText('FORD CAREER CENTER',512,114);wc.shadowOffsetY=0;
 wc.fillStyle='#748e8a';wc.beginPath();wc.arc(512,256,85,0,2*Math.PI);wc.fill();
 wc.strokeStyle='#a9c0b6';wc.lineWidth=5;wc.beginPath();wc.arc(512,256,76,0,2*Math.PI);wc.stroke();
 wc.fillStyle='#46615e';wc.beginPath();wc.moveTo(484,223);wc.lineTo(540,223);wc.lineTo(537,262);
 wc.quadraticCurveTo(532,280,512,289);wc.quadraticCurveTo(491,280,487,262);wc.fill();
 wc.fillStyle='#c7d6c7';wc.font='700 36px Georgia,serif';wc.fillText('★',512,262);
 wc.font='700 17px Georgia,serif';wc.fillText('THE UNIVERSITY OF TEXAS',512,204);wc.fillText('AT AUSTIN',512,313);
 const deskAlignment=tOf(back,westWingPlan([1030,FORD_BACK_Z]));
 back.put(plane(4.61,1.82,std({map:tex(wallCanvas),roughness:.52,emissive:0x231508})),deskAlignment,1.81,.013);
 const millwork=grp();millwork.name='Ford reception credenza';
 B(millwork,back.L,.79,.38,0,.395,.16,joinery);
 const millworkBays=Math.round(back.L/.84),bayWidth=back.L/millworkBays;
 for(let i=0;i<millworkBays;i++){
   const x=(i+.5)*bayWidth-back.L/2;
   B(millwork,bayWidth-.15,.58,.022,x,.41,.365,M.fordDark);
   B(millwork,bayWidth-.24,.49,.024,x,.41,.379,joinery);
 }
 for(const y of [.075,.13,.774])B(millwork,back.L,.052,.43,0,y,.16,M.oak);
 B(millwork,back.L,.049,.46,0,.82,.16,stone);
 back.put(millwork,.5);
 guard(back.at(0,.37),back.at(1,.37));

 function plaquePanel(group,label,x,y,width,height,color='#234661'){
   const [c,cx]=cvs(256,102);
   cx.fillStyle='rgba(232,240,232,.82)';cx.fillRect(4,4,248,94);
   cx.fillStyle=color;fitText(cx,label,230,37,700,'Georgia,serif');cx.textAlign='center';
   cx.textBaseline='middle';cx.fillText(label,128,51);
   const plate=signObj(tex(c),width,height);plate.position.set(x,y,.055);group.add(plate);
   B(group,width+.038,height+.027,.024,x,y,.075,glass);
   for(const sx of [-1,1])for(const sy of [-1,1])B(group,.021,.021,.03,x+sx*width*.46,y+sy*height*.43,.086,M.brushed);
 }
 const sponsors=grp();sponsors.name='Ford sponsor glass displays';
 plaquePanel(sponsors,'Ford Motor Company Fund',0,2.04,1.14,.55,'#163b6c');
 for(const [text,x,y,color] of [['DELL',-.29,1.60,'#008566'],['nrg',.29,1.60,'#243947'],['SENSE',.29,1.24,'#1b407c']]){
   plaquePanel(sponsors,text,x,y,.46,.27,color);
 }
 back.put(sponsors,.096);
 const donors=grp();donors.name='Ford donor plaque grid';
 const names=['IBM','ExxonMobil','P&G','JCPenney','AT&T','KPMG','Dow','EDS','Verizon','Accenture','citi','DELUXE',
   'Macy’s','Wells Fargo','USAA','Neiman Marcus','D.R. Horton','nrg','Shell','H-E-B','Enterprise','FritoLay','AIM','SENSE',
   'Capital Group','ConocoPhillips','Microsoft','Duke Energy','Chevron','Phillips 66','Deloitte','American Airlines'];
 for(let i=0;i<names.length;i++){
   plaquePanel(donors,names[i],(i%4-1.5)*.302,2.43-Math.floor(i/4)*.189,.272,.157,
     ['#174c76','#1e4653','#a72c22','#354754'][i%4]);
 }
 for(const x of [-.63,-.325,-.02,.285,.59])B(donors,.012,1.56,.016,x,1.76,.065,M.brushed);
 back.put(donors,.904);

 // The reception counter is an arc with room to work behind it.
 const desk=grp();desk.name='Ford curved reception desk';
 const deskStart=53,deskEnd=127,deskOuter=3.64,deskInner=2.49;
 arcBand(desk,deskInner,deskOuter,deskStart,deskEnd,0,.102,M.fordDark);
 arcBand(desk,deskInner+.06,deskOuter-.05,deskStart,deskEnd,.102,.975,joinery);
 arcBand(desk,deskInner-.025,deskOuter+.05,deskStart,deskEnd,.948,1.033,M.oak);
 arcBand(desk,deskInner-.055,deskOuter+.095,deskStart-1,deskEnd+1,1.033,1.102,stone);
 for(let a=55;a<deskEnd-4;a+=8){
   arcBand(desk,deskOuter-.06,deskOuter-.025,a,a+6.5,.235,.888,M.fordDark,3);
   arcBand(desk,deskOuter-.028,deskOuter-.012,a+.45,a+6.05,.278,.842,joinery,3);
 }
 for(const a of [79,101]){
   const [x,z]=radialPoint(0,0,3.01,a);
   B(desk,.52,.337,.051,x,1.482,z,M.black);
   B(desk,.485,.302,.012,x,1.482,z-.033,M.dark);
   B(desk,.041,.225,.051,x,1.233,z,M.brushed);
   B(desk,.232,.017,.151,x,1.112,z,M.black);
   B(desk,.314,.020,.106,x,1.117,z-.216,M.dark);
   B(desk,.057,.019,.076,x+.244,1.117,z-.212,M.dark);
 }
 for(const [a,message] of [[62,'Employer Check-In'],[72,'Student Check-In'],[114,'Student Check-In']]){
   const sign=grp();
   plaquePanel(sign,message,0,.101,.20,.202,'#a9472a');
   const [x,z]=radialPoint(0,0,3.48,a);
   sign.position.set(x,1.10,z);desk.add(sign);
 }
 for(const a of [59,117]){
   const [x,z]=radialPoint(0,0,3.24,a);
   B(desk,.052,.117,.042,x,1.16,z,M.glass);
   B(desk,.059,.013,.045,x,1.226,z,M.wall);
 }
 put(desk,[1030,859]);
 guardOutline(arcOutline(deskInner,deskOuter,deskStart,deskEnd,12)
   .map(([x,z])=>[desk.position.x+x,desk.position.z+z]));

 for(const x of [1020,1040]){
   const chair=grp();chair.name='Ford reception task chair';
   B(chair,.49,.076,.44,0,.469,0,M.dark);B(chair,.48,.43,.078,0,.718,-.205,M.dark);
   B(chair,.051,.421,.051,0,.224,0,M.brushed);
   for(const rad of [0,Math.PI/3,-Math.PI/3])B(chair,.53,.032,.027,0,.038,0,M.black).rotation.y=rad;
   furniture(chair,[x,886],0,.49,.48);
 }

 // Separate leather cushions and fabric bolsters follow the radius of the glazing.
 const banquette=grp();banquette.name='Ford curved window bench';
 banquette.position.set(FC.x,0,FC.z);scene.add(banquette);
 const benchStart=A_S+2,benchEnd=A_T-2,benchInner=FC.r-.84,benchOuter=FC.r-.12;
 arcBand(banquette,benchInner+.01,benchOuter,benchStart,benchEnd,.328,.421,joinery,24,fordFrontPoint);
 arcBand(banquette,benchOuter-.15,benchOuter,benchStart,benchEnd,.388,.637,M.fordDark,24,fordFrontPoint);
 const [bolsterCanvas,bc]=cvs(96,64);
 bc.fillStyle='#a79682';bc.fillRect(0,0,96,64);
 bc.strokeStyle='#554740';bc.lineWidth=3;
 for(let i=0;i<96;i+=12){
   bc.beginPath();bc.moveTo(i,0);bc.quadraticCurveTo(i+10,32,i,64);bc.stroke();
 }
 const fabric=std({map:tex(bolsterCanvas,true),roughness:.94});
 const cushionAngles=fordFrontAngles(benchStart,benchEnd,4.2),bolsterRadius=benchOuter-.14;
 for(let i=0;i<cushionAngles.length-1;i++){
   const a=cushionAngles[i],b=cushionAngles[i+1];
   arcBand(banquette,benchInner,benchOuter-.04,a+.035,b-.035,.418,.498,leather,5,fordFrontPoint);
   const [ax,az]=fordFrontPoint(bolsterRadius,a),[bx,bz]=fordFrontPoint(bolsterRadius,b);
   const bolsterLength=Math.hypot(bx-ax,bz-az)-.019;
   const bolster=new THREE.Mesh(new THREE.CylinderGeometry(.084,.084,bolsterLength,12),fabric);
   bolster.position.set((ax+bx)/2,.573,(az+bz)/2);
   bolster.rotation.set(0,-Math.atan2(bz-az,bx-ax),Math.PI/2,'YXZ');banquette.add(bolster);
   const [lx,lz]=fordFrontPoint(benchInner+.11,a+.35);
   B(banquette,.054,.366,.063,lx,.184,lz,joinery);
 }
 guardOutline(arcOutline(benchInner,benchOuter,benchStart,benchEnd,24,fordFrontPoint).map(([x,z])=>[FC.x+x,FC.z+z]));

 function loungeChair(p,yaw){
   const chair=grp();chair.name='Ford cream lounge chair';
   B(chair,.615,.115,.58,0,.435,0,ivory);
   B(chair,.607,.423,.116,0,.686,-.244,ivory).rotation.x=-.16;
   for(const s of [-1,1]){
     const x=s*.351;
     B(chair,.052,.066,.66,x,.595,-.012,joinery);
     B(chair,.051,.58,.060,x,.294,.244,joinery).rotation.x=.12;
     B(chair,.055,.61,.065,x,.301,-.249,joinery).rotation.x=-.11;
   }
   furniture(chair,p,yaw,.77,.70);
 }
 function coffeeTable(p){
   const table=grp();table.name='Ford white side table';
   const top=new THREE.Mesh(new THREE.CylinderGeometry(.318,.318,.048,32),ivory);top.position.y=.506;table.add(top);
   for(const a of [0,120,240]){
     const [x,z]=radialPoint(0,0,.168,a);
     B(table,.032,.49,.032,x,.247,z,joinery).rotation.set(-z,.0,x);
   }
   B(table,.09,.085,.094,.070,.568,0,M.glass);
   B(table,.094,.016,.10,.070,.609,0,ivory);
   furniture(table,p,0,.63,.63);
 }
 for(const [p,yaw] of [[[988,932],-.81],[[1009,935],2.48],[fordEastPlan([1093,887]),.45],
   [fordEastPlan([1093,910]),2.75]])loungeChair(p,yaw);
 for(const p of [[998,936],fordEastPlan([1094,898])])coffeeTable(p);
 const sofa=grp();sofa.name='Ford blue curved banquette';
 const sofaInner=1.22,sofaOuter=2.03,sofaStart=50,sofaEnd=130;
 arcBand(sofa,sofaInner+.08,sofaOuter-.07,sofaStart,sofaEnd,.04,.371,blue);
 for(const a of [50,70,90,110]){
   arcBand(sofa,sofaInner,sofaOuter,a,a+19.7,.363,.491,blue,7);
   arcBand(sofa,sofaOuter-.20,sofaOuter+.015,a,a+19.7,.489,.879,blue,7);
 }
 put(sofa,[1060,921]);
 guardOutline(arcOutline(sofaInner,sofaOuter,sofaStart,sofaEnd,10)
   .map(([x,z])=>[sofa.position.x+x,sofa.position.z+z]));

 const foliage=std({color:0x537755,roughness:.9});
 for(const x of [997,1063]){
   const plant=grp();plant.name='Ford credenza plant';
   const pot=new THREE.Mesh(new THREE.CylinderGeometry(.093,.072,.145,14),ivory);pot.position.y=.073;plant.add(pot);
   for(const a of [10,65,145,212,272,321]){
     const [lx,lz]=radialPoint(0,0,.118,a);
     const leaf=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),foliage);
     leaf.scale.set(.081,.021,.044);leaf.rotation.set(.33,a*D2R,.29);
     leaf.position.set(lx,.252+.06*Math.sin(a*D2R),lz);plant.add(leaf);
   }
   put(plant,[x,863]);plant.position.y=.845;
 }
 const clock=grp(),[clockCanvas,cc]=cvs(128,128);
 cc.fillStyle='#f4f2e8';cc.fillRect(0,0,128,128);cc.fillStyle='#302923';
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   cc.fillRect(62+48*Math.cos(a),62+48*Math.sin(a),4,4);
 }
 cc.strokeStyle='#302923';cc.lineWidth=3;cc.beginPath();cc.moveTo(67,43);cc.lineTo(64,64);cc.lineTo(88,68);cc.stroke();
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.182,.182,.034,32),bronze);
 rim.rotation.x=Math.PI/2;clock.add(rim);
 const face=new THREE.Mesh(new THREE.CircleGeometry(.155,32),basic(tex(clockCanvas)));face.position.z=.019;clock.add(face);
 const corridorBack=wall(westWingPlan([FORD_CORE_RIGHT,FORD_HALL_END]),westWingPlan([FORD_RIGHT,FORD_HALL_END]),westWingPlan([1100,900]));
 corridorBack.put(clock,.57,1.94,.097);
 const recycling=grp();recycling.name='Ford waste and recycling station';
 B(recycling,.53,.087,.31,0,.73,0,M.dark);
 for(const x of [-.205,.205])B(recycling,.079,.68,.32,x,.343,0,M.brushed);
 B(recycling,.044,.63,.27,0,.349,0,M.brushed);
 for(const x of [-.113,.113]){
   B(recycling,.171,.53,.267,x,.33,-.012,M.dark);
   B(recycling,.137,.009,.197,x,.779,0,M.black);
 }
 furniture(recycling,fordEastPlan([1105,823]),0,.55,.35);

 // A dark annular soffit and folded wood sculpture sit above the reception area.
 const canopy=grp();canopy.name='Ford suspended ceiling sculpture';
 put(canopy,[1030,914]);
 const ring=(inner,outer,material,y)=>{
   const geom=new THREE.RingGeometry(inner,outer,72);geom.rotateX(Math.PI/2);
   const mesh=new THREE.Mesh(geom,material);mesh.position.y=y;canopy.add(mesh);
 };
 ring(2.67,3.12,M.wall,H-.078);ring(2.22,2.67,M.bronze,H-.089);
 const warm=std({color:0xeee6d3,emissive:0x5a4a32,roughness:.83});
 ring(0,2.22,warm,H-.038);
 const folds=[bronze,joinery,M.fordDark];
 for(let i=0;i<7;i++){
   const a=i*360/7;
   const [x,z]=radialPoint(0,0,i%2?2.36:2.62,a);
   const [lx,lz]=radialPoint(0,0,.83,a-25);
   const [rx,rz]=radialPoint(0,0,.83,a+25);
   const geom=new THREE.BufferGeometry();
   geom.setAttribute('position',new THREE.Float32BufferAttribute([
     0,2.35,0,lx,2.63,lz,x,2.775,z, 0,2.35,0,x,2.775,z,rx,2.63,rz
   ],3));
   geom.addGroup(0,3,i%folds.length);geom.addGroup(3,3,(i+1)%folds.length);geom.computeVertexNormals();
   canopy.add(new THREE.Mesh(geom,folds));
 }
 for(const a of [14,134,254]){
   const [x,z]=radialPoint(0,0,1.73,a);
   B(canopy,.019,.22,.019,x,2.795,z,M.bronze);
 }

 for(const p of [[947,884],[935,912],[952,941],[974,941],[1020,919],[1042,919],[1082,927],[1105,923],
   ...[[1107,905],[1106,885],[1086,880]].map(fordEastPlan)]){
   FORD_AISLE_NODES.push(V(westWingPlan(p)));
 }
 const glow=new THREE.PointLight(0xffe4be,.43,8,1.42);
 glow.position.set(fordX,2.64,Z(885));scene.add(glow);
}

// ---------- balcony glass: a curved bronze storefront with a pair of doors at its left end, view only ----------
const WG=wall([1475,895],[1530,950],[1450,960]);
{const A=V([1475,895]),Bq=V([1530,950]),nO=[Math.SQRT1_2,-Math.SQRT1_2],SAG=.55;
 const P=t=>{const b=SAG*4*t*(1-t);return [A[0]+(Bq[0]-A[0])*t+nO[0]*b,A[1]+(Bq[1]-A[1])*t+nO[1]*b]};
 const ts=[0,.3,.44,.58,.72,.86,1],pts=ts.map(P),bm=(p,q,y0,y1,d,mat)=>seg3(p,q,y0,y1,d,mat);
 for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1];segs.push({ax:p[0],az:p[1],bx:q[0],bz:q[1],h:.06});
   const door=i===0;
   const gl=seg3(p,q,door?2.12:.12,2.45,.02,M.glass,true);if(!door)camBlockers.push(gl);
   bm(p,q,0,.12,.15,M.bronze);bm(p,q,2.42,2.5,.15,M.bronze);bm(p,q,2.5,H,.3,M.wall,true);
   const m=new THREE.Mesh(new THREE.BoxGeometry(.09,2.5,.16),M.bronze);m.position.set(p[0],1.25,p[1]);scene.add(m);
   if(door){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),g=grp();g.position.set((p[0]+q[0])/2,0,(p[1]+q[1])/2);g.rotation.y=-Math.atan2(q[1]-p[1],q[0]-p[0]);scene.add(g);
     B(g,L,.07,.12,0,2.08,0,M.bronze);const lw=(L-.08)/2;
     for(const s_ of [-1,1]){const cx_=s_*(lw/2+.02);const lf=plane(lw-.1,1.95,M.glass);lf.position.set(cx_,1.05,0);g.add(lf);camBlockers.push(lf);
       B(g,lw,.08,.06,cx_,2.02,0,M.bronze);B(g,lw,.16,.06,cx_,.1,0,M.bronze);B(g,.06,2.0,.06,cx_-s_*(lw/2-.03),1.05,0,M.bronze);B(g,.06,2.0,.06,cx_+s_*(lw/2-.03),1.05,0,M.bronze);
       B(g,lw*.8,.04,.06,cx_,1.0,-.06,M.steel)}}}
 {const m=new THREE.Mesh(new THREE.BoxGeometry(.09,2.5,.16),M.bronze);m.position.set(pts[6][0],1.25,pts[6][1]);scene.add(m);}
 // floor and ceiling inside the bulge
 const sh=new THREE.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],-p[1]):sh.moveTo(p[0],-p[1]));
 const fg=new THREE.ShapeGeometry(sh);fg.rotateX(-Math.PI/2);fg.translate(0,.002,0);scene.add(new THREE.Mesh(fg,M.floor));
 const cg=fg.clone();cg.translate(0,H-.004,0);scene.add(new THREE.Mesh(cg,new THREE.MeshStandardMaterial({color:0xebe8e1,roughness:1,side:THREE.DoubleSide})));
 const mat=plane(1.4,.9,std({color:0x2a2a2a,roughness:1}));const mp=P(.15);mat.rotation.x=-Math.PI/2;mat.rotation.z=Math.PI/4;mat.position.set(mp[0]+nO[0]*.8,-.02,mp[1]+nO[1]*.8);scene.add(mat);}

// ---------- the balcony outside (seen through the glass) ----------
const ext=(col,em=.16,o={})=>{const c=new THREE.Color(col);return new THREE.MeshLambertMaterial(Object.assign({color:c,emissive:c.clone().multiplyScalar(em)},o))};
const BAL=[[1330,750],[1360,720],[1560,920],[1530,950]];   // ends at the lactation rooms; it only runs off to the left
{const g=new THREE.ShapeGeometry(shapeOf(BAL));g.rotateX(-Math.PI/2);g.translate(0,-.03,0);
 scene.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:paverTex,emissive:0x1a1610})));}
const pm=new THREE.MeshLambertMaterial({map:concTex,emissive:0x24231f});
function parapet(A,Bp,h=1.05,t=.42){const a=V(A),b=V(Bp);const m=seg3(a,b,-.03,h,t,pm);seg3(a,b,h,h+.05,t+.06,ext(0xd9d6cf,.15));return m}
parapet([1360,720],[1560,920]);parapet([1330,750],[1360,720]);parapet([1530,950],[1560,920]);
// outside face of the building along the balcony: a tall glass curtain wall that runs off to the left of the doors
{const f=wall([1330,750],[1475,895],[1420,790]),HT=H*2+1.2,cw=new THREE.MeshLambertMaterial({color:0x2c3d4a,emissive:0x0d151c}),mul=ext(0x1b1b1b,.1);
 f.put(plane(f.L,HT,cw),.5,HT/2-.03,.02);
 const n=Math.round(f.L/1.5);for(let i=0;i<=n;i++)f.put(new THREE.Mesh(new THREE.BoxGeometry(.07,HT,.1),mul),i/n,HT/2-.03,.05);
 for(const y of [.05,H+.2,H*2+.1])f.put(new THREE.Mesh(new THREE.BoxGeometry(f.L,.08,.1),mul),.5,y,.05);
 // above the storefront the same glass carries on up
 const g2=wall([1475,895],[1530,950],[1450,960]);g2.put(plane(g2.L+.6,HT-H,cw),.5,H+(HT-H)/2,.62);
 const f2=wall([1530,950],[1600,1020],[1600,960]);f2.put(plane(f2.L,HT,ext(0xe7dfcf,.15)),.5,HT/2-.03,.01);
 f.put(new THREE.Mesh(new THREE.BoxGeometry(f.L,.2,.25),ext(0x3a332d,.2)),.5,HT,.1);
 for(const t of [.55,.6]){const p=f.at(t,.4);const b=new THREE.Mesh(new THREE.CylinderGeometry(.26,.24,.86,16),ext(0x1f4fa8,.2));b.position.set(p[0],.43,p[1]);scene.add(b)}}
function benchOut(t,d){
  const a=V([1360,720]),b=V([1630,990]),n=[Math.SQRT1_2,-Math.SQRT1_2];
  const p=[a[0]+(b[0]-a[0])*t-n[0]*d,a[1]+(b[1]-a[1])*t-n[1]*d];
  const g=grp(),m=ext(0xb9bcbf,.25);
  for(let i=0;i<4;i++)B(g,1.7,.04,.09,0,.45,-.2+i*.12,m);
  for(let i=0;i<3;i++)B(g,1.7,.08,.03,0,.62+i*.12,-.28,m);
  for(const s of [-1,1]){B(g,.06,.45,.5,s*.75,.22,-.05,ext(0x6f7275,.2));B(g,.06,.42,.05,s*.75,.67,-.29,ext(0x6f7275,.2))}
  g.position.set(p[0],0,p[1]);g.rotation.y=Math.atan2(-n[0],-n[1]);scene.add(g);return g;
}
benchOut(.15,.55);benchOut(.35,.55);benchOut(.55,.55);
{const a=V([1360,720]),b=V([1630,990]),t=.46,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const [c,x]=cvs(160,160);x.fillStyle='#a3141b';x.fillRect(0,0,160,160);x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.arc(80,62,36,0,7);x.stroke();x.fillStyle='#fff';x.fillRect(48,58,64,10);
 x.beginPath();x.moveTo(55,37);x.lineTo(105,87);x.stroke();x.font=`700 22px ${SIGNF}`;x.textAlign='center';x.fillText('TOBACCO-FREE',80,128);x.fillText('CAMPUS',80,150);
 const s=plane(.36,.36,ext(0xffffff,.25,{map:tex(c)}));s.position.set(p[0]-.24*Math.SQRT1_2,1.3,p[1]+.24*Math.SQRT1_2);s.rotation.y=Math.atan2(-Math.SQRT1_2,Math.SQRT1_2);scene.add(s);
 const post=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.6,8),ext(0x555555,.2));post.position.set(p[0]-.26*Math.SQRT1_2,.8,p[1]+.26*Math.SQRT1_2);scene.add(post);}
// sky, oak canopy below the balcony, and a red-roofed campus building beyond
{const [c,x]=cvs(32,256);const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#6fa3d6');g.addColorStop(.5,'#b9d6ec');g.addColorStop(.58,'#e9eef0');g.addColorStop(1,'#cfd6cc');x.fillStyle=g;x.fillRect(0,0,32,256);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(300,24,16),new THREE.MeshBasicMaterial({map:tex(c),side:THREE.BackSide,depthWrite:false}));scene.add(sky);
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(600,600),ext(0x5d6a42,.15));gr.rotation.x=-Math.PI/2;gr.position.y=-14;scene.add(gr);}
{const a=V([1360,720]),b=V([1630,990]),n=[Math.SQRT1_2,-Math.SQRT1_2],u=[(b[0]-a[0]),(b[1]-a[1])];
 const leaf=[ext(0x3d5a2a,.15),ext(0x4b6b33,.15),ext(0x34502a,.15)],bark=ext(0x4a3b2e,.2);
 for(let i=0;i<22;i++){
   const t=-.4+rnd()*1.8,d=7+rnd()*rnd()*28,p=[a[0]+u[0]*t+n[0]*d,a[1]+u[1]*t+n[1]*d],r=2.2+rnd()*1.6,cy=-.6+rnd()*3.6;   // all beyond the wall, clear of the glass
   const tr=new THREE.Mesh(new THREE.CylinderGeometry(.22,.35,cy+14,7),bark);tr.position.set(p[0],(cy-14)/2,p[1]);scene.add(tr);
   for(let k=0;k<5;k++){const s=new THREE.Mesh(new THREE.IcosahedronGeometry(r*(.5+rnd()*.35),1),leaf[(rnd()*3)|0]);s.position.set(p[0]+(rnd()-.5)*r*1.3,cy+(rnd()-.3)*r*.6,p[1]+(rnd()-.5)*r*1.3);s.scale.y=.7;scene.add(s)}
 }
 const [wc2,wx2]=cvs(512,256);wx2.fillStyle='#dccdb0';wx2.fillRect(0,0,512,256);for(let i=0;i<12;i++)for(let j=0;j<5;j++){wx2.fillStyle='#5b5f5c';wx2.fillRect(14+i*41,20+j*46,22,30)}
 const facade=ext(0xffffff,.15,{map:tex(wc2)});
 function bldg(t,d,w,dep,top,roofH){const p=[a[0]+u[0]*t+n[0]*d,a[1]+u[1]*t+n[1]*d];const g=grp();g.position.set(p[0],0,p[1]);g.rotation.y=-Math.PI/4;
   B(g,w,top+14,dep,0,(top-14)/2,0,facade);
   const rf=grp();rf.position.y=top;rf.scale.set(w+1.2,roofH,dep+1.2);const cone=new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2,1,4,1),ext(0xa2452a,.15));cone.rotation.y=Math.PI/4;cone.position.y=.5;rf.add(cone);g.add(rf);
   scene.add(g)}
 bldg(.95,58,36,16,7,5);bldg(.25,75,30,18,9,6);}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xfffaf0,0x6b5a50,.66));
scene.add(new THREE.AmbientLight(0xffffff,.16));
for(const [mx,my,i] of [[985,1015,.6],[1135,985,.8],[1300,968,.8],[1440,966,.75],[1534,1028,.7],[...westWingPlan([1030,905]),.75],[1316,1110,.6],[1316,1215,.55],[551,1400,.6],[850,1551,.65]]){const l=new THREE.PointLight(0xfff4e2,i,15,1.4);l.position.set(X(mx),H-.35,Z(my));scene.add(l)}
{const l=new THREE.PointLight(0xfff0dd,.6,12,1.4);l.position.set(X(1160),-2.4,Z(1007));scene.add(l)}
const panel=new THREE.PlaneGeometry(1.2,.6),panelR=new THREE.PlaneGeometry(.6,1.2);
function lightPanel(mx,my,rot){const p=new THREE.Mesh(rot?panelR:panel,M.light);p.rotation.x=Math.PI/2;p.position.set(X(mx),H-.012,Z(my));scene.add(p)}
for(let mx=1180;mx<=1490;mx+=24)lightPanel(mx,962.5);
for(const z of [1056,1086,1116,1146,1176])lightPanel(856,z,true);
for(const [mx,my] of [[1240,1010],[1270,1030],[1316,1070],[1316,1110],[1532,1010],[1532,1045],[1515,968],[1470,930],[1450,950],[900,1000],[960,990],[1010,1000],[1060,972],[1205,975],[880,1025],[1000,1030],[1316,1100],[1316,1135],[1316,1170],[1316,1205],[1316,1240],[1175,1212],[1215,1212],[1255,1212],[551,1250],[551,1300],[551,1350],[551,1400],[551,1450],[551,1500],[551,1550],[620,1551],[680,1551],[740,1551],[800,1551],[860,1551],[920,1551],[980,1551],[1040,1551],[1100,1551],[600,1212],[660,1212],[740,1212],[820,1212],[900,1212],[980,1212],[1060,1212],[1142,1560]])lightPanel(mx,my);
for(const [mx,my,y,rot] of lightPanelLater){const p=new THREE.Mesh(rot?panelR:panel,M.light);p.rotation.x=Math.PI/2;p.position.set(X(mx),y,Z(my));scene.add(p)}
for(const p of [[986,880],[1074,880],[977,916],[1083,916],fordEastPlan([1083,908])])lightPanel(...westWingPlan(p));
const ZONES=[
  [[1500,990,1565,1065],'Stair 2 · lockers'],
  [[1342,1053,1500,1081],'Recruiting Operations · 4.128'],
  [[1342,1180,1560,1206],'GSB 4.126 offices'],
  [[1280,1047,1342,1130],'CBA passage · Recruiting Operations · Women 4.120'],
  [[1280,1130,1342,1268],'CBA passage · toward the CBA escalators'],
  [[1342,1268,1547,1336],'CBA study area · lockers'],
  [[1512,1347,1547,DESK_ALCOVE.back],'CBA escalators · east landing'],
  [[1280,1268,1547,1400],'CBA study area · escalator landings'],
  [[1122,1230,1170,1505],'MPA Lounge hallway · classrooms 4.304–4.350'],
  [[928,1150,970,1193],'Vending 4.308'],
  [[832,1047,885,1193],'GSB/CBA connector'],
  [[712,1193,978,1232],'CBA north corridor · atrium windows'],
  [[530,1193,712,1232],'CBA north corridor · Locker E · classroom 4.322'],
  [[530,1232,572,1575],'CBA west corridor · classrooms 4.324–4.332'],
  [[572,1530,1122,1572],'CBA south corridor · classrooms 4.336–4.346'],
  [[1122,1505,1170,1572],'MPA Lounge hallway · Stair 10'],
  [[1125,1193,1212,1230],'CBA north corridor · Stair 7 and Storage 4.302'],
  [[978,1193,1280,1232],'CBA north corridor'],
  [[1342,945,1500,995],'4.100 rooms · Quiet/Lactation Room 4.100H'],
  [[1280,945,1342,1000],'MPA Program Office · 4.112CA'],
  [[GSB_STAIR1.left,GSB_STAIR1.front,GSB_STAIR1.end,GSB_STAIR1.face],'Stair 1 · Men 4.118 · Custodial 4.116'],
  [[832,940,1050,1047],'Elevators · NRG Productivity Center'],
  [[1050,940,1290,1047],'Escalators · AIM Reading Room'],
];
function zoneAt([x,z]){const mx=x/S+1300,my=z/S+980;
  if(inPoly(mx,my,FORDPOLY))return 'Ford Career Center · 4.114';
  if(inPoly(mx,my,FORD_INTERIOR)){
    const office=FORD_ROOMS.find(room=>inPoly(mx,my,room.pts));
    return office?'Interview Room · GSB '+office.number:'Ford Career Center · Interview rooms';
  }
  if(inPoly(mx,my,NRG_PRINT_ROOM))return 'NRG print room';
  if(inPoly(mx,my,NRG_ROOM))return 'NRG Productivity Center · 4.112A';
  const study=NRG_STUDY_ENTRIES.find(room=>inPoly(mx,my,room.footprint));
  if(study)return study.title+' · GSB '+study.number;
  if(mx>1425&&my<960)return 'Balcony doors · look out (no outside access)';
  for(const [r,n] of ZONES)if(mx>=r[0]&&mx<=r[2]&&my>=r[1]&&my<=r[3])return n;return 'Level 4 hallway'}

const RM=(name,full,dest,tag,say,beacon)=>({name,full,dest,beacon:beacon||dest,tag,say});
const ROOM_DB={
  '4112ca':RM('MPA Program Office','GSB 4.112CA',[1322,963],'MPA','The MPA Program Office doors are',[1322,955]),
  '4112b':RM('AIM Reading Room','GSB 4.112B',aimPlan(0,-1.18),'4.112B','The AIM Reading Room doors are',aimPlan(0,AIM_SETBACK-.57)),
  '4114':RM('Ford Career Center','GSB 4.114 · front desk',westWingPlan([1030,922]),'4.114','The Ford Career Center front desk is',westWingPlan([1030,916])),
  '4112a':RM('NRG Productivity Center','GSB 4.112A',nrgPoint(NRG_PORTAL,1.4),'NRG','The NRG Productivity Center doors are',nrgPoint(NRG_PORTAL,.65)),
  '4128':RM('Recruiting Operations','GSB 4.128 · Ford Career Center Recruitment Services',[1330,1067],'4.128','Recruiting Operations is',[1340,1067]),
  '4120':RM('Women\'s restroom','GSB 4.120',[1310,1063.5],'4.120','The women\'s room is',[1298,1063.5]),
  '4126':RM('GSB 4.126','Offices 4.126A–K',[1325,1193],'4.126','The 4.126 entrance is',[1330,1193]),
  '4128j':RM('GSB 4.128J','Recruiting Operations office',[1490,1067],'4.128J','4.128J is'),
  '4302':RM('Storage','CBA 4.302',[1195,1210],'4.302','The storage doors are',[1195,1201]),
  '4352':RM('MPA Lounge','CBA 4.352',[1142,LOUNGE_DOOR_Z],'LOUNGE','The MPA Lounge doors are',[1152,LOUNGE_DOOR_Z]),
  'greenroom':RM('Green Room','CBA · next to the MPA Lounge',[1146,GREEN_ROOM_DOOR_Z],'GREEN','The Green Room is',[1152,GREEN_ROOM_DOOR_Z]),
  '4350':RM('Classroom 4.350','CBA',[1146,1488],'4.350','The 4.350 door is',[1158,1488]),
  '4304':RM('Classroom 4.304','CBA',[1104,1212],'4.304','The 4.304 door is',[1104,1222]),
  '4304a':RM('TA Room','CBA 4.304A',[1142,1376],'4.304A','The TA Room door is',[1132,1376]),
  '4344':RM('Classroom 4.344','CBA',[1033,1551],'4.344','The 4.344 door is',[1033,1540]),
  'stair7':RM('Stair 7','CBA north corridor · beside Storage 4.302',[CBA_STAIR7,1210],'STAIR 7','Stair 7 is',[CBA_STAIR7,1200]),
  'cbaesc':RM('CBA escalators','West landing · down to Level 3 · arrivals from Level 5',[1312,1366],'ESC','The CBA escalators are'),
  'cbaescup':RM('CBA escalators up','East landing · up to Level 5 · arrivals from Level 3',[1526,1366],'CBA UP','The upward CBA escalators are',[1518,1363]),
  'study':RM('CBA study area','Tables, monitors and lockers',[1430,1312],'STUDY','The study area is'),
  'escup':RM('Escalator up to the 5th floor','Board at the east end, next to where the escalator from the 3rd lets you off',[1218,1016],'UP','The escalator up is'),
  '4112cb':RM('GSB 4.112CB','Office',[1262,963],'4.112CB','4.112CB is'),
  '4132':RM('Quiet/Lactation Room','GSB 4.132',[1515,958],'4.132','The 4.132 lactation room is'),
  '4130':RM('Quiet/Lactation Room','GSB 4.130',[1515,977],'4.130','The 4.130 lactation room is'),
  '4116':RM('Custodial','GSB 4.116',[GSB_STAIR1.custodialX,GSB_STAIR1.mensZ],'4.116','The custodial closet is',[GSB_STAIR1.custodialX,GSB_STAIR1.face-6]),
  '4118':RM('Men\'s restroom','GSB 4.118',GSB_MENS_SPOT,'4.118','The men\'s room is',GSB_MENS_BEACON),
  '4122':RM('Electrical','GSB 4.122',[1310,1086.6],'4.122','The electrical double doors are',[1298,1086.6]),
  '4124':RM('GSB 4.124','Room',[1300,1121],'4.124','4.124 is',[1286,1124]),
  '4110':RM('GSB 4.110','Room',[850,CONNECTOR_OFFICES['4.110']],'4.110','4.110 is',[845,CONNECTOR_OFFICES['4.110']]),
  '4108':RM('GSB 4.108','Room',[850,CONNECTOR_OFFICES['4.108']],'4.108','4.108 is',[845,CONNECTOR_OFFICES['4.108']]),
  'stair':RM('Stair 2','Exit stairs',[1540,1030],'EXIT','Stair 2 is'),
  'balcony':RM('Balcony doors','Look out only · no outside access in the model',[1484,942],'BALCONY','The balcony doors are'),
  'elevators':RM('Elevators','',[919,1030],'ELEV','The elevators are'),
  'escalators':RM('Escalators','Down to the 3rd floor · board at the west end',ESC_WEST_BOARDING,'ESC','The escalators are'),
  'stair1':RM('Stair 1','Exit stairs · in the hall beside the elevators',[GSB_STAIR1.stairX,GSB_STAIR1.mensZ],'STAIR 1','Stair 1 is',[GSB_STAIR1.stairX,GSB_STAIR1.face-6]),
  'cba':RM('CBA north corridor','By the atrium windows',[845,1212],'CBA','The atrium windows are',[845,1224]),
  '4308':RM('Vending','CBA 4.308',[949,1205],'4.308','The vending room is'),
  '4306':RM('Pantry','CBA 4.306 · Custodial',[987,1210],'4.306','The pantry is',[987,1200]),
  '4310':RM('Telephone Equipment','CBA 4.310',[914,1204],'4.310','4.310 is',[914,1200]),
  '4312':RM('Communications','CBA 4.312',[890.5,1210],'4.312','4.312 is',[890.5,1200]),
  '4316':RM('Room 4.316','CBA north corridor',[766,1208],'4.316','4.316 is',[766,1200]),
  '4320':RM('Electrical','CBA 4.320',[650,1210],'4.320','4.320 is',[650,1200]),
  '4322':RM('Classroom 4.322','CBA',[592,1212],'4.322','The 4.322 door is',[592,1222]),
  '4324':RM('Classroom 4.324','CBA',[551,1250],'4.324','The 4.324 door is',[540,1250]),
  '4326':RM('Classroom 4.326','CBA',[551,1292],'4.326','The 4.326 door is',[540,1292]),
  '4328':RM('Classroom 4.328','CBA · tiered',[551,1328],'4.328','The 4.328 door is',[562,1328]),
  '4330':RM('Classroom 4.330','CBA',[551,1422],'4.330','The 4.330 door is',[540,1422]),
  '4332':RM('Classroom 4.332','CBA',[551,1547],'4.332','The 4.332 door is',[540,1547]),
  '4334':RM('Storage','CBA 4.334',[590,1551],'4.334','The storage doors are',[590,1540]),
  '4336':RM('Classroom 4.336','CBA',[662,1551],'4.336','The 4.336 door is',[662,1562]),
  '4338':RM('Classroom 4.338','CBA',[698,1551],'4.338','The 4.338 door is',[698,1562]),
  '4340':RM('Classroom 4.340','CBA',[800,1551],'4.340','The 4.340 door is',[800,1562]),
  '4342':RM('Classroom 4.342','CBA',[920,1551],'4.342','The 4.342 door is',[920,1562]),
  '4346':RM('Classroom 4.346','CBA',[1020,1551],'4.346','The 4.346 door is',[1020,1562]),
  '4348':RM('Classroom 4.348','CBA',[1142,1545],'4.348','The 4.348 door is',[1152,1545]),
  'stair8':RM('Stair 8','Exit stairs',[553,1212],'STAIR 8','Stair 8 is',[553,1200]),
  'stair9':RM('Stair 9','CBA · Floor 4',[551,1556],'STAIR 9','Stair 9 is',[551,1566]),
  'stair10':RM('Stair 10','CBA · Floor 4',[1146,1558],'STAIR 10','Stair 10 is',[1146,1566]),
  '4102':RM('GSB 4.102','',[856,CONNECTOR_OFFICES['4.102']],'4.102','4.102 is',[845,CONNECTOR_OFFICES['4.102']]),
  '4104':RM('GSB 4.104','Electrical',[866,CONNECTOR_ELECTRICAL_Z],'4.104','Electrical 4.104 is',[873,CONNECTOR_ELECTRICAL_Z]),
  '4106':RM('GSB 4.106','',[856,CONNECTOR_OFFICES['4.106']],'4.106','4.106 is',[845,CONNECTOR_OFFICES['4.106']]),
  'cbamens':RM('Men\'s restroom','CBA',[697,1210],'MEN','The men\'s room is',[697,1200]),
  'cbawomens':RM('Women\'s restroom','CBA',[824,1210],'WOMEN','The women\'s room is',[824,1200]),
  'cbaelevator':RM('CBA elevator','CBA north corridor',[1033,1191],'ELEV','The CBA elevator is',[1033,CBA_ELEVATOR.back+6]),
  'atrium':RM('Atrium windows','Look down into the CBA atrium',[845,1212],'ATRIUM','The atrium windows are',[845,1224]),
  'lockerd':RM('Locker D','CBA north corridor · near vending',[993,1212],'LOCKER D','Locker D is',[993,1221]),
  'lockere':RM('Locker E','',[690,1212],'LOCKER E','Locker E is',[690,1222]),
  'lockerf':RM('Locker F','CBA south corridor · across from 4.338',[692,1551],'LOCKER F','Locker F is',[692,1540]),
  'lockerg':RM('Locker G','CBA south corridor · beside 4.344',[1004.5,1551],'LOCKER G','Locker G is',[1004.5,1540]),
  'mens':RM('Men\'s restroom','GSB 4.118 · end of the hall beside the elevators',GSB_MENS_SPOT,'MEN','The men\'s room is',GSB_MENS_BEACON),

};
{const p=WCF.at(.24,.95);ROOM_DB['4112cf']=RM('GSB 4.112CF','Office',[p[0]/S+1300,p[1]/S+980],'4.112CF','4.112CF is');}
DOOR100.forEach((mx,i)=>{const L='ABCDEFGH'[i];ROOM_DB['4100'+L.toLowerCase()]=RM('GSB 4.100'+L,i<3?'Changing Room':i===7?'Quiet/Lactation Room':'Small room',[mx-1.5,969],'4.100'+L,'4.100'+L+' is',[mx-1.5,977])});
for(const [mx,L,y] of [[1365,'a',1186],[1405,'c',1186],[1445,'e',1186],[1485,'g',1186],[1530,'j',1186],[1365,'b',1200],[1405,'d',1200],[1445,'f',1200],[1485,'h',1200],[1530,'k',1200]])ROOM_DB['4126'+L]=RM('GSB 4.126'+L.toUpperCase(),'4.126 office',[mx,1193],'4.126'+L.toUpperCase(),'4.126'+L.toUpperCase()+' is',[mx,y]);
for(const [mx,L] of [[1365,'a'],[1405,'c'],[1445,'e'],[1485,'g']])ROOM_DB['4128'+L]=RM('GSB 4.128'+L.toUpperCase(),'Recruiting Operations office',[mx,1063],'4.128'+L.toUpperCase(),'4.128'+L.toUpperCase()+' is');
for(const [mx,L] of [[1352,'b'],[1432,'d'],[1462,'f'],[1492,'h']])ROOM_DB['4128'+L]=RM('GSB 4.128'+L.toUpperCase(),'Recruiting Operations office',[mx,1071],'4.128'+L.toUpperCase(),'4.128'+L.toUpperCase()+' is');
for(const [key,room] of Object.entries(ROOM_DB))if(/^4128[a-z]$/.test(key)){
  room.dest=ROOM_DB['4128'].dest;room.beacon=ROOM_DB['4128'].beacon;
}
const ALIAS={mpa:'4112ca',mpaoffice:'4112ca',mpaprogramoffice:'4112ca',aim:'4112b',aimreadingroom:'4112b',readingroom:'4112b',ford:'4114',fordcareercenter:'4114',careercenter:'4114',fcc:'4114',
  nrg:'4112a',nrgproductivitycenter:'4112a',productivitycenter:'4112a',reliant:'4112a',recruiting:'4128',recruitingoperations:'4128',recops:'4128',
  exit:'stair',stairs:'stair',stair2:'stair',balconies:'balcony',outside:'balcony',elevator:'elevators',elev:'elevators',escalator:'escalators',esc:'escalators',
  mpalounge:'4352',lounge:'4352',green:'greenroom',studyarea:'study',cbaescalators:'cbaesc',cbaescalatorsup:'cbaescup',vending:'4308',vendingmachines:'4308',snacks:'4308',janitor:'4306',pantry:'4306',cbacustodial:'4306',custodial4306:'4306',custodial:'4116',comm:'4312',commchase:'4312',communications:'4312',tele:'4310',teleequip:'4310',telephoneequipment:'4310',locker:'lockere',lockere:'lockere',cbaelevators:'cbaelevator',studyroom:'study',lockers:'study',cbaescalators:'cbaesc',cbaescalator:'cbaesc',ta:'4304a',taroom:'4304a',storage:'4302',fifth:'escup','5th':'escup','5thfloor':'escup','5':'escup',fifthfloor:'escup',floor5:'escup',level5:'escup',up:'escup',escalatorup:'escup',electrical:'4122',classroom:'cba',classrooms:'cba',lactation:'4132',lactationroom:'4132',quietroom:'4132',quiet:'4132',men:'mens',mensroom:'mens',women:'4120',womens:'4120',womensroom:'4120',
  restroom:'mens',restrooms:'mens',bathroom:'mens',bathrooms:'mens'};
for(const {number,title,approach,beacon} of NRG_STUDY_ENTRIES){
  const id=number.replace('.','').toLowerCase();
  ROOM_DB[id]=RM(title+' study room','NRG Productivity Center · GSB '+number,approach,number,'The '+title+' study room is',beacon);
  ALIAS[title.toLowerCase()]=ALIAS[title.toLowerCase()+'studyroom']=id;
}
for(const {number,approach,inside,sponsor} of FORD_ROOMS){
  const id=number.replace('.','').toLowerCase();
  ROOM_DB[id]=RM('GSB '+number,['Ford Career Center',sponsor||'Interview Room'].join(' · '),approach,number,'The interview room is',inside);
}
const NODES=[[1190,962],[1260,966],[1330,966],[1400,964],[1460,966],[1515,968],[1515,1000],[1540,1030],[1460,940],
  [1250,1000],ESC_WEST_BOARDING,[1316,1010],[1316,1090],[1316,1120],
  [1070,978],[1000,990],[1218,1016],[1240,985],[971,1040],[971,1062.5],[991,1062.5],[1021,1062.5],[1150,970],
  [1316,1060],[1316,1100],[1316,1150],[1316,1212],[1316,1250],[1250,1212],[1190,1212],[1160,1212],[1105,1212],[1142,1212],[551,1212],[551,1250],[551,1300],[551,1380],[551,1460],[551,1552],[620,1551],[700,1551],[800,1551],[925,1551],[1040,1551],[1146,1551],[868,1060],[868,1100],[868,1130],[856,1165],[856,1212],[949,1212],[949,1172],[780,1212],[700,1212],[620,1212],[1000,1212],[1060,1212],[1142,1262],[1142,1318],[1146,1385],[1146,1446],[1146,1488],[1146,1520],[1310,1290],[1312,1340],[1312,1366],[1380,1316],[1450,1316],[1526,1316],[1526,1350],[1526,1374],[1330,1067],[1372,1067],[1430,1067],[1485,1067],[1330,1193],[1380,1193],[1450,1193],[1530,1193],[1125,966],[935,966],
  [905,1010],[917,1026],[1040,1000],
  nrgPoint(NRG_PORTAL,1.0),NRG_ENTRY,...[[858,900],[826,866],[790,831],[753,794],[713,753]].map(westWingPlan)].map(V)
  .concat(FORD_ENTRANCES.flatMap(([,entry])=>[entry.at(.5,.95),entry.at(.5,-.95)]),
    [...FORD_AISLE_NODES,...NRG_AISLE_NODES,...NRG_STUDY_ENTRIES.map(room=>V(room.approach))]);
const ENTRANCES=[
  {id:'mpa',name:'MPA Program Office · toward the escalators',pos:[1340,966],look:[1100,985]},
  {id:'esc',name:'GSB escalators · west landing',pos:[ESC_WEST_BOARDING[0]-9,LANE_AIM],look:[1250,LANE_AIM]},
  {id:'escE',name:'Escalators · east end',pos:[1236,1026],look:[1060,1026]},
  {id:'balcony',name:'Balcony doors',pos:[1466,952],look:[1512,906]},
  {id:'hall100',name:'4.100 rooms · by the lactation room',pos:[1494,966],look:[1300,966]},
  {id:'stair',name:'Stair 2',pos:[1533,994],look:[1533,1065]},
  {id:'elev',name:'Elevators · NRG Productivity Center',pos:[880,1010],look:[1250,1000]},
  {id:'ford',name:'Inside the Ford Career Center',pos:westWingPlan([1030,934]),look:westWingPlan([1030,870])},
  {id:'nrg',name:'Inside the NRG Productivity Center',pos:NRG_ENTRY,look:westWingPlan([812,869])},
  {id:'cba',name:'CBA passage · looking south',pos:[1316,1052],look:[1316,1250]},
  {id:'rec',name:'Inside Recruiting Operations',pos:[1352,1067],look:[1500,1067]},
  {id:'lounge',name:'MPA Lounge hallway',pos:[1142,1222],look:[1142,1500]},
  {id:'cbaesc',name:'CBA escalators · west landing',pos:[1305,1372],look:[1500,1372]},
  {id:'cbaescE',name:'CBA escalators · east landing',pos:[1526,1374],look:[1336,1374]},
  {id:'study',name:'CBA study area',pos:[1346,1318],look:[1547,1300]},
  {id:'stair7',name:'Stair 7 · beside Storage 4.302',pos:[CBA_STAIR7-10,1213],look:[1165,1193]},
  {id:'atrium',name:'CBA north corridor · atrium windows',pos:[1000,1212],look:[600,1212]},
  {id:'connector',name:'GSB/CBA connector',pos:[856,1215],look:[868,1050]},
  {id:'vending',name:'Vending 4.308',pos:[949,1205],look:[949,1150]},
  {id:'lockere',name:'Locker E · west end',pos:[760,1212],look:[530,1212]},
  {id:'west',name:'CBA west corridor · looking south',pos:[551,1225],look:[551,1575]},
  {id:'south',name:'CBA south corridor · looking east',pos:[600,1551],look:[1122,1551]},
  {id:'up5',name:'GSB escalators · east landing',pos:[1234,1016],look:[1060,1016]},
  {id:'stair1',name:'Stair 1 · hall beside the elevators',pos:[GSB_STAIR1.stairX,GSB_STAIR1.mensZ],look:[GSB_STAIR1.stairX,GSB_STAIR1.face]},
];
function faceTex(skin){const [c,x]=cvs(64,64);x.fillStyle=skin;x.fillRect(0,0,64,64);x.fillStyle='#1b1410';x.fillRect(18,24,7,10);x.fillRect(39,24,7,10);
  x.strokeStyle='#1b1410';x.lineWidth=3;x.beginPath();x.arc(32,38,9,.25*Math.PI,.75*Math.PI);x.stroke();return tex(c)}
function avatar(c){
  const g=grp();const mat=col=>std({color:col,roughness:.75});
  const Bx=(w,h,d,m,x,y,z,parent)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);(parent||g).add(o);return o};
  Bx(.62,.72,.34,mat(c.shirt),0,1.16,0);
  const sk=mat(c.skin);const fm=new THREE.MeshStandardMaterial({map:faceTex(c.skinHex),roughness:.8});
  const head=new THREE.Mesh(new THREE.BoxGeometry(.46,.46,.46),[sk,sk,sk,sk,fm,sk]);head.position.set(0,1.76,0);g.add(head);
  const hm=mat(c.hair);Bx(.5,.16,.5,hm,0,2.0,0);Bx(.5,.32,.12,hm,0,1.86,-.2);
  if(c.curly)for(let i=0;i<7;i++)Bx(.15,.12,.15,hm,-.2+rnd()*.4,2.1,-.18+rnd()*.36);
  if(c.long)Bx(.5,.62,.12,hm,0,1.6,-.22);
  const arm=(s)=>{const p=grp();p.position.set(s*.43,1.48,0);g.add(p);Bx(.22,.7,.26,mat(c.shirt),0,-.33,0,p);Bx(.2,.12,.22,sk,0,-.73,0,p);return p};
  const leg=(s)=>{const p=grp();p.position.set(s*.16,.8,0);g.add(p);Bx(.27,.72,.3,mat(c.pants),0,-.36,0,p);Bx(.29,.12,.38,mat(c.shoes),0,-.74,.03,p);return p};
  const parts={armL:arm(-1),armR:arm(1),legL:leg(-1),legR:leg(1),head};
  if(c.pack){Bx(.5,.6,.22,mat(c.pack),0,1.18,-.28);if(c.bottle){const b=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.3,12),mat(c.bottle));b.position.set(.3,1.02,-.28);g.add(b)}}
  const [sc,sx]=cvs(64,64);const rg=sx.createRadialGradient(32,32,2,32,32,30);rg.addColorStop(0,'rgba(0,0,0,.45)');rg.addColorStop(1,'rgba(0,0,0,0)');sx.fillStyle=rg;sx.fillRect(0,0,64,64);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;
  scene.add(g);scene.add(sh);
  return Object.assign(parts,{g,sh});
}
const mapPlan=level4Plan(V,{
  nrg:NRG_ROOM,ford:FORDPOLY,fordInterior:FORD_INTERIOR,stairBlocks:[SWST,SEND,[530,1140,628,1193]],
  fordCore:[...westWingPlan([FORD_CORE_LEFT,FORD_HALL_END]),...westWingPlan([FORD_CORE_RIGHT,FORD_BACK_Z])],
  fordInterview:FORD_ROOMS,nrgStudy:NRG_STUDY_ENTRIES,
  eastReading:[FORD_AIM_CORNER,AIM_WALL_START,AIM_WALL_END,fordEastPlan([1172,945]),[1243,945],[1243,906],[1264,881],[1170,814],[1140,850]],
  custody:[GSB_STAIR1.custodialX-14,GSB_STAIR1.face,GSB_STAIR1.end,1103],
  bridgeOffices:[['4.110',[780,994,838,1022]],['4.108',[780,1022,838,1056]],
    ['4.106',[780,1056,838,1099]],['4.102',[780,1099,838,1140]]],
});
return {scene,H,colliders,segs,camBlockers,point:V,zoneAt,ROOM_DB,ALIAS,NODES,ENTRANCES,floor,cbaStudy,mapPlan,
  atriumWallFinish:M.wall,makeRestroomBay,restroomCladding,stairHall,
  layoutSwingDoors:swingDoors.layoutSwingDoors,canPushThroughDoor:swingDoors.canPushThroughDoor,
  animate(dt,time,position){swingDoors.update(dt,position);},
  hallwayFixtures:{makeBin,makeDrinkingFountain,makeFireCabinet,metal:M.brushed,oak:M.oak,base:M.base},
  makeAvatar(c){const av=avatar(c);scene.remove(av.g,av.sh);return av;},
  bounds:[[X(350),Z(445)],[X(1620),Z(1612)]],
  footprint:[INTERIOR,NRG_ROOM,NRG_PRINT_ROOM,...NRG_STUDY_ENTRIES.map(room=>room.footprint),FORD_INTERIOR,FORDPOLY,OUTW].map(poly=>poly.map(V)),
  atrium:[X(ATR[0]),Z(ATR[1]),X(ATR[2]),Z(ATR[3])],
  gsb:[X(PIT[0]),Z(PIT[1]),X(PIT[2]),Z(PIT[3])],cba:[X(PIT2[0]),Z(PIT2[1]),X(PIT2[2]),Z(PIT2[3])]};
}
