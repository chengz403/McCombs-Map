// Level 3 architecture and room directory. The campus runtime owns input and rendering.
async function buildLevel3(ANISO,characterScale=1,sharedPlaza=false) {
const scene=new THREE.Group();
const S=0.05, H=3.3;
const X=m=>(m-1000)*S, Z=m=>(m-1100)*S;
const BOUNDS={x1:-300,y1:40,x2:2330,y2:2480};

// ---------- helpers ----------
let seed=7;
const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function tex(c,rep){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANISO;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
const std=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
const colliders=[], camBlockers=[], segs=[];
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
function fitText(ctx,txt,max,size,weight,family){let s=size;do{ctx.font=`${weight} ${s}px ${family}`;s-=2}while(ctx.measureText(txt).width>max&&s>10);}
const SIGNF='"Barlow Condensed",sans-serif';

// ---------- textures ----------
// polished red-brown terrazzo
const [tc,tx]=cvs(1024,1024);
tx.fillStyle='#7a4638';tx.fillRect(0,0,1024,1024);
for(let i=0;i<2600;i++){tx.fillStyle=`rgba(${120+rnd()*60|0},${60+rnd()*40|0},${50+rnd()*30|0},.22)`;tx.beginPath();tx.arc(rnd()*1024,rnd()*1024,4+rnd()*14,0,7);tx.fill()}
const chips=['#efe4d2','#d8c2a6','#2a1b16','#a7624c','#5a3227','#c99b7f','#f6efe3','#8c8a84','#b3876a'];
for(let i=0;i<42000;i++){tx.fillStyle=chips[rnd()*chips.length|0];const s=.7+rnd()*2.4;tx.fillRect(rnd()*1024,rnd()*1024,s,s*(.6+rnd()*.8))}
const floorTex=tex(tc,true);floorTex.repeat.set(1/3.2,1/3.2);

// acoustic ceiling tiles
const [cc,cx]=cvs(256,256);
cx.fillStyle='#ece9e2';cx.fillRect(0,0,256,256);
for(let i=0;i<2600;i++){cx.fillStyle=`rgba(120,112,100,${.08+rnd()*.18})`;cx.fillRect(rnd()*256,rnd()*256,1+rnd()*1.5,1+rnd()*1.5)}
cx.fillStyle='#c9c3b7';for(const p of [0,128]){cx.fillRect(p,0,3,256);cx.fillRect(0,p,256,3)}
const ceilTex=tex(cc,true);

// diagonal wood paneling
const [wc,wx]=cvs(512,512);
wx.fillStyle='#c27f37';wx.fillRect(0,0,512,512);
wx.save();wx.translate(256,256);wx.rotate(-0.5);
for(let y=-520;y<520;){const h=14+rnd()*16;wx.fillStyle=['#c98a40','#b8732e','#d39448','#bd7b35','#c48237'][rnd()*5|0];wx.fillRect(-520,y,1040,h);wx.fillStyle='rgba(80,40,10,.35)';wx.fillRect(-520,y,1040,1.2);y+=h}
for(let i=0;i<500;i++){wx.fillStyle=`rgba(90,45,12,${rnd()*.12})`;wx.fillRect(-520+rnd()*1040,-520+rnd()*1040,40+rnd()*120,1)}
wx.restore();
const woodTex=tex(wc,true);

// classroom door leaf: wood veneer, tall narrow vision glass, steel kick plate
function doorLeafTex(){
  const [c,x]=cvs(256,600);
  x.fillStyle='#d08a44';x.fillRect(0,0,256,600);                         // maple veneer, like the photos
  for(let i=0;i<170;i++){x.fillStyle=`rgba(${120+rnd()*40|0},60,20,${rnd()*.14})`;x.fillRect(rnd()*256,0,1+rnd()*3,600)}
  x.fillStyle='#2b2622';x.fillRect(0,0,256,12);x.fillRect(0,0,12,600);x.fillRect(244,0,12,600);   // dark bronze frame
  x.fillStyle='#2b2622';x.fillRect(150,70,40,250);x.fillStyle='#525b63';x.fillRect(155,75,30,240);  // narrow vision glass
  x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.moveTo(157,78);x.lineTo(172,78);x.lineTo(157,140);x.fill();
  x.fillStyle='#3a332d';x.fillRect(200,300,34,9);x.fillRect(204,292,10,26);                          // lever handle
  return tex(c);
}
function plaqueTex(top,sub){
  const [c,x]=cvs(256,256);x.fillStyle='#26282b';x.fillRect(0,0,256,256);x.fillStyle='#3a3d41';x.fillRect(0,0,256,10);
  x.fillStyle='#f2f2f2';x.textAlign='center';x.textBaseline='middle';fitText(x,top,230,64,600,'Rubik,sans-serif');x.fillText(top,128,92);
  if(sub){x.fillStyle='#c9cbce';const words=sub.split(' ');let line='',ys=150;x.font='400 24px Rubik,sans-serif';for(const wd of words){const t=line?line+' '+wd:wd;if(x.measureText(t).width>226){x.fillText(line,128,ys);ys+=28;line=wd}else line=t}x.fillText(line,128,ys)}
  x.fillStyle='#8d9196';for(let i=0;i<9;i++)x.beginPath(),x.arc(64+i*16,232,3,0,7),x.fill();   // braille dots
  return tex(c);
}
function flagTex(num){
  const [c,x]=cvs(256,256);x.fillStyle='#f4f2ee';x.fillRect(0,0,256,256);x.fillStyle='#1f1f1f';x.fillRect(0,0,26,256);x.fillRect(0,0,256,8);x.fillRect(0,248,256,8);
  x.fillStyle='#222';x.font='500 40px Rubik,sans-serif';x.fillText('Classroom',44,104);x.fillText(num,44,156);return tex(c);
}
function signTex(top,sub){
  const [c,x]=cvs(640,160);
  x.fillStyle='#2f3236';x.fillRect(0,0,640,160);
  x.fillStyle='#bf5700';x.fillRect(0,0,12,160);
  x.fillStyle='#fff';x.textBaseline='middle';
  if(sub){fitText(x,top,590,64,700,SIGNF);x.fillText(top,34,58);x.fillStyle='#d4d6d8';fitText(x,sub,590,38,500,SIGNF);x.fillText(sub,34,118)}
  else{fitText(x,top,590,80,700,SIGNF);x.fillText(top,34,82)}
  return tex(c);
}

// ---------- materials ----------
const M={
  wall:std({color:0xeee6d6,roughness:.9}),
  base:std({color:0x1b1b1c,roughness:.6}),
  floor:std({map:floorTex,roughness:.24}),
  ceil:std({map:ceilTex,roughness:1}),
  teal:std({color:0x86c1c5,roughness:.85}),
  column:std({color:0x5f8288,roughness:.7}),
  steel:std({color:0xb7babd,roughness:.35,metalness:.7}),
  dark:std({color:0x2a2d30,roughness:.6}),
  black:std({color:0x141414,roughness:.4}),
  glass:new THREE.MeshStandardMaterial({color:0xcfe6ec,transparent:true,opacity:.22,roughness:.05,metalness:.2,side:THREE.DoubleSide,depthWrite:false}),
  bench:std({color:0xb5783e,roughness:.55}),
  red:std({color:0xb3221c,roughness:.5}),
  light:new THREE.MeshBasicMaterial({color:0xfffdf3}),
  pit:std({color:0x6e5d53,roughness:.9}),
  frame:std({color:0x3b3f44,roughness:.5,metalness:.3}),
};

// ---------- official-map grid ----------
// Geometry is traced from the official McCombs 3rd-floor maps (GSB map screenshot px; the CBA map is rotated 180° and
// scaled 0.78 onto it — see README). OX/OY turn an official-map point into the game grid (0.05 m per unit).
const OX=o=>(o-520.5)/0.5176, OY=o=>(o-360.6)/0.528;
const IX=p=>520.5+0.5176*p, IY=p=>360.6+0.528*p;          // game grid -> official map px
const W_=(ox,oy)=>[X(OX(ox)),Z(OY(oy))];                  // official map px -> world meters
const mmRects=[],mmSegs=[],mmPolys=[];
function OB(a,b,c,d,y0,y1,mat,o={}){if(o.mm)mmRects.push([a,b,c,d,o.mm]);const m=box(OX(a),OY(b),OX(c),OY(d),y0,y1,mat,o);
  if(y0===0&&y1===H&&o.collide!==false&&mat!==M.dark){const bb=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(X(OX(c))-X(OX(a)))+.03,.11,Math.abs(Z(OY(d))-Z(OY(b)))+.03),M.base);bb.position.set((X(OX(a))+X(OX(c)))/2,.055,(Z(OY(b))+Z(OY(d)))/2);scene.add(bb)}
  return m}
function OD(ox,oy,dir,w,h,yc,mat,off){return decal(OX(ox),OY(oy),dir,w,h,yc,mat,off)}
function wallSeg(ax,az,bx,bz,mat,o={}){
  const t=o.t||.3,len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
  const m=new THREE.Mesh(new THREE.BoxGeometry(len,H,t),mat);
  m.position.set((ax+bx)/2,H/2,(az+bz)/2);m.rotation.y=-ang;scene.add(m);camBlockers.push(m);
  const bb=new THREE.Mesh(new THREE.BoxGeometry(len,.11,t+.03),M.base);bb.position.set((ax+bx)/2,.055,(az+bz)/2);bb.rotation.y=-ang;scene.add(bb);
  segs.push({ax,az,bx,bz,h:t/2});return m;
}
function OSeg(a,b,c,d,mat,col){const [ax,az]=W_(a,b),[bx,bz]=W_(c,d);mmSegs.push([a,b,c,d,col||'#3a302b']);return wallSeg(ax,az,bx,bz,mat)}
// a plane stuck to one face of a straight wall segment (official px), on the side facing `toward`
function segDecal(sg,t,w,h,yc,mat,toward,off=.17){
  const [ax,az]=W_(sg[0],sg[1]),[bx,bz]=W_(sg[2],sg[3]),[tx,tz]=W_(toward[0],toward[1]);
  let nx=-(bz-az),nz=bx-ax;const L=Math.hypot(nx,nz);nx/=L;nz/=L;
  const px=ax+(bx-ax)*t,pz=az+(bz-az)*t;if((tx-px)*nx+(tz-pz)*nz<0){nx=-nx;nz=-nz}
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);p.position.set(px+nx*off,yc,pz+nz*off);p.rotation.y=Math.atan2(nx,nz);scene.add(p);return p;
}
const MMC={cls:'#1e8fd0',off:'#ee6c24',rest:'#2fa84f',core:'#9a7b68',cba:'#c4552b',ext:'#2a2320'};
M.aqua=std({color:0xd5e6e4,roughness:.9});

// ---------- floor (escalator pit + open stair cut out) and ceiling ----------
function rectPath(p,a,b,c,d){p.moveTo(X(a),-Z(b));p.lineTo(X(c),-Z(b));p.lineTo(X(c),-Z(d));p.lineTo(X(a),-Z(d));p.lineTo(X(a),-Z(b))}
const PIT=[1005,1130,1285,1192];                          // game grid; matches the official escalator block
const VOID=[OX(600),OY(925),OX(835),OY(1060)];            // open stair along the west facade (top edge is the diagonal railing)
const VOIDPOLY=[[600,925],[835,925],[835,1060],[600,1060]];
// The shared plaza is an exterior notch, not a hole surrounded by an endless floor.
// Follow the diagonal white wall into the balcony edge and leave no carpet outside it.
const floorOutline=sharedPlaza?[
  [BOUNDS.x1,BOUNDS.y1],[BOUNDS.x2,BOUNDS.y1],[BOUNDS.x2,BOUNDS.y2],[BOUNDS.x1,BOUNDS.y2],
  [BOUNDS.x1,OY(1060)],[OX(835),OY(1060)],[OX(835),OY(925)],
  [OX(760),OY(850)],[BOUNDS.x1,OY(850)],
]:[[BOUNDS.x1,BOUNDS.y1],[BOUNDS.x2,BOUNDS.y1],[BOUNDS.x2,BOUNDS.y2],[BOUNDS.x1,BOUNDS.y2]];
const shape=new THREE.Shape();
floorOutline.forEach(([x,z],i)=>{i?shape.lineTo(X(x),-Z(z)):shape.moveTo(X(x),-Z(z));});shape.closePath();
{const p=new THREE.Path();rectPath(p,...PIT);shape.holes.push(p)}
if(!sharedPlaza){const p=new THREE.Path();VOIDPOLY.forEach(([a,b],i)=>{const x=X(OX(a)),y=-Z(OY(b));i?p.lineTo(x,y):p.moveTo(x,y)});p.closePath();shape.holes.push(p)}
const fg=new THREE.ShapeGeometry(shape);fg.rotateX(-Math.PI/2);
const floor=new THREE.Mesh(fg,M.floor);scene.add(floor);
let ceiling,ceilingShape;
for(const hl of [PIT,VOID])addCollider(X(hl[0]),Z(hl[1]),X(hl[2]),Z(hl[3]));
{const W=(BOUNDS.x2-BOUNDS.x1)*S,D=(BOUNDS.y2-BOUNDS.y1)*S,cxm=(X(BOUNDS.x1)+X(BOUNDS.x2))/2,czm=(Z(BOUNDS.y1)+Z(BOUNDS.y2))/2;
 const lt=floorTex.clone();lt.needsUpdate=true;lt.repeat.set(W/3.2,D/3.2);
 const ct=ceilTex.clone();ct.needsUpdate=true;ct.repeat.set(W/1.2,D/1.2);
 ct.repeat.set(1/1.2,1/1.2);const cs=new THREE.Shape();rectPath(cs,BOUNDS.x1,BOUNDS.y1,BOUNDS.x2,BOUNDS.y2);{const hp=new THREE.Path();rectPath(hp,OX(560),OY(925),OX(835),OY(1062));cs.holes.push(hp)}{const hp=new THREE.Path();rectPath(hp,OX(716),OY(1182),OX(997),OY(1495));cs.holes.push(hp)}
 {const hp=new THREE.Path();rectPath(hp,...PIT);cs.holes.push(hp)}
 ceilingShape=cs;
 const cg=new THREE.ShapeGeometry(cs);cg.rotateX(-Math.PI/2);const cm=new THREE.Mesh(cg,std({map:ct,roughness:1,side:THREE.DoubleSide}));cm.position.y=H;ceiling=cm;scene.add(cm);}
{const [a,b,c,d]=VOID,fascia=sharedPlaza?-.20:-4.6;
 box(a,d-3,c,d,fascia,0,M.pit,{collide:false,cam:false});box(c-3,b,c,d,fascia,0,M.pit,{collide:false,cam:false});}

// ---------- GSB walls (official map px) ----------
// classroom block 3.104 / 3.106 / 3.130 / 3.138 (octagon: chamfered bottom corners)
OB(800,637,1108,830,0,H,M.wall,{mm:MMC.cls});
OB(880,830,1108,870,0,H,M.wall,{mm:MMC.cls});
OB(853,585,1050,637,0,H,M.wall,{mm:MMC.cls});
const CH_TL=[800,637,853,585],CH_TR=[1050,585,1108,637];
OSeg(...CH_TL,M.wall,MMC.cls);OSeg(...CH_TR,M.wall,MMC.cls);
mmPolys.push([[[800,637],[853,637],[853,585]],MMC.cls],[[[1050,585],[1050,637],[1108,637]],MMC.cls]);
OB(880,870,1065,912,0,H,M.wall,{mm:MMC.cls});
const CH_L=[800,830,880,912],CH_R=[1065,912,1108,870];
OSeg(...CH_L,M.wall,MMC.cls);OSeg(...CH_R,M.wall,MMC.cls);
mmPolys.push([[[800,830],[880,830],[880,912]],MMC.cls],[[[1065,870],[1108,870],[1065,912]],MMC.cls]);
// MS Student Lounge, 3.140 suite, copy center, west facade
OB(600,550,762,860,0,H,M.wall,{mm:MMC.off});          // MS Student Lounge 3.142 (+3.142A/B)
OB(560,300,873,550,0,H,M.wall,{mm:MMC.off});          // 3.140 suite
OB(873,300,893,536,0,H,M.wall,{mm:MMC.off});          // 3.140 door recess
OB(950,440,1036,545,0,H,M.wall,{mm:MMC.off});         // UT Document Solutions 3.136 (storefront part)
OB(1036,440,1075,500,0,H,M.wall,{mm:MMC.off});OB(1052,541,1075,545,0,H,M.wall,{mm:MMC.off});OB(1036,541,1052,545,2.3,H,M.wall,{collide:false});mmRects.push([1036,500,1075,541,'#d9cfc1']);
OB(1075,440,1095,545,0,H,M.wall,{mm:MMC.off});        // 3.134
OB(893,300,1100,400,0,H,M.wall,{mm:MMC.ext});
mmRects.push([560,860,600,1100,MMC.ext]);   // outside the west facade (open: seen through the sloped glass)
// GSB 3.128 with its recessed entry
const ALC={x1:OX(1205),x2:OX(1236),back:OY(875),face:OY(895)};
OB(1145,600,1205,895,0,H,M.wall,{mm:MMC.cls});
OB(1236,600,1245,895,0,H,M.wall,{mm:MMC.cls});
OB(1205,600,1236,875,0,H,M.wall,{mm:MMC.cls});
OB(1205,875,1236,895,2.55,H,M.wall,{collide:false});
// 3.126 Corporate & Foundation Relations suite and its angled wall
OB(1245,600,1312,893,0,H,M.wall,{mm:MMC.off});
OB(1312,600,1405,812,0,H,M.wall,{mm:MMC.off});
const DIAG=[1312,893,1405,812];OSeg(...DIAG,M.aqua,MMC.off);
mmPolys.push([[[1312,893],[1312,812],[1405,812]],MMC.off]);
// outside the north entrance
OB(1405,560,1720,812,0,H,M.wall,{mm:MMC.ext});OB(1462,812,1720,870,0,H,M.wall,{mm:MMC.ext});
mmPolys.push([[[1405,812],[1462,812],[1462,870]],MMC.ext]);
const ENT=[1405,812,1462,870];
// stair + 3.122 east of Salem, and the 3.120 Financial Education & Research Center
OB(1470,870,1720,1062,0,H,M.wall,{mm:MMC.ext});
OB(1305,1062,1720,1182,0,H,M.wall,{mm:MMC.cls});
// GSB south strip: elevators / 3.102 / stair 3.1S1, 3.108, restrooms / 3.114 / 3.116
OB(880,1028,893,1063,0,H,M.wall,{mm:MMC.core});
OB(975,1013,1043,1063,0,H,M.wall,{mm:MMC.core});
const escalatorWoodWall=OB(1043,988,1276,1063,0,H,M.wall,{mm:MMC.rest});
// Finish the actual north face instead of overlaying a partial wood decal.
// BoxGeometry's last material group is its -Z (north-facing) side.
const escalatorWoodTexture=woodTex.clone();
escalatorWoodTexture.repeat.set((OX(1276)-OX(1043))*S/2.6,H/2.6);
escalatorWoodTexture.needsUpdate=true;
escalatorWoodWall.material=[M.wall,M.wall,M.wall,M.wall,M.wall,
  std({map:escalatorWoodTexture,roughness:.6})];
// between the buildings + CBA south strip (rooms facing the CBA corridor)
OB(780,1060,852,1141,0,H,M.wall,{mm:MMC.cba});
OB(518,1085,780,1141,0,H,M.wall,{mm:MMC.cba});
OB(884,1063,940,1141,0,H,M.wall,{mm:MMC.cba});OB(940,1063,985,1100,0,H,M.wall,{mm:MMC.cba});OB(985,1063,1030,1141,0,H,M.wall,{mm:MMC.cba});OB(1030,1063,1080,1088,0,H,M.wall,{mm:MMC.cba});OB(1030,1088,1040,1118,0,H,M.wall,{mm:MMC.cba});OB(1070,1088,1080,1118,0,H,M.wall,{mm:MMC.cba});OB(1080,1063,1276,1141,0,H,M.wall,{mm:MMC.cba});
// CBA rooms south of the corridor, and its west end (rest of CBA not built yet)
// soffit over the escalators


function railing(ax,az,bx,bz){
  const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
  const g=new THREE.Group();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=-ang;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(len,1.0),M.glass);p.position.y=.55;g.add(p);
  const top=new THREE.Mesh(new THREE.BoxGeometry(len,.05,.07),M.steel);top.position.y=1.07;g.add(top);
  const shoe=new THREE.Mesh(new THREE.BoxGeometry(len,.08,.08),M.steel);shoe.position.y=.04;g.add(shoe);
  const n=Math.max(1,Math.round(len/1.4));for(let i=0;i<=n;i++){const post=new THREE.Mesh(new THREE.BoxGeometry(.05,1.07,.05),M.steel);post.position.set(-len/2+i*len/n,.535,0);g.add(post)}
  scene.add(g);
}
// glass guard rails around the open stair at the west end
OSeg(760,850,835,925,M.wall,MMC.ext);   // solid wall where the diagonal railing used to leave an open gap to the outside
railing(X(VOID[2]),Z(VOID[1]),X(VOID[2]),Z(VOID[3]));

