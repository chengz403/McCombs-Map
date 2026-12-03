// Level 3 architecture and room directory. The campus runtime owns input and rendering.
async function buildLevel3(ANISO,restroomDesign,characterScale=1,sharedPlaza=false) {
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
  const t=o.t||.3,len=Math.hypot(bx-ax,bz-az)+(o.overlap||0),ang=Math.atan2(bz-az,bx-ax);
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
function mountFace(a,b,toward,t=.5,out=0){
  const [ax,az]=W_(...a),[bx,bz]=W_(...b),[tx,tz]=W_(...toward);
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),mx=ax+t*dx,mz=az+t*dz;
  let nx=-dz/length,nz=dx/length;
  if((tx-mx)*nx+(tz-mz)*nz<0){nx=-nx;nz=-nz;}
  const group=new THREE.Group();
  group.position.set(mx+nx*out,0,mz+nz*out);group.rotation.y=Math.atan2(nx,nz);scene.add(group);
  return group;
}
function facedGraphic(parent,w,h,x,y,z,map){
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true}));
  surface.position.set(x,y,z);parent.add(surface);return surface;
}
function closedOakDoor(parent,{w=.96,h=2.15,vision=null,finish,sign,clear=false,latchSide=1}={}){
  const hardware=M.frame,oak=finish||restroomDesign.hallwayFixtures.oak;
  for(const x of [-w/2-.029,w/2+.029])box3(parent,.061,h+.051,.07,x,(h+.051)/2,.018,hardware);
  box3(parent,w+.115,.058,.073,0,h+.025,.018,hardware);
  if(vision){
    const {left,right,bottom,top}=vision;
    for(const [a,b,c,d] of [[-w/2,0,left,h],[right,0,w/2,h],[left,0,right,bottom],[left,top,right,h]])
      box3(parent,c-a,d-b,.041,(a+c)/2,(b+d)/2,0,oak);
    for(const x of [left,right])box3(parent,.028,top-bottom+.025,.045,x,(top+bottom)/2,.017,hardware);
    for(const y of [bottom,top])box3(parent,right-left,.028,.046,(left+right)/2,y,.017,hardware);
    box3(parent,right-left-.015,top-bottom-.017,.018,(left+right)/2,(top+bottom)/2,.011,
      clear?M.glass:std({color:0x777368,roughness:.37}));
  }else box3(parent,w,h,.046,0,h/2,0,oak);
  const latch=latchSide*(w/2-.12);
  box3(parent,.046,.086,.030,latch,1.002,.036,hardware);
  box3(parent,.13,.032,.057,latch-latchSide*.045,.993,.065,hardware);
  for(const y of [.19,1.02,1.92])box3(parent,.035,.082,.024,-latchSide*(w/2-.012),y,.026,hardware);
  if(sign){
    facedGraphic(parent,.16,.237,latchSide*(w/2+.148),1.5,.071,sign);
    box3(parent,.063,.113,.029,latchSide*(w/2+.16),1.13,.042,hardware);
    box3(parent,.046,.011,.008,latchSide*(w/2+.16),1.169,.060,std({color:0x376e4b,emissive:0x234b32}));
  }
}
const framedOak=restroomDesign.hallwayFixtures.oak.clone();
framedOak.color.setHex(0x8e5936);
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
const copyCenterRoom=OB(950,440,1036,545,0,H,M.wall,{mm:MMC.off});
// Keep the room's collision, with an open display face for the real storefront.
copyCenterRoom.material=[M.wall,M.wall,M.wall,M.wall,new THREE.MeshBasicMaterial({visible:false}),M.wall];
OB(1036,440,1075,500,0,H,M.wall,{mm:MMC.off});OB(1052,541,1075,545,0,H,M.wall,{mm:MMC.off});OB(1036,541,1052,545,2.3,H,M.wall,{collide:false});mmRects.push([1036,500,1075,541,'#d9cfc1']);
OB(1075,440,1095,545,0,H,M.wall,{mm:MMC.off});        // 3.134
OB(893,300,1100,400,0,H,M.wall,{mm:MMC.ext});
mmRects.push([560,860,600,1100,MMC.ext]);   // outside the west facade (open: seen through the sloped glass)
// GSB 3.128 with a chamfered hallway corner and a recessed entry.
const classroomWindowCenters=[775,805,835,853,870];
const classroomWindowWall=1145,classroomWindowBack=1153,windowHalfSpan=2.3;
OB(classroomWindowBack,660,1205,878,0,H,M.wall,{mm:MMC.cls});
{
  // Cut the openings through the front course of plaster and keep the room enclosed behind the glass.
  const sill=.82,head=2.29,reveal={collide:false};
  let edge=660;
  for(const center of classroomWindowCenters){
    const from=center-windowHalfSpan,to=center+windowHalfSpan;
    OB(classroomWindowWall,edge,classroomWindowBack,from,0,H,M.wall,reveal);
    OB(classroomWindowWall,from,classroomWindowBack,to,0,sill,M.wall,reveal);
    OB(classroomWindowWall,from,classroomWindowBack,to,head,H,M.wall,reveal);
    edge=to;
  }
  OB(classroomWindowWall,edge,classroomWindowBack,878,0,H,M.wall,reveal);
  OB(classroomWindowWall-.18,660,classroomWindowWall+.15,878,0,.11,M.base,reveal);
  addCollider(...W_(classroomWindowWall,660),...W_(classroomWindowBack,878));
}
OB(1162,878,1205,895,0,H,M.wall,{mm:MMC.cls});
{
  const [[ax,az],[bx,bz]]=CLASS128_CORNER.map(p=>W_(...p));
  const triangle=(height,finish,offset)=>{
    const corners=[[ax-offset,az],[bx,bz+offset],[bx,az]].map(([x,z])=>new THREE.Vector2(x,-z));
    const geometry=new THREE.ExtrudeGeometry(new THREE.Shape(corners),{depth:height,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);
    const mesh=new THREE.Mesh(geometry,finish);scene.add(mesh);return mesh;
  };
  const wall=triangle(H,M.wall,0);wall.name='3.128 chamfered hallway corner';camBlockers.push(wall);
  triangle(.11,M.base,.021);
  segs.push({ax,az,bx,bz,h:.018});
  for(let i=1;i<8;i++){
    const t=i/8;
    addCollider(ax+(bx-ax)*t,az+(bz-az)*(i-1)/8,bx,az+(bz-az)*t);
  }
}
OB(1236,600,1245,895,0,H,M.wall,{mm:MMC.cls});
OB(1205,600,1236,884,0,H,M.wall,{mm:MMC.cls});
OB(1205,884,1236,895,2.47,H,M.wall,{collide:false});
// 3.126 Corporate & Foundation Relations suite and its angled wall
OB(1245,600,1312,859,0,H,M.wall,{mm:MMC.off});
OB(1245,859,1280,893,0,H,M.wall);OB(1306,859,1312,893,0,H,M.wall);
OB(1280,859,1306,893,2.36,H,M.wall,{collide:false});
addCollider(...W_(1280,892.7),...W_(1306,893.8));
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
OB(1043,988,1252,1063,0,H,M.wall,{mm:MMC.rest});
// between the buildings + CBA south strip (rooms facing the CBA corridor)
OB(780,1060,852,1141,0,H,M.wall,{mm:MMC.cba});
OB(518,1085,780,1141,0,H,M.wall,{mm:MMC.cba});
OB(884,1063,940,1141,0,H,M.wall,{mm:MMC.cba});OB(940,1063,985,1100,0,H,M.wall,{mm:MMC.cba});OB(985,1063,1030,1141,0,H,M.wall,{mm:MMC.cba});OB(1030,1063,1080,1088,0,H,M.wall,{mm:MMC.cba});OB(1030,1088,1040,1118,0,H,M.wall,{mm:MMC.cba});OB(1070,1088,1080,1118,0,H,M.wall,{mm:MMC.cba});OB(1080,1063,1252,1141,0,H,M.wall,{mm:MMC.cba});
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

// The 3.128 door is set to the right in the plaster recess.
{
  const door=mountFace([1205,884],[1236,884],[1220,900],.71,.016);
  door.name='3.128 recessed Active Learning Classroom door';
  closedOakDoor(door,{w:1.07,h:2.20,sign:plaqueTex('3.128','Classroom'),latchSide:-1});
  const [x,z]=W_(1220,889);
  box3(scene,.97,.024,.47,x,2.447,z,M.light);
}

// ---------- doors & room signs (official map px) ----------
const DOORLEAF=doorLeafTex();
const STAIRT=(()=>{const [c,x]=cvs(256,512);x.fillStyle='#7d8287';x.fillRect(0,0,256,512);x.fillStyle='#2b2724';x.fillRect(0,0,256,8);x.fillRect(0,0,8,512);x.fillRect(248,0,8,512);
  x.fillStyle='#bcd7e2';x.fillRect(150,70,40,120);x.strokeStyle='#3a3530';x.lineWidth=4;x.strokeRect(150,70,40,120);x.fillStyle='#cfd2d4';x.fillRect(20,250,200,14);return tex(c)})();
const CORPT=(()=>{const [c,x]=cvs(256,600);x.fillStyle='#8a5530';x.fillRect(0,0,256,600);for(let i=0;i<140;i++){x.fillStyle=`rgba(60,30,10,${rnd()*.22})`;x.fillRect(rnd()*256,0,1+rnd()*2,600)}
  x.fillStyle='#2a2522';x.fillRect(40,50,176,300);x.fillStyle='#e9cf9c';x.fillRect(48,58,160,284);x.fillStyle='#c9a46a';x.fillRect(48,250,160,92);x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.moveTo(52,62);x.lineTo(110,62);x.lineTo(52,160);x.fill();
  x.fillStyle='#cfd2d4';x.fillRect(196,330,44,10);x.fillStyle='#b9bcbf';x.fillRect(0,545,256,55);return tex(c)})();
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
  // CBA south strip (doors face the corridor)
  [898,1141,'s',{label:'3.312'}],[925,1141,'s',{label:'3.310'}],[1005,1141,'s',{label:'Custodial',sub:'3.306'}],
  [1100,1141,'s',{tex:STAIRT,label:'STAIR',sub:'CBA'}],
  [830,1141,'s',{label:'WOMEN',sub:'Restroom'}],[763,1141,'s',{w:.8,label:'3.324'}],[728,1141,'s',{label:'MEN',sub:'Restroom'}],
  [668,1141,'s',{label:'3.330'}],[580,1141,'s',{tex:STAIRT,label:'STAIR',sub:'CBA'}],
  // CBA main rooms (doors face the corridor from the south)
  [1048,1182,'n',{w:1.8,double:true,label:'CBA EVENTS ROOM',sub:'3.304'}],
];
for(const dd of DOORS)doorO(...dd);
// 3.104 / 3.106 doors on the classroom block's chamfered corners
{const dm=()=>new THREE.MeshStandardMaterial({map:DOORLEAF,roughness:.55});
}
// wayfinding at the connectors and the ends that aren't built yet
const signO=(ox,oy,dir,a,b,y=2.2,w=2.2)=>OD(ox,oy,dir,w,w*.25,y,new THREE.MeshBasicMaterial({map:signTex(a,b)}),.02);
signO(884,1100,'w','CBA  ↓','Events Room · Atrium · Lounge');