// ---------- GSB 3.128 entry: recessed alcove with double doors ----------
{
  const backZ=Z(ALC.back), faceZ=Z(ALC.face), cxA=X((ALC.x1+ALC.x2)/2);
  const leafW=.92, leafH=2.3, open=1.86, fm=M.frame;
  const addB=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o};
  addB(.08,leafH+.08,.14,cxA-open/2-.04,(leafH+.08)/2,backZ+.05,fm);
  addB(.08,leafH+.08,.14,cxA+open/2+.04,(leafH+.08)/2,backZ+.05,fm);
  addB(open+.16,.08,.14,cxA,leafH+.04,backZ+.05,fm);
  addB(.05,leafH,.08,cxA,leafH/2,backZ+.05,fm);
  const lt=doorLeafTex();
  for(const s of [-1,1]){
    const leaf=addB(leafW,leafH,.05,cxA+s*(leafW/2+.02),leafH/2,backZ+.04,new THREE.MeshStandardMaterial({map:lt,roughness:.55}));
    if(s>0)leaf.scale.x=-1;
    addB(leafW*.78,.06,.06,cxA+s*(leafW/2+.02),1.02,backZ+.11,M.steel);
    for(const e of [-1,1])addB(.05,.12,.08,cxA+s*(leafW/2+.02)+e*leafW*.38,1.02,backZ+.09,M.dark);
  }
  const tr=new THREE.Mesh(new THREE.PlaneGeometry(open+.16,2.55-leafH-.12),new THREE.MeshStandardMaterial({color:0x5d7480,roughness:.1,metalness:.3}));
  tr.position.set(cxA,(2.55+leafH+.08)/2,backZ+.02);scene.add(tr);
  decal(ALC.x1,(ALC.back+ALC.face)/2,'e',.62,.36,1.55,new THREE.MeshBasicMaterial({map:(()=>{const [c,x]=cvs(256,150);x.fillStyle='#2f3236';x.fillRect(0,0,256,150);x.fillStyle='#bf5700';x.fillRect(0,0,256,8);x.fillStyle='#fff';x.font=`700 54px ${SIGNF}`;x.fillText('3.128',20,74);x.font=`500 22px ${SIGNF}`;x.fillStyle='#d4d6d8';x.fillText('GSB ACTIVE LEARNING',20,108);x.fillText('CLASSROOM',20,134);return tex(c)})()}),.02);
  const cr=new THREE.Mesh(new THREE.BoxGeometry(.03,.14,.09),M.black);cr.position.set(X(ALC.x2)-.02,1.15,backZ+.5);scene.add(cr);
  const led=new THREE.Mesh(new THREE.PlaneGeometry(.02,.02),new THREE.MeshBasicMaterial({color:0x37d36b}));led.rotation.y=-Math.PI/2;led.position.set(X(ALC.x2)-.036,1.19,backZ+.5);scene.add(led);
  decal((ALC.x1+ALC.x2)/2,ALC.face,'s',1.9,.475,2.88,new THREE.MeshBasicMaterial({map:signTex('GSB 3.128','Active Learning Classroom')}),.02);
  const dl=new THREE.Mesh(new THREE.CircleGeometry(.12,18),M.light);dl.rotation.x=Math.PI/2;dl.position.set(cxA,2.549,(backZ+faceZ)/2);scene.add(dl);
  const pl2=new THREE.PointLight(0xfff0dc,.35,5,1.6);pl2.position.set(cxA,2.3,(backZ+faceZ)/2);scene.add(pl2);
}

// ---------- doors & room signs (official map px) ----------
const DOORLEAF=doorLeafTex();
const ELEVT=(()=>{const [c,x]=cvs(256,512);const g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,'#3a3029');g.addColorStop(.5,'#5b4e43');g.addColorStop(1,'#352c26');x.fillStyle=g;x.fillRect(0,0,256,512);
  for(let i=0;i<600;i++){x.fillStyle=`rgba(255,255,255,${rnd()*.12})`;x.fillRect(0,rnd()*512,256,1)}x.fillStyle='#55595d';x.fillRect(126,0,4,512);x.strokeStyle='#606468';x.lineWidth=10;x.strokeRect(0,0,256,512);return tex(c)})();
const STAIRT=(()=>{const [c,x]=cvs(256,512);x.fillStyle='#7d8287';x.fillRect(0,0,256,512);x.fillStyle='#2b2724';x.fillRect(0,0,256,8);x.fillRect(0,0,8,512);x.fillRect(248,0,8,512);
  x.fillStyle='#bcd7e2';x.fillRect(150,70,40,120);x.strokeStyle='#3a3530';x.lineWidth=4;x.strokeRect(150,70,40,120);x.fillStyle='#cfd2d4';x.fillRect(20,250,200,14);return tex(c)})();
const CORPT=(()=>{const [c,x]=cvs(256,600);x.fillStyle='#8a5530';x.fillRect(0,0,256,600);for(let i=0;i<140;i++){x.fillStyle=`rgba(60,30,10,${rnd()*.22})`;x.fillRect(rnd()*256,0,1+rnd()*2,600)}
  x.fillStyle='#2a2522';x.fillRect(40,50,176,300);x.fillStyle='#e9cf9c';x.fillRect(48,58,160,284);x.fillStyle='#c9a46a';x.fillRect(48,250,160,92);x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.moveTo(52,62);x.lineTo(110,62);x.lineTo(52,160);x.fill();
  x.fillStyle='#cfd2d4';x.fillRect(196,330,44,10);x.fillStyle='#b9bcbf';x.fillRect(0,545,256,55);return tex(c)})();
const GLASST=(()=>{const [c,x]=cvs(256,512);x.fillStyle='#1d2228';x.fillRect(0,0,256,512);x.fillStyle='#3d566a';x.fillRect(14,14,228,484);
  for(let i=0;i<5;i++){x.fillStyle=['#35e06b','#ff3b30','#f2f2f2'][i%3];x.fillRect(30,40+i*16,90+rnd()*90,6)}   // trading-screen glow behind the glass
  x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.moveTo(20,20);x.lineTo(90,20);x.lineTo(20,140);x.fill();x.fillStyle='#c9ccce';x.fillRect(210,200,10,110);return tex(c)})();
function doorO(ox,oy,dir,o={}){
  const w=o.w||1.0,h=o.h||2.15,mapT=o.tex||DOORLEAF;
  const d=DIR[dir],ax=d.n[1]!==0?1:0,az=d.n[0]!==0?1:0;     // unit step along the wall
  if(o.double){const hw=w/2;
    decal(OX(ox)-ax*hw/2/S,OY(oy)-az*hw/2/S,dir,hw,h,h/2,new THREE.MeshStandardMaterial({map:mapT,roughness:.55}),.014);
    decal(OX(ox)+ax*hw/2/S,OY(oy)+az*hw/2/S,dir,hw,h,h/2,new THREE.MeshStandardMaterial({map:mapT,roughness:.55}),.014).scale.x=-1;
  }else decal(OX(ox),OY(oy),dir,w,h,h/2,new THREE.MeshStandardMaterial({map:mapT,roughness:.55}),.014);
  if(o.elev)decal(OX(ox)+ax*(w/2+.25)/S,OY(oy)+az*(w/2+.25)/S,dir,.07,.07,1.1,new THREE.MeshBasicMaterial({color:0xfff2c2}),.02);
  if(o.label){const pw=(o.label+(o.sub||'')).length>22?.42:.3;decal(OX(ox)+ax*(w/2+.12+pw/2)/S*(o.elev?-1:1),OY(oy)+az*(w/2+.12+pw/2)/S*(o.elev?-1:1),dir,pw,.3,1.55,new THREE.MeshBasicMaterial({map:plaqueTex(o.label,o.sub)}),.02)}
}
const DOORS=[
  // GSB south strip
  [880,1046,'w',{w:.9,label:'3.102'}],
  [975,1000,'e',{tex:STAIRT,label:'STAIR 1',sub:'Floor 3 · 3.1S1'}],
  [1025,1013,'n',{label:'3.108'}],
  [1043,1000,'w',{label:'MEN',sub:'Restroom'}],
  [1212,988,'n',{label:'WOMEN',sub:'Restroom'}],
  [1276,1010,'e',{label:'3.114'}],
  [1276,1048,'e',{label:'3.116'}],
  // lobby
  [1300,893,'s',{tex:CORPT,h:2.2,label:'CORPORATE & FOUNDATION',sub:'Relations · 3.126'}],
  [1305,1095,'w',{tex:GLASST,w:1.1,h:2.3,label:'FINANCIAL EDUCATION',sub:'& Research Center · 3.120'}],
  // CBA south strip (doors face the corridor)
  [898,1141,'s',{label:'3.312'}],[925,1141,'s',{label:'3.310'}],[1005,1141,'s',{label:'Custodial',sub:'3.306'}],
  [1100,1141,'s',{tex:STAIRT,label:'STAIR',sub:'CBA'}],
  [830,1141,'s',{label:'WOMEN',sub:'Restroom'}],[763,1141,'s',{w:.8,label:'3.324'}],[728,1141,'s',{label:'MEN',sub:'Restroom'}],
  [668,1141,'s',{label:'3.330'}],[580,1141,'s',{tex:STAIRT,label:'STAIR',sub:'CBA'}],
  // CBA main rooms (doors face the corridor from the south)
  [1216,1182,'n',{w:1.8,double:true,label:'GLOBAL SUSTAINABILITY',sub:'Leadership Institute · 3.302'}],
  [1048,1182,'n',{w:1.8,double:true,label:'CBA EVENTS ROOM',sub:'3.304'}],
];
for(const dd of DOORS)doorO(...dd);
// 3.104 / 3.106 doors on the classroom block's chamfered corners
{const dm=()=>new THREE.MeshStandardMaterial({map:DOORLEAF,roughness:.55});
}
// wayfinding at the connectors and the ends that aren't built yet
const signO=(ox,oy,dir,a,b,y=2.2,w=2.2)=>OD(ox,oy,dir,w,w*.25,y,new THREE.MeshBasicMaterial({map:signTex(a,b)}),.02);
signO(884,1100,'w','CBA  ↓','Events Room · Atrium · Lounge');
signO(1276,1100,'e','CBA  ↓','South corridor · 3.302 · 3.304');

// ---------- details from the photos ----------
// Bulletin board on the continuous wood face of the women's restroom / 3.114 block.
{const [c,x]=cvs(768,460);
 x.fillStyle='#3a2618';x.fillRect(0,0,768,460);x.fillStyle='#e9e1d3';x.fillRect(16,16,736,428);
 x.fillStyle='#bf5700';x.fillRect(16,16,250,428);
 x.fillStyle='#fff';x.font=`600 26px ${SIGNF}`;x.fillText('The University of Texas at Austin',30,56);x.font=`700 34px ${SIGNF}`;x.fillText('McCombs School',30,96);x.fillText('of Business',30,132);
 const fl=[['INVESTMENT BANKING','Info sessions','#1d3557'],['CASE COMPETITION','Spring kickoff','#c1121f'],['BUILD YOUR NETWORK','Alumni mixer · Thu','#2a9d8f'],['SUSTAINABILITY','Speaker series','#386641'],['INTERNSHIP FAIR','Bring 10 resumes','#6a4c93'],['FILM FESTIVAL','Student showcase','#111'],['FINANCIAL MODELING','Workshop','#e76f51'],['STARTUP LAB','Pitch night','#264653'],['STUDY ABROAD','Info table','#8d0801']];
 let i=0;for(let r=0;r<3;r++)for(let k=0;k<3;k++){const f=fl[i++];const fx=290+k*152+(rnd()*14-7),fy=30+r*136+(rnd()*10-5);
   x.save();x.translate(fx+66,fy+60);x.rotate((rnd()-.5)*.08);x.fillStyle=f[2];x.fillRect(-66,-60,132,120);x.fillStyle='#fff';x.font=`700 17px ${SIGNF}`;x.fillText(f[0],-58,-30);x.font='400 14px Rubik,sans-serif';x.fillText(f[1],-58,-8);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(-58,16,70,4);x.fillRect(-58,26,90,4);x.fillStyle='#fff';x.fillRect(30,24,26,26);x.restore()}
 OD(1250,988,'n',2.4,1.44,1.55,new THREE.MeshStandardMaterial({map:tex(c),roughness:.8}),.03);}
// column at the mouth of the side corridor
{const [cx_,cz]=W_(1098,902),c=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,H,24),M.column);c.position.set(cx_,H/2,cz);scene.add(c);camBlockers.push(c);addCollider(cx_-.36,cz-.36,cx_+.36,cz+.36)}
// fire hose cabinet + switch beside the 3.128 entry
OB(1188,895,1197,896.4,1.0,2.1,M.red,{cam:false});
{const [c,x]=cvs(128,64);x.fillStyle='#b3221c';x.fillRect(0,0,128,64);x.fillStyle='#fff';x.font=`700 22px ${SIGNF}`;x.textAlign='center';x.fillText('FIRE HOSE',64,40);
 OD(1192.5,896.4,'s',.5,.25,1.85,new THREE.MeshBasicMaterial({map:tex(c)}),.01);}
OD(1240,895,'s',.08,.12,1.2,std({color:0xf4f4f0}),.01);
// benches
function bench(a,b,c,d){
  box(a,b,c,d,.38,.47,M.bench,{cam:false});
  const x1=X(a),x2=X(c),z1=Z(b),z2=Z(d);
  for(const [lx,lz] of [[x1+.15,(z1+z2)/2],[x2-.15,(z1+z2)/2],[(x1+x2)/2,z1+.15],[(x1+x2)/2,z2-.15]]){const l=new THREE.Mesh(new THREE.BoxGeometry(.12,.38,.12),M.dark);l.position.set(lx,.19,lz);scene.add(l)}
}
const benchO=(a,b,c,d)=>bench(OX(a),OY(b),OX(c),OY(d));
benchO(1163,895,1168,914);    // perpendicular bench with the student sitting
// windows on the west facade, seen across the open stair; two poster easels by the railing
{const [c,x]=cvs(1024,256);
 const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#a9cde6');g.addColorStop(.6,'#e4eff3');g.addColorStop(1,'#cfd8cf');x.fillStyle=g;x.fillRect(0,0,1024,256);
 x.fillStyle='#d9cbb4';x.fillRect(420,90,300,140);x.fillStyle='#bfae95';for(let i=0;i<9;i++)for(let j=0;j<4;j++)x.fillRect(435+i*31,104+j*30,18,16);
 for(let i=0;i<34;i++){x.fillStyle=['#5f7f4a','#4c6b3c','#728f55'][i%3];x.beginPath();x.arc(rnd()*1024,200+rnd()*40,20+rnd()*34,0,7);x.fill()}
 x.strokeStyle='#2c2f33';x.lineWidth=9;for(let i=-2;i<=8;i++){x.beginPath();x.moveTo(i*150,256);x.lineTo(i*150+120,0);x.stroke()}   // slanted curtain-wall mullions
 x.fillStyle='#2c2f33';x.fillRect(0,0,1024,8);x.fillRect(0,248,1024,8);x.fillRect(0,128,1024,6);
 }
function easel(mx,my,col,t1,t2,rot){
  const g=new THREE.Group();g.position.set(X(mx),0,Z(my));g.rotation.y=rot;
  const [c,x]=cvs(256,340);x.fillStyle='#f6f3ee';x.fillRect(0,0,256,340);x.fillStyle=col;x.fillRect(0,0,256,150);x.fillStyle='#fff';x.font=`700 40px ${SIGNF}`;x.fillText(t1,18,70);x.font=`600 28px ${SIGNF}`;x.fillText(t2,18,118);
  x.fillStyle='#555';for(let i=0;i<5;i++)x.fillRect(18,180+i*26,150+rnd()*60,8);
  const p=new THREE.Mesh(new THREE.PlaneGeometry(.66,.88),new THREE.MeshBasicMaterial({map:tex(c)}));p.position.set(0,1.25,0);p.rotation.x=-.12;g.add(p);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(.66,.88),M.dark);back.position.set(0,1.25,-.01);back.rotation.set(-.12,Math.PI,0);g.add(back);
  for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.03,1.75,.03),M.black);l.position.set(s*.28,.86,.03);l.rotation.x=-.12;g.add(l)}
  const l=new THREE.Mesh(new THREE.BoxGeometry(.03,1.7,.03),M.black);l.position.set(0,.85,-.25);l.rotation.x=.25;g.add(l);
  scene.add(g);addCollider(X(mx)-.35,Z(my)-.35,X(mx)+.35,Z(my)+.35);
}
easel(OX(845),OY(958),'#bf5700','PEER COACH','Drop-in hours',Math.PI/2);
easel(OX(845),OY(985),'#1d3557','BREAK THE MOLD','Speaker series',Math.PI/2);
// hanging wayfinding sign by the elevators, printed on both sides like the real one
{const face=(cols)=>{const [c,x]=cvs(1280,200);x.fillStyle='#2f3236';x.fillRect(0,0,1280,200);x.fillStyle='#f4f2ee';x.fillRect(6,6,1268,188);
   const w=1268/cols.length;cols.forEach((col,i)=>{const x0=6+i*w;if(i){x.fillStyle='#2f3236';x.fillRect(x0,30,3,140)}x.fillStyle='#2b2d30';x.font=`700 42px ${SIGNF}`;
     const ar=col[0],L=col.slice(1);if(ar==='←')x.fillText('←',x0+16,60);if(ar==='↑')x.fillText('↑',x0+16,60);if(ar==='→')x.fillText('→',x0+w-44,60);
     x.font=`500 30px Rubik,sans-serif`;L.forEach((t,k)=>x.fillText(t,x0+(ar==='→'?18:60),58+k*40))});return new THREE.MeshBasicMaterial({map:tex(c)})};
 const east=face([['←','Frito Lay Student','Leadership Center','CBA Event Room'],['→','Collaboration Center','UT Copy Center','Media Services Counter']]);
 const west=face([['←','Collaboration Center','UT Copy Center','Media Services','Counter'],['↑','McCombs','Alumni Network Office','Legacy Event Room'],['→','Frito Lay Student','Leadership Center','CBA Event Room']]);
 const [sx_,sz_]=W_(905,950);const s=new THREE.Mesh(new THREE.BoxGeometry(.06,.62,3.8),[east,west,M.dark,M.dark,M.dark,M.dark]);s.position.set(sx_,2.76,sz_);scene.add(s);
 for(const dz of [-1.5,1.5]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,H-3.07,6),M.steel);r.position.set(sx_,(H+3.07)/2,sz_+dz);scene.add(r)}}

// ---------- east lobby: 3.126, Salem Center 3.124 + stock ticker, north entrance ----------
// 3.126 sidelight with the department plaque
{const [c,x]=cvs(300,420);x.fillStyle='#3a2a20';x.fillRect(0,0,300,420);x.fillStyle='#e7c995';x.fillRect(14,14,272,392);x.fillStyle='#caa46b';x.fillRect(14,300,272,106);x.fillStyle='#6b4a2f';x.fillRect(30,330,120,8);
 x.fillStyle='#fbfaf6';x.fillRect(30,120,240,90);x.fillStyle='#bf5700';x.fillRect(30,120,6,90);x.fillStyle='#333';x.font='500 13px Rubik,sans-serif';x.fillText('The University of Texas at Austin',44,142);x.fillText('McCombs School of Business',44,160);x.font=`700 17px ${SIGNF}`;x.fillText('CORPORATE & FOUNDATION',44,184);x.fillText('RELATIONS · 3.126',44,202);
 OD(1278,893,'s',1.3,1.82,1.25,new THREE.MeshBasicMaterial({map:tex(c)}),.014);}
// wall clock on a bracket, showing the real time
const [ckc,ckx]=cvs(256,256);const clockTex=tex(ckc);let lastSec=-1;
function drawClock(){const d=new Date(),s=d.getSeconds();if(s===lastSec)return;lastSec=s;const x=ckx;x.clearRect(0,0,256,256);x.fillStyle='#fbfbf8';x.beginPath();x.arc(128,128,122,0,7);x.fill();x.strokeStyle='#222';x.lineWidth=8;x.stroke();
 x.fillStyle='#111';x.font='600 30px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';for(let i=1;i<=12;i++){const a=i/12*Math.PI*2-Math.PI/2;x.fillText(i,128+Math.cos(a)*92,128+Math.sin(a)*92)}
 const hand=(a,l,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(128,128);x.lineTo(128+Math.cos(a-Math.PI/2)*l,128+Math.sin(a-Math.PI/2)*l);x.stroke()};
 const h=d.getHours()%12,m=d.getMinutes();hand((h+m/60)/12*Math.PI*2,55,9,'#111');hand((m+s/60)/60*Math.PI*2,82,6,'#111');hand(s/60*Math.PI*2,90,2,'#c0392b');clockTex.needsUpdate=true}
drawClock();
{const [cxw,wz]=W_(1308,893),cy=2.45,cz=wz+.34;
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.08,32),M.dark);rim.rotation.z=Math.PI/2;rim.position.set(cxw,cy,cz);scene.add(rim);
 const cm=new THREE.MeshBasicMaterial({map:clockTex});
 for(const s of [1,-1]){const f=new THREE.Mesh(new THREE.CircleGeometry(.22,32),cm);f.position.set(cxw+s*.042,cy,cz);f.rotation.y=s*Math.PI/2;scene.add(f)}
 const br=new THREE.Mesh(new THREE.BoxGeometry(.05,.06,.34),M.dark);br.position.set(cxw,cy+.27,wz+.17);scene.add(br);}
// trash can, AED, events screen on the angled wall
{const [tx_,tz]=W_(1322,912),t=new THREE.Mesh(new THREE.CylinderGeometry(.24,.22,.8,20),std({color:0x8f9396,metalness:.5,roughness:.45}));t.position.set(tx_,.4,tz);scene.add(t);addCollider(tx_-.25,tz-.25,tx_+.25,tz+.25)}
{const [c,x]=cvs(128,160);x.fillStyle='#f4f4f2';x.fillRect(0,0,128,160);x.strokeStyle='#999';x.lineWidth=4;x.strokeRect(2,2,124,156);x.fillStyle='#d62828';x.font=`700 34px ${SIGNF}`;x.textAlign='center';x.fillText('AED',64,48);x.beginPath();x.moveTo(64,130);x.bezierCurveTo(10,95,30,60,64,82);x.bezierCurveTo(98,60,118,95,64,130);x.fill();
 segDecal(DIAG,.62,.42,.52,1.45,new THREE.MeshBasicMaterial({map:tex(c)}),[1340,920]);}
{const [c,x]=cvs(256,160);x.fillStyle='#111';x.fillRect(0,0,256,160);x.fillStyle='#16324f';x.fillRect(8,8,240,144);x.fillStyle='#fff';x.font=`700 26px ${SIGNF}`;x.fillText('MCCOMBS EVENTS',22,48);x.font='400 16px Rubik,sans-serif';x.fillStyle='#cfe0f0';x.fillText('Salem Center talk · 5:30 PM',22,84);x.fillText('Finance Club · 3.120',22,110);
 segDecal(DIAG,.3,1.0,.62,1.8,new THREE.MeshBasicMaterial({map:tex(c)}),[1340,920]);}