// ---------- details from the photos ----------
// The accessible restroom doors stay flat, with a shallow wood curve toward Stair 7.
{
  const [north,straight,curveEnd,doorEnd,recessNorth,recessSouth,returnSouth,corridorEnd]=STAIR7_RESTROOM_EDGE;
  const fixture=restroomDesign.hallwayFixtures,front=1277.5;
  const width=W_(...straight)[1]-W_(...north)[1], [bx,bz]=W_(front,(north[1]+straight[1])/2);
  const bay=restroomDesign.cladRestroomBay(width,H,null,'3.114');
  bay.position.set(bx,0,bz);bay.rotation.y=Math.PI/2;scene.add(bay);
  // The opaque back of the bay meets the recessed door leaves.
  OB(1252,north[1],front-2.05,straight[1],0,H,M.wall);
  addCollider(...W_(front-1.95,north[1]),...W_(front,straight[1]));
  const lobby=[1187,north[1]],toward=[1290,1037];
  const northWall=mountFace(lobby,north,[1220,975],.5,.083);
  const capWidth=W_(...north)[0]-W_(...lobby)[0];
  box3(northWall,capWidth,H,.14,0,H/2,-.075,restroomDesign.restroomCladding(capWidth,H));
  const [nw,nz]=W_(...lobby);
  const [ne]=W_(...north);
  addCollider(nw,nz-.073,ne,nz+.067);

  const from=W_(...straight),to=W_(...curveEnd);
  const bend=new THREE.QuadraticBezierCurve(new THREE.Vector2(...from),
    new THREE.Vector2(from[0],from[1]+.96),new THREE.Vector2(...to)).getPoints(10).map(v=>[v.x,v.y]);
  bend.push(W_(...doorEnd));
  const sides=bend.slice(1).map((b,i)=>[bend[i],b]);
  const total=sides.reduce((sum,[a,b])=>sum+Math.hypot(b[0]-a[0],b[1]-a[1]),0);
  const cladding=restroomDesign.restroomCladding(total,H);
  let distance=0;
  for(const [a,b] of sides){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const body=wallSeg(...a,...b,M.wall,{t:.145,overlap:.018});
    const skin=new THREE.Mesh(new THREE.PlaneGeometry(length+.018,H),cladding);
    const uv=skin.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,(distance+(length+.018)*(1-uv.getX(i)))/total);
    skin.position.copy(body.position);
    const yaw=body.rotation.y+Math.PI;
    skin.rotation.y=yaw;skin.position.x+=Math.sin(yaw)*.077;skin.position.z+=Math.cos(yaw)*.077;
    scene.add(skin);distance+=length;
  }
  const oakDoor=mountFace(curveEnd,doorEnd,toward,.51,.079);
  oakDoor.name='3.116 oak door on the restroom return';
  closedOakDoor(oakDoor,{w:.91,sign:plaqueTex('3.116')});
  const fountain=fixture.makeDrinkingFountain(),bubbler=mountFace(straight,curveEnd,toward,.20,.125);
  bubbler.add(fountain);
  const [fx,fz]=[bubbler.position.x,bubbler.position.z];
  addCollider(fx,fz-.26,fx+.39,fz+.26);

  for(const [a,b] of [[doorEnd,recessNorth],[recessNorth,recessSouth],[recessSouth,returnSouth],[returnSouth,corridorEnd]]){
    wallSeg(...W_(...a),...W_(...b),M.wall,{t:.15,overlap:.023});
  }
  wallSeg(...W_(...corridorEnd),...W_(1252,1141),M.wall,{t:.15,overlap:.025});
  const whiteDoor=std({color:0xd1cec3,roughness:.68});
  const stair=mountFace(recessNorth,recessSouth,[1290,1080],.54,.083);
  stair.name='Stair 7 recessed door';
  closedOakDoor(stair,{w:.94,finish:whiteDoor,sign:plaqueTex('STAIR 7','Floor 3')});
  const [px,pz]=W_(1271.2,1092.1);
  const pier=box3(scene,.29,H,.52,px,H/2,pz,M.wall);
  pier.name='Stair 7 sign pier';camBlockers.push(pier);addCollider(px-.145,pz-.26,px+.145,pz+.26);
  box3(scene,.315,.1,.545,px,.05,pz,M.base);
  const sign=OD(1271.2,1095,'s',.27,.26,2.46,new THREE.MeshBasicMaterial({map:plaqueTex('STAIR 7','Floor 3')}),.015);
  sign.name='Stair 7 Floor 3 mounted sign';
  const [hx,hz]=W_(1287,1084),light=box3(scene,1.0,.035,.47,hx,H-.031,hz,M.light);
  light.name='Stair 7 alcove ceiling light';
}
{const [c,x]=cvs(768,460);
 x.fillStyle='#3a2618';x.fillRect(0,0,768,460);x.fillStyle='#e9e1d3';x.fillRect(16,16,736,428);
 x.fillStyle='#bf5700';x.fillRect(16,16,250,428);
 x.fillStyle='#fff';x.font=`600 26px ${SIGNF}`;x.fillText('The University of Texas at Austin',30,56);x.font=`700 34px ${SIGNF}`;x.fillText('McCombs School',30,96);x.fillText('of Business',30,132);
 const fl=[['INVESTMENT BANKING','Info sessions','#1d3557'],['CASE COMPETITION','Spring kickoff','#c1121f'],['BUILD YOUR NETWORK','Alumni mixer · Thu','#2a9d8f'],['SUSTAINABILITY','Speaker series','#386641'],['INTERNSHIP FAIR','Bring 10 resumes','#6a4c93'],['FILM FESTIVAL','Student showcase','#111'],['FINANCIAL MODELING','Workshop','#e76f51'],['STARTUP LAB','Pitch night','#264653'],['STUDY ABROAD','Info table','#8d0801']];
 let i=0;for(let r=0;r<3;r++)for(let k=0;k<3;k++){const f=fl[i++];const fx=290+k*152+(rnd()*14-7),fy=30+r*136+(rnd()*10-5);
   x.save();x.translate(fx+66,fy+60);x.rotate((rnd()-.5)*.08);x.fillStyle=f[2];x.fillRect(-66,-60,132,120);x.fillStyle='#fff';x.font=`700 17px ${SIGNF}`;x.fillText(f[0],-58,-30);x.font='400 14px Rubik,sans-serif';x.fillText(f[1],-58,-8);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(-58,16,70,4);x.fillRect(-58,26,90,4);x.fillStyle='#fff';x.fillRect(30,24,26,26);x.restore()}
 OD(1250,988,'n',2.4,1.44,1.55,new THREE.MeshStandardMaterial({map:tex(c),roughness:.8}),.03);}
{
  const tower=mountFace([1187,988],[1277.5,988],[1250,976],.904,.11);
  box3(tower,.562,.94,.09,0,1.99,0,M.black);
  const map=new THREE.TextureLoader().load(CAMPUS_ASSETS.salemEscalatorScreen);map.encoding=THREE.sRGBEncoding;
  facedGraphic(tower,.517,.895,0,1.99,.05,map).name='GSB escalator portrait screen';
  for(const [ox,label,color] of [[1265,'LANDFILL',0x989b98],[1271,'RECYCLE',0x224d78]]){
    const [x,z]=W_(ox,982),bin=restroomDesign.hallwayFixtures.makeBin(color,label,true);
    bin.position.set(x,0,z);bin.rotation.y=Math.PI;scene.add(bin);
    addCollider(x-.258,z-.258,x+.258,z+.258);
  }
}

// column at the mouth of the side corridor
{const [cx_,cz]=W_(1098,902),c=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,H,24),M.column);c.position.set(cx_,H/2,cz);scene.add(c);camBlockers.push(c);addCollider(cx_-.36,cz-.36,cx_+.36,cz+.36)}
// fire hose cabinet + switch beside the 3.128 entry
OB(1188,895,1197,896.4,1.0,2.1,M.red,{cam:false});
{const [c,x]=cvs(128,64);x.fillStyle='#b3221c';x.fillRect(0,0,128,64);x.fillStyle='#fff';x.font=`700 22px ${SIGNF}`;x.textAlign='center';x.fillText('FIRE HOSE',64,40);
 OD(1192.5,896.4,'s',.5,.25,1.85,new THREE.MeshBasicMaterial({map:tex(c)}),.01);}
OD(1240,895,'s',.08,.12,1.2,std({color:0xf4f4f0}),.01);
// benches
function bench(a,b,c,d){
  const seat=box(a,b,c,d,.38,.47,M.bench,{cam:false});
  const x1=X(a),x2=X(c),z1=Z(b),z2=Z(d);
  for(const [lx,lz] of [[x1+.15,(z1+z2)/2],[x2-.15,(z1+z2)/2],[(x1+x2)/2,z1+.15],[(x1+x2)/2,z2-.15]]){const l=new THREE.Mesh(new THREE.BoxGeometry(.12,.38,.12),M.dark);l.position.set(lx,.19,lz);scene.add(l)}
  return seat;
}
const benchO=(a,b,c,d)=>bench(OX(a),OY(b),OX(c),OY(d));
const class128Bench=[1164.5,895.7,1185.5,901];
benchO(...class128Bench).name='Bench parallel to the 3.128 wall';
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
// The sign spans the walkway between the escalators and the Honor Code wall.
{const face=(cols)=>{const [c,x]=cvs(1280,200);x.fillStyle='#2f3236';x.fillRect(0,0,1280,200);x.fillStyle='#f4f2ee';x.fillRect(6,6,1268,188);
   const w=1268/cols.length;cols.forEach((col,i)=>{const x0=6+i*w;if(i){x.fillStyle='#2f3236';x.fillRect(x0,64,3,80)}x.fillStyle='#2b2d30';x.font='700 56px Arial,sans-serif';
     const ar=col[0],L=col.slice(1);if(ar==='←')x.fillText('←',x0+16,60);if(ar==='↑')x.fillText('↑',x0+16,60);if(ar==='→')x.fillText('→',x0+w-62,60);
     x.font='500 33px Rubik,sans-serif';L.forEach((t,k)=>x.fillText(t,x0+(ar==='→'?23:72),61+k*40,w-95))});return new THREE.MeshBasicMaterial({map:tex(c)})};
 const east=face([[],['↑','Frito Lay Student','Leadership Center','CBA Event Room'],['→','McCombs','Media Services Counter','UT Copy Center']]);
 const west=face([['←','Collaboration Center','UT Copy Center','Media Services','Counter'],['↑','McCombs','Alumni Network Office','Legacy Event Room'],['→','Frito Lay Student','Leadership Center','CBA Event Room']]);
 const [x,z]=W_(1083,934.5),height=.474,width=3.10,top=H-.244;
 const sign=new THREE.Group();sign.name='GSB escalator Frito Lay and Media Services hanging sign';scene.add(sign);
 box3(sign,.062,height,width,x,top-height/2,z,[east,west,M.dark,M.dark,M.dark,M.dark]);
 for(const dz of [-1.36,1.36]){
   const rod=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,H-top,10),M.steel);
   rod.position.set(x,(H+top)/2,z+dz);sign.add(rod);
   box3(sign,.055,.018,.055,x,H-.009,z+dz,M.dark);
 }}

// ---------- east lobby: 3.126, Salem Center 3.124 + stock ticker, north entrance ----------
{
  const entry=mountFace([1280,893],[1306,893],[1293,903],.5,.025);
  entry.name='3.126 Corporate and Foundation Relations glazed frontage';
  const door=new THREE.Group();door.position.x=.582;entry.add(door);
  const vision={left:-.422,right:.422,bottom:.32,top:2.04};
  closedOakDoor(door,{w:1.22,h:2.23,vision,finish:framedOak,clear:true,latchSide:-1});
  const head=2.36,width=W_(1306,893)[0]-W_(1280,893)[0];
  for(const x of [-width/2,-.077,width/2])box3(entry,.070,head,.093,x,head/2,.017,M.black);
  for(const y of [.041,1.22,head-.042])box3(entry,width/2-.071,.054,.092,-width/4-.034,y,.015,M.black);
  box3(entry,width,.076,.108,0,head-.043,.017,M.black);
  box3(entry,1.119,head-.113,.016,-.658,head/2,.005,M.glass);
  const [c,x]=cvs(560,174);x.fillStyle='#e3dbca';x.fillRect(0,0,560,174);
  x.fillStyle='#2c2520';x.font='500 27px Georgia';x.fillText('McCombs School of Business',23,58);
  x.fillStyle='#724523';x.font='600 25px Arial';x.fillText('CORPORATE & FOUNDATION RELATIONS',23,117,512);
  facedGraphic(door,.735,.232,0,1.425,.032,tex(c));
  facedGraphic(entry,.159,.217,-width/2-.245,1.53,.026,plaqueTex('3.126'));
  for(const [index,ox] of [1262,1269].entries()){
    const [c,ctx]=cvs(210,308);
    ctx.fillStyle='#e2dbce';ctx.fillRect(0,0,210,308);
    ctx.strokeStyle='#676057';ctx.lineWidth=5;ctx.strokeRect(4,4,202,300);
    ctx.fillStyle='#3a3832';ctx.textAlign='center';ctx.font='600 18px Georgia';
    ctx.fillText(index?'TEXAS McCOMBS':'THE UNIVERSITY OF TEXAS',105,59,174);
    for(let i=0;i<14;i++)ctx.fillRect(38+i%3*6,90+i*12,130-i%4*9,1.8);
    OD(ox,893,'s',.46,.672,1.61,new THREE.MeshBasicMaterial({map:tex(c)}),.024);
  }
  const [x0,z0]=W_(1293,880),desk=std({color:0xb38958,roughness:.66});
  const carpet=std({color:0x555854,roughness:.98});
  OB(1280,859,1306,893,.005,.022,carpet,{cam:false,collide:false});
  box3(scene,1.24,.064,.622,x0,.75,z0,desk);
  for(const x of [x0-.535,x0+.535])box3(scene,.068,.70,.575,x,.394,z0,desk);
  box3(scene,.488,.345,.04,x0+.215,1.012,z0-.147,M.dark);
  box3(scene,.43,.081,.46,x0-.29,.467,z0+.748,M.dark);
  box3(scene,.427,.397,.072,x0-.29,.682,z0+.937,M.dark);
  box3(scene,1.45,.025,.46,x0,H-.033,z0,M.light);
}
// wall clock on a bracket, showing the real time
const [ckc,ckx]=cvs(256,256);const clockTex=tex(ckc);(clockTex.userData??={}).liveCanvas=true;let lastSec=-1;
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
// North entrance wall displays, dedication, and the teal lobby column.
{
  const wallPoint=t=>mountFace(DIAG.slice(0,2),DIAG.slice(2),[1380,900],t,.154);
  const board=(parent,name,width,height,y,asset,frame=M.black)=>{
    box3(parent,width+.071,height+.064,.052,0,y,.027,frame);
    const map=new THREE.TextureLoader().load(asset);map.encoding=THREE.sRGBEncoding;
    facedGraphic(parent,width,height,0,y,.056,map).name=name;
  };
  const directory=wallPoint(.39);
  board(directory,'North lobby third-floor directory',2.09,.99,1.47,CAMPUS_ASSETS.salemNorthDirectory);
  board(directory,'North lobby event display',1.18,.65,2.403,CAMPUS_ASSETS.salemNorthScreen);
  const end=wallPoint(.833),orange=std({color:0xb16d39,roughness:.69});
  const wallLength=Math.hypot(...W_(...DIAG.slice(2)).map((v,i)=>v-W_(...DIAG.slice(0,2))[i]));
  box3(end,wallLength*.335,H-.012,.018,0,H/2,.006,orange);
  box3(end,wallLength*.335,.092,.038,0,.047,.024,M.base);
  board(end,'George Kozmetsky dedication display',1.10,1.24,1.55,CAMPUS_ASSETS.salemNorthDedication,framedOak);
  for(const x of [-.39,.39]){
    box3(end,.076,.104,.071,x,2.99,.245,M.dark);
    box3(end,.051,.038,.052,x,2.936,.245,M.light);
  }
  const hazard=wallPoint(.145);
  box3(hazard,.315,.346,.076,0,1.39,.055,M.red);
  const [c,x]=cvs(160,176);x.fillStyle='#eee6d7';x.fillRect(0,0,160,176);
  x.fillStyle='#9e201b';x.font='800 42px Arial';x.textAlign='center';x.fillText('AED',80,66);
  x.beginPath();x.moveTo(80,150);x.bezierCurveTo(5,108,27,70,80,100);
  x.bezierCurveTo(134,70,155,108,80,150);x.fill();
  facedGraphic(hazard,.259,.285,0,1.397,.096,tex(c));
  const caution=std({color:0xd0ad33,roughness:.64});
  const stand=wallPoint(.948);stand.position.add(new THREE.Vector3(.31,0,.31));
  for(const side of [-1,1]){
    const panel=box3(stand,.254,.625,.024,0,.318,side*.057,caution);panel.rotation.x=-side*.178;
    for(const x of [-.112,.112])box3(stand,.044,.031,.070,x,.018,side*.121,caution);
  }
  box3(stand,.21,.042,.064,0,.632,0,caution);
  const [label,ctx]=cvs(128,128);
  ctx.fillStyle='#d1ac36';ctx.fillRect(0,0,128,128);
  ctx.fillStyle='#322d21';ctx.font='800 24px Arial';ctx.textAlign='center';
  ['CAUTION','WET FLOOR'].forEach((line,i)=>ctx.fillText(line,64,45+i*33,120));
  const warning=facedGraphic(stand,.162,.17,0,.35,.071,tex(label));warning.rotation.x=-.178;
  for(const [t,label,color] of [[.06,'LANDFILL',0x9a9c94],[.125,'RECYCLE',0x214b74]]){
    const mount=wallPoint(t),bin=restroomDesign.hallwayFixtures.makeBin(color,label,true);bin.position.z=.43;mount.add(bin);
    const a=bin.position.clone().applyAxisAngle(new THREE.Vector3(0,1,0),mount.rotation.y).add(mount.position);
    addCollider(a.x-.245,a.z-.245,a.x+.245,a.z+.245);
  }
}
{
  const [x,z]=W_(1388,876),finish=std({color:0x2d5964,roughness:.67});
  const column=new THREE.Mesh(new THREE.CylinderGeometry(.353,.353,H,36),finish);
  column.name='North Salem lobby teal column';column.position.set(x,H/2,z);scene.add(column);camBlockers.push(column);
  const shoe=new THREE.Mesh(new THREE.CylinderGeometry(.363,.363,.080,36),M.base);
  shoe.position.set(x,.04,z);scene.add(shoe);
  addCollider(x-.36,z-.36,x+.36,z+.36);
}
// north entrance: glass storefront along the angled opening, looking out to the stairs and trees
{
  const a=ENT.slice(0,2),b=ENT.slice(2),[ax,az]=W_(...a),[bx,bz]=W_(...b);
  const frontage=mountFace(a,b,[1380,900]),length=Math.hypot(bx-ax,bz-az),bays=8,span=length/bays,head=2.58;
  frontage.name='GSB north entrance framed glass doors';
  for(let i=0;i<=bays;i++)box3(frontage,.071,head,.118,-length/2+i*span,head/2,0,M.black);
  for(const [y,h] of [[.049,.096],[1.013,.105],[2.246,.062],[head,.097]])
    box3(frontage,length,h,.123,0,y,0,M.black);
  box3(frontage,length,H-head,.157,0,(H+head)/2,-.015,M.wall);
  for(let i=0;i<bays;i++){
    const x=-length/2+(i+.5)*span;
    box3(frontage,span-.059,head-.111,.013,x,head/2,-.018,M.glass);
    if(i===0||i===bays-1)continue;
    box3(frontage,span-.178,.048,.057,x,1.04,.081,M.steel);
    for(const offset of [-1,1])box3(frontage,.061,.083,.079,x+offset*(span-.22)/2,1.04,.062,M.black);
  }
  segs.push({ax,az,bx,bz,h:.063});
}
{const [c,x]=cvs(2048,540);
 const g=x.createLinearGradient(0,0,0,300);g.addColorStop(0,'#cfe2ec');g.addColorStop(1,'#eef2ea');x.fillStyle=g;x.fillRect(0,0,2048,540);
 x.fillStyle='#d8c6a6';x.fillRect(300,60,520,190);x.fillStyle='#c4ad88';for(let i=0;i<10;i++)for(let j=0;j<3;j++)x.fillRect(320+i*50,80+j*55,30,30);
 for(let i=0;i<60;i++){x.fillStyle=['#5f7f4a','#4c6b3c','#728f55','#6d8a4e'][i%4];x.beginPath();x.arc(rnd()*2048,120+rnd()*200,30+rnd()*50,0,7);x.fill()}
 for(let i=0;i<14;i++){const y=210+i*13,w=220+i*14;x.fillStyle=i%2?'#b9a58c':'#a8937a';x.fillRect(560-w/2,y,w,13)}
 x.fillStyle='#55504a';x.fillRect(440,200,6,190);x.fillRect(680,200,6,190);
 x.fillStyle='#a0705a';x.fillRect(0,385,2048,155);x.strokeStyle='rgba(70,40,30,.35)';x.lineWidth=2;for(let y=395;y<540;y+=14){x.beginPath();x.moveTo(0,y);x.lineTo(2048,y);x.stroke()}
 x.fillStyle='#4b5d3a';x.fillRect(0,360,2048,26);
 for(const [px,py] of [[520,250],[600,330],[1180,360],[1450,345]]){x.fillStyle='#2b2b30';x.fillRect(px,py,14,40);x.beginPath();x.arc(px+7,py-7,8,0,7);x.fill()}
 const [ea,ez]=W_(ENT[0],ENT[1]),[eb,ezb]=W_(ENT[2],ENT[3]),EL=Math.hypot(eb-ea,ezb-ez);
 const scenery=segDecal(ENT,.5,EL+.83,2.71,1.33,new THREE.MeshBasicMaterial({map:tex(c)}),[1380,900],-.29);
 scenery.name='North entrance glass backdrop';}
const exitMat=(()=>{const [c,x]=cvs(256,96);x.fillStyle='#1a1a1a';x.fillRect(0,0,256,96);x.fillStyle='#ff3b30';x.font=`700 70px ${SIGNF}`;x.textAlign='center';x.textBaseline='middle';x.fillText('EXIT',128,52);return new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false})})();
segDecal(ENT,.22,.7,.26,3.0,exitMat,[1380,900],.19);
{const [mx_,mz_]=W_(1418,858),[ea,ez]=W_(ENT[0],ENT[1]),[eb,ezb]=W_(ENT[2],ENT[3]);
 const [c,ctx]=cvs(64,64);ctx.fillStyle='#333230';ctx.fillRect(0,0,64,64);
 ctx.fillStyle='#42413e';for(let i=0;i<64;i+=4)ctx.fillRect(i,0,1,64);
 ctx.fillStyle='#302f2d';for(let i=0;i<64;i+=3)ctx.fillRect(0,i,64,1);
 const rugTex=tex(c,true);rugTex.repeat.set(10,7);
 const rug=std({map:rugTex,roughness:.99}),width=(Math.hypot(eb-ea,ezb-ez)-.73)/2;
 const angle=Math.atan2(ezb-ez,eb-ea);
 for(const side of [-1,1]){
   const offset=side*(width+.064)/2;
   const mat=new THREE.Mesh(new THREE.PlaneGeometry(width,1.69),rug);
   mat.rotation.set(-Math.PI/2,0,-angle);
   mat.position.set(mx_+offset*Math.cos(angle),.008,mz_+offset*Math.sin(angle));scene.add(mat);
 }
 const [hx,hz]=W_(1392,882);const s=new THREE.Mesh(new THREE.BoxGeometry(.05,.26,.7),[exitMat,exitMat,M.dark,M.dark,M.dark,M.dark]);s.position.set(hx,3.0,hz);s.rotation.y=-Math.atan2(ezb-ez,eb-ea);scene.add(s);
 const r=new THREE.Mesh(new THREE.BoxGeometry(.04,.17,.04),M.dark);r.position.set(hx,3.21,hz);scene.add(r);}

// ---- Salem Center 3.124: curved glass (traced point by point), pixel film, LED stock ticker on top ----
const SALEM=[[1302,1062],[1304,1030],[1310,1000],[1322,972],[1340,950],[1362,932],[1390,921],[1418,919],[1440,914],[1456,902],[1463,887],[1462,872]].map(([a,b])=>W_(a,b));
const NP=SALEM.length-1,DOORI=8,SIN=W_(1420,1010);            // SIN = a point inside Salem
const [passageSouth,passageNorth]=SALEM_PASSAGE.map(side=>side.map(p=>W_(...p)));
const passageEdges=[passageSouth[0],passageNorth[0]];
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
  for(let y=0;y<384;y+=cs)for(let xx=0;xx<256;xx+=cs){const p=Math.pow(Math.max(0,Math.min(1,(y/384-.32)/.6)),1.3)*.85;if(rnd()<p){x.fillStyle='rgba(238,238,236,.65)';if(rnd()<.15){x.beginPath();x.moveTo(xx,y);x.lineTo(xx+cs,y);x.lineTo(xx,y+cs);x.fill()}else x.fillRect(xx,y,cs,cs)}}
  x.fillStyle='#1d1f22';x.fillRect(0,0,256,7);x.fillRect(0,377,256,7);x.fillRect(0,0,7,384);x.fillRect(249,0,7,384);return tex(c)})();
const salemDoorTex=(()=>{const [c,x]=cvs(256,384);x.fillStyle='rgba(14,17,21,.88)';x.fillRect(0,0,256,384);x.fillStyle='#1d1f22';x.fillRect(0,0,256,10);x.fillRect(0,374,256,10);x.fillRect(0,0,10,384);x.fillRect(246,0,10,384);x.fillRect(124,0,8,384);
  x.fillStyle='#c9ccce';x.fillRect(100,150,8,90);x.fillRect(148,150,8,90);x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.moveTo(20,20);x.lineTo(70,20);x.lineTo(20,110);x.fill();return tex(c)})();