// column in front of the north entrance doors
{const [cxx,czz]=W_(1440,862),c=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,H,24),std({color:0x515c62,roughness:.6}));c.position.set(cxx,H/2,czz);scene.add(c);camBlockers.push(c);addCollider(cxx-.38,czz-.38,cxx+.38,czz+.38)}
// north entrance: glass storefront along the angled opening, looking out to the stairs and trees
OSeg(...ENT,M.dark,'#2fd36b');
{const [c,x]=cvs(2048,540);
 const g=x.createLinearGradient(0,0,0,300);g.addColorStop(0,'#cfe2ec');g.addColorStop(1,'#eef2ea');x.fillStyle=g;x.fillRect(0,0,2048,540);
 x.fillStyle='#d8c6a6';x.fillRect(300,60,520,190);x.fillStyle='#c4ad88';for(let i=0;i<10;i++)for(let j=0;j<3;j++)x.fillRect(320+i*50,80+j*55,30,30);
 for(let i=0;i<60;i++){x.fillStyle=['#5f7f4a','#4c6b3c','#728f55','#6d8a4e'][i%4];x.beginPath();x.arc(rnd()*2048,120+rnd()*200,30+rnd()*50,0,7);x.fill()}
 for(let i=0;i<14;i++){const y=210+i*13,w=220+i*14;x.fillStyle=i%2?'#b9a58c':'#a8937a';x.fillRect(560-w/2,y,w,13)}
 x.fillStyle='#55504a';x.fillRect(440,200,6,190);x.fillRect(680,200,6,190);
 x.fillStyle='#a0705a';x.fillRect(0,385,2048,155);x.strokeStyle='rgba(70,40,30,.35)';x.lineWidth=2;for(let y=395;y<540;y+=14){x.beginPath();x.moveTo(0,y);x.lineTo(2048,y);x.stroke()}
 x.fillStyle='#4b5d3a';x.fillRect(0,360,2048,26);
 for(const [px,py] of [[520,250],[600,330],[1180,360],[1450,345]]){x.fillStyle='#2b2b30';x.fillRect(px,py,14,40);x.beginPath();x.arc(px+7,py-7,8,0,7);x.fill()}
 x.fillStyle='#16181a';x.fillRect(0,0,2048,22);x.fillRect(0,518,2048,22);x.fillRect(0,0,22,540);x.fillRect(2026,0,22,540);
 for(let i=1;i<8;i++)x.fillRect(i*256-9,0,18,540);
 x.fillRect(0,64,2048,14);x.fillRect(0,380,2048,16);
 x.fillStyle='#c9ccce';for(let i=0;i<8;i++)x.fillRect(i*256+50,280,156,10);
 const [ea,ez]=W_(ENT[0],ENT[1]),[eb,ezb]=W_(ENT[2],ENT[3]),EL=Math.hypot(eb-ea,ezb-ez);
 segDecal(ENT,.5,EL-.2,2.6,1.3,new THREE.MeshBasicMaterial({map:tex(c)}),[1380,900]);}
const exitMat=(()=>{const [c,x]=cvs(256,96);x.fillStyle='#1a1a1a';x.fillRect(0,0,256,96);x.fillStyle='#ff3b30';x.font=`700 70px ${SIGNF}`;x.textAlign='center';x.textBaseline='middle';x.fillText('EXIT',128,52);return new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false})})();
segDecal(ENT,.22,.7,.26,3.0,exitMat,[1380,900],.19);
{const [mx_,mz_]=W_(1418,858),[ea,ez]=W_(ENT[0],ENT[1]),[eb,ezb]=W_(ENT[2],ENT[3]);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(eb-ea,ezb-ez)-.6,1.8),std({color:0x3c3632,roughness:1}));m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(ezb-ez,eb-ea);m.position.set(mx_,.006,mz_);scene.add(m);
 const [hx,hz]=W_(1392,882);const s=new THREE.Mesh(new THREE.BoxGeometry(.05,.26,.7),[exitMat,exitMat,M.dark,M.dark,M.dark,M.dark]);s.position.set(hx,3.0,hz);s.rotation.y=-Math.atan2(ezb-ez,eb-ea);scene.add(s);
 const r=new THREE.Mesh(new THREE.BoxGeometry(.04,.17,.04),M.dark);r.position.set(hx,3.21,hz);scene.add(r);}

// ---- Salem Center 3.124: curved glass (traced point by point), pixel film, LED stock ticker on top ----
const SALEM=[[1302,1062],[1304,1030],[1310,1000],[1322,972],[1340,950],[1362,932],[1390,921],[1418,919],[1440,914],[1456,902],[1463,887],[1462,872]].map(([a,b])=>W_(a,b));
const NP=SALEM.length-1,DOORI=8,SIN=W_(1420,1010);            // SIN = a point inside Salem
const segN=i=>{const [ax,az]=SALEM[i],[bx,bz]=SALEM[i+1];let nx=-(bz-az),nz=bx-ax;const L=Math.hypot(nx,nz);nx/=L;nz/=L;
  const mx=(ax+bx)/2,mz=(az+bz)/2;if((SIN[0]-mx)*nx+(SIN[1]-mz)*nz>0){nx=-nx;nz=-nz}return [nx,nz]};   // outward (lobby side)
const vtxN=i=>{const a=i>0?segN(i-1):segN(i),b=i<NP?segN(i):segN(i-1);const x=a[0]+b[0],z=a[1]+b[1],L=Math.hypot(x,z);return [x/L,z/L]};
const SLEN=[0];for(let i=0;i<NP;i++)SLEN.push(SLEN[i]+Math.hypot(SALEM[i+1][0]-SALEM[i][0],SALEM[i+1][1]-SALEM[i][1]));
const ARC_TOTAL=SLEN[NP];
// text reads left-to-right for someone in the lobby facing the glass
const FLIP=(()=>{const [nx,nz]=segN(0),tx=SALEM[1][0]-SALEM[0][0],tz=SALEM[1][1]-SALEM[0][1];return tx*nz+tz*(-nx)<0})();
function polyBand(o0,o1,y0,y1,flipU){const pos=[],uv=[],idx=[];for(let i=0;i<=NP;i++){const [nx,nz]=vtxN(i),[x,z]=SALEM[i],t=SLEN[i]/ARC_TOTAL,u=flipU?1-t:t;
    pos.push(x+nx*o0,y0,z+nz*o0,x+nx*o1,y1,z+nz*o1);uv.push(u,0,u,1)}
  for(let i=0;i<NP;i++){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
const filmTex=(()=>{const [c,x]=cvs(256,384);x.fillStyle='rgba(28,33,38,.5)';x.fillRect(0,0,256,384);const cs=11;
  for(let y=0;y<384;y+=cs)for(let xx=0;xx<256;xx+=cs){const p=Math.pow(Math.max(0,Math.min(1,(y/384-.32)/.6)),1.3)*.85;if(rnd()<p){x.fillStyle='rgba(238,238,236,.95)';if(rnd()<.15){x.beginPath();x.moveTo(xx,y);x.lineTo(xx+cs,y);x.lineTo(xx,y+cs);x.fill()}else x.fillRect(xx,y,cs,cs)}}
  x.fillStyle='#1d1f22';x.fillRect(0,0,256,7);x.fillRect(0,377,256,7);x.fillRect(0,0,7,384);x.fillRect(249,0,7,384);return tex(c)})();
const salemDoorTex=(()=>{const [c,x]=cvs(256,384);x.fillStyle='rgba(14,17,21,.88)';x.fillRect(0,0,256,384);x.fillStyle='#1d1f22';x.fillRect(0,0,256,10);x.fillRect(0,374,256,10);x.fillRect(0,0,10,384);x.fillRect(246,0,10,384);x.fillRect(124,0,8,384);
  x.fillStyle='#c9ccce';x.fillRect(100,150,8,90);x.fillRect(148,150,8,90);x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.moveTo(20,20);x.lineTo(70,20);x.lineTo(20,110);x.fill();return tex(c)})();
const glassMat=m=>new THREE.MeshStandardMaterial({map:m,transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.15,metalness:.1});
const filmMat=glassMat(filmTex),salemDoorMat=glassMat(salemDoorTex);
for(let i=0;i<NP;i++){
  const pa=SALEM[i],pb=SALEM[i+1],len=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]),ang=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]);
  const mx=(pa[0]+pb[0])/2,mz=(pa[1]+pb[1])/2;
  const put=(geo,mat,y,cam)=>{const m=new THREE.Mesh(geo,mat);m.position.set(mx,y,mz);m.rotation.y=-ang;scene.add(m);if(cam)camBlockers.push(m);return m};
  put(new THREE.PlaneGeometry(Math.max(.2,len-.3),2.33),i===DOORI?salemDoorMat:filmMat,1.17,true);
  put(new THREE.BoxGeometry(len+.02,.08,.3),M.dark,.04);
  put(new THREE.BoxGeometry(len+.02,.26,.3),M.wall,2.46,true);
  put(new THREE.BoxGeometry(len+.02,.42,.3),M.black,2.8,true);
  put(new THREE.BoxGeometry(len+.02,H-3.01,.3),M.wall,(3.01+H)/2,true);
  segs.push({ax:pa[0],az:pa[1],bx:pb[0],bz:pb[1],h:.15});
}
for(let i=0;i<=NP;i++){const [nx,nz]=vtxN(i),p=SALEM[i],m=new THREE.Mesh(new THREE.BoxGeometry(.32,2.35,.36),M.wall);m.position.set(p[0],1.175,p[1]);m.rotation.y=Math.atan2(nx,nz);scene.add(m);camBlockers.push(m)}
const segMid=i=>[(SALEM[i][0]+SALEM[i+1][0])/2,(SALEM[i][1]+SALEM[i+1][1])/2];
const SALEM_FRONT=(()=>{const [mx,mz]=segMid(DOORI),[nx,nz]=segN(DOORI);return [mx+nx*1.05,mz+nz*1.05]})();
{const i=DOORI-1,[mx,mz]=segMid(i),[nx,nz]=segN(i);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.375),new THREE.MeshBasicMaterial({map:signTex('SALEM CENTER','for Policy · GSB 3.124')}));m.position.set(mx+nx*.17,1.75,mz+nz*.17);m.rotation.y=Math.atan2(nx,nz);scene.add(m);}
// inside Salem (seen through the glass)
for(const [ox,oy,r] of [[1352,1012,.4],[1392,972,.9],[1436,952,1.2],[1425,1032,.2]]){const [tx_,tz]=W_(ox,oy);
  const g=new THREE.Group();g.position.set(tx_,0,tz);g.rotation.y=r;
  const top=new THREE.Mesh(new THREE.BoxGeometry(.9,.05,2.2),std({color:0xe8e2d6,roughness:.5}));top.position.y=.74;g.add(top);
  for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.8,.72,.06),M.dark);l.position.set(0,.37,s*1.0);g.add(l);
    for(const k of [-.6,.6]){const ch=new THREE.Mesh(new THREE.BoxGeometry(.45,.5,.45),std({color:0x2d3640}));ch.position.set(s*.75,.25,k);g.add(ch)}}
  scene.add(g);}
{const [c,x]=cvs(512,200);x.fillStyle='#0f2236';x.fillRect(0,0,512,200);x.fillStyle='#ffb02e';x.fillRect(0,0,512,8);x.fillStyle='#fff';x.font=`700 48px ${SIGNF}`;x.fillText('SALEM CENTER',30,90);x.font=`500 30px ${SIGNF}`;x.fillStyle='#cfe0f0';x.fillText('FOR POLICY · 3.124',30,130);
 OD(1395,1062,'n',3.0,1.17,1.7,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
{const [lx,lz]=W_(1400,990),l=new THREE.PointLight(0xcfe0ff,.45,12,1.5);l.position.set(lx,2.8,lz);scene.add(l)}

// LED ticker
const TICK=[['JPM',342.34],['MCD',281.65],['MRK',147.39],['HD',350.57],['HON',227.40],['AAPL',268.10],['MSFT',512.33],['KO',70.12],['XOM',117.85],['NVDA',191.20],['WMT',103.44],['DIS',112.60],['FMX',98.70],['ASR',315.20],['GOLF',72.15],['GIII',27.90],['AS',37.80],['TSLA',430.10]].map(([s,p])=>({s,p,o:p*(1+(rnd()-.5)*.02)}));
const [tkc,tkx]=cvs(8192,96);
function drawTicker(){
  const x=tkx,W=tkc.width;x.fillStyle='#050505';x.fillRect(0,0,W,96);x.textBaseline='middle';let px=24;
  const sep=()=>{x.fillStyle='#3a3a3a';x.fillRect(px,16,3,64);px+=34};
  const msg=(t,col)=>{x.font='500 56px Rubik,sans-serif';x.fillStyle=col;x.fillText(t,px,50);px+=x.measureText(t).width+30;sep()};
  TICK.forEach((q,i)=>{
    if(i===6)msg('McCombs School of Business','#2f8cff');
    if(i===13)msg('Salem Center for Policy','#ffb02e');
    const ch=q.p-q.o,up=ch>=0,col=up?'#35e06b':'#ff3b30';
    x.font=`700 62px ${SIGNF}`;x.fillStyle='#f2f2f2';x.fillText(q.s,px,50);px+=x.measureText(q.s).width+16;
    x.fillStyle=col;x.font=`600 62px ${SIGNF}`;const ps=q.p.toFixed(2);x.fillText(ps,px,50);px+=x.measureText(ps).width+12;
    x.font=`600 26px ${SIGNF}`;x.fillText((up?'+':'')+ch.toFixed(2),px,30);x.fillText((up?'+':'')+(ch/q.o*100).toFixed(2)+'%',px,70);px+=84;sep();
  });
  x.fillStyle='rgba(0,0,0,.5)';for(let i=0;i<W;i+=4)x.fillRect(i,0,1.3,96);for(let j=0;j<96;j+=4)x.fillRect(0,j,W,1.3);
  return px;
}
{const used=drawTicker();tkc.width=Math.min(8192,Math.ceil(used/64)*64+64);drawTicker();}
const tickerTex=tex(tkc,true),tickerTex2=tex(tkc,true);
const TK_M=tkc.width/96*.38,ARC_LEN=ARC_TOTAL;
tickerTex.repeat.x=ARC_LEN/TK_M;tickerTex2.repeat.x=2.4/(tkc.width/96*.24);
scene.add(new THREE.Mesh(polyBand(.17,.17,2.62,2.99,FLIP),new THREE.MeshBasicMaterial({map:tickerTex,toneMapped:false,side:THREE.DoubleSide})));
segDecal(ENT,.64,2.4,.24,2.8,new THREE.MeshBasicMaterial({map:tickerTex2,toneMapped:false}),[1380,900],.19);
// RGB glow the ticker throws on the ceiling and the polished floor
const glowTex=(()=>{const [c,x]=cvs(1024,64);const cols=['#ff2a3a','#2aff6a','#2a6aff','#ffb02e','#2aff6a','#ff2a3a','#2a6aff','#2aff6a'];const g=x.createLinearGradient(0,0,1024,0);cols.forEach((cc,i)=>g.addColorStop(i/(cols.length-1),cc));x.fillStyle=g;x.fillRect(0,0,1024,64);
  x.globalCompositeOperation='destination-in';const v=x.createLinearGradient(0,64,0,0);v.addColorStop(0,'rgba(0,0,0,1)');v.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=v;x.fillRect(0,0,1024,64);return tex(c,true)})();
const glowMat=o=>new THREE.MeshBasicMaterial(Object.assign({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false},o));
scene.add(new THREE.Mesh(polyBand(.16,1.9,H-.02,H-.02,FLIP),glowMat({opacity:.6})));
scene.add(new THREE.Mesh(polyBand(.3,3.2,.02,.02,FLIP),glowMat({opacity:.14})));
for(const [vi,col] of [[2,0xff3040],[6,0x30ff70],[9,0x3060ff]]){const p=SALEM[vi],[nx,nz]=vtxN(vi);const l=new THREE.PointLight(col,.45,6,1.6);l.position.set(p[0]+nx*.8,2.9,p[1]+nz*.8);scene.add(l)}
let tickClock=0;
function updateLobby(dt){
  drawClock();
  const sp=1.5*dt;tickerTex.offset.x=(tickerTex.offset.x+sp/TK_M)%1;tickerTex2.offset.x=(tickerTex2.offset.x+sp/(tkc.width/96*.24))%1;glowTex.offset.x=(glowTex.offset.x+sp/ARC_LEN)%1;
  tickClock+=dt;if(tickClock>4){tickClock=0;TICK.forEach(q=>q.p=Math.max(1,q.p*(1+(rnd()-.5)*.004)));drawTicker();tickerTex.needsUpdate=true;tickerTex2.needsUpdate=true}
}

// ---------- corridor loop around the classroom block (from the walk-around video) ----------
// projecting "Classroom 3.xxx" flag signs, like the ones in the video
function flagSign(ox,oy,dir,top,sub){
  const d=DIR[dir],[wx,wz]=W_(ox,oy),mat=new THREE.MeshBasicMaterial({map:flagTex(sub)});
  const along=d.n[0]!==0;                       // wall faces ±x → corridor runs along z
  const g=along?new THREE.BoxGeometry(.38,.38,.035):new THREE.BoxGeometry(.035,.38,.38);
  const mats=along?[M.dark,M.dark,M.dark,M.dark,mat,mat]:[mat,mat,M.dark,M.dark,M.dark,M.dark];
  const s=new THREE.Mesh(g,mats);s.position.set(wx+d.n[0]*.23,2.35,wz+d.n[1]*.23);scene.add(s);
}
flagSign(800,656,'w','CLASSROOM','3.138');flagSign(800,824,'w','CLASSROOM','3.104');flagSign(905,912,'s','CLASSROOM','3.104');
flagSign(1108,690,'e','CLASSROOM','3.130');flagSign(1108,850,'e','CLASSROOM','3.106');
// block doors on the corridors
doorO(800,668,'w',{w:1.0,h:2.3});doorO(893,912,'s',{w:1.0,h:2.3});
doorO(1108,700,'e',{w:1.8,double:true});
// MS Student Lounge / Collaboration Center: long frosted glass wall with wood-framed doors
{const [c,x]=cvs(1024,256);x.fillStyle='#cfd6d6';x.fillRect(0,0,1024,256);
 const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(150,160,160,.25)');x.fillStyle=g;x.fillRect(0,0,1024,256);
 x.fillStyle='#8a7f72';x.fillRect(0,178,1024,78);
 x.fillStyle='#2b2d30';for(let i=0;i<=8;i++)x.fillRect(i*128-5,0,10,256);x.fillRect(0,0,1024,10);x.fillRect(0,172,1024,8);x.fillRect(0,246,1024,10);
 const L=(OY(860)-OY(550))*S;OD(762,705,'e',L,2.7,1.35,std({map:tex(c),roughness:.25,metalness:.1}),.01);}
doorO(762,820,'e',{tex:CORPT,w:1.0,h:2.3,label:'MS STUDENT LOUNGE',sub:'3.142'});
// blue "MBA Legacy" wall at the north end of the west corridor, with a column, chair and floor mats
OD(805,550,'s',(OX(865)-OX(745))*S,H,H/2,std({color:0x8fa6c4,roughness:.85}),.01);
{const [c,x]=cvs(512,256);x.clearRect(0,0,512,256);x.fillStyle='#fff';x.font=`600 22px ${SIGNF}`;x.textAlign='center';x.fillText('MBA LEGACY',256,30);
 for(let r=0;r<5;r++)for(let k=0;k<9;k++){if(rnd()<.18)continue;x.fillStyle=rnd()<.5?'#1c1f24':'#d9dde2';x.fillRect(40+k*48+(r%2)*20,50+r*38,42,30)}
 }
{const [cx_,cz]=W_(815,598),c=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,H,24),std({color:0x4a5258,roughness:.6}));c.position.set(cx_,H/2,cz);scene.add(c);camBlockers.push(c);addCollider(cx_-.36,cz-.36,cx_+.36,cz+.36)}
{const [cx_,cz]=W_(845,556);const seat=new THREE.Mesh(new THREE.BoxGeometry(.6,.45,.55),std({color:0xd8641e,roughness:.6}));seat.position.set(cx_,.3,cz);scene.add(seat);
 const back=new THREE.Mesh(new THREE.BoxGeometry(.6,.5,.08),std({color:0xd8641e,roughness:.6}));back.position.set(cx_,.7,cz-.25);scene.add(back);addCollider(cx_-.35,cz-.35,cx_+.35,cz+.35);
 const [bx_,bz_]=W_(772,556),bn=new THREE.Mesh(new THREE.BoxGeometry(1.0,.4,.5),M.black);bn.position.set(bx_,.2,bz_);scene.add(bn);addCollider(bx_-.5,bz_-.3,bx_+.5,bz_+.3);}