const glassMat=m=>new THREE.MeshStandardMaterial({map:m,transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.15,metalness:.1});
const filmMat=glassMat(filmTex),salemDoorMat=glassMat(salemDoorTex);
for(let i=0;i<NP;i++){
  const pa=SALEM[i],pb=SALEM[i+1],len=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]),ang=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]);
  const mx=(pa[0]+pb[0])/2,mz=(pa[1]+pb[1])/2;
  const put=(geo,mat,y,cam)=>{const m=new THREE.Mesh(geo,mat);m.position.set(mx,y,mz);m.rotation.y=-ang;scene.add(m);if(cam)camBlockers.push(m);return m};
  put(new THREE.BoxGeometry(len+.02,.26,.3),M.wall,2.46,true);
  put(new THREE.BoxGeometry(len+.02,.42,.3),M.black,2.8,true);
  put(new THREE.BoxGeometry(len+.02,H-3.01,.3),M.wall,(3.01+H)/2,true);
  if(i===0){
    wallSeg(...pa,...passageEdges[0],M.wall);
    wallSeg(...passageEdges[1],...pb,M.wall);
  }else{
    if(i===1){
      put(new THREE.BoxGeometry(len+.024,2.38,.29),M.wall,1.19,true);
    }else{
      put(new THREE.PlaneGeometry(Math.max(.2,len-.3),2.33),i===DOORI?salemDoorMat:filmMat,1.17,true);
      put(new THREE.BoxGeometry(len+.02,.08,.3),M.dark,.04);
    }
    segs.push({ax:pa[0],az:pa[1],bx:pb[0],bz:pb[1],h:.15});
  }
}
for(let i=0;i<=NP;i++){const [nx,nz]=vtxN(i),p=SALEM[i],m=new THREE.Mesh(new THREE.BoxGeometry(.32,2.35,.36),M.wall);m.position.set(p[0],1.175,p[1]);m.rotation.y=Math.atan2(nx,nz);scene.add(m);camBlockers.push(m)}
const segMid=i=>[(SALEM[i][0]+SALEM[i+1][0])/2,(SALEM[i][1]+SALEM[i+1][1])/2];
const SALEM_FRONT=(()=>{const [mx,mz]=segMid(DOORI),[nx,nz]=segN(DOORI);return [mx+nx*1.05,mz+nz*1.05]})();
{
  const [mx,mz]=segMid(1),[nx,nz]=segN(1),display=new THREE.Group();
  display.name='Salem Center portrait display';
  display.position.set(mx+nx*.18,1.61,mz+nz*.18);
  display.rotation.y=Math.atan2(nx,nz);scene.add(display);
  box3(display,.612,1.077,.057,0,0,0,M.black);
  const map=new THREE.TextureLoader().load(CAMPUS_ASSETS.salemDisplay);map.encoding=THREE.sRGBEncoding;
  const image=new THREE.Mesh(new THREE.PlaneGeometry(.574,1.023),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  image.position.z=.031;display.add(image);

  const south=passageSouth,north=passageNorth;
  const gray=std({color:0x5d6569,roughness:.81});
  for(const [side,finish] of [[south,gray],[north,M.wall]]){
    for(let i=1;i<side.length;i++)wallSeg(...side[i-1],...side[i],finish,{t:.17});
  }
  wallSeg(...south.at(-1),...north.at(-1),gray,{t:.17});
  for(const p of passageEdges)box3(scene,.15,2.33,.075,p[0]-.091,1.165,p[1],M.frame);
  const [c,ctx]=cvs(96,96);
  ctx.fillStyle='#dedcd6';ctx.fillRect(0,0,96,96);
  ctx.fillStyle='#b4b2ac';ctx.fillRect(0,0,96,2);ctx.fillRect(0,0,2,96);
  ctx.fillStyle='#eeece6';ctx.fillRect(2,2,94,1);ctx.fillRect(2,2,1,94);
  const tileTex=tex(c,true),tileShape=new THREE.Shape();
  tileShape.moveTo(south[0][0]-.135,-south[0][1]);
  for(const [x,z] of [...south.slice(1),...north.slice(1).reverse()])tileShape.lineTo(x,-z);
  tileShape.lineTo(north[0][0]-.135,-north[0][1]);
  tileShape.closePath();
  const tileGeometry=new THREE.ShapeGeometry(tileShape);
  const tileUV=tileGeometry.attributes.uv;
  for(let i=0;i<tileUV.count;i++)tileUV.setXY(i,tileUV.getX(i)/.31,tileUV.getY(i)/.31);
  tileGeometry.rotateX(-Math.PI/2);
  const tiles=new THREE.Mesh(tileGeometry,std({map:tileTex,roughness:.58}));
  tiles.name='Salem Center passage tile';tiles.position.y=.012;scene.add(tiles);
  const bandPoints=[[1347,1048.6],[1352.4,1048.6],[1352.4,1026.4],[1347,1026.4]];
  const bandShape=new THREE.Shape(bandPoints.map(p=>{
    const [x,z]=W_(...p);return new THREE.Vector2(x,-z);
  }));
  const bandGeometry=new THREE.ShapeGeometry(bandShape);bandGeometry.rotateX(-Math.PI/2);
  const blueBand=new THREE.Mesh(bandGeometry,std({color:0x456c8b,roughness:.72}));
  blueBand.position.y=.014;blueBand.name='Salem corridor blue tile stripe';scene.add(blueBand);
  const rail=std({color:0x343734,roughness:.52,metalness:.36});
  for(const [side,offset] of [[south,-.132],[north,.132]]){
    for(let i=1;i<side.length;i++){
      const a=side[i-1],b=side[i],span=b[0]-a[0];
      const start=i===1&&side===south ? .58 : 0;
      const end=i===side.length-1 ? .47 : 1;
      const dx=span*(end-start),dz=(b[1]-a[1])*(end-start),length=Math.hypot(dx,dz),middle=(start+end)/2;
      const handrail=new THREE.Mesh(new THREE.CylinderGeometry(.021,.021,length+.019,12),rail);
      handrail.position.set(a[0]+span*middle,.92,a[1]+(b[1]-a[1])*middle+offset);
      handrail.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/length,0,dz/length));
      scene.add(handrail);
      for(const t of [.22,.78]){
        const ratio=start+(end-start)*t;
        box3(scene,.038,.038,.11,a[0]+ratio*span,.918,a[1]+ratio*(b[1]-a[1])+offset*.75,rail);
      }
    }
  }
  for(const [ox,oy] of [[1323,1046],[1344,1038],[1362,1037],[1378,1037]]){
    const [x,z]=W_(ox,oy);
    box3(scene,1.03,.035,.48,x,H-.028,z,M.dark);
    box3(scene,.981,.017,.436,x,H-.046,z,M.light);
  }

  const equipment=mountFace(...SALEM_PASSAGE[0].slice(0,2),[1310,1046],.29,.091);
  equipment.name='3.120A corridor equipment door';
  closedOakDoor(equipment,{w:.86,h:2.15,sign:plaqueTex('3.120A','Equipment'),latchSide:-1});
  const endWall=mountFace(SALEM_PASSAGE[1].at(-1),SALEM_PASSAGE[0].at(-1),[1378,1037],.5,.089);
  const lower=std({color:0x1b1c1b,roughness:.38});
  const endWidth=south.at(-1)[1]-north.at(-1)[1],doorOffset=-.21*endWidth;
  for(const [a,b] of [[-endWidth/2,doorOffset-.49],[doorOffset+.49,endWidth/2]]){
    box3(endWall,b-a,.65,.046,(a+b)/2,.355,.024,lower);
    box3(endWall,b-a,.05,.076,(a+b)/2,.70,.029,rail);
  }
  const control=mountFace(SALEM_PASSAGE[1].at(-1),SALEM_PASSAGE[0].at(-1),[1378,1037],.29,.121);
  control.name='3.122 media control room door';
  closedOakDoor(control,{w:.88,finish:framedOak,sign:plaqueTex('3.122','Control room')});
  const classroom=mountFace(...SALEM_PASSAGE[0].slice(-2),[1378,1039],.79,.097);
  classroom.name='FERC 3.120 Salem side corridor door';
  const vision={left:.10,right:.265,bottom:.94,top:1.73};
  closedOakDoor(classroom,{w:1.01,h:2.19,vision,finish:framedOak,sign:plaqueTex('3.120','Classroom')});
  const [signCanvas,signCtx]=cvs(500,143);
  signCtx.fillStyle='#eae3cb';signCtx.fillRect(0,0,500,143);
  signCtx.strokeStyle='#2c2722';signCtx.lineWidth=6;signCtx.strokeRect(3,3,494,137);
  signCtx.fillStyle='#282520';signCtx.textAlign='center';signCtx.font='600 30px Georgia';
  signCtx.fillText('Financial Education &',250,59);
  signCtx.fillText('Research Center Classroom',250,107);
  facedGraphic(classroom,1.17,.335,0,2.49,.053,tex(signCanvas));
  for(const [label,y] of [['CLASSROOM HOURS',1.636],['OPEN',1.362],['NO FOOD OR DRINKS',.86]]){
    const [notice,ctx]=cvs(208,135);
    ctx.fillStyle='#f2eee4';ctx.fillRect(0,0,208,135);
    ctx.font='700 22px Arial';ctx.fillStyle=label.startsWith('NO')?'#9d2f28':'#2c332e';
    ctx.textAlign='center';ctx.fillText(label,104,49,181);
    ctx.strokeStyle='#a49c89';ctx.strokeRect(7,7,194,121);
    facedGraphic(classroom,.188,.122,-.226,y,.033,tex(notice));
  }
  const [binX,binZ]=W_(1380,1041.4),bin=std({color:0xbcb08b,roughness:.76});
  box3(scene,.286,.442,.278,binX,.221,binZ,bin);
  box3(scene,.31,.013,.303,binX,.439,binZ,M.dark);
  for(const offset of [-.147,.147]){
    box3(scene,.025,.025,.311,binX+offset,.451,binZ,M.wall);
    box3(scene,.311,.025,.025,binX,.451,binZ+offset,M.wall);
  }
  addCollider(binX-.153,binZ-.153,binX+.153,binZ+.153);

}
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
(tickerTex.userData??={}).liveCanvas=(tickerTex2.userData??={}).liveCanvas=true;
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
{
  const entrance=mountFace([980,585],[1050,585],[1033,565],53/70,.046);
  entrance.name='Classroom 3.130 door across from the Copy Center';
  const vision={left:.095,right:.245,bottom:1.01,top:1.87};
  closedOakDoor(entrance,{w:1.08,h:2.18,vision,finish:framedOak,sign:plaqueTex('3.130','Classroom')});
  flagSign(1045,585,'n','CLASSROOM','3.130');
  for(const [ox,label,color] of [[1009.5,'LANDFILL',0x989a96],[1016.8,'RECYCLE',0x244f7d]]){
    const [x,z]=W_(ox,580.9),bin=restroomDesign.hallwayFixtures.makeBin(color,label,true);
    bin.name='Copy Center corridor '+label.toLowerCase()+' bin';
    bin.position.set(x,0,z);bin.rotation.y=Math.PI;scene.add(bin);
    addCollider(x-.263,z-.273,x+.263,z+.273);
  }
}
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
// Technology Services Help Desk (3.132).
const HD=HELP_DESK_FRONT.slice(0,2).flat(),HD_SIDE=HELP_DESK_FRONT.slice(1).flat();
for(const edge of [HD,HD_SIDE]){
  const [ax,az]=W_(edge[0],edge[1]),[bx,bz]=W_(edge[2],edge[3]);
  segs.push({ax,az,bx,bz,h:.285});
}
OSeg(1100,440,1262,604,M.wall,MMC.ext);
OB(1095,440,1104,553,0,H,M.wall,{mm:MMC.off});
OB(1175,604,1245,627,0,H,M.wall,{mm:MMC.off});
OB(1145,627,1245,660,0,H,M.wall,{mm:MMC.off});
OB(1100,300,1720,440,0,H,M.wall,{mm:MMC.ext});OB(1262,440,1720,600,0,H,M.wall,{mm:MMC.ext});
mmPolys.push([[[1100,440],[1262,440],[1262,604]],MMC.ext],[HELP_DESK_ROOM,MMC.off]);
// side corridor between the block and 3.128: wood doors + slot windows on 3.128, teal-cushion benches on the block
doorO(1145,705,'w',{w:1.0,h:2.3,label:'3.128',sub:'Active Learning Classroom'});
doorO(1145,742,'w',{w:1.0,h:2.3});
for(const [a,b] of [[728,754],[770,796]]){benchO(1108,a,1113,b);const [x_,z_]=W_(1110.5,(a+b)/2),cu=new THREE.Mesh(new THREE.BoxGeometry(.5,.06,(OY(b)-OY(a))*S),std({color:0x5f9e98,roughness:.8}));cu.position.set(x_,.5,z_);scene.add(cu)}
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
// Recessed 3.128 glazing, with actual frames, sills and a softly lit interior behind the panes.
{
  const frame=std({color:0x414341,metalness:.24,roughness:.53});
  const glass=std({color:0x9dadad,transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false,roughness:.16});
  const sill=std({color:0xc5c1b5,roughness:.61}),inside=std({color:0x9d9990,roughness:.79});
  const shade=std({color:0xbab8ae,roughness:.88});
  const width=(OY(2*windowHalfSpan)-OY(0))*S;
  for(const [i,center] of classroomWindowCenters.entries()){
    const unit=mountFace([classroomWindowWall,center-windowHalfSpan],[classroomWindowWall,center+windowHalfSpan],[1135,center]);
    unit.name='3.128 recessed corridor window '+(i+1);
    for(const side of [-1,1])box3(unit,.033,1.46,.065,side*(width/2-.017),1.555,-.135,frame);
    for(const y of [.845,2.267])box3(unit,width,.047,.065,0,y,-.135,frame);
    box3(unit,width+.032,.047,.217,0,.825,-.071,sill);
    box3(unit,width-.065,1.382,.018,0,1.555,-.139,glass).name='3.128 inset glass pane';
    box3(unit,width-.026,1.427,.031,0,1.557,-.425,inside);
    box3(unit,width*.24,1.37,.022,width*.266,1.568,-.349,shade);
    box3(unit,width-.071,.027,.043,0,2.169,-.314,M.light);
  }
}

// Two service faces, with one work area wrapping behind the corner pillar.
{
 const header=2.33;
 const cream=std({color:0xeee8db,roughness:.78});
 const charcoal=std({color:0x393839,roughness:.51});
 const enamel=std({color:0xb75017,roughness:.29,metalness:.07});
 enamel.color.convertSRGBToLinear();
 const mainView=[1100,640],sideView=[1127,616];
 const L=segLen(HD),sideLength=segLen(HD_SIDE);
 const onFace=(edge,toward)=>(t,w,h,d,y,mat,off=0)=>segBox(edge,t,w,h,d,y,mat,toward,off,false);
 const front=onFace(HD,mainView),support=onFace(HD_SIDE,sideView);
 for(const [place,length,windows] of [
   [front,L,[[.053,.329,1.13],[.367,.969,1.055]]],
   [support,sideLength,[[.065,.912,1.055]]],
 ]){
   const panel=(a,b,low,high)=>camBlockers.push(place((a+b)/2,(b-a)*length,high-low,.285,(low+high)/2,cream));
   panel(0,1,header,H);
   let edge=0;
   for(const [a,b,sill] of windows){
     const t=(a+b)/2,w=(b-a)*length;
     panel(edge,a,0,header);
     panel(a,b,0,sill);
     place(t,w,.091,.310,.0455,M.base);
     place(t,w+.031,.052,.60,sill+.026,charcoal,.039);
     place(t,w,.034,.315,header-.016,charcoal,.004);
     edge=b;
   }
   panel(edge,1,0,header);
   place(.5,length+.021,.315,.055,2.56,enamel,.159);
 }
 const [pierX,pierZ]=W_(...HELP_DESK_FRONT[1]);
 const pillar=box3(scene,.31,H,.31,pierX,H/2,pierZ,cream);
 pillar.name='3.132 narrow shared counter pillar';
 camBlockers.push(pillar);
 addCollider(pierX-.155,pierZ-.155,pierX+.155,pierZ+.155);
 box3(scene,.338,.091,.338,pierX,.0455,pierZ,M.base);
 // Finish the short end of the fascia at the corner so the orange band reads as a single run.
 box3(scene,.18,.315,.18,pierX-.074,2.56,pierZ+.073,enamel);

 for(const [line,edge,side,t,width] of [
   ['TECHNOLOGY SERVICES HELP DESK',HD,mainView,.503,L*.79],
   ['CLASSROOM SUPPORT',HD_SIDE,sideView,.502,sideLength*.84],
 ]){
   const [title,letter]=cvs(1000,128);
   letter.textAlign='center';letter.textBaseline='middle';
   letter.font='600 62px Arial,sans-serif';
   letter.fillStyle='rgba(75,31,12,.65)';letter.fillText(line,501,67,948);
   letter.fillStyle='#f3ebe2';letter.fillText(line,500,64,948);
   const name=segDecal(edge,t,width,.224,2.56,
     new THREE.MeshBasicMaterial({map:tex(title),transparent:true,depthWrite:false}),side,.189);
   name.name=line==='CLASSROOM SUPPORT'?'Classroom Support counter fascia':'Technology Services Help Desk counter fascia';
 }
 // Small blue and cream notices clustered on the lower left counter.
 const [cards,ink]=cvs(512,224);
 ink.textBaseline='middle';ink.textAlign='center';
 for(const [x,y,w,h,bg,fg,text] of [
   [8,24,231,66,'#253348','#f0eee5','RESERVATIONS'],
   [250,11,151,79,'#e7e6e2','#253348','CLASSROOM SUPPORT'],
   [25,106,180,95,'#eeebe1','#232630','CHECKOUT'],
   [222,105,220,92,'#213045','#f1eee5','COMPUTER SERVICES'],
 ]){
   ink.fillStyle='#59534b';ink.fillRect(x+2,y+2,w,h);
   ink.fillStyle=bg;ink.fillRect(x,y,w,h);
   ink.fillStyle=fg;fitText(ink,text,w-18,22,600,'Arial,sans-serif');
   ink.fillText(text,x+w/2,y+h*.34);
   ink.globalAlpha=.6;
   for(let i=0;i<3;i++)ink.fillRect(x+w*.2,y+h*(.56+i*.105),w*(.6-i*.10),2);
   ink.globalAlpha=1;
 }
 segDecal(HD,.191,1.28,.565,.67,new THREE.MeshBasicMaterial({map:tex(cards),transparent:true}),mainView,.153);

 // Computer backs, paperwork and display stands stay inside the counter line.
 for(const t of [.49,.73]){
   front(t,.45,.29,.042,1.34,M.dark,-.16);
   front(t,.12,.12,.065,1.16,M.black,-.17);
   front(t,.24,.025,.16,1.12,M.dark,-.17);
   front(t+.036,.20,.024,.265,1.121,cream,-.082);
 }
 front(.177,.16,.20,.04,1.28,M.dark,-.066);
 front(.236,.17,.23,.04,1.305,cream,-.12);
 front(.811,.25,.08,.22,1.15,charcoal,-.07);
 front(.811,.20,.025,.16,1.207,cream,-.07);
 const station=mountFace(HELP_DESK_FRONT[1],HELP_DESK_FRONT[2],sideView,.49);
 station.name='Technology Services Classroom Support station';
 box3(station,.45,.30,.045,-.31,1.328,-.182,M.dark);
 box3(station,.108,.105,.056,-.31,1.168,-.176,M.black);
 box3(station,.233,.024,.146,-.31,1.099,-.165,charcoal);
 box3(station,.24,.041,.188,.37,1.108,-.084,charcoal);
 box3(station,.209,.017,.164,.37,1.137,-.078,cream);
 box3(station,.151,.052,.14,.61,1.111,.047,std({color:0x715849,roughness:.66}));


 // The oak cubbies sit directly inside the opening rather than on a flat printed panel.
 const rear=[1100,440,1262,604],rearView=[1150,560],rearLength=segLen(rear);
 const oak=std({color:0xbc8e58,roughness:.69});
 const shelfBack=std({color:0x503c2d,roughness:.85});
 oak.color.convertSRGBToLinear();
 shelfBack.color.convertSRGBToLinear();
 const cubeWidth=2.68,cubeBase=.37,cubeHeight=1.90,cubeCenter=.647;
 const shelf=(t,w,h,d,y,mat,off)=>segBox(rear,t,w,h,d,y,mat,rearView,off,false);
 shelf(cubeCenter,cubeWidth,cubeHeight,.055,cubeBase+cubeHeight/2,shelfBack,.165);
 const cols=7,rows=5;
 for(let i=0;i<=cols;i++){
   const t=cubeCenter+cubeWidth*(i/cols-.5)/rearLength;
   shelf(t,.038,cubeHeight,.355,cubeBase+cubeHeight/2,oak,.318);
 }
 for(let row=0;row<=rows;row++)shelf(cubeCenter,cubeWidth,.034,.355,cubeBase+row*cubeHeight/rows,oak,.318);
 const folders=[cream,cream,charcoal,std({color:0x805740,roughness:.75})];
 for(const [col,row] of [[0,1],[1,4],[2,0],[2,2],[3,3],[4,1],[5,2],[6,0],[6,4]]){
   const t=cubeCenter+cubeWidth*((col+.5)/cols-.5)/rearLength;
   shelf(t,.24,.043+.024*((col+row)%3),.212,cubeBase+row*cubeHeight/rows+.052,folders[(col+row)%folders.length],.30);
 }
 shelf(cubeCenter,3.08,.068,.60,.817,oak,.67);
 for(const offset of [-1.32,1.32])shelf(cubeCenter+offset/rearLength,.048,.78,.51,.405,charcoal,.67);

 const [tiles,pattern]=cvs(256,256);
 pattern.fillStyle='#e5e0d4';pattern.fillRect(0,0,256,256);
 pattern.fillStyle='#e9e4d9';pattern.fillRect(1,1,127,127);pattern.fillRect(129,129,127,127);
 pattern.strokeStyle='rgba(151,140,128,.24)';pattern.lineWidth=1.5;
 for(const at of [0,128]){pattern.beginPath();pattern.moveTo(at,0);pattern.lineTo(at,256);pattern.moveTo(0,at);pattern.lineTo(256,at);pattern.stroke()}
 const vinyl=tex(tiles,true);vinyl.repeat.set(1/.61,1/.61);
 const [ax,az]=W_(HD[0],HD[1]),[bx,bz]=W_(HD[2],HD[3]);
 const along=bx-ax,depth=bz-az;
 const apron=(t,out)=>[ax+along*t-depth/L*out,az+depth*t+along/L*out];
 const vinylMat=std({map:vinyl,roughness:.43});
 const [endX,endZ]=W_(...HELP_DESK_FRONT[2]);
 const shape=new THREE.Shape([
   ...HELP_DESK_ROOM.slice(0,-1).map(p=>W_(...p)),
   [endX-1.43,endZ-.012],[endX-1.43,bz+.47],apron(.013,1.38),
 ].map(([x,z])=>new THREE.Vector2(x,-z)));
 const floor=new THREE.Mesh(new THREE.ShapeGeometry(shape),vinylMat);
 floor.rotation.x=-Math.PI/2;floor.position.y=.009;scene.add(floor);

 for(const t of [.35,.68])front(t,1.23,.027,.57,H-.022,M.light,-1.55);
 support(.56,1.0,.027,.46,H-.022,M.light,-1.27);
 const [lightX,lightZ]=W_(1168,566),light=new THREE.PointLight(0xfff5e7,.56,8,1.5);
 light.position.set(lightX,H-.28,lightZ);scene.add(light);
 const [binX,binZ]=apron(.041,.41),binPaint=std({color:0xc45e29,roughness:.61});
 binPaint.color.convertSRGBToLinear();
 const bin=new THREE.Mesh(new THREE.CylinderGeometry(.174,.145,.40,20,1,true),binPaint);
 bin.position.set(binX,.20,binZ);scene.add(bin);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.173,.014,8,20),binPaint);
 rim.rotation.x=Math.PI/2;rim.position.set(binX,.401,binZ);scene.add(rim);
 const bottom=new THREE.Mesh(new THREE.CircleGeometry(.157,20),charcoal);
 bottom.rotation.x=-Math.PI/2;bottom.position.set(binX,.34,binZ);scene.add(bottom);
 addCollider(binX-.2,binZ-.2,binX+.2,binZ+.2);
 exitBox(1090,598,Math.PI/4);


}
// wood door between the copy center and the help desk (3.134)
doorO(1085,545,'s',{w:1.0,h:2.3,label:'3.134'});