for(const [ox,oy,w,d] of [[781,690,3.4,3.0]]){const [x_,z_]=W_(ox,oy),m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),std({color:0x1f2124,roughness:.5}));m.rotation.x=-Math.PI/2;m.position.set(x_,.007,z_);scene.add(m)}
// west entrance: stone wall, directory map, glass doors to the outside
{const [c,x]=cvs(256,256);x.fillStyle='#e3d9c6';x.fillRect(0,0,256,256);for(let r=0;r<8;r++){x.fillStyle='rgba(120,100,70,.25)';x.fillRect(0,r*32,256,2);for(let k=0;k<3;k++)x.fillRect(((r%2)*42+k*85)%256,r*32,2,32)}
 }
{const [c,x]=cvs(640,300);x.fillStyle='#111';x.fillRect(0,0,640,300);x.fillStyle='#1c1c1c';x.fillRect(10,10,620,280);
 x.fillStyle='#fff';x.font='600 20px Georgia,serif';x.fillText('The University of Texas at Austin',30,44);x.font='600 26px Georgia,serif';x.fillText('McCombs School of Business',30,76);
 for(let i=0;i<70;i++){x.fillStyle=['#ee6c24','#1e8fd0','#e9b26a','#f2f2f2'][rnd()*4|0];x.fillRect(30+rnd()*360,100+rnd()*150,8+rnd()*26,6+rnd()*20)}
 x.fillStyle='#ccc';x.font='500 14px Rubik,sans-serif';x.fillText('CBA/GSB FLOOR PLAN · THIRD FLOOR',30,280);
 for(let k=0;k<3;k++){x.fillStyle='#2a2a2a';x.fillRect(430,20+k*92,190,82);for(let i=0;i<14;i++){x.fillStyle=['#ee6c24','#1e8fd0'][i%2];x.fillRect(440+rnd()*160,28+k*92+rnd()*60,10,10)}x.fillStyle='#fff';x.fillText(String(6-k*2),600,95+k*92)}
 OD(950,505,'w',1.9,.9,1.6,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
OB(893,400,950,525,0,H,M.dark,{mm:MMC.ext});
{const [c,x]=cvs(512,540);const g=x.createLinearGradient(0,0,0,540);g.addColorStop(0,'#f4f6f6');g.addColorStop(1,'#d9dcd8');x.fillStyle=g;x.fillRect(0,0,512,540);
 x.fillStyle='#cfc8bb';x.fillRect(0,330,512,210);x.fillStyle='#e9e6df';x.fillRect(60,120,160,200);x.fillStyle='#b9b2a6';x.fillRect(300,160,170,170);
 x.fillStyle='#111';x.fillRect(0,0,512,22);x.fillRect(0,518,512,22);x.fillRect(0,0,22,540);x.fillRect(490,0,22,540);x.fillRect(247,0,18,540);x.fillRect(0,300,512,16);
 x.fillStyle='#c0392b';x.font='600 14px Rubik,sans-serif';x.fillText('PUSH',100,312);x.fillText('PUSH',360,312);
 OD(921.5,525,'s',(OX(950)-OX(893))*S-.1,2.5,1.25,new THREE.MeshBasicMaterial({map:tex(c)}),.01);}
OD(921.5,525,'s',.7,.26,2.85,exitMat,.02);
{const [x_,z_]=W_(921.5,532),m=new THREE.Mesh(new THREE.PlaneGeometry((OX(948)-OX(895))*S,1.3),std({color:0x3a3d40,roughness:.4,metalness:.5}));m.rotation.x=-Math.PI/2;m.position.set(x_,.008,z_);scene.add(m)}
// UT Copy Centers / Document Solutions storefront (3.136)
{const [c,x]=cvs(1024,300);x.fillStyle='#f2f0ea';x.fillRect(0,0,1024,300);
 x.fillStyle='#2b2d30';x.font='italic 600 46px Georgia,serif';x.fillText('UT COPY CENTERS',30,58);
 for(let k=0;k<4;k++){const px=30+k*200;x.fillStyle='#1e2023';x.fillRect(px,80,180,200);x.fillStyle='#d8e3e6';x.fillRect(px+8,88,164,184);x.fillStyle='#d26a1e';x.fillRect(px+8,200,164,72);x.fillStyle='#e8a35e';for(let i=0;i<6;i++)x.fillRect(px+16+i*26,210,18,50)}
 x.fillStyle='#9a7b52';x.fillRect(850,80,140,215);x.fillStyle='#bcd7e2';x.fillRect(930,100,30,110);
 }
signO(963,566,'s','UT COPY CENTER','Document Solutions · 3.136',2.75,1.9);signO(963,566,'n','UT COPY CENTER','Document Solutions · 3.136',2.75,1.9);
{const [c,x]=cvs(160,512);const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#3aa58e');g.addColorStop(1,'#e07a2e');x.fillStyle=g;x.fillRect(0,0,160,512);
 x.fillStyle='#fff';x.font='700 22px Rubik,sans-serif';x.fillText('DOCUMENT',14,46);x.fillText('SOLUTIONS',14,72);for(let i=0;i<3;i++){x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(46,150+i*110,28,0,7);x.stroke()}
 const [bx_,bz_]=W_(962,560),p=new THREE.Mesh(new THREE.PlaneGeometry(.8,2.0),new THREE.MeshBasicMaterial({map:tex(c),side:THREE.DoubleSide}));p.position.set(bx_,1.05,bz_);p.rotation.y=.5;scene.add(p);addCollider(bx_-.3,bz_-.3,bx_+.3,bz_+.3);}
// Technology Solutions help desk (3.132): counter facing the corridor, orange band above, staff behind
const HD=[1104,552,1168,622];
{const [ax,az]=W_(HD[0],HD[1]),[bx,bz]=W_(HD[2],HD[3]),len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
 const put=(w,h,d,y,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set((ax+bx)/2,y,(az+bz)/2);m.rotation.y=-ang;scene.add(m);return m};
 segs.push({ax,az,bx,bz,h:.3});
 const [c,x]=cvs(1024,96);x.fillStyle='#bf5700';x.fillRect(0,0,1024,96);x.fillStyle='#fff';x.font=`700 54px ${SIGNF}`;x.fillStyle='#e9eaec';x.fillText('TECHNOLOGY SERVICES HELP DESK',30,66);
 segDecal(HD,.5,len,.32,2.5,new THREE.MeshBasicMaterial({map:tex(c)}),[1100,640],.16);
 for(const t of [.25,.7]){const [mx_,mz_]=[ax+(bx-ax)*t,az+(bz-az)*t];const mon=new THREE.Mesh(new THREE.BoxGeometry(.5,.32,.04),M.black);mon.position.set(mx_,1.32,mz_);mon.rotation.y=-ang;scene.add(mon)}}
OSeg(1100,440,1262,604,M.wall,MMC.ext);
OB(1095,440,1104,553,0,H,M.wall,{mm:MMC.off});
OB(1145,612,1245,660,0,H,M.wall,{mm:MMC.off});          // SWAT 3.132 back office
OB(1100,300,1720,440,0,H,M.wall,{mm:MMC.ext});OB(1262,440,1720,600,0,H,M.wall,{mm:MMC.ext});
mmPolys.push([[[1100,440],[1262,440],[1262,604]],MMC.ext],[[[1104,552],[1100,440],[1262,604],[1168,622]],MMC.off]);
for(const [ox,oy,r] of [[1150,520,.8],[1195,560,.8]]){const [x_,z_]=W_(ox,oy),dk=new THREE.Mesh(new THREE.BoxGeometry(1.6,.75,.7),std({color:0xe6e1d8,roughness:.6}));dk.position.set(x_,.375,z_);dk.rotation.y=r;scene.add(dk)}
// side corridor between the block and 3.128: wood doors + slot windows on 3.128, teal-cushion benches on the block
doorO(1145,705,'w',{w:1.0,h:2.3,label:'3.128',sub:'Active Learning Classroom'});
doorO(1145,742,'w',{w:1.0,h:2.3});
for(const oy of [775,805,835])OD(1145,oy,'w',.22,1.5,1.55,std({color:0x2c3a44,roughness:.15,metalness:.3}),.012);
for(const [a,b] of [[728,754],[770,796]]){benchO(1108,a,1113,b);const [x_,z_]=W_(1110.5,(a+b)/2),cu=new THREE.Mesh(new THREE.BoxGeometry(.5,.06,(OY(b)-OY(a))*S),std({color:0x5f9e98,roughness:.8}));cu.position.set(x_,.5,z_);scene.add(cu)}
// recycling bins by the elevators, like the video
for(const [ox,col] of [[966,0xf2f2f0],[975,0x2453a6]]){const [x_,z_]=W_(ox,980),b=new THREE.Mesh(new THREE.CylinderGeometry(.27,.25,.85,20),std({color:col,roughness:.5}));b.position.set(x_,.425,z_);scene.add(b);addCollider(x_-.27,z_-.27,x_+.27,z_+.27)}

// ---------- details from the loop photos (Nov 30) ----------
const segLen=sg=>{const [ax,az]=W_(sg[0],sg[1]),[bx,bz]=W_(sg[2],sg[3]);return Math.hypot(bx-ax,bz-az)};
// a box sitting along a straight wall (official px), pushed out from its face; blocks the player
function segBox(sg,t,w,h,d,y,mat,toward,off,collide){
  const [ax,az]=W_(sg[0],sg[1]),[bx,bz]=W_(sg[2],sg[3]),[tx,tz]=W_(toward[0],toward[1]);
  let nx=-(bz-az),nz=bx-ax;const L=Math.hypot(nx,nz);nx/=L;nz/=L;const px=ax+(bx-ax)*t,pz=az+(bz-az)*t;if((tx-px)*nx+(tz-pz)*nz<0){nx=-nx;nz=-nz}
  const ang=Math.atan2(bz-az,bx-ax),cx=px+nx*off,cz=pz+nz*off;
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(cx,y,cz);m.rotation.y=-ang;scene.add(m);
  if(collide){const ux=Math.cos(ang),uz=Math.sin(ang);segs.push({ax:cx-ux*w/2,az:cz-uz*w/2,bx:cx+ux*w/2,bz:cz+uz*w/2,h:d/2})}
  return m;
}
const slatBenchMat=(()=>{const [c,x]=cvs(256,64);x.fillStyle='#b8783a';x.fillRect(0,0,256,64);x.fillStyle='rgba(70,35,10,.55)';for(let i=0;i<64;i+=13)x.fillRect(0,i,256,3);return std({map:tex(c),roughness:.55})})();
function exitBox(ox,oy,rot,y=3.0){const [x_,z_]=W_(ox,oy),s=new THREE.Mesh(new THREE.BoxGeometry(.05,.26,.7),[exitMat,exitMat,M.dark,M.dark,M.dark,M.dark]);s.position.set(x_,y,z_);s.rotation.y=rot;scene.add(s)}

// Teal honor-code wall = the classroom block's angled SE corner; column in front, a slatted bench on each side
{const L=segLen(CH_R),toward=[1125,940];
 segDecal(CH_R,.5,L,H,H/2,M.teal,toward,.158);
 const [c,x]=cvs(512,256);x.strokeStyle='#c4573a';x.lineWidth=3;x.beginPath();x.arc(52,90,38,0,7);x.stroke();x.beginPath();x.arc(52,90,29,0,7);x.stroke();
 x.fillStyle='#c4573a';x.font=`700 26px ${SIGNF}`;x.fillText('STUDENT HONOR CODE',108,72);
 x.font='400 15px Rubik,sans-serif';['As a student of The University of Texas at Austin,','I shall abide by the core values of the University','and uphold academic integrity.'].forEach((l,i)=>x.fillText(l,108,100+i*21));
 segDecal(CH_R,.16,2.1,1.05,1.85,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),toward,.17);
 for(const t of [.22,.78]){segBox(CH_R,t,1.7,.08,.48,.44,slatBenchMat,toward,.42,true);for(const e of [-.65,.65])segBox(CH_R,t+e/L,.18,.4,.42,.2,M.dark,toward,.42,false)}
}
// 3.106 door just around the corner in the side corridor, with the orange Copy Services standee
doorO(1108,857,'e',{w:1.0,h:2.3});
{const [c,x]=cvs(200,420);x.fillStyle='#e8571f';x.fillRect(0,0,200,420);x.fillStyle='#fff';x.font='700 24px Rubik,sans-serif';x.fillText('Copy Services',26,52);x.font='400 13px Rubik,sans-serif';x.fillText('Copy · Mail · Printing',26,74);
 ['Self-Serve Copying','Course Packets','UT Branded Items','Marketing Decks','Poster Printing','Binding Options'].forEach((t,i)=>x.fillText(t,26,120+i*30));x.font='700 18px Rubik,sans-serif';x.fillText('STORE ENTRANCE ▶',26,388);
 const [bx_,bz_]=W_(1113,836),p=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.6),new THREE.MeshBasicMaterial({map:tex(c),side:THREE.DoubleSide}));p.position.set(bx_,.82,bz_);p.rotation.y=Math.PI/2-.25;scene.add(p);addCollider(bx_-.25,bz_-.25,bx_+.25,bz_+.25);}
// recessed slot windows on the 3.128 side of the side corridor
{const [c,x]=cvs(64,256);const g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'#9a958c');g.addColorStop(.25,'#e9e5dc');g.addColorStop(.75,'#f1ede5');g.addColorStop(1,'#b9b4aa');x.fillStyle=g;x.fillRect(0,0,64,256);x.fillStyle='#d8d3c9';x.fillRect(0,236,64,20);
 const sm=std({map:tex(c),roughness:.6});for(const oy of [868,890])OD(1145,oy,'w',.3,1.55,1.55,sm,.012);}
// teal-cushion benches along the block's north face, near the help desk
for(const [a,b] of [[998,1021],[1024,1047]]){benchO(a,580,b,585);const [x_,z_]=W_((a+b)/2,582.5),cu=new THREE.Mesh(new THREE.BoxGeometry((OX(b)-OX(a))*S,.06,.5),std({color:0x5f9e98,roughness:.8}));cu.position.set(x_,.5,z_);scene.add(cu)}

// Technology Services Help Desk: openings, signs, shelves, vinyl floor, fall garland
{const toward=[1100,640],L=segLen(HD);
 const sg=(t,txt,w,y,bg,fg)=>{const [c,x]=cvs(256,96);x.fillStyle=bg;x.fillRect(0,0,256,96);x.fillStyle=fg;x.font=`700 30px ${SIGNF}`;x.textAlign='center';x.textBaseline='middle';
   const ls=txt.split('|');ls.forEach((l,i)=>x.fillText(l,128,48+(i-(ls.length-1)/2)*30));segDecal(HD,t,w,w*.375,y,new THREE.MeshBasicMaterial({map:tex(c)}),toward,.165)};
 sg(.15,'RESERVATIONS',.8,1.3,'#1d2b4a','#fff');sg(.45,'Classroom|Support &|Checkout',.45,.75,'#111','#fff');sg(.82,'COMPUTER|SERVICES',.7,.75,'#1d2b4a','#fff');
 const [lc,lx]=cvs(512,48);lx.clearRect(0,0,512,48);for(let i=0;i<220;i++){lx.fillStyle=['#c0392b','#e67e22','#f39c12','#8e3b16'][i%4];lx.beginPath();lx.ellipse(rnd()*512,8+rnd()*30,6,3,rnd()*3,0,7);lx.fill()}
 segDecal(HD,.5,L,.28,2.12,new THREE.MeshBasicMaterial({map:tex(lc),transparent:true}),toward,.17);
 const top=std({color:0xd9d4ca,roughness:.4});
 for(const [t0,t1,open] of [[0,.06,0],[.06,.46,1],[.46,.54,0],[.54,.94,1],[.94,1,0]]){const tc=(t0+t1)/2,w=(t1-t0)*L;
   if(!open)camBlockers.push(segBox(HD,tc,w,H,.3,H/2,M.wall,toward,0,false));
   else{segBox(HD,tc,w,1.05,.3,.525,M.wall,toward,0,false);segBox(HD,tc,w,.05,.5,1.075,top,toward,.05,false);camBlockers.push(segBox(HD,tc,w,H-2.25,.3,(2.25+H)/2,M.wall,toward,0,false));
     segBox(HD,tc,w,.11,.33,.055,M.base,toward,0,false)}}
 const [sc,sx]=cvs(512,256);sx.fillStyle='#efe7d6';sx.fillRect(0,0,512,256);for(let k=0;k<6;k++){sx.fillStyle='#a86f3c';sx.fillRect(10+k*84,20,78,200);sx.fillStyle='#6b4423';for(let r=0;r<5;r++)sx.fillRect(16+k*84,30+r*38,66,30);
   for(let r=0;r<5;r++){sx.fillStyle=['#c0392b','#e67e22','#333','#2c3e50','#f1c40f'][(k+r)%5];sx.fillRect(20+k*84,40+r*38,30+rnd()*30,18)}}
 segDecal([1100,440,1262,604],.42,6.5,2.4,1.3,new THREE.MeshBasicMaterial({map:tex(sc)}),[1150,560],.16);
 const s=new THREE.Shape(),P=[[1104,552],[1100,440],[1262,604],[1168,622]].map(([a,b])=>W_(a,b));s.moveTo(P[0][0],-P[0][1]);for(const p of P.slice(1))s.lineTo(p[0],-p[1]);
 const fl=new THREE.Mesh(new THREE.ShapeGeometry(s),std({color:0xe9e4da,roughness:.7}));fl.rotation.x=-Math.PI/2;fl.position.y=.009;scene.add(fl);
 const [bx_,bz_]=W_(1112,592),bk=new THREE.Mesh(new THREE.CylinderGeometry(.17,.15,.38,16),std({color:0xe8611e,roughness:.6}));bk.position.set(bx_,.19,bz_);scene.add(bk);
 const pk=new THREE.Mesh(new THREE.SphereGeometry(.2,16,10),std({color:0xe8711e,roughness:.7}));pk.scale.y=.75;pk.position.set(bx_,.5,bz_);scene.add(pk);addCollider(bx_-.2,bz_-.2,bx_+.2,bz_+.2);
 exitBox(1090,598,Math.PI/4);}
// wood door between the copy center and the help desk (3.134)
doorO(1085,545,'s',{w:1.0,h:2.3,label:'3.134'});

// UT Copy Centers: lettering, six windows with orange film, side door, red cabinet, and an open doorway into the shop
{const [c,x]=cvs(1024,300);x.fillStyle='#ebe7dc';x.fillRect(0,0,1024,300);
 x.fillStyle='#1f1f1f';x.font='italic 700 40px Georgia,serif';x.fillText('UT COPY CENTERS',330,52);
 const labs=['','POSTERS · COPIES','SIGNAGE · BANNERS','COURSE PACKETS','GIFTS · RESUMES','▶ ▶ ▶ ▶'];
 x.fillStyle='#222';x.fillRect(150,70,700,215);
 for(let k=0;k<6;k++){const px=158+k*115;x.fillStyle='#e9ecec';x.fillRect(px,78,105,200);x.fillStyle='#cfd6da';x.fillRect(px,78,105,90);
   x.fillStyle='#e0601f';x.fillRect(px,178,105,100);x.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<14;i++)x.fillRect(px+6+rnd()*90,196+rnd()*72,8,8);
   x.fillStyle='#fff';x.font='700 13px Rubik,sans-serif';x.fillText(labs[k],px+6,192)}
 x.fillStyle='#2a1f18';x.fillRect(40,60,92,235);x.fillStyle='#c97a2c';x.fillRect(48,68,76,227);
 OD(980,545,'s',(OX(1036)-OX(950))*S-.05,2.8,1.4,std({map:tex(c),roughness:.45}),.012);}
OD(1062,545,'s',.6,.75,1.45,std({color:0xa91e1e,roughness:.4}),.03);
{const [x_,z_]=W_(1030,550),t=new THREE.Mesh(new THREE.BoxGeometry(.4,.75,.3),std({color:0x8c8f90,roughness:.5}));t.position.set(x_,.375,z_);scene.add(t);addCollider(x_-.22,z_-.2,x_+.22,z_+.2)}
// the shop behind the open doorway
{const fl=new THREE.Mesh(new THREE.PlaneGeometry((OX(1075)-OX(1036))*S,(OY(545)-OY(500))*S),std({color:0xe7e3dc,roughness:.6}));fl.rotation.x=-Math.PI/2;{const [x_,z_]=W_(1055.5,522.5);fl.position.set(x_,.009,z_)}scene.add(fl);
 const [c,x]=cvs(512,200);const g=x.createLinearGradient(0,0,512,0);g.addColorStop(0,'#e3611d');g.addColorStop(1,'#3aa58e');x.fillStyle=g;x.fillRect(0,0,512,200);
 x.fillStyle='#fff';x.font='700 44px Rubik,sans-serif';x.fillText('DOCUMENT SOLUTIONS',24,62);for(let i=0;i<3;i++){x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(70+i*110,135,32,0,7);x.stroke()}
 OD(1058,500,'s',2.6,1.0,1.85,new THREE.MeshBasicMaterial({map:tex(c)}),.01);
 for(const [ox,oy,w,h,col] of [[1044,510,1.1,1.1,0xd9d9d6],[1053,510,.9,1.25,0xececea],[1066,530,.5,.7,0x2a63b5],[1068,515,.7,.9,0xa8763e]]){const [x_,z_]=W_(ox,oy),m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.7),std({color:col,roughness:.6}));m.position.set(x_,h/2,z_);scene.add(m)}
 const l=new THREE.PointLight(0xffffff,.45,7,1.5);{const [x_,z_]=W_(1055,522);l.position.set(x_,2.9,z_)}scene.add(l);}

// West entrance: travertine on both sides, dark mat with an emblem, fire alarm, "EXIT >"
{const [c,x]=cvs(256,256);x.fillStyle='#e6dcc7';x.fillRect(0,0,256,256);for(let i=0;i<400;i++){x.fillStyle=`rgba(150,125,90,${rnd()*.18})`;x.fillRect(0,rnd()*256,256,1)}
 x.fillStyle='rgba(120,100,70,.35)';for(let r=0;r<4;r++){x.fillRect(0,r*64,256,2);x.fillRect((r%2)*128,r*64,2,64)}
 const tr=std({map:tex(c,true),roughness:.6});OD(950,535,'w',(OY(545)-OY(525))*S,H,H/2,tr,.01);
 const t2=std({map:tex(c,true),roughness:.6});t2.map.repeat.set(1,1);OD(893,537.5,'e',(OY(550)-OY(525))*S,H,H/2,t2,.011);}
{const [x_,z_]=W_(921.5,560),m=new THREE.Mesh(new THREE.PlaneGeometry(1.6,3.2),std({color:0x232427,roughness:.9}));m.rotation.x=-Math.PI/2;m.position.set(x_,.008,z_);scene.add(m);
 const e=new THREE.Mesh(new THREE.CircleGeometry(.45,24),std({color:0x2f3a5a,roughness:.8}));e.rotation.x=-Math.PI/2;e.position.set(x_,.01,z_+.9);scene.add(e);
 const v=new THREE.Mesh(new THREE.RingGeometry(.15,.3,3),std({color:0xc8a858,roughness:.5}));v.rotation.x=-Math.PI/2;v.position.set(x_,.012,z_+.9);scene.add(v);}
OD(950,540,'w',.12,.16,1.4,std({color:0xc0251f,roughness:.4}),.02);
exitBox(921.5,548,Math.PI/2,2.95);

// MBA Legacy area: blue wall + plaque grid, black bench, 3.142A door, the 3.140 door with the Carpenter Family plaque
{const [c,x]=cvs(512,256);x.clearRect(0,0,512,256);x.fillStyle='#1d1d1f';x.font='italic 700 26px Georgia,serif';x.fillText('MBA Legacy',190,30);
 x.fillStyle='#6f7376';x.fillRect(150,44,250,48);x.fillStyle='#d8dadc';for(let i=0;i<4;i++)x.fillRect(160,52+i*10,230,3);
 for(let r=0;r<4;r++)for(let k=0;k<6;k++){x.fillStyle='#6f7376';x.fillRect(110+k*52+(r%2)*14,108+r*34,46,26);x.fillStyle='#c9cdd0';x.fillRect(116+k*52+(r%2)*14,116+r*34,34,3)}
 OD(782,550,'s',2.7,1.35,1.75,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),.03);}