// UT Copy Centers 3.136: framed glazing, printed film and a furnished shop behind it.
{
  const face=545,left=956,right=1031,sill=.62,head=2.45,filmTop=1.34;
  const detail={collide:false,cam:false};
  const metal=std({color:0x20201e,roughness:.48,metalness:.23});
  metal.color.convertSRGBToLinear();
  const glass=std({color:0xc5d6dc,transparent:true,opacity:.15,roughness:.12,depthWrite:false,side:THREE.DoubleSide});
  const mullion=(a,b,lo,hi)=>OB(a,face-.7,b,face+.53,lo,hi,metal,detail);
  for(const [a,b,lo,hi] of [
    [950,1036,head,H],[950,left,0,head],[right,1036,0,head],[left,right,0,sill],
  ])OB(a,face-1.3,b,face,lo,hi,M.wall,detail);
  for(const y of [sill,head])mullion(left,right,y-.036,y+.036);
  for(let i=0;i<=6;i++){
    const x=THREE.MathUtils.lerp(left,right,i/6);
    mullion(x-.36,x+.36,sill,head).name='Copy Center window mullion';
  }

  // Document, poster, gift, scissors, printer and ink illustrations for the window film.
  const icons=[
    'M6 3h15l6 6v19H6z M21 3v6h6 M10 14h13 M10 18h13 M10 22h9',
    'M3 4h26v24H3z M6 22l6-8 5 5 4-5 5 8z M22 9a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
    'M4 12h24v5H4z M6 17h20v12H6z M16 12v17 M16 12c-12 0-11-8-5-7 4 1 5 7 5 7 0 0 1-6 5-7 6-1 7 7-5 7',
    'M10 18L26 4 M20 18L6 4 M6 17a4 4 0 1 0 7 4a4 4 0 1 0-7-4 M19 21a4 4 0 1 0 7-4a4 4 0 1 0-7 4',
    'M7 12V3h18v9 M4 12h24v12h-6 M10 24H4z M10 19h12v10H10z M22 15h3',
    'M16 3c-3 7-9 12-9 18a9 9 0 0 0 18 0c0-6-6-11-9-18z M11 21c0 4 2 6 5 6',
  ].map(path=>new Path2D(path));
  const services=['POSTERS · COPIES','SIGNAGE · BANNERS','COURSE PACKETS','GIFTS · RESUMES','PRINTING · BINDING','DOCUMENT SOLUTIONS'];
  const bay=(right-left)/6,openingWidth=(OX(left+bay)-OX(left))*S-.077;
  for(let i=0;i<6;i++){
    const center=left+bay*(i+.5);
    OD(center,face,'s',openingWidth,head-sill-.069,(sill+head)/2,glass,-.016).name='Copy Center clear window';
    const [c,x]=cvs(256,160),orange=x.createLinearGradient(0,0,256,160);
    orange.addColorStop(0,'#d86524');orange.addColorStop(1,'#c7511c');
    x.fillStyle=orange;x.fillRect(0,0,256,160);
    x.strokeStyle='#f8d7ac';x.lineWidth=1.2;x.lineCap='round';x.lineJoin='round';
    for(let row=0;row<3;row++)for(let col=0;col<7;col++){
      x.save();x.translate(7+col*35+(row%2)*7,29+row*43);x.scale(.84,.84);
      x.stroke(icons[(i+row*2+col)%icons.length]);x.restore();
    }
    x.fillStyle='#fff0d9';x.font='600 16px '+SIGNF;x.textAlign='center';
    x.fillText(services[i],128,18);
    OD(center,face,'s',openingWidth,filmTop-sill-.038,(sill+filmTop)/2+.019,
      new THREE.MeshBasicMaterial({map:tex(c)}),.011).name='Copy Center orange window film';
  }
  const [letters,title]=cvs(900,96);
  title.fillStyle='#22201d';title.font='600 66px Georgia,serif';
  title.textAlign='center';title.textBaseline='middle';title.fillText('UT COPY CENTERS',450,48);
  OD((left+right)/2,face,'s',5.15,.55,2.79,
    new THREE.MeshBasicMaterial({map:tex(letters),transparent:true,depthWrite:false}),.019);

  const [blade,bladeInk]=cvs(400,132);
  bladeInk.fillStyle='#222120';bladeInk.fillRect(0,0,400,132);
  bladeInk.fillStyle='#eeece4';bladeInk.fillRect(7,7,386,118);
  bladeInk.fillStyle='#252322';bladeInk.font='500 46px Georgia,serif';bladeInk.textAlign='center';
  bladeInk.textBaseline='middle';bladeInk.fillText('UT Copy Center',200,68);
  const bladeFace=new THREE.MeshBasicMaterial({map:tex(blade)});
  const bladeMount=1026;
  OB(bladeMount-.5,face,bladeMount+.5,face+.64,2.57,2.91,metal,detail);
  OB(bladeMount-.2,face+.55,bladeMount+.2,face+8.45,2.61,2.87,
    [bladeFace,bladeFace,metal,metal,metal,metal],detail).name='UT Copy Center blade sign';

  const white=std({color:0xe8e7df,roughness:.8}),laminate=std({color:0xd0cbc0,roughness:.64});
  OB(950,505,1075,545,0,.012,white,detail);
  OB(951,503,1036,505,0,H,white,detail);
  OB(950.5,505,952,545,0,H,white,detail);
  const shopWidth=(OX(1036)-OX(950))*S,shopDepth=(OY(545)-OY(505))*S;
  const ceilingMap=ceilTex.clone();ceilingMap.needsUpdate=true;
  ceilingMap.repeat.set(shopWidth/1.22,shopDepth/1.22);
  const ceiling=new THREE.Mesh(new THREE.PlaneGeometry(shopWidth,shopDepth),
    std({map:ceilingMap,roughness:1}));
  const [ceilingX,ceilingZ]=W_(993,525);
  ceiling.rotation.x=Math.PI/2;ceiling.position.set(ceilingX,3.14,ceilingZ);scene.add(ceiling);
  for(const x of [969,992,1015]){
    for(const y of [514,532])OB(x-5,y-2.8,x+5,y+2.8,3.112,3.129,M.light,detail);
    const light=new THREE.PointLight(0xfff5df,.48,7,1.5);
    const [px,pz]=W_(x,519);light.position.set(px,2.75,pz);scene.add(light);
  }
  OB(956,511,1029,519,0,.87,laminate,detail);
  OB(955.6,510.5,1029.5,519.8,.87,.941,white,detail);
  for(const x of [967,990,1017]){
    OB(x-4,512,x+4,518,.94,1.27,white,detail).name='Copy Center printer';
    OB(x-4,516.3,x+4,518.13,1.1,1.17,metal,detail);
    OB(x+1.1,514.9,x+3.6,517.9,1.268,1.29,metal,detail);
  }
  for(const y of [.66,1.06,1.47,1.86])OB(956,505,1026,509,y,y+.045,laminate,detail);
  for(const [y,colors] of [[1.108,[0xe7b562,0xd4e0db,0xb7bcbd]],[1.518,[0x477b93,0xd5b884,0xe2d8c8]],[1.908,[0x9d7668,0xcbd3cf,0xc28645]]]){
    colors.forEach((color,i)=>OB(958+i*20,506,969+i*20,509.6,y,y+.23,std({color,roughness:.7}),detail));
  }

  const benchWood=restroomDesign.hallwayFixtures.oak;
  const cushion=std({color:0x416e6a,roughness:.82});
  cushion.color.convertSRGBToLinear();
  for(const [a,b] of [[955.5,978.5],[987,1019.5]]){
    OB(a,546.8,b,552.3,0,.399,benchWood,{cam:false}).name='Copy Center bench';
    OB(a+.22,547,b-.22,552.2,.399,.492,cushion,detail);
  }
  const blue=std({color:0x224f84,roughness:.56}),liner=std({color:0x172f4a,roughness:.8});
  blue.color.convertSRGBToLinear();liner.color.convertSRGBToLinear();
  for(const x of [982.75,1030]){
    const a=x-2.08,b=x+2.08,back=546.52,front=550.64;
    OB(a,back,b,front,0,.07,blue,{cam:false}).name='Copy Center blue recycling bin';
    OB(a+.37,back+.35,b-.37,front-.35,.07,.085,liner,detail);
    for(const edge of [a,b-.28])OB(edge,back,edge+.28,front,.065,.86,blue,detail);
    for(const edge of [back,front-.28])OB(a+.28,edge,b-.28,edge+.28,.065,.86,blue,detail);
    for(const edge of [a-.1,b-.27])OB(edge,back-.11,edge+.37,front+.11,.845,.906,blue,detail);
    for(const edge of [back-.11,front-.27])OB(a,edge,b,edge+.38,.845,.906,blue,detail);
  }

  const [poster,ink]=cvs(240,495),fade=ink.createLinearGradient(0,0,70,495);
  fade.addColorStop(0,'#bb7c31');fade.addColorStop(.45,'#9d8d4d');fade.addColorStop(1,'#426c62');
  ink.fillStyle=fade;ink.fillRect(0,0,240,495);
  ink.textAlign='center';ink.fillStyle='#fff8e8';
  fitText(ink,'NEW DEALS',210,55,700,SIGNF);
  ink.fillText('NEW LOOK',120,111);ink.fillText('NEW DEALS',120,178);
  ink.fillRect(38,207,164,2);
  ink.font='600 23px '+SIGNF;ink.fillText('UT COPY CENTERS',120,253);
  ink.fillStyle='rgba(255,248,232,.67)';
  for(const [width,y] of [[144,282],[153,298],[108,314],[135,367],[121,382]])ink.fillRect((240-width)/2,y,width,2);
  const stand=new THREE.Group(),[standX,standZ]=W_(956.5,559.5);
  stand.position.set(standX,0,standZ);stand.rotation.y=-.76;stand.name='NEW LOOK NEW DEALS poster';scene.add(stand);
  const silver=std({color:0x969896,roughness:.46,metalness:.56});
  box3(stand,.654,1.248,.026,0,.79,0,silver);
  const posterFace=new THREE.Mesh(new THREE.PlaneGeometry(.618,1.212),
    new THREE.MeshBasicMaterial({map:tex(poster),side:THREE.DoubleSide}));
  posterFace.position.set(0,.79,.016);stand.add(posterFace);
  for(const x of [-.311,.311]){
    box3(stand,.025,.17,.026,x,.085,0,silver);
    box3(stand,.025,.025,.28,x,.013,0,silver);
  }
  addCollider(standX-.3,standZ-.3,standX+.3,standZ+.3);

  const [green,greenInk]=cvs(170,482);
  greenInk.fillStyle='#399784';greenInk.fillRect(0,0,170,482);
  greenInk.fillStyle='#f2eee0';greenInk.font='700 23px '+SIGNF;greenInk.textAlign='center';
  greenInk.fillText('DOCUMENT',85,65);greenInk.fillText('SOLUTIONS',85,91);
  greenInk.strokeStyle='#f2eee0';greenInk.lineWidth=2.2;
  for(let i=0;i<3;i++){
    greenInk.save();greenInk.translate(51,142+i*94);greenInk.scale(2.12,2.12);
    greenInk.stroke(icons[i]);greenInk.restore();
  }
  OD(1058,face,'s',.48,1.43,1.56,new THREE.MeshBasicMaterial({map:tex(green)}),.023);
}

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

// The standalone floor needs its own curtain wall. In the campus, Level 2 supplies the continuous plaza glazing and stone end walls.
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

// travertine end walls closing the balcony under the sloped glass (north one carries the Hall of Fame lettering)
if(!sharedPlaza){const [c,x]=cvs(512,512);x.fillStyle='#e6dcc7';x.fillRect(0,0,512,512);for(let i=0;i<700;i++){x.fillStyle=`rgba(150,125,90,${rnd()*.16})`;x.fillRect(0,rnd()*512,512,1)}
 x.fillStyle='rgba(120,100,70,.35)';for(let r=0;r<6;r++){x.fillRect(0,r*86,512,2);x.fillRect((r%2)*170+40,r*86,2,86);x.fillRect((r%2)*170+300,r*86,2,86)}
 const st=tex(c,true);st.repeat.set(2,2.5);const stone=std({map:st,roughness:.65});
 box(OX(752),OY(919),OX(835),OY(925),-4.6,H,stone,{collide:false});
 box(OX(752),OY(1060),OX(835),OY(1066),-4.6,H,stone,{collide:false});
 const [hc,hx]=cvs(1024,420);hx.clearRect(0,0,1024,420);hx.fillStyle='#6b5a3a';hx.font='600 54px Georgia,serif';hx.textAlign='center';
 hx.fillText('McCOMBS SCHOOL',512,70);hx.fillText('OF BUSINESS',512,134);hx.font='600 64px Georgia,serif';hx.fillText('HALL OF FAME',512,212);
 for(let r=0;r<2;r++)for(let k=0;k<9;k++){const g=hx.createLinearGradient(0,0,80,0);g.addColorStop(0,'#cfae66');g.addColorStop(1,'#a8873f');hx.fillStyle=g;hx.fillRect(140+k*84,250+r*80,70,64);hx.fillStyle='#5a4320';hx.fillRect(152+k*84,266+r*80,46,3);hx.fillRect(152+k*84,276+r*80,34,3)}
 OD(793.5,925,'s',(OX(835)-OX(752))*S-.4,3.3,-.6,new THREE.MeshBasicMaterial({map:tex(hc),transparent:true}),.02);}

// The recessed oak door to the right of the display keeps its existing threshold.
{
  const trim={collide:false,cam:false},metal=std({color:0x201f1d,roughness:.49});
  metal.color.convertSRGBToLinear();
  const oak=restroomDesign.hallwayFixtures.oak;
  OB(1036,542,1039,545,0,2.3,M.wall,trim);
  OB(1049,542,1052,545,0,2.3,M.wall,trim);
  for(const x of [1039,1048.38])OB(x,542.85,x+.62,544.94,0,2.3,metal,trim);
  OB(1039,542.85,1049,544.94,2.242,2.3,metal,trim);
  OB(1039.65,542.9,1048.35,544.44,.013,2.232,oak,trim).name='Copy Center oak door';
  OB(1047.32,544.44,1047.71,544.6,1.019,1.128,metal,trim);
  OB(1046.53,544.78,1047.72,545.04,1.048,1.075,metal,trim);
  OB(1047.31,544.51,1047.74,544.87,1.044,1.081,metal,trim);
  addCollider(...W_(1036,538),...W_(1052,545));
}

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

// Shell behind the shared main bank. The open cab views end at the shaft's back wall.
OB(893,988,895,1018,0,H,M.wall,{mm:MMC.core});
OB(973,988,975,1018,0,H,M.wall,{mm:MMC.core});
OB(893,1018,975,1063,0,H,M.wall,{mm:MMC.core});
// CBA elevator hardware uses the shared Level 4 set.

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
    if(open){
      const leaf=new THREE.Mesh(new THREE.BoxGeometry(.044,2.39,len-.09),M.glass);
      leaf.position.set(cx,1.25,zc);scene.add(leaf);camBlockers.push(leaf);
      for(const zz of [z0,z1]){
        const jamb=new THREE.Mesh(new THREE.BoxGeometry(.1,2.6,.08),mull);
        jamb.position.set(cx,1.3,zz);scene.add(jamb);
      }
      const pull=new THREE.Mesh(new THREE.BoxGeometry(.063,.31,.047),M.steel);
      pull.position.set(cx+.055,1.04,z1-.16);scene.add(pull);
      addCollider(cx-.065,z0,cx+.065,z1);
      continue;
    }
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
// The lounge's closed door and the open atrium's orange columns.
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
// Closed wood leaves across the north lounge opening.
OB(650,1183,676,1186,0,2.3,M.darkWood);
for(const x of [656.5,669.5])doorO(x,1183,'n',{w:(OX(663)-OX(650))*S-.021,h:2.26});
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
OB(1000,1182,1136,1250,0,H,M.wall,{mm:MMC.cba});
OB(1000,1250,1245,1500,0,H,M.wall,{mm:MMC.cba});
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
doorO(520,1345,'e',{w:1,h:2.2});
OD(520,1356,'e',.3,.3,1.55,new THREE.MeshBasicMaterial({map:plaqueTex('3.332')}),.02);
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
const [seatLeft,seatBack,seatRight,seatFront]=class128Bench;
const [SX,SZ]=W_(seatLeft+(seatRight-seatLeft)*.32,(seatBack+seatFront)/2);
// Keep the seated characters' hips at chair height as their bodies scale.
const seatOffset=-.29+.8*.9*(1-characterScale);
sitter.g.name='Student on the 3.128 hallway bench';sitter.g.position.set(SX,seatOffset,SZ);
sitter.legL.rotation.x=sitter.legR.rotation.x=-Math.PI/2;sitter.armL.rotation.x=sitter.armR.rotation.x=-1.0;sitter.head.rotation.x=.35;
sitter.sh.position.set(SX,.02,SZ);
{const ph=new THREE.Mesh(new THREE.BoxGeometry(.12,.02,.2),M.black);ph.position.set(0,1.05,.5);sitter.g.add(ph);
 const bag=new THREE.Mesh(new THREE.BoxGeometry(.36,.5,.27),std({color:0x161616}));bag.position.set(SX+.84,.72,SZ);scene.add(bag);}

// help desk staff behind the counter
const staff=avatar({shirt:0x302e35,skin:0x6b4630,skinHex:'#6b4630',hair:0x111111,pants:0x3d3a36,shoes:0x222222});
{const [x_,z_]=W_(1149,584);staff.g.position.set(x_,0,z_);staff.g.rotation.y=-Math.PI/4;staff.sh.position.set(x_,.015,z_);staff.armL.rotation.x=staff.armR.rotation.x=-.5}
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
 // Preserve the recessed opening; campus installs the shared Level 4 door and controls.
 {const cx=1055,ow=11.5;
  OB(1040,1116,cx-ow/2,1118,0,H,M.wall);OB(cx+ow/2,1116,1070,1118,0,H,M.wall);OB(cx-ow/2,1116,cx+ow/2,1118,2.2,H,M.wall,{collide:false});
  addCollider(X(OX(cx-ow/2)),Z(OY(1116)),X(OX(cx+ow/2)),Z(OY(1118)));
  mmRects.push([1040,1088,1070,1116,'#4a433d']);
 }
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
 for(const [ox,oy] of [[1150,1162],[1230,1162]])lightO(ox,oy);}

// Global Sustainability Leadership Institute frontage and the meeting room visible through it.
{
  const west=1136,east=1259,face=1182,back=1250,head=2.52;
  const edges=[west,1154,1173,1194,1213,1231,1248,east];
  const fixed=(w,h,d,a,b,y,finish)=>{
    const [x,z]=W_(a,b);
    return box3(scene,w,h,d,x,y,z,finish);
  };
  const frame=std({color:0x191a18,metalness:.33,roughness:.42});
  const oakFinish=restroomDesign.hallwayFixtures.oak;
  const glass=std({color:0xbccfd1,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false,roughness:.19});
  OB(west,face-.8,east,face+1.1,head,H,M.wall,{collide:false});
  OB(east-1,face,east+.6,back,0,H,M.wall);
  OB(west,back-1,east+.6,back+1,0,H,M.wall);
  OB(west,face-1,east,face+.8,.027,.065,frame,{collide:false});
  OB(west,face-1,east,face+1,head-.048,head+.018,frame,{collide:false});
  addCollider(...W_(west,face-.26),...W_(east,face+.56));
  const doorStart=1231,doorEnd=1248;
  for(const [i,a] of edges.slice(0,-1).entries()){
    const b=edges[i+1],center=(a+b)/2,width=W_(b,face)[0]-W_(a,face)[0];
    const door=a===doorStart,narrow=door ? .118 : .032;
    fixed(.062,head,.128,a,face,head/2,frame);
    fixed(width-2*narrow,head-(door ? .35 : .108),.021,center,face,head/2,glass);
    if(!door)continue;
    for(const x of [a+1.12,b-1.12])fixed(.131,head-.10,.08,x,face,head/2,oakFinish);
    for(const y of [.13,head-.13])fixed(width-.107,.165,.076,center,face,y,oakFinish);
    fixed(.065,.26,.025,a+1.55,face-1.02,1.045,frame);
    fixed(.137,.035,.057,a+2.16,face-1.35,1.07,frame);
    fixed(.086,.147,.025,b+.77,face-1.04,1.39,frame);
    fixed(.032,.031,.025,b+.77,face-1.29,1.422,std({color:0x83ad75,emissive:0x3a5f35}));
  }
  fixed(.062,head,.13,east,face,head/2,frame);
  OD(doorEnd+2,face,'n',.188,.147,1.64,new THREE.MeshBasicMaterial({map:plaqueTex('3.303')}),.062);

  const themes=['Climate Mitigation','Circular Economy','Ethical Leadership','Impact Investing','Social Enterprise','Clean Energy','Systems Thinking','Corporate Responsibility'];
  for(const [a,b,title] of [[1173,1194,false],[1194,1213,true],[1213,1231,false]]){
    const [c,x]=cvs(320,472);
    x.fillStyle='#e8dfca';x.fillRect(0,0,320,472);
    if(title){
      x.textAlign='center';x.fillStyle='#a34b22';x.font='600 19px Georgia';x.fillText('TEXAS McCOMBS',160,154);
      x.fillStyle='#1c363a';x.font='700 24px Arial';
      ['GLOBAL','SUSTAINABILITY','LEADERSHIP','INSTITUTE'].forEach((line,i)=>x.fillText(line,160,206+i*29));
    }else{
      x.font='500 13px Arial';
      for(let i=0;i<30;i++){
        x.fillStyle=['#86725e','#687671','#9c593c'][i%3];
        x.fillText(themes.slice(i%themes.length).concat(themes.slice(0,i%themes.length)).join('  ·  '),12,21+i*15);
      }
    }
    for(let i=0;i<15;i++){
      const cx=i%2?303-i%4*19:15+i%5*10,cy=i%2?338+i*6:19+i*6;
      const radius=5+(i*13)%23;x.strokeStyle=i%2?'#64918c':'#ac714b';x.fillStyle='#548182';
      x.beginPath();
      for(let k=0;k<6;k++){
        const angle=(k+.5)*Math.PI/3,px=cx+radius*Math.cos(angle),py=cy+radius*Math.sin(angle);
        if(k===0)x.moveTo(px,py);else x.lineTo(px,py);
      }
      x.closePath();if(!title&&i%5===0)x.fill();else x.stroke();
    }
    const width=W_(b,face)[0]-W_(a,face)[0];
    OD((a+b)/2,face,'n',width-.09,1.83,1.335,new THREE.MeshBasicMaterial({map:tex(c)}),.029);
  }

  const [c,x]=cvs(224,560);
  x.fillStyle='#163147';x.fillRect(0,0,224,560);
  x.fillStyle='#f7edde';x.font='15px Georgia';x.fillText('The University of Texas at Austin',12,25);
  x.font='bold 19px Georgia';['Global Sustainability','Leadership Institute'].forEach((line,i)=>x.fillText(line,12,52+i*23));
  x.fillStyle='#c65e26';x.beginPath();x.ellipse(112,188,73,60,0,0,7);x.fill();
  for(const [a,b,w,h] of [[45,147,22,62],[76,136,29,75],[111,117,27,94],[148,159,29,51]]){
    x.fillStyle='#e4a15c';x.fillRect(a,b,w,h);x.fillStyle='#f5ddbb';
    for(let j=b+7;j<b+h-7;j+=9)x.fillRect(a+4,j,w-8,2);
  }
  x.fillStyle='#f9f0df';x.font='bold 24px Arial';
  ['WHERE PROFITS','MEET PURPOSE'].forEach((line,i)=>x.fillText(line,12,289+i*32));
  for(const [i,label] of ['RESEARCH','EDUCATION','IMPACT'].entries()){
    x.fillStyle='#e09c64';x.fillRect(17+i*68,367,42,3);
    x.fillStyle='#e8e0d0';x.font='10px Arial';x.fillText(label,12+i*68,390);
  }
  x.strokeStyle='#dfa675';x.strokeRect(12,12,200,536);
  x.fillStyle='#e8e0d0';x.font='17px Georgia';x.fillText('Texas McCombs',51,504);
  const banner=OD(1254,1178,'n',.77,1.88,.99,new THREE.MeshBasicMaterial({map:tex(c)}),.036);
  banner.name='Global Sustainability freestanding banner';
  fixed(.80,.051,.36,1254,1178,.039,M.steel);
  fixed(.033,1.89,.036,1254,1178,1.015,M.dark);
  addCollider(...W_(1249,1175.9),...W_(1259,1180.1));

  const [carpet,cc]=cvs(192,192);cc.fillStyle='#666868';cc.fillRect(0,0,192,192);
  for(let y=0;y<192;y++){
    cc.fillStyle=['#767974','#696b66','#626664','#6e706d'][(y*37+y%11)%4];cc.fillRect(0,y,192,1);
  }
  const carpetMap=tex(carpet,true);carpetMap.repeat.set(6,4);
  OB(west,face,east,back,.007,.018,std({map:carpetMap,roughness:.89}),{collide:false,cam:false});
  const whiteTop=std({color:0xeae3d1,roughness:.57}),leg=std({color:0x5a5c5a,metalness:.31,roughness:.49});
  const chairs=[0xc2a33a,0xc2a33a,0x447775].map(color=>std({color,roughness:.72}));
  for(const [tableX,tableZ] of [[1180,1209],[1220,1209]]){
    fixed(2.11,.064,.79,tableX,tableZ,.747,whiteTop);
    for(const ox of [-9,9])for(const oz of [-3,3])fixed(.042,.70,.042,tableX+ox,tableZ+oz,.369,leg);
    for(const side of [-1,1])for(const [index,offset] of [-8,0,8].entries()){
      const a=tableX+offset,b=tableZ+side*7.7,finish=chairs[index];
      fixed(.364,.055,.366,a,b,.443,finish);
      fixed(.355,.315,.047,a,b+side*2.9,.614,finish);
      for(const ox of [-2.65,2.65])for(const oz of [-2.65,2.65])fixed(.034,.388,.034,a+ox,b+oz,.222,leg);
    }
  }
  doorO(1226,back-1,'n',{w:1.02,label:'3.303',sub:'Institute meeting room'});
  fixed(1.89,.86,.064,1166,back-1.4,1.67,frame);
  OD(1166,back-1.85,'n',1.8,.78,1.67,new THREE.MeshBasicMaterial({color:0x394854}),.019);
  for(const a of [1160,1197,1234]){
    fixed(1.43,.034,.43,a,1222,H-.023,M.dark);
    fixed(1.37,.017,.39,a,1222,H-.041,M.light);
  }
}