doorO(762,598,'e',{tex:(()=>{const [c,x]=cvs(256,600);x.fillStyle='#c98f4a';x.fillRect(0,0,256,600);x.fillStyle='#4a4f55';x.fillRect(46,46,164,500);x.fillStyle='#9a6a36';x.fillRect(0,0,256,10);return tex(c)})(),w:1.0,h:2.3,label:'3.142A'});
doorO(883,536,'s',{w:1.0,h:2.3,label:'3.140'});
{const [c,x]=cvs(256,128);const g=x.createLinearGradient(0,0,256,128);g.addColorStop(0,'#c9a45a');g.addColorStop(1,'#a8823c');x.fillStyle=g;x.fillRect(0,0,256,128);x.strokeStyle='#5a4320';x.lineWidth=4;x.strokeRect(6,6,244,116);
 x.fillStyle='#2b2010';x.font='600 20px Georgia,serif';x.textAlign='center';x.fillText('CARPENTER FAMILY',128,44);x.font='16px Georgia,serif';x.fillText('MBA Student',128,72);x.fillText('Leadership Center',128,94);
 OD(873,543.5,'e',.55,.28,1.55,std({map:tex(c),roughness:.3,metalness:.5}),.02);}
exitBox(770,568,0,2.95);

// Collaboration Center: big wood-framed double doors with frosted sidelights, hanging sign
{const [c,x]=cvs(512,512);x.fillStyle='#c98f4a';x.fillRect(0,0,512,512);x.fillStyle='#b07636';x.fillRect(0,0,512,40);
 x.fillStyle='#d7dbdc';x.fillRect(30,70,90,250);x.fillRect(392,70,90,250);x.fillRect(150,70,98,420);x.fillRect(264,70,98,420);
 x.fillStyle='#a96f33';x.fillRect(30,340,90,160);x.fillRect(392,340,90,160);x.fillStyle='#2a2a2a';x.fillRect(240,260,8,60);x.fillRect(264,260,8,60);
 OD(762,690,'e',2.8,2.8,1.4,std({map:tex(c),roughness:.5}),.016);}
signO(781,690,'n','Collaboration Center','',2.75,1.5);signO(781,690,'s','Collaboration Center','',2.75,1.5);
{const [x_,z_]=W_(790,708),b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.75,20),std({color:0xc9ccc9,roughness:.5}));b.position.set(x_,.375,z_);scene.add(b);addCollider(x_-.26,z_-.26,x_+.26,z_+.26)}
exitBox(781,845,0,2.95);

// 3.104 passage along the block's SW corner: classroom door, real-estate donor wall, cube benches
{const toward=[795,900],L=segLen(CH_L);
 segDecal(CH_L,.1,1.0,2.25,1.125,new THREE.MeshStandardMaterial({map:DOORLEAF,roughness:.55}),toward,.17);
 const [c,x]=cvs(1024,384);x.clearRect(0,0,1024,384);x.fillStyle='#1d2a22';x.font='600 40px Georgia,serif';x.fillText('Real Estate Finance and Investment Center',20,46);x.fillText('Undergraduate Real Estate Program',20,92);
 for(let r=0;r<5;r++)for(let k=0;k<7;k++){const g=x.createLinearGradient(0,0,90,0);g.addColorStop(0,'#d6b56d');g.addColorStop(1,'#b8923f');x.fillStyle=g;x.fillRect(30+k*92,112+r*52,80,46);x.fillStyle='#6b5124';x.beginPath();x.arc(70+k*92,128+r*52,8,0,7);x.fill();x.fillRect(48+k*92,144+r*52,44,3)}
 x.fillStyle='#1d2a22';x.font='600 30px Georgia,serif';x.fillText('Founding Members',720,150);for(let i=0;i<8;i++){x.fillStyle='#2b2e31';x.fillRect(760,172+i*24,150,18)}
 segDecal(CH_L,.55,Math.min(L-1.8,4.4),1.65,1.95,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),toward,.172);
 const cube=std({color:0xa8763e,roughness:.6}),cush=std({color:0x5f9e98,roughness:.8});
 for(const t of [.4,.52,.64,.76]){segBox(CH_L,t,.55,.42,.5,.21,cube,toward,.42,true);segBox(CH_L,t,.56,.06,.52,.45,cush,toward,.42,false)}
 exitBox(812,890,-Math.PI/4,2.95);}
// square white column where the passage meets the hall, next to the stair railing
{const [cx_,cz]=W_(841,929),c=new THREE.Mesh(new THREE.BoxGeometry(.62,H,.62),M.wall);c.position.set(cx_,H/2,cz);scene.add(c);camBlockers.push(c);addCollider(cx_-.31,cz-.31,cx_+.31,cz+.31)}

// The shared Level 2 plaza supplies the outer entrance, vertical glass and roof.
// Keep the old sloped curtain wall and stair only in the standalone Level 3 model.
if(!sharedPlaza){const xi=X(OX(835)),xo=X(OX(752)),z1=Z(OY(925)),z2=Z(OY(1060)),yb=-4.6;
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute([xi,H,z1, xi,H,z2, xo,yb,z2, xo,yb,z1],3));gg.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));gg.setIndex([0,1,2,0,2,3]);gg.computeVertexNormals();
 const [c,x]=cvs(1024,512);x.clearRect(0,0,1024,512);x.fillStyle='rgba(200,215,220,.12)';x.fillRect(0,0,1024,512);
 x.strokeStyle='#3d4044';x.lineWidth=14;for(let i=0;i<=10;i++){x.beginPath();x.moveTo(i*102,0);x.lineTo(i*102,512);x.stroke()}x.lineWidth=10;for(let j=0;j<=5;j++){x.beginPath();x.moveTo(0,j*102);x.lineTo(1024,j*102);x.stroke()}
 {const gm=new THREE.Mesh(gg,new THREE.MeshStandardMaterial({map:tex(c),transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.1,metalness:.3}));scene.add(gm);camBlockers.push(gm)}
 // outside: orange-brick building and stone plaza (unlit so it reads as daylight)
 const [bc,bx]=cvs(1024,512);bx.fillStyle='#bfe0f2';bx.fillRect(0,0,1024,512);bx.fillStyle='#d88c4e';bx.fillRect(0,40,1024,330);
 for(let r=0;r<40;r++){bx.fillStyle='rgba(120,60,25,.25)';bx.fillRect(0,40+r*8,1024,1)}for(let k=0;k<9;k++){bx.fillStyle='#5a3a26';bx.fillRect(40+k*112,90,34,96);bx.fillRect(40+k*112,230,34,96);bx.fillStyle='#c9b48e';bx.fillRect(44+k*112,94,26,88);bx.fillRect(44+k*112,234,26,88)}
 bx.fillStyle='#e2d8c4';bx.fillRect(0,370,1024,142);for(let i=0;i<14;i++){bx.fillStyle='#6b8a4e';bx.beginPath();bx.arc(60+i*75,380,22+rnd()*12,0,7);bx.fill()}
 const back=new THREE.Mesh(new THREE.PlaneGeometry(z2-z1+16,16),new THREE.MeshBasicMaterial({map:tex(bc)}));back.position.set(X(OX(640)),1.5,(z1+z2)/2);back.rotation.y=Math.PI/2;scene.add(back);
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(24,z2-z1+16),new THREE.MeshBasicMaterial({color:0xbfe0f2}));sky.rotation.x=Math.PI/2;sky.position.set(X(OX(700)),9.4,(z1+z2)/2);scene.add(sky);
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(24,z2-z1+16),std({color:0xd8cdb8,roughness:.9}));pl.rotation.x=-Math.PI/2;pl.position.set(X(OX(700)),-4.55,(z1+z2)/2);scene.add(pl);
 // straight flight down to the 2nd floor
 const sx0=X(OX(790)),sx1=X(OX(828)),za=Z(OY(935)),zb=Z(OY(1052)),n=24,stepM=std({color:0x8b7f74,roughness:.7});
 for(let i=0;i<n;i++){const z=za+(zb-za)*(i+.5)/n,y=-(i+.5)*4.6/n,st=new THREE.Mesh(new THREE.BoxGeometry(sx1-sx0,4.6/n,(zb-za)/n+.02),stepM);st.position.set((sx0+sx1)/2,y,z);scene.add(st)}
 const sl=new THREE.PointLight(0xfff3df,.6,14,1.4);sl.position.set((sx0+sx1)/2,-1.5,(za+zb)/2);scene.add(sl);}

// Legacy balcony end walls; the shared plaza replaces the north Hall of Fame wall.
{const [c,x]=cvs(512,512);x.fillStyle='#e6dcc7';x.fillRect(0,0,512,512);for(let i=0;i<700;i++){x.fillStyle=`rgba(150,125,90,${rnd()*.16})`;x.fillRect(0,rnd()*512,512,1)}
 x.fillStyle='rgba(120,100,70,.35)';for(let r=0;r<6;r++){x.fillRect(0,r*86,512,2);x.fillRect((r%2)*170+40,r*86,2,86);x.fillRect((r%2)*170+300,r*86,2,86)}
 const st=tex(c,true);st.repeat.set(2,2.5);const stone=std({map:st,roughness:.65});
 if(!sharedPlaza)box(OX(752),OY(919),OX(835),OY(925),-4.6,H,stone,{collide:false});
 box(OX(752),OY(1060),OX(835),OY(1066),-4.6,H,stone,{collide:false});
 if(!sharedPlaza){
 const [hc,hx]=cvs(1024,420);hx.clearRect(0,0,1024,420);hx.fillStyle='#6b5a3a';hx.font='600 54px Georgia,serif';hx.textAlign='center';
 hx.fillText('McCOMBS SCHOOL',512,70);hx.fillText('OF BUSINESS',512,134);hx.font='600 64px Georgia,serif';hx.fillText('HALL OF FAME',512,212);
 for(let r=0;r<2;r++)for(let k=0;k<9;k++){const g=hx.createLinearGradient(0,0,80,0);g.addColorStop(0,'#cfae66');g.addColorStop(1,'#a8873f');hx.fillStyle=g;hx.fillRect(140+k*84,250+r*80,70,64);hx.fillStyle='#5a4320';hx.fillRect(152+k*84,266+r*80,46,3);hx.fillRect(152+k*84,276+r*80,34,3)}
 OD(793.5,925,'s',(OX(835)-OX(752))*S-.4,3.3,-.6,new THREE.MeshBasicMaterial({map:tex(hc),transparent:true}),.02);}}

// elevator lobby: "Leading on the edge of disruption" poster and a perforated bin
{const [c,x]=cvs(256,320);x.fillStyle='#e8571f';x.fillRect(0,0,256,320);x.fillStyle='#fff';x.font='600 12px Rubik,sans-serif';x.fillText('WE ARE TEXAS McCOMBS.',62,34);
 x.font=`700 46px ${SIGNF}`;x.textAlign='center';['LEADING ON','THE EDGE OF','DISRUPTION.'].forEach((l,i)=>x.fillText(l,128,110+i*50));
 OD(901,988,'n',.95,1.2,1.65,new THREE.MeshBasicMaterial({map:tex(c)}),.03);}
{const [x_,z_]=W_(886,983),b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.8,20,1,true),std({color:0xe6e8e8,roughness:.5,side:THREE.DoubleSide}));b.position.set(x_,.4,z_);scene.add(b);addCollider(x_-.26,z_-.26,x_+.26,z_+.26)}

// the copy center door stands in its frame but you can't walk in: glass door + a stop
{const [c,x]=cvs(256,512);x.clearRect(0,0,256,512);x.fillStyle='rgba(210,225,230,.18)';x.fillRect(0,0,256,512);x.fillStyle='#1e1b18';x.fillRect(0,0,256,14);x.fillRect(0,498,256,14);x.fillRect(0,0,14,512);x.fillRect(242,0,14,512);x.fillRect(0,300,256,10);
 x.fillStyle='#c9ccce';x.fillRect(200,190,12,120);x.fillStyle='rgba(255,255,255,.25)';x.beginPath();x.moveTo(30,30);x.lineTo(90,30);x.lineTo(30,160);x.fill();
 OD(1044,543,'s',(OX(1052)-OX(1036))*S-.06,2.25,1.125,new THREE.MeshStandardMaterial({map:tex(c),transparent:true,depthWrite:false,roughness:.1,metalness:.2}),.01);
 addCollider(X(OX(1036)),Z(OY(538)),X(OX(1052)),Z(OY(545)));}

// ---------- men's restroom: wood-clad wall flush with the elevator wall, small opening next to the elevators ----------
{const wt=woodTex.clone();wt.needsUpdate=true;wt.repeat.set(1.6,1.3);const wm=std({map:wt,roughness:.6});
 OB(992,985,1041,991,0,H,wm,{mm:'#c27f37'});                     // the wood wall (flush with the elevator wall at y≈988)
 const [c,x]=cvs(512,360);x.fillStyle='#3a2618';x.fillRect(0,0,512,360);x.fillStyle='#d9c9ae';x.fillRect(14,14,484,332);
 x.fillStyle='#bf5700';x.fillRect(14,14,484,46);x.fillStyle='#fff';x.font=`600 26px ${SIGNF}`;x.fillText('Human Centered. Future Focused.',28,46);
 for(let i=0;i<14;i++){x.fillStyle=['#fff','#1d3557','#e76f51','#2a9d8f','#f4f1de'][i%5];x.save();x.translate(40+(i%5)*92+rnd()*8,80+Math.floor(i/5)*88+rnd()*8);x.rotate((rnd()-.5)*.1);x.fillRect(0,0,74,70);x.fillStyle='#555';x.fillRect(8,12,50,4);x.fillRect(8,22,40,4);x.restore()}
 OD(1018,985,'n',2.0,1.4,1.55,std({map:tex(c),roughness:.8}),.03);
 const [ac,ax_]=cvs(128,128);ax_.fillStyle='#1d4f91';ax_.fillRect(0,0,128,128);ax_.fillStyle='#fff';ax_.font='700 70px Rubik,sans-serif';ax_.textAlign='center';ax_.fillText('♿',64,92);
 OD(998,985,'n',.26,.26,2.3,new THREE.MeshBasicMaterial({map:tex(ac)}),.03);
 OB(975,985,992,991,2.35,H,wm,{collide:false});                     // header over the little opening
 const [rc,rx]=cvs(256,96);rx.fillStyle='#26282b';rx.fillRect(0,0,256,96);rx.fillStyle='#fff';rx.font='600 34px Rubik,sans-serif';rx.textAlign='center';rx.textBaseline='middle';rx.fillText('RESTROOMS',128,50);
 OD(983.5,985,'n',.9,.34,2.55,new THREE.MeshBasicMaterial({map:tex(rc)}),.02);
 // warm light spilling out of the restroom vestibule, like the photo
 OD(1009,1013,'n',(OX(1043)-OX(975))*S,H,H/2,std({color:0xeadba8,roughness:.8}),.01);
 const l=new THREE.PointLight(0xffe2a8,.55,7,1.6);{const [x_,z_]=W_(1005,1000);l.position.set(x_,2.6,z_)}scene.add(l);
 mmRects.push([975,991,1043,1013,'#e4d6a8']);}

// ---------- GSB elevators: bronze-clad wall, recessed doors that slide open as you walk up, lit cabs ----------
const ELEVS=[];
{const bronze=std({color:0x2c2723,roughness:.42,metalness:.4});
 const brushed=(()=>{const [c,x]=cvs(128,512);const g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'#3d3a36');g.addColorStop(.5,'#5a5650');g.addColorStop(1,'#3b3834');x.fillStyle=g;x.fillRect(0,0,128,512);
   for(let i=0;i<320;i++){x.fillStyle=`rgba(255,255,255,${rnd()*.06})`;x.fillRect(0,rnd()*512,128,1)}return tex(c)})();
 const leafM=std({map:brushed,roughness:.3,metalness:.65}),frameM=std({color:0x77736c,roughness:.28,metalness:.75});
 const cabSteel=(()=>{const [c,x]=cvs(256,256);x.fillStyle='#b9b5ad';x.fillRect(0,0,256,256);for(let i=0;i<500;i++){x.fillStyle=`rgba(255,255,255,${rnd()*.1})`;x.fillRect(0,rnd()*256,256,1)}
   x.fillStyle='rgba(60,60,60,.35)';x.fillRect(84,0,2,256);x.fillRect(170,0,2,256);return std({map:tex(c),roughness:.3,metalness:.55})})();
 // piers + back of the shaft block; the cabs sit in the gaps
 OB(893,988,897,1018,0,H,bronze,{mm:MMC.core});OB(930,988,938,1018,0,H,bronze,{mm:MMC.core});OB(972,988,975,1018,0,H,bronze,{mm:MMC.core});
 OB(893,1018,975,1063,0,H,M.wall,{mm:MMC.core});
 const W2=(ox,oy)=>W_(ox,oy);
 for(const [x0,x1,name] of [[897,930,'A'],[938,972,'B']]){
   const cx=(x0+x1)/2,ow=11.5;                                      // opening ≈ 1.1 m
   OB(x0,988,cx-ow/2,990.5,0,H,bronze,{mm:MMC.core});OB(cx+ow/2,988,x1,990.5,0,H,bronze,{mm:MMC.core});OB(cx-ow/2,988,cx+ow/2,990.5,2.2,H,bronze,{collide:false});
   addCollider(X(OX(cx-ow/2)),Z(OY(988)),X(OX(cx+ow/2)),Z(OY(990.5)));
   mmRects.push([x0,990.5,x1,1018,'#4a433d']);
   const [fx,fz]=W2(cx,988),hw=(OX(cx+ow/2)-OX(cx-ow/2))*S/2;
   // steel frame around the opening
   for(const s of [-1,1]){const j=new THREE.Mesh(new THREE.BoxGeometry(.07,2.22,.1),frameM);j.position.set(fx+s*(hw+.035),1.11,fz-.02);scene.add(j)}
   const hd=new THREE.Mesh(new THREE.BoxGeometry(hw*2+.14,.07,.1),frameM);hd.position.set(fx,2.235,fz-.02);scene.add(hd);
   const sill=new THREE.Mesh(new THREE.BoxGeometry(hw*2,.02,.24),frameM);sill.position.set(fx,.01,fz+.08);scene.add(sill);
   // two sliding leaves
   const leaves=[-1,1].map(s=>{const lf=new THREE.Mesh(new THREE.BoxGeometry(hw,2.18,.045),leafM);lf.position.set(fx+s*hw/2,1.09,fz+.1);lf.userData.dyn=true;scene.add(lf);return lf});
   // floor indicator + hall lantern above the door
   const [ic,ix]=cvs(256,96);const drawInd=(up)=>{ix.fillStyle='#0c0c0c';ix.fillRect(0,0,256,96);ix.fillStyle='#ff8a2a';ix.font='700 58px Rubik,sans-serif';ix.textAlign='center';ix.textBaseline='middle';ix.fillText((up?'▲ ':'▼ ')+'3',128,52);};drawInd(true);
   const indT=tex(ic);decal(OX(cx),OY(988),'n',.46,.17,2.55,new THREE.MeshBasicMaterial({map:indT,toneMapped:false}),.02);
   // cab: brushed-steel walls, dark floor, handrail, glowing ceiling
   const [ax0,az0]=W2(x0,990.5),[ax1,az1]=W2(x1,1018),cw=ax1-ax0,cd=az1-az0,ccx=(ax0+ax1)/2,ccz=(az0+az1)/2;
   const back=new THREE.Mesh(new THREE.PlaneGeometry(cw,2.45),cabSteel);back.position.set(ccx,1.225,az1-.01);back.rotation.y=Math.PI;scene.add(back);
   for(const s of [-1,1]){const sw=new THREE.Mesh(new THREE.PlaneGeometry(cd,2.45),cabSteel);sw.position.set(ccx+s*(cw/2-.01),1.225,ccz);sw.rotation.y=-s*Math.PI/2;scene.add(sw)}
   const fl=new THREE.Mesh(new THREE.PlaneGeometry(cw,cd),std({color:0x2a2826,roughness:.7}));fl.rotation.x=-Math.PI/2;fl.position.set(ccx,.012,ccz);scene.add(fl);
   const cl=new THREE.Mesh(new THREE.PlaneGeometry(cw,cd),new THREE.MeshBasicMaterial({color:0xfff4dc}));cl.rotation.x=Math.PI/2;cl.position.set(ccx,2.45,ccz);scene.add(cl);
   const rail=new THREE.Mesh(new THREE.BoxGeometry(cw-.3,.05,.05),frameM);rail.position.set(ccx,.95,az1-.08);scene.add(rail);
   const cpl=new THREE.Mesh(new THREE.BoxGeometry(.2,.5,.02),frameM);cpl.position.set(ccx+cw/2-.25,1.25,az0+.12);cpl.rotation.y=-Math.PI/2;scene.add(cpl);
   const lt={intensity:0};
   ELEVS.push({leaves,fx,fz,hw,o:0,lt});
   // small car plate next to the opening
   const [pc,px]=cvs(64,64);px.fillStyle='#b08d57';px.fillRect(0,0,64,64);px.fillStyle='#2a1f12';px.font='700 40px Rubik,sans-serif';px.textAlign='center';px.textBaseline='middle';px.fillText(name,32,34);
   decal(OX(cx+ow/2+4),OY(988),'n',.12,.12,2.0,std({map:tex(pc),roughness:.3,metalness:.5}),.02);
 }
 // call-button panel on the pier between the two doors
 const [bc,bx]=cvs(64,160);bx.fillStyle='#8b8780';bx.fillRect(0,0,64,160);bx.strokeStyle='#5c5852';bx.lineWidth=4;bx.strokeRect(2,2,60,156);
 for(const [y,up] of [[52,1],[108,0]]){bx.fillStyle='#ffb36b';bx.beginPath();bx.arc(32,y,15,0,7);bx.fill();bx.fillStyle='#7a3b0c';bx.beginPath();up?(bx.moveTo(32,y-7),bx.lineTo(40,y+5),bx.lineTo(24,y+5)):(bx.moveTo(32,y+7),bx.lineTo(40,y-5),bx.lineTo(24,y-5));bx.fill()}
 decal(OX(934),OY(988),'n',.13,.32,1.12,new THREE.MeshBasicMaterial({map:tex(bc),toneMapped:false}),.02);
 // bronze panel seams across the wall
 const [sc,sx]=cvs(512,256);sx.clearRect(0,0,512,256);sx.fillStyle='rgba(0,0,0,.45)';for(let i=0;i<=8;i++)sx.fillRect(i*64,0,2,256);sx.fillRect(0,60,512,2);
 OD(934,988,'n',(OX(975)-OX(893))*S,H-2.2,(2.2+H)/2,new THREE.MeshBasicMaterial({map:tex(sc),transparent:true}),.015);}
function updateElevators(dt,[px,pz]){
  for(const e of ELEVS){const d=Math.hypot(px-e.fx,pz-(e.fz+(e.off??-.6))),tgt=d<2.8?1:0;e.o+=(tgt-e.o)*Math.min(1,dt*(tgt?2.2:1.6));
    const sh=e.o*(e.hw*.98);e.leaves[0].position.x=e.fx-e.hw/2-sh;e.leaves[1].position.x=e.fx+e.hw/2+sh;e.lt.intensity=.5*e.o}
}

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xfffaf0,0x6b4a3c,.62));
scene.add(new THREE.AmbientLight(0xffffff,.26));
for(const [ox,oy] of [[880,935],[1080,935],[1270,945],[1380,900],[868,1080],[1290,1090],[620,1162],[900,1162],[1180,1162]]){const [lx,lz]=W_(ox,oy),l=new THREE.PointLight(0xfff4e2,.8,16,1.4);l.position.set(lx,H-.35,lz);scene.add(l)}
{const l=new THREE.PointLight(0xfff0dd,.7,14,1.4);l.position.set(X(1150),-2.2,Z(1160));scene.add(l)}
const panel=new THREE.PlaneGeometry(1.2,.6);
function lightPanel(mx,my){const p=new THREE.Mesh(panel,M.light);p.rotation.x=Math.PI/2;p.position.set(X(mx),H-.012,Z(my));scene.add(p)}
const lightO=(ox,oy)=>lightPanel(OX(ox),OY(oy));
for(let ox=850;ox<=1300;ox+=40){lightO(ox,928);if(ox<1035||ox>1195)lightO(ox,972)}
for(const [ox,oy] of [[1300,915],[1350,880],[1395,850],[1300,960],[868,1010],[868,1050],[868,1100],[1290,1020],[1290,1060],[1290,1110]])lightO(ox,oy);
for(let ox=540;ox<=1290;ox+=40)lightO(ox,1162);
for(let oy=580;oy<=850;oy+=40)lightO(781,oy);
for(let ox=820;ox<=1060;ox+=40)lightO(ox,567);
for(let oy=640;oy<=900;oy+=40)lightO(1127,oy);
lightO(921.5,505);lightO(1130,590);
for(const [ox,oy] of [[781,700],[900,567],[1060,575],[1127,780]]){const [lx,lz]=W_(ox,oy),l=new THREE.PointLight(0xfff4e2,.75,15,1.4);l.position.set(lx,H-.35,lz);scene.add(l)}

// ---------- CBA west half: south corridor details, atrium 3.400, lounge 3.328, O's Café 3.318, west corridor (photos 18-29) ----------
M.green=std({color:0x8b9a64,roughness:.85});M.orange=std({color:0xb9461a,roughness:.7});M.cafeOr=std({color:0xec8a1c,roughness:.7});
M.oak=std({color:0xb98447,roughness:.6});M.darkWood=std({color:0x3a2c22,roughness:.6});
const mull=std({color:0x2a2622,roughness:.5,metalness:.3});
function tealBenchO(a,b,c,d){const [x1,z1]=W_(a,b),[x2,z2]=W_(c,d),w=Math.abs(x2-x1),dp=Math.abs(z2-z1),cx=(x1+x2)/2,cz=(z1+z2)/2;
  const base=new THREE.Mesh(new THREE.BoxGeometry(w,.42,dp),M.oak);base.position.set(cx,.21,cz);scene.add(base);
  const cu=new THREE.Mesh(new THREE.BoxGeometry(w+.02,.07,dp+.02),std({color:0x5f9e98,roughness:.75}));cu.position.set(cx,.455,cz);scene.add(cu);
  addCollider(cx-w/2,cz-dp/2,cx+w/2,cz+dp/2)}
function fountainO(ox,oy,dir){const d=DIR[dir],[x,z]=W_(ox,oy),g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=d.r;
  const add=(geo,m,px,py,pz)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);g.add(o)};
  add(new THREE.BoxGeometry(.5,.75,.03),M.steel,0,1.1,.015);add(new THREE.BoxGeometry(.52,.12,.4),M.steel,0,.93,.22);
  add(new THREE.BoxGeometry(.4,.42,.32),std({color:0xb5ae98,roughness:.6}),0,.66,.18);add(new THREE.CylinderGeometry(.012,.012,.14,6),M.steel,.14,1.05,.14);
  scene.add(g);const cx=x+d.n[0]*.22,cz=z+d.n[1]*.22;addCollider(cx-.27,cz-.27,cx+.27,cz+.27)}
function pictoFlag(ox,oy,dir,kind){
  const [c,x]=cvs(256,256);x.fillStyle='#f4f2ee';x.fillRect(0,0,256,256);x.fillStyle='#1f1f1f';x.fillRect(230,0,26,256);x.fillRect(0,0,256,8);x.fillRect(0,248,256,8);
  x.beginPath();x.arc(118,62,20,0,7);x.fill();
  if(kind==='W'){x.beginPath();x.moveTo(118,88);x.lineTo(160,180);x.lineTo(76,180);x.fill();x.fillRect(100,176,12,48);x.fillRect(124,176,12,48)}
  else{x.fillRect(96,88,44,90);x.fillRect(98,172,16,56);x.fillRect(122,172,16,56)}
  const mat=new THREE.MeshBasicMaterial({map:tex(c)}),d=DIR[dir],[wx,wz]=W_(ox,oy),along=d.n[0]!==0;
  const g=along?new THREE.BoxGeometry(.36,.36,.035):new THREE.BoxGeometry(.035,.36,.36);
  const s=new THREE.Mesh(g,along?[M.dark,M.dark,M.dark,M.dark,mat,mat]:[mat,mat,M.dark,M.dark,M.dark,M.dark]);s.position.set(wx+d.n[0]*.22,2.4,wz+d.n[1]*.22);scene.add(s)}
// hanging sign across the CBA corridor (corridor runs along x, so the sign faces ±x)
function hangX(ox,oy,txt){const [c,x]=cvs(512,128);x.fillStyle='#2b2d30';x.fillRect(0,0,512,128);x.fillStyle='#f4f2ee';x.fillRect(8,8,496,112);x.fillStyle='#2b2d30';x.font='500 52px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,66);
  const m=new THREE.MeshBasicMaterial({map:tex(c)}),[sx,sz]=W_(ox,oy),s=new THREE.Mesh(new THREE.BoxGeometry(.05,.4,1.6),[m,m,M.dark,M.dark,M.dark,M.dark]);s.position.set(sx,2.85,sz);scene.add(s);
  for(const dz of [-.6,.6]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,H-3.05,6),M.steel);r.position.set(sx,(H+3.05)/2,sz+dz);scene.add(r)}}
// a run of storefront glass along a constant-x line (official px), with door-sized openings
function glassRunY(xc,ya,yb,ops){
  const spans=[];let cur=ya;for(const [o0,o1] of ops){spans.push([cur,o0,false],[o0,o1,true]);cur=o1}spans.push([cur,yb,false]);
  const cx=X(OX(xc));
  for(const [s0,s1,open] of spans){const z0=Z(OY(s0)),z1=Z(OY(s1)),len=z1-z0,zc=(z0+z1)/2;
    const hb=new THREE.Mesh(new THREE.BoxGeometry(.25,H-2.6,len),M.wall);hb.position.set(cx,(2.6+H)/2,zc);scene.add(hb);
    const tr=new THREE.Mesh(new THREE.BoxGeometry(.1,.08,len),mull);tr.position.set(cx,2.6,zc);scene.add(tr);
    if(open){for(const zz of [z0,z1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.1,2.6,.08),mull);p.position.set(cx,1.3,zz);scene.add(p)}continue}
    const gl=new THREE.Mesh(new THREE.BoxGeometry(.04,2.6,len),M.glass);gl.position.set(cx,1.3,zc);scene.add(gl);
    const br=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,len),mull);br.position.set(cx,.05,zc);scene.add(br);
    const n=Math.max(1,Math.round(len/1.6));for(let i=0;i<=n;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.09,2.6,.07),mull);m.position.set(cx,1.3,z0+len*i/n);scene.add(m)}
    addCollider(cx-.08,z0,cx+.08,z1)}}
function tableO(ox,oy,topCol,angles,chairCol){const [x,z]=W_(ox,oy);
  const tp=new THREE.Mesh(new THREE.BoxGeometry(.82,.04,.82),std({color:topCol,roughness:.5}));tp.position.set(x,.74,z);scene.add(tp);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.72,8),M.dark);st.position.set(x,.36,z);scene.add(st);
  const ft=new THREE.Mesh(new THREE.CylinderGeometry(.28,.3,.03,16),M.dark);ft.position.set(x,.015,z);scene.add(ft);addCollider(x-.42,z-.42,x+.42,z+.42);
  const seats=[];for(const a of angles){const g=new THREE.Group(),cx=x+Math.sin(a)*.66,cz=z+Math.cos(a)*.66;g.position.set(cx,0,cz);g.rotation.y=a+Math.PI;
    const cm=std({color:chairCol||0xd9902f,roughness:.55});const s=new THREE.Mesh(new THREE.BoxGeometry(.46,.05,.44),cm);s.position.y=.47;g.add(s);
    const b=new THREE.Mesh(new THREE.BoxGeometry(.46,.4,.04),cm);b.position.set(0,.74,-.21);g.add(b);
    for(const zz of [-.19,.19]){const l=new THREE.Mesh(new THREE.BoxGeometry(.44,.46,.03),M.dark);l.position.set(0,.23,zz);g.add(l)}
    scene.add(g);seats.push([cx,cz,a+Math.PI])}
  return seats}
const SEATS=[];

// --- corridor (photos 18, 27, 29) ---
// lounge north wall with the door opening, orange columns + beam where the atrium opens onto the corridor
OB(562,1182,650,1190,0,H,M.wall,{mm:MMC.cba});OB(676,1182,710,1190,0,H,M.wall,{mm:MMC.cba});OB(650,1182,676,1190,2.3,H,M.wall,{collide:false});
for(const [a,b,c,d] of [[708,1178,722,1194],[851,1180,863,1192],[986,1178,1000,1194]])OB(a,b,c,d,0,H,M.orange,{mm:'#d9612a'});
OB(718,1182,995,1186,H-.4,H,M.dark,{collide:false,cam:false});
{const [x1,z1]=W_(722,1184),[x2]=W_(986,1184),t=new THREE.Mesh(new THREE.PlaneGeometry(x2-x1,.05),M.steel);t.rotation.x=-Math.PI/2;t.position.set((x1+x2)/2,.006,z1);scene.add(t)}
// MBA Program Awards plaque wall + teal benches
{const [c,x]=cvs(1024,420);x.clearRect(0,0,1024,420);x.fillStyle='#8a6a48';x.font='700 54px Georgia,serif';x.fillText('MBA PROGRAM AWARDS',230,58);
 x.fillStyle='#6b4325';x.fillRect(20,80,984,330);x.fillStyle='#efe6d4';x.fillRect(36,96,952,298);
 for(let r=0;r<3;r++)for(let k=0;k<8;k++){const px=56+k*116,py=110+r*94;x.fillStyle=k===3&&r===0?'#5d5a55':'#7a4a28';x.fillRect(px,py,100,82);x.fillStyle='#c9a25a';x.beginPath();x.arc(px+16,py+16,9,0,7);x.fill();
   x.fillStyle='#1c1c1c';x.fillRect(px+30,py+8,64,16);x.fillStyle='#c9a25a';for(let i=0;i<4;i++)x.fillRect(px+10,py+32+i*11,80,5)}
 OD(606,1182,'n',(OX(645)-OX(567))*S,2.5,1.65,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),.02);}
tealBenchO(584,1175,600,1181);tealBenchO(606,1175,622,1181);tealBenchO(1066,1175,1082,1181);tealBenchO(1090,1175,1106,1181);
for(const [ox,oy] of [[641,1176],[646,1176]]){const [bx,bz]=W_(ox,oy),b=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.8,18),std({color:0xc2c6c4,roughness:.5}));b.position.set(bx,.4,bz);scene.add(b);addCollider(bx-.25,bz-.25,bx+.25,bz+.25)}
// lounge door stands open against the inside wall
decal(OX(676),OY(1195),'w',1.0,2.2,1.1,new THREE.MeshStandardMaterial({map:DOORLEAF,roughness:.55}),.03);
// restrooms side: flags, water fountain, floor map, posters, hanging signs, clock
pictoFlag(822,1141,'s','W');pictoFlag(720,1141,'s','M');fountainO(810,1141,'s');
{const [c,x]=cvs(160,200);x.fillStyle='#eef0f2';x.fillRect(0,0,160,200);for(let i=0;i<40;i++){x.fillStyle=['#ee6c24','#1e8fd0','#e9b26a'][i%3];x.fillRect(14+rnd()*120,20+rnd()*150,6+rnd()*16,6+rnd()*14)}x.fillStyle='#333';x.font='600 11px Rubik,sans-serif';x.fillText('CBA/GSB FLOOR PLAN · THIRD FLOOR',8,192);
 OD(797,1141,'s',.42,.52,1.5,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
{const [c,x]=cvs(256,320);x.fillStyle='#111';x.fillRect(0,0,256,320);x.fillStyle='#f6f3ef';x.fillRect(8,8,240,304);x.fillStyle='#e8571f';x.font=`700 44px ${SIGNF}`;x.textAlign='center';
 ['A LABORATORY','FOR THE','CURIOUS.'].forEach((l,i)=>x.fillText(l,128,120+i*48));x.fillStyle='#888';x.font='500 11px Rubik,sans-serif';x.fillText('WE ARE TEXAS McCOMBS.',128,40);
 OD(745,1141,'s',1.25,1.6,1.55,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
{const [c,x]=cvs(256,320);x.fillStyle='#111';x.fillRect(0,0,256,320);x.fillStyle='#f6f3ef';x.fillRect(8,8,240,304);x.fillStyle='#e8571f';x.font=`700 44px ${SIGNF}`;x.textAlign='center';
 ['POWERING','POSITIVE','CHANGE.'].forEach((l,i)=>x.fillText(l,128,120+i*48));OD(943,1141,'s',1.1,1.45,1.55,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
hangX(612,1161,"O's Café");hangX(1120,1161,'CBA Events Room');
{const [cx_,cz]=W_(906,1149),ck=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.12,28),[M.dark,new THREE.MeshBasicMaterial({map:clockTex}),new THREE.MeshBasicMaterial({map:clockTex})]);ck.rotation.z=Math.PI/2;ck.position.set(cx_,2.75,cz);scene.add(ck)}
// west end of the corridor: wood door + exit
doorO(520,1162,'e',{w:1.0,h:2.3});exitBox(530,1162,0,2.95);
// twin water fountains in the GSB connector
fountainO(884,1112,'w');fountainO(884,1121,'w');

// --- atrium 3.400 (photos 19, 28): brick courtyard open to the sky through a skylight ---
const AT={x0:X(OX(716)),x1:X(OX(997)),z0:Z(OY(1182)),z1:Z(OY(1495))},TOP=H+9;
// south side: "Research that impacts the world" wall
OB(710,1495,1000,1660,0,H,M.wall,{mm:MMC.cba});
{const [c,x]=cvs(2048,256);x.fillStyle='#ece9e2';x.fillRect(0,0,2048,256);
 x.fillStyle='#2b2d30';for(const [a,b] of [[20,440],[1610,2030]]){x.fillRect(a,0,b-a,256);x.fillStyle='#4d5a62';x.fillRect(a+10,10,b-a-20,236);x.fillStyle='#2b2d30';for(let k=a;k<b;k+=105)x.fillRect(k,0,8,256)}
 const cols=['#6f7f5a','#e8ece4','#9aa684','#5f6f4c','#d9dfd2'];for(let k=0;k<14;k++)for(let r=0;r<3;r++){x.fillStyle=cols[(k*3+r*2)%5];x.fillRect(460+k*80,60+r*66,80,66)}
 x.fillStyle='#6f7f5a';x.fillRect(460,24,1120,34);x.fillStyle='#fff';x.font='600 26px Rubik,sans-serif';x.fillText('RESEARCH THAT IMPACTS THE WORLD',640,48);
 x.fillStyle='#e8ece4';x.font='italic 40px Georgia,serif';x.fillText('Leaders of Tomorrow',1000,200);
 for(const sx of [560,860,1180]){x.fillStyle='#1c1c1c';x.fillRect(sx,80,110,70);x.fillStyle='#3a8ad0';x.fillRect(sx+6,86,98,58)}
 x.fillStyle='#1d1f22';x.fillRect(1440,96,80,160);x.fillStyle='#55626b';x.fillRect(1450,106,60,90);
 OD(856.5,1495,'n',(OX(997)-OX(716))*S,H,H/2,new THREE.MeshBasicMaterial({map:tex(c)}),.012);}
// east side: CBA Events Room behind glass with white curtains
OB(1000,1182,1259,1208,0,H,M.wall,{mm:MMC.cba});
OB(1000,1208,1245,1500,0,H,M.wall,{mm:MMC.cba});   // flush wall closing the FERC hallway end
{const [c,x]=cvs(2048,256);x.fillStyle='#f2f0ea';x.fillRect(0,0,2048,256);for(let i=0;i<2048;i+=10){x.fillStyle=i%20?'rgba(0,0,0,.05)':'rgba(255,255,255,.4)';x.fillRect(i,0,5,256)}
 OD(1000,1340,'w',(OY(1495)-OY(1190))*S,2.6,1.3,new THREE.MeshBasicMaterial({map:tex(c)}),.012);}
glassRunY(997,1194,1495,[]);
const courtFrom=scene.children.length;
// atrium furniture: tables, green leather armchairs around the planter
for(const ox of [745,782,818,894,930,966])for(const oy of [1222,1262,1302,1420,1460])SEATS.push(...tableO(ox,oy,0x6f746c,[0,Math.PI/2,Math.PI,-Math.PI/2],ox%2?0xc0741c:0x565b58));
for(const ox of [745,782,930,966])for(const oy of [1342,1382])SEATS.push(...tableO(ox,oy,0x6f746c,[Math.PI/2,-Math.PI/2],0xc0741c));
{const pc=W_(856,1360);OB(846,1350,866,1370,0,.55,std({color:0x6e4a2c,roughness:.7}));
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2,lf=new THREE.Mesh(new THREE.ConeGeometry(.22,1.3,6),std({color:i%2?0x3f7a3a:0x55924a,roughness:.8}));lf.position.set(pc[0]+Math.cos(a)*.45,1.15,pc[1]+Math.sin(a)*.45);lf.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);scene.add(lf)}
 const leather=std({color:0x2f4a3a,roughness:.45});
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3,g=new THREE.Group();g.position.set(pc[0]+Math.sin(a)*1.65,0,pc[1]+Math.cos(a)*1.65);g.rotation.y=a;
   const p=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o)};
   p(.8,.36,.75,0,.28,0,leather);p(.8,.5,.14,0,.65,-.32,leather);p(.13,.32,.75,-.4,.55,0,leather);p(.13,.32,.75,.4,.55,0,leather);p(.82,.1,.77,0,.05,0,M.oak);
   scene.add(g);const [gx,gz]=[g.position.x,g.position.z];addCollider(gx-.4,gz-.4,gx+.4,gz+.4)}}

const courtFurniture=new THREE.Group();
courtFurniture.add(...scene.children.slice(courtFrom));scene.add(courtFurniture);
// --- lounge 3.328 (photos 21, 24) ---
OD(636,1190,'s',(OX(710)-OX(562))*S,H,H/2,M.green,.012);
glassRunY(714,1194,1478,[[1222,1248],[1392,1418]]);
// west edge: green pillars with a study bar facing the west corridor (photo 26)
for(const oy of [1250,1310,1370,1430])OB(560,oy,568,oy+8,0,H,M.green,{mm:'#a3b182'});
OB(560,1190,568,1198,0,H,M.green,{mm:'#a3b182'});
for(const [a,b] of [[1198,1250],[1258,1310],[1318,1370]]){OB(565,a,571,b,0,1.05,M.darkWood);
  const [x1,z1]=W_(568,a),[,z2]=W_(568,b);for(let k=0;k<3;k++){const zz=z1+(z2-z1)*(k+.5)/3;const pn=new THREE.Mesh(new THREE.BoxGeometry(.03,.42,1.3),std({color:0xe6e8ea,roughness:.3,transparent:true,opacity:.85}));pn.position.set(x1+.25,1.27,zz);scene.add(pn);
    const st=new THREE.Group();st.position.set(x1-.55,0,zz);const sm=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.06,14),std({color:0x3a4250}));sm.position.y=.76;st.add(sm);
    for(const q of [[.13,.13],[-.13,.13],[.13,-.13],[-.13,-.13]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.76,5),M.steel);l.position.set(q[0],.38,q[1]);st.add(l)}scene.add(st)}}
// booths along the atrium glass + tables
for(const [a,b] of [[1258,1296],[1320,1358]]){OB(700,a,707,b,0,.45,std({color:0x8f9b7c,roughness:.8}));OB(707,a,711,b,0,1.15,std({color:0x8f9b7c,roughness:.8}))}
for(const [ox,oy] of [[690,1277],[690,1339]]){const [x,z]=W_(ox,oy),tp=new THREE.Mesh(new THREE.BoxGeometry(.7,.04,1.4),std({color:0x9c5a3c,roughness:.45}));tp.position.set(x,.74,z);scene.add(tp);addCollider(x-.35,z-.7,x+.35,z+.7)}
for(const ox of [590,625,660])for(const oy of [1225,1265,1305,1345,1385])SEATS.push(...tableO(ox,oy,0x7e3f28,[0,Math.PI],(ox+oy)%3?0xc0741c:0x5e635f));
{const [c,x]=cvs(256,150);x.fillStyle='#111';x.fillRect(0,0,256,150);x.fillStyle='#e8571f';x.fillRect(8,8,240,134);x.fillStyle='#fff';x.font='700 22px Rubik,sans-serif';x.fillText('SOCIAL',20,50);x.fillText('IN THE ATRIUM',20,78);
 OD(695,1190,'s',1.0,.6,2.15,new THREE.MeshBasicMaterial({map:tex(c)}),.03);}
{const [x_,z_]=W_(700,1458),p=new THREE.Mesh(new THREE.CylinderGeometry(.3,.26,.5,14),std({color:0xe8e6e0}));p.position.set(x_,.25,z_);scene.add(p);addCollider(x_-.3,z_-.3,x_+.3,z_+.3);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2,lf=new THREE.Mesh(new THREE.ConeGeometry(.12,1.5,5),std({color:0x3f7a3a}));lf.position.set(x_+Math.cos(a)*.25,1.15,z_+Math.sin(a)*.25);lf.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6);scene.add(lf)}}
{const [x_,z_]=W_(598,1405),b=new THREE.Mesh(new THREE.BoxGeometry(.55,.9,.55),std({color:0xe8501e,roughness:.5}));b.position.set(x_,.45,z_);scene.add(b);addCollider(x_-.3,z_-.3,x_+.3,z_+.3)}
for(let ox=585;ox<=700;ox+=38)for(let oy=1215;oy<=1465;oy+=50)lightO(ox,oy);
{const [lx,lz]=W_(636,1320),l=new THREE.PointLight(0xfff4e2,.35,20,1.3);l.position.set(lx,H-.4,lz);scene.add(l)}