// FERC's long sign and black tile run face the Salem Center connector.
{
  const [c,x]=cvs(1280,152);
  x.fillStyle='#ddd6c1';x.fillRect(0,0,1280,152);
  x.strokeStyle='#2b2622';x.lineWidth=6;x.strokeRect(6,6,1268,140);
  x.fillStyle='#26231d';x.textAlign='center';
  x.font='600 31px Georgia';x.fillText('FINANCIAL EDUCATION AND RESEARCH CENTER',640,59);
  x.font='600 43px Georgia';x.fillText('CHARLES SCHWAB FOUNDATION FINANCIAL PLANNING LAB',640,116,1220);
  const plaque=OD(1305,1113,'w',5.68,.626,2.51,new THREE.MeshBasicMaterial({map:tex(c)}),.073);
  plaque.name='FERC and Schwab connector wall plaque';
  OB(1304.4,1082.7,1305.05,1143.3,2.176,2.846,M.frame,{collide:false});
  const wains=std({color:0x171818,roughness:.27,metalness:.16});
  for(let oy=1063;oy<1182;oy+=11){
    OB(1304.62,oy,1305.06,Math.min(1182,oy+10.83),.08,.94,wains,{collide:false});
  }
  OB(1304.4,1063,1305.06,1182,.937,.973,M.frame,{collide:false});

}

const ZONES=[
  [[1205,875,1236,897],'GSB 3.128 · Active Learning Classroom doors'],
  [[1380,800,1470,880],'North entrance · doors to outside'],
  [[1245,893,1330,935],'Corporate & Foundation Relations · 3.126'],
  [[1303,1026,1384,1058],'Salem Center side passage'],
  [[1260,1058,1281,1103],'Stair 7 · Floor 3'],
  [[1276,988,1305,1141],'East connector · GSB ↔ CBA'],
  [[1300,860,1470,990],'Salem Center lobby · stock ticker'],
  [[835,988,893,1141],'West connector · GSB ↔ CBA'],
  [[975,988,1043,1013],'Restrooms · 3.108'],
  [[718,1188,1000,1500],'CBA atrium · 3.400'],[[562,1478,712,1548],"O's Campus Café · 3.318"],[[568,1188,712,1478],'CBA lounge · 3.328'],[[520,1182,568,1548],'West corridor · Frito-Lay Center'],
  [[1136,1158,1259,1182],'Global Sustainability Leadership Institute'],[[940,1100,985,1141],'Vending · 3.308'],[[1030,1118,1080,1141],'CBA elevator'],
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
  '3128':RM('Active Learning Classroom','GSB 3.128',[1227,891],'3.128','The 3.128 door is'),
  '3124':{name:'Salem Center for Policy',full:'GSB 3.124',destW:SALEM_FRONT,tag:'3.124',say:'The Salem Center door is'},
  '3126':RM('Corporate & Foundation Relations','GSB 3.126',[1298,903],'3.126','The 3.126 door is'),
  '3120':RM('Financial Education & Research Center','Charles Schwab Foundation Financial Planning Lab · GSB 3.120',[1375,1040],'3.120','The 3.120 door is'),
  '3120a':RM('FERC equipment room','GSB 3.120A',[1310,1047],'3.120A','The equipment door is'),
  '3122':RM('Media control room','GSB 3.122',[1376,1033],'3.122','The control room door is'),
  'stair7':RM('Stair 7','Level 3 · beside the women’s restroom',[1269,1081],'STAIR 7','Stair 7 is'),
  '3104':RM('Classroom 3.104','GSB',[893,924],'3.104','The 3.104 door is'),
  '3106':RM('Classroom 3.106','GSB',[1120,857],'3.106','The 3.106 door is'),
  '3102':RM('GSB 3.102','Room by the elevators',[866,1046],'3.102','The 3.102 door is'),
  '3108':RM('GSB 3.108','Room by the restrooms',[1025,1002],'3.108','The 3.108 door is'),
  '3114':RM('GSB 3.114 · Electrical','Double doors beside the women’s restroom',[1290,1026],'3.114','The electrical doors are'),
  '3116':RM('GSB 3.116','Room by the restrooms',[1289,1048],'3.116','The 3.116 door is'),
  'elevator':RM('GSB elevators','3.1EA · 3.1EB',[945,976],'ELEV','The elevators are'),
  'restroom':RM('Men’s restroom','GSB · near Stair 1',[1030,1000],'WC','The men’s restroom is'),
  'women':RM('Women’s restroom','GSB · at the end of the escalator wall',[1291,998],'WC','The women’s restroom is'),
  '3308':RM('Vending','CBA 3.308 · Pepsi machines',[962,1150],'3.308','The vending machines are'),
  'cbaelevator':RM('CBA elevator','CBA',[1055,1150],'ELEV','The CBA elevator is'),
  'schwab':RM('Financial Education and Research Center','Charles Schwab Financial Planning Lab · GSB 3.120',[1375,1040],'3.120','The 3.120 door is'),
  '3303':RM('Global Sustainability Leadership Institute','CBA 3.303',[1239.5,1168],'3.303','The institute door is'),
  '3304':RM('CBA Events Room','CBA 3.304',[1048,1172],'3.304','The Events Room doors are'),
  '3400':RM('CBA Atrium','CBA 3.400',[856,1215],'3.400','The atrium is'),
  '3318':RM("O's Campus Café",'CBA 3.318 · north lounge doors',[663,1169],"O'S","O's counter is"),
  '3328a':RM('Frito Lay Student Leadership Center','CBA 3.328A',[531,1461],'3.328A','The Frito-Lay doors are'),
  '3332':RM('CBA 3.332','Office suite',[531,1345],'3.332','The 3.332 door is'),
  '3328':RM('CBA Lounge','CBA 3.328',[663,1169],'3.328','The lounge is'),
  '3306':RM('CBA 3.306','South corridor',[1005,1151],'3.306','The 3.306 door is'),
  '3308':RM('CBA 3.308','South corridor',[960,1151],'3.308','The 3.308 door is'),
  '3310':RM('CBA 3.310','South corridor',[925,1151],'3.310','The 3.310 door is'),
  '3312':RM('CBA 3.312','South corridor',[898,1151],'3.312','The 3.312 door is'),
  '3324':RM('CBA 3.324','South corridor',[763,1151],'3.324','The 3.324 door is'),
  '3330':RM('CBA 3.330','South corridor',[668,1151],'3.330','The 3.330 door is'),
  '3130':RM('Classroom 3.130','GSB · across from UT Copy Center',[1033,574],'3.130','The 3.130 door is'),
  '3138':RM('Classroom 3.138','GSB',[788,668],'3.138','The 3.138 doors are'),
  '3142':RM('MS Student Lounge','Collaboration Center · GSB 3.142',[774,690],'3.142','The lounge door is'),
  '3136':RM('UT Document Solutions','UT Copy Center · GSB 3.136',[1000,558],'3.136','The copy center is'),
  '3132':RM('Technology Services Help Desk','Reservations · Classroom Support · Computer Services · GSB 3.132',[1128,604],'3.132','The help desk is'),
  'westentrance':RM('West entrance','Doors to outside',[921.5,533],'WEST','The west entrance doors are'),
  '3140':RM('MBA Student Leadership Center','Carpenter Family · GSB 3.140',[883,550],'3.140','The 3.140 door is'),
  'escalator':RM('GSB escalators','Down to the 2nd floor',[1178,962],'ESC','The escalators are'),
  'exit':RM('North exit','Doors to outside',[1424,846],'EXIT','The exit doors are'),
};
const ALIAS={'3118':'3124','3124a':'3124','salem':'3124','salemcenter':'3124','3302':'3303','corporate':'3126','elevators':'elevator','restrooms':'restroom','bathroom':'restroom','bathrooms':'restroom','men':'restroom','women':'restroom',
  'atrium':'3400','eventsroom':'3304','events':'3304','lounge':'3328','fritolay':'3328a','fritolaycenter':'3328a','studentleadershipcenter':'3328a','os':'3318','oscafe':'3318','cafe':'3318','campuscafe':'3318','ocampuscafe':'3318','coffee':'3318','food':'3318','3328ab':'3328','northexit':'exit','north':'exit','outside':'exit','northentrance':'exit','gsli':'3303','vending':'3308','pepsi':'3308','planninglab':'schwab','ferc':'schwab','sustainability':'3303','globalsustainability':'3303','sustainabilityinstitute':'3303','activelearning':'3128','activelearningclassroom':'3128','corporaterelations':'3126','foundationrelations':'3126','salemcenterforpolicy':'3124','policy':'3124','ticker':'3124','stockticker':'3124','bathroom':'restroom','toilet':'restroom','printing':'3136','printer':'3136','copies':'3136','mbalounge':'3142','mslounge':'3142','eventroom':'3304','cbaeventsroom':'3304','courtyard':'3400','snacks':'3308','sodamachine':'3308','drinks':'3308','escalators':'escalator','bloomberg':'schwab','bloombergs':'schwab','bloombergterminal':'schwab','bloombergterminals':'schwab','terminal':'schwab','terminals':'schwab','financialeducation':'schwab','financialeducationandresearchcenter':'schwab','financiallab':'schwab','copycenter':'3136','utcopycenter':'3136','documentsolutions':'3136','helpdesk':'3132','swat':'3132','avhelpdesk':'3132','technologysolutions':'3132','technologyservices':'3132','reservations':'3132','computerservices':'3132','3140':'3140','westexit':'westentrance','west':'westentrance','collaborationcenter':'3142','mslounge':'3142','studentlounge':'3142'};
for(const [k,v] of Object.entries(ALIAS))ROOM_DB[k]=ROOM_DB[v];
const NODES=[[862,946],[868,1000],[868,1060],[868,1110],[868,1162],[700,1162],[560,1162],[1000,1162],[1150,1162],[1290,1162],[1290,1110],[1290,1040],[1296,1046],[1323,1047],[1348,1038],[1364,1038],[1375,1038],[1290,975],[950,935],[984,975],[984,999],[1015,1000],[1100,938],[1200,938],[1220,915],[1300,945],[1380,893],[1408,855],[1126,880],[1126,760],[1127,700],[1127,625],[1133,615],[1080,575],[1033,575],[1000,567],[922,567],[922,538],[840,575],[781,600],[781,700],[781,800],[785,845],[810,858],[855,900],[541,1162],[541,1250],[541,1350],[541,1450],[541,1520],[590,1440],[640,1490],[695,1440],[695,1235],[663,1200],[630,1300],[730,1235],[730,1405],[856,1200],[856,1300],[800,1420],[920,1420],[995,1162],[1150,1160],[1283,1162],[1060,1150],[962,1150]].map(([a,b])=>W_(a,b));
const ENTRANCES=[
  {id:'ferc',name:'FERC · Financial Education and Research Center',pos:[1369,1034],look:[1375,1049]},
  {id:'north',name:'GSB north entrance · by Salem Center',outdoor:true,pos:[1405,858],look:[1290,960]},
  {id:'west',name:'GSB west entrance',outdoor:true,pos:[921.5,537],look:[921.5,620]},
  {id:'hall',name:'GSB escalator hallway · photo spot',pos:[1265,945],look:[900,945]},
  {id:'cba',name:'CBA south corridor · from the CBA side',pos:[1000,1162],look:[868,1162]},
  {id:'atrium',name:'CBA atrium · by the lounge',pos:[856,1440],look:[856,1200]},
];
return {scene,H,colliders,segs,camBlockers,point:p=>W_(...p),
  cbaElevatorMount:{pos:W_(1055,1118),rotation:0,edges:[W_(1040,1118),W_(1070,1118)],height:2.2},zoneAt,ROOM_DB,
  mapPlan:level3Plan(p=>W_(...p)),
  NODES,ENTRANCES,floor,floorShape:shape,ceiling,ceilingShape,courtFurniture,
  animate(dt, time, position){updateLobby(dt);},
  bounds:[[X(BOUNDS.x1),Z(BOUNDS.y1)],[X(BOUNDS.x2),Z(BOUNDS.y2)]],
  footprint:sharedPlaza?[floorOutline.map(([x,z])=>[X(x),Z(z)])]:undefined,
  banks:{gsb:W_(934.25,988),cba:W_(1055,1118)},
  gsbDoors:[W_(913.5,988),W_(955,988)],elevatorFace:[W_(893,988),W_(975,988)],
  plazaVoid:[X(VOID[0]),Z(VOID[1]),X(VOID[2]),Z(VOID[3])],
  atrium:[AT.x0,AT.z0,AT.x1,AT.z1], gsb:[X(PIT[0]),Z(PIT[1]),X(PIT[2]),Z(PIT[3])],
  cbaMouth:[W_(1276,988)[0],W_(1305,1062)[0]],cbaJunction:W_(1290,1162),cbaHallStart:W_(1290,970)};
}