// --- O's Café: the kiosk with its awning (photo 24) and the servery behind it (photo 22) ---
OB(607,1420,680,1473,0,2.6,std({color:0xefdcae,roughness:.8}),{mm:'#ee6c24'});
{const [c,x]=cvs(512,384);x.fillStyle='#3a2a20';x.fillRect(0,0,512,384);x.fillStyle='#d8ecc4';x.fillRect(0,0,512,80);
 for(const ox of [120,380]){x.strokeStyle='#8a3a20';x.lineWidth=6;x.beginPath();x.arc(ox,44,20,0,7);x.stroke();x.fillStyle='#8a3a20';x.font='700 22px Georgia,serif';x.fillText("'s",ox+18,38)}
 x.fillStyle='#e8891e';x.fillRect(0,80,512,140);x.fillStyle='#f4d03f';for(let i=0;i<6;i++){x.beginPath();x.ellipse(380+i*10,170,18,6,.4,0,7);x.fill()}
 for(let k=0;k<8;k++){x.fillStyle=['#2b2b2b','#6a8f3a','#c0392b','#8e44ad'][k%4];x.fillRect(60+(k%4)*34,140+Math.floor(k/4)*30,28,24)}
 x.fillStyle='#5a4630';x.fillRect(0,214,512,16);x.fillStyle='#f2a028';x.fillRect(0,230,512,140);x.fillStyle='#a9c3d9';x.fillRect(0,370,512,14);
 x.fillStyle='#2a2420';x.fillRect(0,0,14,384);x.fillRect(249,0,14,384);x.fillRect(498,0,14,384);x.fillRect(0,76,512,8);
 OD(623.5,1420,'n',(OX(640)-OX(607))*S,2.5,1.25,new THREE.MeshBasicMaterial({map:tex(c)}),.012);}
{const [c,x]=cvs(512,384);x.fillStyle='#f1dcab';x.fillRect(0,0,512,384);x.strokeStyle='#d9432a';x.lineWidth=14;x.beginPath();x.arc(150,220,95,0,7);x.stroke();
 x.strokeStyle='#5a8a2a';x.lineWidth=6;x.beginPath();x.moveTo(170,120);x.bezierCurveTo(150,95,190,85,170,60);x.stroke();
 x.fillStyle='#3a2a20';x.font='500 30px Georgia,serif';x.fillText('CAMPUS CAFE',70,232);
 x.fillStyle='#f7e8c4';x.fillRect(300,130,100,254);x.strokeStyle='#cbb88f';x.lineWidth=3;x.strokeRect(300,130,100,254);for(const [a,b] of [[312,150],[352,150],[312,260],[352,260]])x.strokeRect(a,b,34,90);
 x.fillStyle='#e8571f';x.fillRect(420,150,60,90);
 OD(660,1420,'n',(OX(680)-OX(640))*S,2.5,1.25,new THREE.MeshBasicMaterial({map:tex(c)}),.012);}
{const [x1,zf]=W_(640,1420),[x2]=W_(680,1420),aw=new THREE.BufferGeometry();
 aw.setAttribute('position',new THREE.Float32BufferAttribute([x1,3.05,zf+.15, x2,3.05,zf+.15, x2,2.35,zf-1.05, x1,2.35,zf-1.05],3));aw.setIndex([0,1,2,0,2,3]);aw.computeVertexNormals();
 const am=std({color:0xc96a35,roughness:.8,side:THREE.DoubleSide});scene.add(new THREE.Mesh(aw,am));
 for(const xx of [x1,x2]){const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute([xx,3.05,zf+.15, xx,2.35,zf-1.05, xx,2.35,zf+.15],3));sg.computeVertexNormals();scene.add(new THREE.Mesh(sg,am))}}
// servery: orange walls, menu boards, round O Campus Café sign, cases, island, Celsius fridge, orange column
OB(562,1545,720,1660,0,H,M.wall,{mm:MMC.cba});OB(710,1478,720,1545,0,H,M.cafeOr,{mm:MMC.cba});
{const [c,x]=cvs(1024,256);x.fillStyle='#ec8a1c';x.fillRect(0,0,1024,256);x.fillStyle='#8aa4c4';x.fillRect(560,40,200,216);
 for(let k=0;k<4;k++){x.fillStyle='#2a1d18';x.fillRect(575+k*46,52,42,64);x.fillStyle=['#c0392b','#e8a35e','#5a8a2a','#f4d03f'][k];x.fillRect(580+k*46,60,32,20)}
 x.fillStyle='#2b2b2b';x.fillRect(250,70,70,90);x.fillStyle='#f4d03f';x.fillRect(258,78,54,74);x.fillStyle='#2b2b2b';x.fillRect(340,90,40,60);
 x.fillStyle='#fff';x.font='600 18px Rubik,sans-serif';x.fillText('GOOD',120,92);x.fillText('EATS',120,112);
 OD(636,1545,'n',(OX(710)-OX(562))*S,H,H/2,new THREE.MeshBasicMaterial({map:tex(c)}),.012);
 const [sc,sx]=cvs(256,256);sx.fillStyle='#bfc0c2';sx.beginPath();sx.arc(128,128,126,0,7);sx.fill();sx.fillStyle='#111';sx.beginPath();sx.arc(128,128,112,0,7);sx.fill();
 sx.fillStyle='#fff';sx.font='700 24px Rubik,sans-serif';sx.textAlign='center';sx.fillText("O'CAMPUS CAFÉ",128,70);for(let i=0;i<6;i++){sx.fillStyle=['#e74c3c','#f1c40f','#2ecc71','#3498db','#e67e22','#9b59b6'][i];sx.beginPath();sx.arc(84+i*18,120,10,0,7);sx.fill()}
 sx.fillStyle='#1d5fa8';sx.beginPath();sx.ellipse(128,170,56,30,0,0,Math.PI);sx.fill();
 const rs=new THREE.Mesh(new THREE.CircleGeometry(.6,32),new THREE.MeshBasicMaterial({map:tex(sc)}));{const [x_,z_]=W_(690,1545);rs.position.set(x_,2.1,z_-.03);rs.rotation.y=Math.PI}scene.add(rs);}
for(const [a,b,h,col] of [[575,600,1.3,0xbfc5c8],[662,700,1.35,0xbfc5c8],[604,640,.95,0x6b7f9c]])OB(a,1531,b,1545,0,h,std({color:col,roughness:.3,metalness:.3}));
OB(625,1503,652,1514,0,.95,M.darkWood);
{OB(611,1498,618,1506,0,1.95,M.black);const [c,x]=cvs(64,256);x.fillStyle='#111';x.fillRect(0,0,64,256);x.fillStyle='#fff';x.font='700 30px Rubik,sans-serif';x.save();x.translate(42,236);x.rotate(-Math.PI/2);x.fillText('CELSIUS',0,0);x.restore();
 OD(614.5,1498,'n',.6,1.85,.98,new THREE.MeshBasicMaterial({map:tex(c)}),.01);}
OB(655,1488,662,1495,0,H,M.cafeOr,{mm:'#ec8a1c'});
OB(586,1503,598,1508,0,1.5,M.steel);
{const [lx,lz]=W_(640,1512),l=new THREE.PointLight(0xffe9c8,.4,14,1.4);l.position.set(lx,H-.4,lz);scene.add(l)}
for(let ox=580;ox<=700;ox+=40)lightO(ox,1512);

// --- west corridor (photos 23, 25, 26): green walls, acoustic panels, 3.332, Frito-Lay glass + doors ---
OB(380,1141,520,1660,0,H,M.wall,{mm:MMC.cba});OB(520,1548,562,1660,0,H,M.wall,{mm:MMC.cba});
OD(520,1365,'e',(OY(1548)-OY(1182))*S,H,H/2,M.green,.008);
const acoustic=(()=>{const [c,x]=cvs(256,256);x.fillStyle='#8f8790';x.fillRect(0,0,256,256);for(let i=0;i<1600;i++){x.fillStyle=['#a79fa8','#7e7680','#c4bcc4','#9b8f84'][i%4];x.fillRect((rnd()*32|0)*8,(rnd()*32|0)*8,8,8)}
  x.fillStyle='rgba(60,50,60,.6)';x.fillRect(0,0,256,3);x.fillRect(0,0,3,256);return tex(c,true)})();
for(const [a,b] of [[1192,1328],[1492,1545]]){const t=acoustic.clone();t.needsUpdate=true;const L=(OY(b)-OY(a))*S;t.repeat.set(L/1.4,1.6);OD(520,(a+b)/2,'e',L,2.3,1.35,std({map:t,roughness:1}),.02)}
// 3.332 door standing open
{OD(520,1345,'e',1.0,2.2,1.1,new THREE.MeshBasicMaterial({color:0xf0ede6}),.015);decal(OX(525.5),OY(1339.5),'s',1.0,2.2,1.1,new THREE.MeshStandardMaterial({map:DOORLEAF,roughness:.55}),.01);
 OD(520,1356,'e',.3,.3,1.55,new THREE.MeshBasicMaterial({map:plaqueTex('3.332')}),.02);}
{const [x_,z_]=W_(525,1364),b=new THREE.Mesh(new THREE.BoxGeometry(.5,.85,.45),std({color:0x1f5fbf,roughness:.5}));b.position.set(x_,.425,z_);scene.add(b);addCollider(x_-.27,z_-.25,x_+.27,z_+.25)}
// frosted Frito-Lay glass, double doors 3.328A with sidelight, "Stair 9 / Floor 3"
{const [c,x]=cvs(1024,256);x.fillStyle='#c9cfcf';x.fillRect(0,0,1024,256);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,0,1024,110);x.fillStyle='rgba(255,255,255,.55)';x.font='italic 700 44px Georgia,serif';x.fillText('fritolay',420,120);
 x.fillStyle='#a4743c';x.fillRect(0,0,1024,10);x.fillRect(0,232,1024,24);for(let k=0;k<=4;k++)x.fillRect(k*254,0,10,256);
 OD(520,1412,'e',(OY(1448)-OY(1376))*S,2.5,1.25,std({map:tex(c),roughness:.2,metalness:.1}),.02);}
for(const oy of [1382,1389,1396]){const [x_,z_]=W_(527,oy),b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.8,16),std({color:0xbfc2c0,roughness:.5}));b.position.set(x_,.4,z_);scene.add(b);addCollider(x_-.23,z_-.23,x_+.23,z_+.23)}
{const [c,x]=cvs(512,512);x.fillStyle='#c98f4a';x.fillRect(0,0,512,512);for(let i=0;i<160;i++){x.fillStyle=`rgba(120,70,20,${rnd()*.12})`;x.fillRect(rnd()*512,0,2,512)}
 x.fillStyle='#a4743c';x.fillRect(0,0,512,24);x.fillRect(252,0,8,512);x.fillStyle='#111';x.fillRect(70,90,110,300);x.fillRect(330,90,110,300);x.fillStyle='#6b5a4a';x.fillRect(80,100,90,280);x.fillRect(340,100,90,280);
 x.fillStyle='#2a2a2a';x.fillRect(232,230,14,60);x.fillRect(266,230,14,60);x.fillStyle='#3b3b3b';x.fillRect(160,40,190,26);
 OD(520,1461,'e',(OY(1472)-OY(1450))*S,2.4,1.2,std({map:tex(c),roughness:.55}),.02);}
{const [c,x]=cvs(256,256);x.fillStyle='#4a3a2c';x.fillRect(0,0,256,256);x.fillStyle='#e6e8e8';x.fillRect(0,100,256,70);x.fillStyle='#bf5700';x.font='500 14px Georgia,serif';x.fillText('McCombs School of Business',14,128);
 x.fillStyle='#333';x.font='700 12px Rubik,sans-serif';x.fillText('FRITO LAY STUDENT LEADERSHIP CENTER',8,156);x.fillStyle='#a4743c';x.fillRect(0,0,256,10);x.fillRect(0,0,10,256);x.fillRect(246,0,10,256);
 OD(520,1482,'e',(OY(1490)-OY(1474))*S,2.4,1.2,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
OD(520,1497,'e',.4,.3,2.05,new THREE.MeshBasicMaterial({map:(()=>{const [c,x]=cvs(160,120);x.fillStyle='#f4f2ee';x.fillRect(0,0,160,120);x.fillStyle='#222';x.font='500 26px Rubik,sans-serif';x.fillText('STAIR 9',24,52);x.fillText('Floor 3',24,90);return tex(c)})()}),.025);
// south end of the west corridor: wood double doors, microwave cart, a table
{const [c,x]=cvs(512,512);x.fillStyle='#c98f4a';x.fillRect(0,0,512,512);x.fillStyle='#a4743c';x.fillRect(252,0,8,512);x.fillStyle='#333';x.fillRect(90,140,70,60);x.fillRect(350,140,70,60);x.fillStyle='#2a2a2a';x.fillRect(0,0,512,14);
 OD(541,1548,'n',(OX(560)-OX(522))*S,2.4,1.2,std({map:tex(c),roughness:.55}),.015);}
{const [x_,z_]=W_(530,1536),cart=new THREE.Mesh(new THREE.BoxGeometry(.6,.9,.5),M.oak);cart.position.set(x_,.45,z_);scene.add(cart);
 const mw=new THREE.Mesh(new THREE.BoxGeometry(.5,.3,.38),std({color:0x2b2b2b,roughness:.4}));mw.position.set(x_,1.05,z_);scene.add(mw);addCollider(x_-.32,z_-.27,x_+.32,z_+.27)}
SEATS.push(...tableO(551,1528,0x9c5a3c,[Math.PI/2,-Math.PI/2],0xd9902f));
// cream tube pendants hanging across the west corridor
{const tm=std({color:0xeae2cf,roughness:.5,emissive:0x6a5f48});const [x1]=W_(522,1200),[x2]=W_(560,1200);
 for(let oy=1200;oy<=1535;oy+=34){const [,z]=W_(541,oy),t=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,x2-x1-.3,12),tm);t.rotation.z=Math.PI/2;t.position.set((x1+x2)/2,2.75,z);scene.add(t);
   for(const xx of [x1+.6,x2-.6]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,H-2.75,4),M.steel);r.position.set(xx,(H+2.75)/2,z);scene.add(r)}}
 const [lx,lz]=W_(541,1400),l=new THREE.PointLight(0xfff4e2,.35,16,1.4);l.position.set(lx,H-.5,lz);scene.add(l);}

// ---------- blocky avatars ----------
function faceTex(skin){const [c,x]=cvs(64,64);x.fillStyle=skin;x.fillRect(0,0,64,64);x.fillStyle='#1b1410';x.fillRect(18,24,7,10);x.fillRect(39,24,7,10);
  x.strokeStyle='#1b1410';x.lineWidth=3;x.beginPath();x.arc(32,38,9,.25*Math.PI,.75*Math.PI);x.stroke();return tex(c)}
function avatar(c){
  const g=new THREE.Group();g.scale.setScalar(.9*characterScale);
  const mat=col=>std({color:col,roughness:.75});
  const B=(w,h,d,m,x,y,z,parent)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);(parent||g).add(o);return o};
  B(.62,.72,.34,mat(c.shirt),0,1.16,0);
  const sk=mat(c.skin);const fm=new THREE.MeshStandardMaterial({map:faceTex(c.skinHex),roughness:.8});
  const head=new THREE.Mesh(new THREE.BoxGeometry(.46,.46,.46),[sk,sk,sk,sk,fm,sk]);head.position.set(0,1.76,0);g.add(head);
  const hm=mat(c.hair);B(.5,.16,.5,hm,0,2.0,0);B(.5,.32,.12,hm,0,1.86,-.2);
  if(c.curly)for(let i=0;i<7;i++)B(.15,.12,.15,hm,-.2+rnd()*.4,2.1,-.18+rnd()*.36);
  const arm=(s)=>{const p=new THREE.Group();p.position.set(s*.43,1.48,0);g.add(p);B(.22,.7,.26,mat(c.shirt),0,-.33,0,p);B(.2,.12,.22,sk,0,-.73,0,p);return p};
  const leg=(s)=>{const p=new THREE.Group();p.position.set(s*.16,.8,0);g.add(p);B(.27,.72,.3,mat(c.pants),0,-.36,0,p);B(.29,.12,.38,mat(c.shoes),0,-.74,.03,p);return p};
  const parts={armL:arm(-1),armR:arm(1),legL:leg(-1),legR:leg(1),head};
  if(c.pack){B(.5,.6,.22,mat(c.pack),0,1.18,-.28);if(c.bottle){const b=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.3,12),mat(c.bottle));b.position.set(.3,1.02,-.28);g.add(b)}}
  const [sc,sx]=cvs(64,64);const rg=sx.createRadialGradient(32,32,2,32,32,30);rg.addColorStop(0,'rgba(0,0,0,.45)');rg.addColorStop(1,'rgba(0,0,0,0)');sx.fillStyle=rg;sx.fillRect(0,0,64,64);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;
  sh.scale.setScalar(characterScale);
  g.userData.dyn=sh.userData.dyn=true;scene.add(g);scene.add(sh);
  return Object.assign(parts,{g,sh});
}

const sitter=avatar({shirt:0xf1efea,skin:0x9c6a48,skinHex:'#9c6a48',hair:0x18110d,pants:0x4a4440,shoes:0x8a8f96});
const [SX,SZ]=W_(1165.5,904);
// Keep the seated characters' hips at chair height as their bodies scale.
const seatOffset=-.29+.8*.9*(1-characterScale);
sitter.g.position.set(SX,seatOffset,SZ);sitter.g.rotation.y=-Math.PI/2;
sitter.legL.rotation.x=sitter.legR.rotation.x=-Math.PI/2;sitter.armL.rotation.x=sitter.armR.rotation.x=-1.0;sitter.head.rotation.x=.35;
sitter.sh.position.set(SX,.02,SZ);
{const ph=new THREE.Mesh(new THREE.BoxGeometry(.12,.02,.2),M.black);ph.position.set(0,1.05,.5);sitter.g.add(ph);
 const bag=new THREE.Mesh(new THREE.BoxGeometry(.45,.5,.25),std({color:0x161616}));bag.position.set(SX,.72,SZ+.75);scene.add(bag);}

// help desk staff behind the counter
const staff=avatar({shirt:0x2f3a4a,skin:0x6b4630,skinHex:'#6b4630',hair:0x111111,pants:0x3d3a36,shoes:0x222222,pack:0x8a6a3a});
{const [x_,z_]=W_(1150,575);staff.g.position.set(x_,0,z_);staff.g.rotation.y=-Math.PI/4;staff.sh.position.set(x_,.015,z_);staff.armL.rotation.x=staff.armR.rotation.x=-.5}
// students sitting around the CBA lounge and atrium
{const looks=[[0x2f4a7a,0xd2a07e,'#d2a07e',0x2a1a12,0x2f3542],[0xd8b38a,0x8d5a3b,'#8d5a3b',0x111111,0x3d3a36],[0x7a1f1f,0xe0b090,'#e0b090',0x5a3b24,0x23272e],[0x9aa6b0,0xa8714c,'#a8714c',0x1b120c,0x1f2430],[0xe8e2d6,0x6b4630,'#6b4630',0x111111,0x55504a],[0x3a6b4a,0xd9b49a,'#d9b49a',0x7a3b1c,0x2b2e33]];
 const pick=[3,11,20,27,40,52,63,77,90,101,118,131];
 pick.forEach((si,i)=>{const sp=SEATS[si%SEATS.length];if(!sp)return;const L=looks[i%looks.length];
   const a=avatar({shirt:L[0],skin:L[1],skinHex:L[2],hair:L[3],curly:i%3===0,pants:L[4],shoes:0xeeeeee,pack:i%2?0x222222:undefined});
   a.g.position.set(sp[0],seatOffset,sp[1]);a.g.rotation.y=sp[2];a.legL.rotation.x=a.legR.rotation.x=-Math.PI/2;a.armL.rotation.x=a.armR.rotation.x=-1.1;a.head.rotation.x=.25;a.sh.position.set(sp[0],.02,sp[1]);a.g.userData.dyn=a.sh.userData.dyn=false})
 const st=avatar({shirt:0x1d1d1f,skin:0xc89070,skinHex:'#c89070',hair:0x1b120c,pants:0x22252a,shoes:0x222222});const [kx,kz]=W_(622,1432);st.g.position.set(kx,0,kz);st.g.rotation.y=Math.PI;st.sh.position.set(kx,.015,kz);st.armL.rotation.x=st.armR.rotation.x=-.6;st.g.userData.dyn=st.sh.userData.dyn=false;}

// ---------- CBA east corridor, Schwab lab end, escalator hall (photos 30-38) ----------
{const steel=(()=>{const [c,x]=cvs(256,512);const g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,'#8e9296');g.addColorStop(.5,'#c7cbce');g.addColorStop(1,'#8a8e92');x.fillStyle=g;x.fillRect(0,0,256,512);
   for(let i=0;i<400;i++){x.fillStyle=`rgba(255,255,255,${rnd()*.1})`;x.fillRect(0,rnd()*512,256,1)}x.fillStyle='#55595d';x.fillRect(126,0,4,512);return tex(c)})();
 // vending alcove 3.308 with Pepsi machines
 for(const [ox,col] of [[952,0x1c1d1f],[972,0x1a2a4a]]){const [x_,z_]=W_(ox,1110),m=new THREE.Mesh(new THREE.BoxGeometry(.95,1.85,.8),std({color:col,roughness:.4}));m.position.set(x_,.93,z_);scene.add(m);addCollider(x_-.48,z_-.4,x_+.48,z_+.4)}
 {const [c,x]=cvs(256,512);x.fillStyle='#d8eef8';x.fillRect(0,0,256,512);for(let r=0;r<8;r++)for(let k=0;k<5;k++){x.fillStyle=['#1d4fa8','#e23b2e','#2a8a3a','#f2c230'][(r+k)%4];x.fillRect(14+k*42,20+r*52,26,40)}
  x.fillStyle='#111';x.fillRect(0,420,256,92);x.fillStyle='#fff';x.font='700 54px Rubik,sans-serif';x.fillText('PEPSI',40,488);
  OD(972,1114,'s',.8,1.7,.95,new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false}),.02);}
 OD(985,1100,'w',.3,.3,1.55,new THREE.MeshBasicMaterial({map:plaqueTex('Vending','3.308')}),.02);
 // elevator alcove: recessed, steel doors, call panel, "3", orange poster, downlights
 // CBA elevator: recessed opening, sliding steel doors and a lit cab, same as the GSB pair
 {const cx=1055,ow=11.5,frameM=std({color:0x8e9296,roughness:.28,metalness:.75}),leafM=std({map:steel,roughness:.3,metalness:.6});
  OB(1040,1116,cx-ow/2,1118,0,H,M.wall);OB(cx+ow/2,1116,1070,1118,0,H,M.wall);OB(cx-ow/2,1116,cx+ow/2,1118,2.2,H,M.wall,{collide:false});
  addCollider(X(OX(cx-ow/2)),Z(OY(1116)),X(OX(cx+ow/2)),Z(OY(1118)));
  mmRects.push([1040,1088,1070,1116,'#4a433d']);
  const [fx,fz]=W_(cx,1118),hw=(OX(cx+ow/2)-OX(cx-ow/2))*S/2;
  for(const sd of [-1,1]){const j=new THREE.Mesh(new THREE.BoxGeometry(.07,2.22,.1),frameM);j.position.set(fx+sd*(hw+.035),1.11,fz+.02);scene.add(j)}
  const hd=new THREE.Mesh(new THREE.BoxGeometry(hw*2+.14,.07,.1),frameM);hd.position.set(fx,2.235,fz+.02);scene.add(hd);
  const sill=new THREE.Mesh(new THREE.BoxGeometry(hw*2,.02,.24),frameM);sill.position.set(fx,.01,fz-.08);scene.add(sill);
  const leaves=[-1,1].map(sd=>{const lf=new THREE.Mesh(new THREE.BoxGeometry(hw,2.18,.045),leafM);lf.position.set(fx+sd*hw/2,1.09,fz-.1);lf.userData.dyn=true;scene.add(lf);return lf});
  const cabSteel=std({map:steel,roughness:.3,metalness:.55});
  const [ax0,az0]=W_(1040,1088),[ax1,az1]=W_(1070,1116),cw=ax1-ax0,cd=az1-az0,ccx=(ax0+ax1)/2,ccz=(az0+az1)/2;
  const back=new THREE.Mesh(new THREE.PlaneGeometry(cw,2.45),cabSteel);back.position.set(ccx,1.225,az0+.01);scene.add(back);
  for(const sd of [-1,1]){const sw=new THREE.Mesh(new THREE.PlaneGeometry(cd,2.45),cabSteel);sw.position.set(ccx+sd*(cw/2-.01),1.225,ccz);sw.rotation.y=-sd*Math.PI/2;scene.add(sw)}
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(cw,cd),std({color:0x2a2826,roughness:.7}));fl.rotation.x=-Math.PI/2;fl.position.set(ccx,.012,ccz);scene.add(fl);
  const cl=new THREE.Mesh(new THREE.PlaneGeometry(cw,cd),new THREE.MeshBasicMaterial({color:0xfff4dc}));cl.rotation.x=Math.PI/2;cl.position.set(ccx,2.45,ccz);scene.add(cl);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(cw-.3,.05,.05),frameM);rail.position.set(ccx,.95,az0+.08);scene.add(rail);
  ELEVS.push({leaves,fx,fz,hw,o:0,lt:{intensity:0},off:.6});
  const [ic,ix]=cvs(256,96);ix.fillStyle='#0c0c0c';ix.fillRect(0,0,256,96);ix.fillStyle='#ff8a2a';ix.font='700 58px Rubik,sans-serif';ix.textAlign='center';ix.textBaseline='middle';ix.fillText('▲ 3',128,52);
  OD(cx,1118,'s',.46,.17,2.45,new THREE.MeshBasicMaterial({map:tex(ic),toneMapped:false}),.02);}
 OD(1043,1118,'s',.12,.4,1.25,std({color:0xb9bcbf,roughness:.3,metalness:.6}),.02);
 {const [c,x]=cvs(256,320);x.fillStyle='#e8571f';x.fillRect(0,0,256,320);x.fillStyle='#fff';x.font=`700 46px ${SIGNF}`;x.textAlign='center';['ADVANCING','THE WORLD,','TOGETHER.'].forEach((l,i)=>x.fillText(l,128,120+i*50));
  OD(1069,1118,'s',.55,.7,1.6,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
 OD(1082,1141,'s',.14,.14,1.6,new THREE.MeshBasicMaterial({map:plaqueTex('3')}),.02);
 for(const ox of [1045,1068]){const [x_,z_]=W_(ox,1130),d=new THREE.Mesh(new THREE.CircleGeometry(.09,16),M.light);d.rotation.x=Math.PI/2;d.position.set(x_,2.55,z_);scene.add(d)}
 for(const [ox,col] of [[1095,0xc2c6c4],[1101,0x1f4fa0]]){const [bx,bz]=W_(ox,1146),b=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.8,18),std({color:col,roughness:.5}));b.position.set(bx,.4,bz);scene.add(b);addCollider(bx-.25,bz-.25,bx+.25,bz+.25)}
 // CBA Events Room: lettering over the double doors + a wall TV
 {const [c,x]=cvs(512,96);x.clearRect(0,0,512,96);x.fillStyle='#1e1e1e';x.font='700 54px Georgia,serif';x.textAlign='center';x.fillText('CBA EVENTS ROOM',256,66);
  OD(1048,1182,'n',2.3,.43,2.6,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),.02);}
 OD(1080,1182,'n',1.3,.75,2.25,std({color:0x111214,roughness:.2,metalness:.3}),.04);
 // teal benches along the north wall
 tealBenchO(1150,1141,1172,1147);tealBenchO(1176,1141,1198,1147);tealBenchO(1202,1141,1224,1147);tealBenchO(1228,1141,1250,1147);
 {const [c,x]=cvs(160,200);x.fillStyle='#1d1d1f';x.fillRect(0,0,160,200);for(let i=0;i<40;i++){x.fillStyle=['#ee6c24','#1e8fd0','#e9b26a'][i%3];x.fillRect(14+rnd()*120,20+rnd()*150,6+rnd()*16,6+rnd()*14)}
  OD(1190,1141,'s',.42,.52,1.6,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
 // Global Sustainability Leadership Institute: glass storefront with its graphics
 {const [c,x]=cvs(1024,256);x.fillStyle='#bfe1de';x.fillRect(0,0,1024,256);x.fillStyle='#4a5a5c';x.fillRect(0,200,1024,56);
  for(const [px,w] of [[120,140],[520,170]]){x.fillStyle='#f4f1ea';x.fillRect(px,20,w,200);x.fillStyle='#c0392b';x.font='600 9px Rubik,sans-serif';for(let r=0;r<18;r++)x.fillText('GLOBAL SUSTAINABILITY LEADERSHIP INSTITUTE ·'.slice(0,w/5),px+4,32+r*10)}
  x.fillStyle='#222';x.font='700 18px Rubik,sans-serif';x.fillText('GLOBAL',360,90);x.fillText('SUSTAINABILITY',360,112);x.fillText('LEADERSHIP',360,134);x.fillText('INSTITUTE',360,156);
  x.fillStyle='#f2c230';x.fillRect(820,150,40,60);x.fillStyle='#2b2d30';for(let k=0;k<=8;k++)x.fillRect(k*128-6,0,12,256);
  OD(1200,1182,'n',(OX(1258)-OX(1140))*S,2.6,1.3,std({map:tex(c),roughness:.15,metalness:.1}),.02);}
 {const [c,x]=cvs(256,640);x.fillStyle='#1d3f7a';x.fillRect(0,0,256,640);x.fillStyle='#fff';x.font='600 22px Georgia,serif';x.fillText('The University of Texas',20,50);x.font='700 26px Georgia,serif';x.fillText('Global Sustainability',14,90);x.fillText('Leadership',14,122);
  x.fillStyle='#e8571f';x.beginPath();x.arc(128,250,70,0,7);x.fill();x.fillStyle='#fff';x.font='700 30px Rubik,sans-serif';x.fillText('WHERE PROFITS',18,400);x.fillText('MEET PURPOSE',22,436);
  const [x_,z_]=W_(1250,1176),p=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.9),new THREE.MeshBasicMaterial({map:tex(c),side:THREE.DoubleSide}));p.position.set(x_,.98,z_);p.rotation.y=-Math.PI/2+.3;scene.add(p);addCollider(x_-.2,z_-.2,x_+.2,z_+.2)}
 // Schwab lab end: brushed signs, black wainscot, the big pivot door standing open
 const plate=(top,bot)=>{const [c,x]=cvs(1024,180);x.fillStyle='#111';x.fillRect(0,0,1024,180);x.fillStyle='#cfd2d4';x.fillRect(10,10,1004,160);x.fillStyle='#1d1d1f';x.font='600 42px Georgia,serif';x.textAlign='center';x.fillText(top,512,72);x.font='600 54px Georgia,serif';x.fillText(bot,512,140);return new THREE.MeshBasicMaterial({map:tex(c)})};
 const wains=std({color:0x121214,roughness:.15,metalness:.2});
 for(const [oy0,oy1] of [[1065,1141],[1141,1148]]){const L=(OY(oy1)-OY(oy0))*S;OD(1305,(oy0+oy1)/2,'w',L,.95,.6,wains,.015)}
 OD(1290,1062,'s',.4,.26,2.55,new THREE.MeshBasicMaterial({map:plaqueTex('STAIR 7','Floor 3')}),.02);
 {const [c,x]=cvs(512,128);x.fillStyle='#2b2d30';x.fillRect(0,0,512,128);x.fillStyle='#f4f2ee';x.fillRect(8,8,496,112);x.fillStyle='#2b2d30';x.font='500 34px Rubik,sans-serif';x.fillText('Financial Education',24,56);x.fillText('and Research Center  →',24,100);
  const m=new THREE.MeshBasicMaterial({map:tex(c)}),[sx,sz]=W_(1290,1080),s=new THREE.Mesh(new THREE.BoxGeometry(1.6,.4,.05),[M.dark,M.dark,M.dark,M.dark,m,m]);s.position.set(sx,2.8,sz);scene.add(s)}
 fountainO(1276,1078,'e');
 for(const [ox,oy] of [[1150,1162],[1230,1162]])lightO(ox,oy);}

const ZONES=[
  [[1205,875,1236,897],'GSB 3.128 · Active Learning Classroom doors'],
  [[1380,800,1470,880],'North entrance · doors to outside'],
  [[1245,893,1330,935],'Corporate & Foundation Relations · 3.126'],
  [[1276,988,1305,1141],'East connector · GSB ↔ CBA'],
  [[1300,860,1470,990],'Salem Center lobby · stock ticker'],
  [[835,988,893,1141],'West connector · GSB ↔ CBA'],
  [[975,988,1043,1013],'Restrooms · 3.108'],
  [[718,1188,1000,1500],'CBA atrium · 3.400'],[[562,1478,712,1548],"O's Campus Café · 3.318"],[[568,1188,712,1478],'CBA lounge · 3.328'],[[520,1182,568,1548],'West corridor · Frito-Lay Center'],
  [[1240,1141,1305,1182],'Schwab Financial Planning Lab'],[[940,1100,985,1141],'Vending · 3.308'],[[1030,1118,1080,1141],'CBA elevator'],
  [[470,1141,1305,1190],'CBA · south corridor'],
  [[1108,600,1145,912],'Side corridor · 3.130 & 3.128'],[[1050,545,1170,660],'Technology Services Help Desk · 3.132'],[[893,440,950,548],'West entrance'],[[853,545,1050,590],'North corridor · UT Copy Centers'],[[745,545,893,640],'MBA Legacy wall'],[[762,640,800,860],'West corridor · Collaboration Center'],
  [[760,850,880,988],'West end · open stair & windows'],
  [[880,912,1065,955],'Teal wall · Student Honor Code'],
  [[1187,955,1276,990],'Wood wall · bulletin board'],
  [[835,895,1300,990],'Main hallway · by the escalators'],
];
function zoneAt([x,z]){const ox=IX(x/S+1000),oy=IY(z/S+1100);for(const [r,n] of ZONES)if(ox>=r[0]&&ox<=r[2]&&oy>=r[1]&&oy<=r[3])return n;return 'GSB · Level 3'}

const RM=(name,full,dest,tag,say)=>({name,full,dest,beacon:dest,tag,say});
const ROOM_DB={
  '3128':RM('GSB 3.128','Active Learning Classroom',[1220,884],'3.128','The 3.128 doors are'),
  '3124':{name:'Salem Center for Policy',full:'GSB 3.124',destW:SALEM_FRONT,tag:'3.124',say:'The Salem Center door is'},
  '3126':RM('Corporate & Foundation Relations','GSB 3.126',[1300,906],'3.126','The 3.126 door is'),
  '3120':RM('Financial Education & Research Center','Charles Schwab Foundation Financial Planning Lab · GSB 3.120',[1291,1095],'3.120','The 3.120 door is'),
  '3104':RM('Classroom 3.104','GSB',[893,924],'3.104','The 3.104 door is'),
  '3106':RM('Classroom 3.106','GSB',[1120,857],'3.106','The 3.106 door is'),
  '3102':RM('GSB 3.102','Room by the elevators',[866,1046],'3.102','The 3.102 door is'),
  '3108':RM('GSB 3.108','Room by the restrooms',[1025,1002],'3.108','The 3.108 door is'),
  '3114':RM('GSB 3.114','Room by the restrooms',[1289,1010],'3.114','The 3.114 door is'),
  '3116':RM('GSB 3.116','Room by the restrooms',[1289,1048],'3.116','The 3.116 door is'),
  'elevator':RM('GSB elevators','3.1EA · 3.1EB',[945,976],'ELEV','The elevators are'),
  'restroom':RM('GSB restrooms','Men · Women',[1030,1000],'WC','The restroom door is'),
  '3308':RM('Vending','CBA 3.308 · Pepsi machines',[962,1150],'3.308','The vending machines are'),
  'cbaelevator':RM('CBA elevator','CBA',[1055,1150],'ELEV','The CBA elevator is'),
  'schwab':RM('Financial Education and Research Center','Charles Schwab Financial Planning Lab · GSB 3.120',[1291,1095],'3.120','The 3.120 door is'),
  '3302':RM('Global Sustainability Leadership Institute','CBA 3.302',[1216,1172],'3.302','The 3.302 doors are'),
  '3304':RM('CBA Events Room','CBA 3.304',[1048,1172],'3.304','The Events Room doors are'),
  '3400':RM('CBA Atrium','CBA 3.400',[856,1215],'3.400','The atrium is'),
  '3318':RM("O's Campus Café",'CBA 3.318 · in the lounge',[622,1409],"O'S","O's counter is"),
  '3328a':RM('Frito Lay Student Leadership Center','CBA 3.328A',[531,1461],'3.328A','The Frito-Lay doors are'),
  '3332':RM('CBA 3.332','Office suite',[531,1345],'3.332','The 3.332 door is'),
  '3328':RM('CBA Lounge','CBA 3.328',[640,1240],'3.328','The lounge is'),
  '3306':RM('CBA 3.306','South corridor',[1005,1151],'3.306','The 3.306 door is'),
  '3308':RM('CBA 3.308','South corridor',[960,1151],'3.308','The 3.308 door is'),
  '3310':RM('CBA 3.310','South corridor',[925,1151],'3.310','The 3.310 door is'),
  '3312':RM('CBA 3.312','South corridor',[898,1151],'3.312','The 3.312 door is'),
  '3324':RM('CBA 3.324','South corridor',[763,1151],'3.324','The 3.324 door is'),
  '3330':RM('CBA 3.330','South corridor',[668,1151],'3.330','The 3.330 door is'),
  '3130':RM('Classroom 3.130','GSB',[1120,700],'3.130','The 3.130 doors are'),
  '3138':RM('Classroom 3.138','GSB',[788,668],'3.138','The 3.138 doors are'),
  '3142':RM('MS Student Lounge','Collaboration Center · GSB 3.142',[774,690],'3.142','The lounge door is'),
  '3136':RM('UT Document Solutions','UT Copy Center · GSB 3.136',[1000,558],'3.136','The copy center is'),
  '3132':RM('Technology Services Help Desk','Reservations · Classroom Support · Computer Services · GSB 3.132',[1128,604],'3.132','The help desk is'),
  'westentrance':RM('West entrance','Doors to outside',[921.5,533],'WEST','The west entrance doors are'),
  '3140':RM('MBA Student Leadership Center','Carpenter Family · GSB 3.140',[883,550],'3.140','The 3.140 door is'),
  'escalator':RM('GSB escalators','Down to the 2nd floor',[1178,962],'ESC','The escalators are'),
  'exit':RM('North exit','Doors to outside',[1424,846],'EXIT','The exit doors are'),
};
const ALIAS={'3118':'3124','3124a':'3124','salem':'3124','salemcenter':'3124','3120a':'3120','corporate':'3126','elevators':'elevator','restrooms':'restroom','bathroom':'restroom','bathrooms':'restroom','men':'restroom','women':'restroom',
  'atrium':'3400','eventsroom':'3304','events':'3304','lounge':'3328','fritolay':'3328a','fritolaycenter':'3328a','studentleadershipcenter':'3328a','os':'3318','oscafe':'3318','cafe':'3318','campuscafe':'3318','ocampuscafe':'3318','coffee':'3318','food':'3318','3328ab':'3328','northexit':'exit','north':'exit','outside':'exit','northentrance':'exit','gsli':'3302','vending':'3308','pepsi':'3308','planninglab':'schwab','ferc':'schwab','sustainability':'3302','globalsustainability':'3302','sustainabilityinstitute':'3302','activelearning':'3128','activelearningclassroom':'3128','corporaterelations':'3126','foundationrelations':'3126','salemcenterforpolicy':'3124','policy':'3124','ticker':'3124','stockticker':'3124','bathroom':'restroom','toilet':'restroom','printing':'3136','printer':'3136','copies':'3136','mbalounge':'3142','mslounge':'3142','eventroom':'3304','cbaeventsroom':'3304','courtyard':'3400','snacks':'3308','sodamachine':'3308','drinks':'3308','escalators':'escalator','bloomberg':'schwab','bloombergs':'schwab','bloombergterminal':'schwab','bloombergterminals':'schwab','terminal':'schwab','terminals':'schwab','financialeducation':'schwab','financialeducationandresearchcenter':'schwab','financiallab':'schwab','copycenter':'3136','utcopycenter':'3136','documentsolutions':'3136','helpdesk':'3132','swat':'3132','avhelpdesk':'3132','technologysolutions':'3132','technologyservices':'3132','reservations':'3132','computerservices':'3132','3140':'3140','westexit':'westentrance','west':'westentrance','collaborationcenter':'3142','mslounge':'3142','studentlounge':'3142'};
for(const [k,v] of Object.entries(ALIAS))ROOM_DB[k]=ROOM_DB[v];
const NODES=[[862,946],[868,1000],[868,1060],[868,1110],[868,1162],[700,1162],[560,1162],[1000,1162],[1150,1162],[1290,1162],[1290,1110],[1290,1040],[1290,975],[950,935],[984,975],[984,999],[1015,1000],[1100,938],[1200,938],[1220,915],[1300,945],[1380,893],[1408,855],[1126,880],[1126,760],[1127,700],[1127,625],[1080,575],[1000,567],[922,567],[922,538],[840,575],[781,600],[781,700],[781,800],[785,845],[810,858],[855,900],[541,1162],[541,1250],[541,1350],[541,1450],[541,1520],[590,1440],[640,1490],[695,1440],[695,1235],[663,1200],[630,1300],[730,1235],[730,1405],[856,1200],[856,1300],[800,1420],[920,1420],[995,1162],[1150,1160],[1283,1162],[1060,1150],[962,1150]].map(([a,b])=>W_(a,b));
const ENTRANCES=[
  {id:'north',name:'GSB north entrance · by Salem Center',outdoor:true,pos:[1405,858],look:[1290,960]},
  {id:'west',name:'GSB west entrance',outdoor:true,pos:[921.5,537],look:[921.5,620]},
  {id:'hall',name:'GSB escalator hallway · photo spot',pos:[1265,945],look:[900,945]},
  {id:'cba',name:'CBA south corridor · from the CBA side',pos:[1000,1162],look:[868,1162]},
  {id:'atrium',name:'CBA atrium · by the lounge',pos:[856,1440],look:[856,1200]},
];
return {scene,H,colliders,segs,camBlockers,escalatorWoodWall,point:p=>W_(...p),zoneAt,ROOM_DB,
  mapPlan:level3Plan(p=>W_(...p)),
  NODES,ENTRANCES,floor,floorShape:shape,ceiling,ceilingShape,courtFurniture,
  animate(dt, time, position){updateLobby(dt);updateElevators(dt,position);},
  bounds:[[X(BOUNDS.x1),Z(BOUNDS.y1)],[X(BOUNDS.x2),Z(BOUNDS.y2)]],
  footprint:sharedPlaza?[floorOutline.map(([x,z])=>[X(x),Z(z)])]:undefined,
  banks:{gsb:W_(934.25,988),cba:W_(1055,1118)},
  gsbDoors:[W_(913.5,988),W_(955,988)],
  plazaVoid:[X(VOID[0]),Z(VOID[1]),X(VOID[2]),Z(VOID[3])],
  atrium:[AT.x0,AT.z0,AT.x1,AT.z1], gsb:[X(PIT[0]),Z(PIT[1]),X(PIT[2]),Z(PIT[3])],
  cbaMouth:[W_(1276,988)[0],W_(1305,1062)[0]],cbaJunction:W_(1290,1162),cbaHallStart:W_(1290,970)};
}
