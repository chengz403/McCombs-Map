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
function plaqueTex(top,sub,width=256){
  const [c,x]=cvs(width,256),center=width/2;
  x.fillStyle='#26282b';x.fillRect(0,0,width,256);x.fillStyle='#3a3d41';x.fillRect(0,0,width,10);
  x.fillStyle='#f2f2f2';x.textAlign='center';x.textBaseline='middle';fitText(x,top,width-26,64,600,'Rubik,sans-serif');x.fillText(top,center,92);
  if(sub){x.fillStyle='#c9cbce';const words=sub.split(' ');let line='',ys=150;x.font='400 24px Rubik,sans-serif';for(const wd of words){const t=line?line+' '+wd:wd;if(x.measureText(t).width>width-30){x.fillText(line,center,ys);ys+=28;line=wd}else line=t}x.fillText(line,center,ys)}
  x.fillStyle='#8d9196';for(let i=0;i<9;i++)x.beginPath(),x.arc((64+i*16)*width/256,232,3,0,7),x.fill();   // braille dots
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
const plazaSouthWallX=780,plazaSouthWallZ=1060,plazaSouthWallEnd=852;
const plazaFasciaDepth=3,plazaFasciaHeight=.20;
const plazaSurveyEdgeX=835,plazaOverlookX=817,plazaJointZ=925;
const plazaReturn=[[760,850],[plazaOverlookX,plazaJointZ]];
const VOID=[OX(600),OY(plazaJointZ),OX(plazaOverlookX),OY(plazaSouthWallZ)];
const VOIDPOLY=[[600,plazaJointZ],plazaReturn[1],[plazaOverlookX,plazaSouthWallZ],[600,plazaSouthWallZ]];
const loungeFront={west:600,east:762,north:550,glazingEnd:830,sideDoor:816};
const loungeDoorReturn=[[742,plazaReturn[0][1]],[loungeFront.east,loungeFront.glazingEnd]];
const loungeRoom=[[loungeFront.west,loungeFront.north],[loungeFront.east,loungeFront.north],
  loungeDoorReturn[1],loungeDoorReturn[0],[loungeFront.west,loungeDoorReturn[0][1]]];
// The shared plaza is an exterior notch, not a hole surrounded by an endless floor.
// Follow the glazed return into the balcony edge on both the floor and ceiling.
function levelOutline(southEdge){
 const outline=[[BOUNDS.x1,BOUNDS.y1],[BOUNDS.x2,BOUNDS.y1],[BOUNDS.x2,BOUNDS.y2],[BOUNDS.x1,BOUNDS.y2]];
 if(sharedPlaza)outline.push(
  // Step around the outer faces of the two wall runs south of the glass.
  [BOUNDS.x1,OY(1141)],[OX(518),OY(1141)],[OX(518),OY(1085)],
  [OX(plazaSouthWallX),OY(1085)],[OX(plazaSouthWallX),OY(southEdge)],[OX(plazaReturn[1][0]),OY(southEdge)],
  ...plazaReturn.slice().reverse().map(([x,z])=>[OX(x),OY(z)]),[BOUNDS.x1,OY(plazaReturn[0][1])]);
 return outline;
}
function outlineShape(outline){
 const shape=new THREE.Shape();
 outline.forEach(([x,z],i)=>{i?shape.lineTo(X(x),-Z(z)):shape.moveTo(X(x),-Z(z));});
 shape.closePath();
 return shape;
}
const floorOutline=levelOutline(plazaSouthWallZ);
const shape=outlineShape(floorOutline);
{const p=new THREE.Path();rectPath(p,...PIT);shape.holes.push(p)}
if(!sharedPlaza){const p=new THREE.Path();VOIDPOLY.forEach(([a,b],i)=>{const x=X(OX(a)),y=-Z(OY(b));i?p.lineTo(x,y):p.moveTo(x,y)});p.closePath();shape.holes.push(p)}
const fg=new THREE.ShapeGeometry(shape);fg.rotateX(-Math.PI/2);
const floor=new THREE.Mesh(fg,M.floor);scene.add(floor);
let ceiling,ceilingShape;
for(const hl of [PIT,VOID])addCollider(X(hl[0]),Z(hl[1]),X(hl[2]),Z(hl[3]));
{const W=(BOUNDS.x2-BOUNDS.x1)*S,D=(BOUNDS.y2-BOUNDS.y1)*S,cxm=(X(BOUNDS.x1)+X(BOUNDS.x2))/2,czm=(Z(BOUNDS.y1)+Z(BOUNDS.y2))/2;
 const lt=floorTex.clone();lt.needsUpdate=true;lt.repeat.set(W/3.2,D/3.2);
 const ct=ceilTex.clone();ct.needsUpdate=true;ct.repeat.set(W/1.2,D/1.2);
 ct.repeat.set(1/1.2,1/1.2);
 const cs=outlineShape(levelOutline(1062));
 if(!sharedPlaza){const hp=new THREE.Path();rectPath(hp,OX(560),OY(plazaJointZ),OX(plazaOverlookX),OY(1062));cs.holes.push(hp);}
 {const hp=new THREE.Path();rectPath(hp,OX(716),OY(1182),OX(997),OY(1495));cs.holes.push(hp);}
 {const hp=new THREE.Path();rectPath(hp,...PIT);cs.holes.push(hp)}
 ceilingShape=cs;
 const cg=new THREE.ShapeGeometry(cs);cg.rotateX(-Math.PI/2);const cm=new THREE.Mesh(cg,std({map:ct,roughness:1,side:THREE.DoubleSide}));cm.position.y=H;ceiling=cm;scene.add(cm);}
{const [a,b,c,d]=VOID,fascia=sharedPlaza?-plazaFasciaHeight:-4.6;
 box(sharedPlaza?OX(plazaSouthWallX):a,OY(plazaSouthWallZ)-plazaFasciaDepth,c,d,fascia,0,M.pit,{collide:false,cam:false});
 box(c-3,b,c,d,fascia,0,M.pit,{collide:false,cam:false});}

// ---------- GSB walls (official map px) ----------
// classroom block 3.104 / 3.106 / 3.130 / 3.138 (octagon: chamfered bottom corners)
OB(800,637,1108,830,0,H,M.wall,{mm:MMC.cls});
OB(880,830,1108,870,0,H,M.wall,{mm:MMC.cls});
OB(853,585,1050,637,0,H,M.wall,{mm:MMC.cls});
const CH_TL=[800,637,853,585],CH_TR=[1050,585,1108,637];
OSeg(...CH_TL,M.wall,MMC.cls);OSeg(...CH_TR,M.wall,MMC.cls);
mmPolys.push([[[800,637],[853,637],[853,585]],MMC.cls],[[[1050,585],[1050,637],[1108,637]],MMC.cls]);
const classroomFront=912,classroomRecess=910.2;
const classroom104X=914,classroom106X=1030;
OB(880,870,1065,classroomRecess,0,H,M.wall,{mm:MMC.cls});
const CH_L=[800,830,880,912],CH_R=[1065,912,1108,870];
OSeg(...CH_L,M.wall,MMC.cls);OSeg(...CH_R,M.wall,MMC.cls);
mmPolys.push([[[800,830],[880,830],[880,912]],MMC.cls],[[[1065,870],[1108,870],[1065,912]],MMC.cls]);
// MS Student Lounge, 3.140 suite, copy center, west facade
const westSuiteEntry={west:873,east:893,jambInside:890.25,revealBack:532,face:536,end:550,
  doorX:882.3,doorWidth:1.12,doorHeight:2.24};
{
 const footprint=loungeRoom.map(point=>W_(...point));
 const shape=new THREE.Shape(footprint.map(([x,z])=>new THREE.Vector2(x,-z)));
 for(const [bottom,top,material,name] of [[.11,H,M.wall,'MS Student Lounge wall at the plaza window jamb'],[0,.11,M.base,'MS Student Lounge return baseboard']]){
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false});
  geometry.rotateX(-Math.PI/2);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.y=bottom;mesh.name=name;scene.add(mesh);camBlockers.push(mesh);
 }
 addCollider(...footprint[0],...footprint[2]);
 addCollider(...W_(loungeFront.west,loungeFront.glazingEnd),...footprint[3]);
 const [[ax,az],[bx,bz]]=loungeDoorReturn.map(point=>W_(...point));
 segs.push({ax,az,bx,bz,h:.025});
 mmPolys.push([loungeRoom,MMC.off]);
}
OB(560,300,873,550,0,H,M.wall,{mm:MMC.off});          // 3.140 suite
OB(westSuiteEntry.west,300,westSuiteEntry.east,westSuiteEntry.revealBack,0,H,M.wall,{mm:MMC.off});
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
OB(975,1013,1043,1063,0,H,M.wall,{mm:MMC.core});
OB(1043,988,1252,1063,0,H,M.wall,{mm:MMC.rest});
// between the buildings + CBA south strip (rooms facing the CBA corridor)
// Match the Level 4 single doors in registered campus coordinates.
const cbaSingleDoorWidth=.92,cbaOakHeight=2.15;
const level3Registration={
 atrium:[...W_(716,1182),...W_(997,1495)],
 gsb:[X(PIT[0]),Z(PIT[1]),X(PIT[2]),Z(PIT[3])],
 cbaMouth:[W_(1276,988)[0],W_(1305,1062)[0]],
};
const level3XAxis=campusXAxis(level3Registration,restroomDesign);
const cbaDoorScale=x=>{
 const [local]=W_(x,1141);
 return (level3XAxis.local(level3XAxis.world(local)+.01)-local)/.01;
};
{
 const x=880,z=1046,back=893,w=cbaSingleDoorWidth,h=cbaOakHeight;
 const depthAxis=campusZAxis(level3Registration,restroomDesign);
 const center=depthAxis.world(W_(x,z)[1]);
 const planZ=offset=>IY(depthAxis.local(center+offset)/S+1100);
 const halfOpening=(w+.12)/2,north=planZ(-halfOpening),south=planZ(halfOpening);
 OB(x,1028,back,north,0,H,M.wall,{mm:MMC.core});
 OB(x,south,back,1063,0,H,M.wall,{mm:MMC.core});
 OB(x,north,back,south,h+.058,H,M.wall,{collide:false});
 addCollider(...W_(x,north),...W_(x+.7,south));
 const entry=mountFace([x,north],[x,south],[x-3,z],.5,-.038);
 entry.name='GSB 3.102 standard oak door';
 entry.scale.x=(W_(x,south)[1]-W_(x,north)[1])/(w+.12);
 closedOakDoor(entry,{w,h,vision:{left:.18,right:.30,bottom:.97,top:1.92}});
 OD(x,planZ(w/2+.18),'w',.16*entry.scale.x,.28,1.49,new THREE.MeshBasicMaterial({map:plaqueTex('3.102','')}),.02);
}
const cbaStairLeafWidth=.95,cbaStairHeight=2.25;
const stair8X=579;
const westCorridorWall=562, loungeColumnFace=599, loungeColumnBack=loungeColumnFace+8;
const westCorridorCenter=(westCorridorWall+loungeColumnFace)/2;
const cbaSouthDoors=[
 {x:stair8X,w:cbaStairLeafWidth*2+.046,h:cbaStairHeight,type:'stair',label:'3.358',sub:'Stair'},
 {x:668,type:'solid',label:'3.330'},
 {x:728,type:'restroom',label:'MEN',latch:1},
 {x:772,type:'solid',label:'3.324',latch:-1},
 {x:830,type:'restroom',label:'WOMEN',latch:-1},
 {x:898,type:'vent',label:'3.312',latch:-1},
 {x:925,type:'solid',label:'3.310'},
 {x:1005,type:'solid',label:'3.306',sub:'Janitor'}
].map(door=>({w:cbaSingleDoorWidth,h:cbaOakHeight,scale:door.type==='stair'?1:cbaDoorScale(door.x),...door}));
const cbaWallFront=1141,cbaDoorSetback=1.8;
const cbaSpanPerMetre=1/(S*(OX(1)-OX(0)));
{
 let edge=880;
 for(const x of [classroom104X,classroom106X]){
  const half=(cbaSingleDoorWidth+.12)*cbaDoorScale(x)*cbaSpanPerMetre/2;
  OB(edge,classroomRecess,x-half,classroomFront,0,H,M.wall);
  OB(x-half,classroomRecess,x+half,classroomFront,cbaOakHeight+.06,H,M.wall,{collide:false});
  edge=x+half;
 }
 OB(edge,classroomRecess,1065,classroomFront,0,H,M.wall);
}
for(const [left,back,right] of [[518,1085,plazaSouthWallX],[plazaSouthWallX,plazaSouthWallZ,plazaSouthWallEnd],[884,1063,940],[985,1063,1030]]){
 OB(left,back,right,cbaWallFront-cbaDoorSetback,0,H,M.wall,{mm:MMC.cba});
 let cursor=left;
 for(const door of cbaSouthDoors.filter(({x})=>x>=left&&x<right)){
  const half=(door.w+.12)*door.scale*cbaSpanPerMetre/2;
  OB(cursor,cbaWallFront-cbaDoorSetback,door.x-half,cbaWallFront,0,H,M.wall);
  OB(door.x-half,cbaWallFront-cbaDoorSetback,door.x+half,cbaWallFront,door.h+.06,H,M.wall,{collide:false});
  cursor=door.x+half;
 }
 OB(cursor,cbaWallFront-cbaDoorSetback,right,cbaWallFront,0,H,M.wall);
}
OB(940,1063,985,1100,0,H,M.wall,{mm:MMC.cba});OB(1030,1063,1080,1088,0,H,M.wall,{mm:MMC.cba});OB(1030,1088,1040,1118,0,H,M.wall,{mm:MMC.cba});OB(1070,1088,1080,1118,0,H,M.wall,{mm:MMC.cba});OB(1080,1063,1252,1141,0,H,M.wall,{mm:MMC.cba});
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
  return g;
}
// Four upright panes beyond the sloped glazing, beside the 3.104 passage.
{
 const [start,end]=plazaReturn;
 const [[ax,az],[bx,bz]]=plazaReturn.map(point=>W_(...point));
 const length=Math.hypot(bx-ax,bz-az);
 const frame=mountFace(start,end,[812,890]);
 frame.name='Level 3 upright windows overlooking the GSB plaza';
 const metal=std({color:0x302c26,roughness:.49,metalness:.32});
 const glass=std({color:0xd8e5e8,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide});
 // Local negative X ends at the column and the sloped glazing.
 const left=-length/2+.12,right=length/2-.64,bottom=.07,top=H-.11;
 const width=right-left,center=(left+right)/2;
 box3(frame,.16,H,.26,-length/2+.08,H/2,0,metal);
 box3(frame,.64,H,.26,length/2-.32,H/2,0,M.wall);
 box3(frame,width,bottom,.18,center,bottom/2,0,metal);
 box3(frame,width,H-top,.18,center,(H+top)/2,0,metal);
 box3(frame,width,.09,.15,center,.75,.005,metal);
 for(let i=1;i<=4;i++)box3(frame,.10,top-bottom,.17,left+width*i/4,(bottom+top)/2,0,metal);
 const pane=new THREE.Mesh(new THREE.PlaneGeometry(width,top-bottom),glass);
 pane.position.set(center,(bottom+top)/2,0);
 frame.add(pane);
 camBlockers.push(...frame.children);
 segs.push({ax,az,bx,bz,h:.13});
 mmSegs.push([...start,...end,MMC.ext]);

 // Close the exterior edge of the recessed entry with a full-height wall.
 const recess=loungeDoorReturn[0];
 const wall=OB(recess[0],recess[1]-2,start[0],start[1],0,H,M.wall);
 wall.name='Solid return beside the recessed Level 3 double doors';
}
railing(X(VOID[2]),Z(VOID[1]),X(VOID[2]),Z(VOID[3])).name='Level 3 plaza overlook railing';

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
  [975,1000,'e',{tex:STAIRT,label:'STAIR 1',sub:'Floor 3 · 3.1S1'}],
  [1025,1013,'n',{label:'3.108'}],
  [1043,1000,'w',{label:'MEN',sub:'Restroom'}],
];
for(const dd of DOORS)doorO(...dd);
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
easel(OX(plazaOverlookX+10),OY(958),'#bf5700','PEER COACH','Drop-in hours',Math.PI/2);
easel(OX(plazaOverlookX+10),OY(985),'#1d3557','BREAK THE MOLD','Speaker series',Math.PI/2);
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
flagSign(800,656,'w','CLASSROOM','3.138');flagSign(800,824,'w','CLASSROOM','3.104');
flagSign(1108,690,'e','CLASSROOM','3.130');flagSign(1108,850,'e','CLASSROOM','3.106');
// block doors on the corridors
doorO(800,668,'w',{w:1.0,h:2.3});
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
// IMG_8978: glazed black directory case on the right when entering from the west,
// opposite UT Copy Centers. Use the existing photograph of the real floor directory.
{
 const directory=mountFace([925,585],[965,585],[945,565],.5,.012);
 directory.name='West entrance corridor · black boxed campus directory';
 const w=1.65,h=.85,y=1.53;
 const frame=std({color:0x17191a,roughness:.43,metalness:.27});
 box3(directory,w,h,.10,0,y,.035,frame);
 const map=new THREE.TextureLoader().load(CAMPUS_ASSETS.salemNorthDirectory);
 map.encoding=THREE.sRGBEncoding;map.anisotropy=ANISO;
 facedGraphic(directory,w-.075,h-.075,0,y,.088,map);
 for(const x of [-w/2+.018,w/2-.018])box3(directory,.037,h,.029,x,y,.094,frame);
 for(const dy of [-h/2+.018,h/2-.018])box3(directory,w-.04,.037,.029,0,y+dy,.094,frame);
 const glass=new THREE.Mesh(new THREE.PlaneGeometry(w-.075,h-.075),
  std({color:0xdce6e9,transparent:true,opacity:.055,roughness:.12,metalness:.1,depthWrite:false}));
 glass.position.set(0,y,.112);directory.add(glass);
 box3(directory,.025,.016,.006,0,y+h/2-.02,.112,M.steel);
}
{const [c,x]=cvs(1024,256);x.fillStyle='#cfd6d6';x.fillRect(0,0,1024,256);
 const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(150,160,160,.25)');x.fillStyle=g;x.fillRect(0,0,1024,256);
 x.fillStyle='#8a7f72';x.fillRect(0,178,1024,78);
 x.fillStyle='#2b2d30';for(let i=0;i<=8;i++)x.fillRect(i*128-5,0,10,256);x.fillRect(0,0,1024,10);x.fillRect(0,172,1024,8);x.fillRect(0,246,1024,10);
 const {east,north,glazingEnd:south}=loungeFront,L=(OY(south)-OY(north))*S;
 const front=OD(east,(north+south)/2,'e',L,2.7,1.35,std({map:tex(c),roughness:.25,metalness:.1}),.01);
 front.name='MS Student Lounge frosted frontage at the plaza window jamb';}
doorO(loungeFront.east,loungeFront.sideDoor,'e',{tex:CORPT,w:1.0,h:2.3,label:'MS STUDENT LOUNGE',sub:'3.142'});
// IMG_8967 and IMG_8968: a pair of solid oak leaves on the angled return at the plaza glass.
{
 const doors=mountFace(...loungeDoorReturn,[805,861],.5,.017);
 doors.name='Level 3 oak double doors at the plaza glazing';
 const width=1.86,height=2.22,seam=.009,frame=.055;
 const oak=restroomDesign.hallwayFixtures.oak;
 box3(doors,.034,height,.013,0,height/2,.002,M.frame);
 for(const side of [-1,1]){
  box3(doors,(width-seam)/2,height,.044,side*(width+seam)/4,height/2,0,oak);
  box3(doors,frame,height+frame,.060,side*(width+frame)/2,(height+frame)/2,.019,M.frame);
  for(const y of [.25,1.11,1.97]){
   box3(doors,.024,.082,.023,side*(width/2-.014),y,.028,M.frame);
  }
 }
 box3(doors,width+frame*2,frame,.060,0,height+frame/2,.019,M.frame);
}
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
 OD(893,539,'e',.76,.62,1.55,new THREE.MeshBasicMaterial({map:tex(c)}),.035);}
// Photo references IMG_8979 / IMG_8885–8887: four glazed bays, two central
// sliding leaves, a deep bronze operator header, and a stone-lined exterior recess.
{
 const entrance=mountFace([893,525],[950,525],[921.5,550]);
 entrance.name='West entrance · four-panel automatic sliding storefront';
 const width=(OX(950)-OX(893))*S,half=width/2,head=2.72,bay=(width-.16)/4;
 const bronze=std({color:0x191a1b,roughness:.46,metalness:.42});
 const trim=std({color:0x92918a,roughness:.37,metalness:.7});
 const glazing=std({color:0xdce5df,transparent:true,opacity:.12,roughness:.1,metalness:.08,side:THREE.DoubleSide,depthWrite:false});
 const part=(w,h,d,x,y,z,mat)=>box3(entrance,w,h,d,x,y,z,mat);
 // Header and sensor sit above the glass rather than being painted onto it.
 part(width,H-head,.24,0,(H+head)/2,0,bronze);
 part(width,.065,.27,0,head,.02,bronze);
 part(.31,.065,.10,0,2.94,.18,bronze);
 part(.065,.019,.008,.09,2.941,.233,std({color:0x224d35}));
 for(const x of [-half+.045,half-.045])part(.09,head,.19,x,head/2,0,bronze);
 for(let i=0;i<4;i++){
  const x=-half+.08+(i+.5)*bay,z=i===1||i===2?.052:0;
  part(bay-.07,head-.13,.018,x,head/2,z,glazing);
  for(const sx of [-1,1]){
   part(.055,head-.035,.075,x+sx*(bay/2-.025),head/2,z+.018,bronze);
   part(.009,head-.16,.013,x+sx*(bay/2-.062),head/2,z+.062,trim);
  }
  for(const y of [.055,.93,head-.045])part(bay,.075,.088,x,y,z+.026,bronze);
  if(i===1||i===2){
   const [c,t]=cvs(768,80);t.fillStyle='#a82b29';t.fillRect(0,0,768,80);
   t.fillStyle='#fff';t.textAlign='center';t.textBaseline='middle';
   t.font='600 48px '+SIGNF;t.fillText('IN EMERGENCY PUSH TO OPEN',384,41);
   facedGraphic(entrance,bay*.79,.058,x,.93,z+.075,tex(c));
  }
  part(.20,.055,.018,x,1.025,z+.066,bronze);
 }
 // Small door-control panel on the right jamb.
 part(.065,.35,.026,half-.075,1.72,.113,trim);
 part(.037,.085,.009,half-.075,1.68,.131,bronze);
 // Printed lock-hours sheet, with blue tape at the corners.
 const [notice,n]=cvs(400,330);n.fillStyle='#f0eee7';n.fillRect(0,0,400,330);
 n.strokeStyle='#292829';n.lineWidth=3;n.strokeRect(12,12,376,306);
 n.textAlign='center';n.fillStyle='#833c28';n.font='20px Georgia';n.fillText('TEXAS McCombs',200,49);
 n.fillStyle='#252526';n.font='600 20px sans-serif';
 ['Sliding doors will be locked','5pm - 7am','Monday thru Friday.'].forEach((s,i)=>n.fillText(s,200,114+i*36));
 n.font='12px sans-serif';n.fillText('McCombs Building Management Team',200,278);
 const nx=bay*.53;facedGraphic(entrance,.46,.38,nx,1.47,.114,tex(notice));
 const tape=std({color:0x2874b3,roughness:.9});
 for(const dx of [-.23,.23])for(const dy of [-.19,.19])part(.035,.05,.005,nx+dx,1.47+dy,.119,tape);
 const [rules,r]=cvs(240,330);r.fillStyle='#eee6d5';r.fillRect(0,0,240,330);
 r.fillStyle='#ac754e';r.textAlign='center';r.font='22px sans-serif';
 ['No bicycles,','scooters, or','skateboards','in the building.'].forEach((s,i)=>r.fillText(s,120,150+i*31));
 facedGraphic(entrance,.32,.44,-bay*.93,1.16,.112,tex(rules));
 // Keep the closed entrance boundary; its glass now reveals actual exterior geometry.
 const [ax,az]=W_(893,525),[bx,bz]=W_(950,525);segs.push({ax,az,bx,bz,h:.10});
 mmRects.push([893,400,950,525,MMC.ext]);
 const [stone,s]=cvs(1024,1024);s.fillStyle='#dcd3bf';s.fillRect(0,0,1024,1024);
 for(let i=0;i<11000;i++){const y=rnd()*1024;s.fillStyle=`rgba(92,77,54,${.035+rnd()*.15})`;s.fillRect(rnd()*1024,y,1+rnd()*10,.5+rnd()*1.3)}
 s.fillStyle='rgba(99,87,64,.42)';for(let row=0;row<4;row++){s.fillRect(0,row*256,1024,2);s.fillRect(row%2?360:690,row*256,2,256)}
 const stoneMat=std({map:tex(stone),roughness:.78});
 // Long exterior stone cheeks and the facing courtyard facade remain behind the clear glass.
 OB(893,402,895,525,0,H,stoneMat);OB(948,402,950,525,0,H,stoneMat);
 OB(895,400,948,403,0,H,stoneMat);
 const paving=std({color:0x9f9b8d,roughness:.91});OB(895,403,948,525,-.05,-.006,paving,{collide:false,cam:false});
 for(let row=0;row<23;row++){
  const oy=405+row*5;
  OB(895,oy,948,oy+.16,0,.002,M.base,{collide:false,cam:false});
  for(let col=0;col<8;col++){const ox=895+col*7+(row%2)*3.5;if(ox<948)OB(ox,oy,ox+.13,oy+5,0,.002,M.base,{collide:false,cam:false});}
 }
 // Courtyard windows and ledges give depth beyond the recessed entry.
 for(const ox of [903,921.5,940]){
  OD(ox,403,'s',.9,1.05,2.45,std({color:0x7f9396,roughness:.35}),.02);
  OB(ox-5,403,ox+5,404.5,1.88,1.94,stoneMat,{collide:false});
 }
 const [matCanvas,mt]=cvs(512,256);mt.fillStyle='#66645d';mt.fillRect(0,0,512,256);
 for(let y=0;y<256;y+=4){mt.fillStyle='#373a37';mt.fillRect(0,y,512,2);mt.fillStyle='#9d9d94';mt.fillRect(0,y+2,512,1)}
 const mat=std({map:tex(matCanvas),roughness:.7,metalness:.16});
 const floorMat=new THREE.Mesh(new THREE.PlaneGeometry(width-.16,1.36),mat);
 const [mx,mz]=W_(921.5,532.3);floorMat.rotation.x=-Math.PI/2;floorMat.position.set(mx,.012,mz);scene.add(floorMat);
 part(width,.018,.12,0,.013,-.02,trim);
 const [ex,ez]=W_(921.5,514),outsideMat=new THREE.Mesh(new THREE.PlaneGeometry(width-.35,1.3),std({color:0x393b35,roughness:1}));
 outsideMat.rotation.x=-Math.PI/2;outsideMat.position.set(ex,.008,ez);scene.add(outsideMat);
}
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
 const header=2.40;
 const cream=std({color:0xeee8db,roughness:.78});
 const charcoal=std({color:0x393839,roughness:.51});
 const enamel=std({color:0xb75017,roughness:.29,metalness:.07});
 enamel.color.convertSRGBToLinear();
 const mainView=[1100,640],sideView=[1127,616];
 const L=segLen(HD),sideLength=segLen(HD_SIDE);
 const onFace=(edge,toward)=>(t,w,h,d,y,mat,off=0)=>segBox(edge,t,w,h,d,y,mat,toward,off,false);
 const front=onFace(HD,mainView),support=onFace(HD_SIDE,sideView);
 for(const [place,length,windows] of [
   [front,L,[[.075,.947,1.02]]],
   [support,sideLength,[[.065,.945,1.02]]],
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
   place(.5,length+.021,.30,.055,2.79,enamel,.159);
 }
 const [pierX,pierZ]=W_(...HELP_DESK_FRONT[1]);
 const pillar=box3(scene,.31,H,.31,pierX,H/2,pierZ,cream);
 pillar.name='3.132 narrow shared counter pillar';
 camBlockers.push(pillar);
 addCollider(pierX-.155,pierZ-.155,pierX+.155,pierZ+.155);
 box3(scene,.338,.091,.338,pierX,.0455,pierZ,M.base);
 // Finish the short end of the fascia at the corner so the orange band reads as a single run.
 box3(scene,.18,.30,.18,pierX-.074,2.79,pierZ+.073,enamel);

 for(const [line,edge,side,t,width] of [
   ['TECHNOLOGY SERVICES HELP DESK',HD,mainView,.503,L*.79],
 ]){
   const [title,letter]=cvs(1000,128);
   letter.textAlign='center';letter.textBaseline='middle';
   letter.font='600 62px Arial,sans-serif';
   letter.fillStyle='rgba(75,31,12,.65)';letter.fillText(line,501,67,948);
   letter.fillStyle='#f3ebe2';letter.fillText(line,500,64,948);
   const name=segDecal(edge,t,width,.224,2.79,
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
 // IMG_8893: countertop service placards and warm icicle lights across both openings.
 for(const [edge,toward,t,text,w] of [[HD,mainView,.65,'Classroom|Support &|Checkout',.73],[HD_SIDE,sideView,.62,'Computer|Support',.63]]){
  const [c,x]=cvs(400,290);x.fillStyle='#202321';x.fillRect(0,0,400,290);
  x.fillStyle='#f5f1df';x.textAlign='center';x.font='700 64px '+SIGNF;
  text.split('|').forEach((s,i)=>x.fillText(s,200,80+i*76));
  segDecal(edge,t,w,.43,1.31,new THREE.MeshBasicMaterial({map:tex(c)}),toward,.20).name='Help Desk service placard';
 }
 const [festive,fx]=cvs(1536,260);fx.strokeStyle='#777365';fx.lineWidth=1.8;
 fx.beginPath();fx.moveTo(0,12);fx.lineTo(1536,12);fx.stroke();
 for(let i=0;i<62;i++){
  const x=12+i*25,length=35+(i%5)*35;
  fx.beginPath();fx.moveTo(x,12);fx.lineTo(x,length);fx.stroke();
  for(let y=28;y<=length;y+=23){fx.fillStyle='#ffd9a0';fx.beginPath();fx.arc(x,y,3.5,0,7);fx.fill();}
 }
 const lightString=new THREE.MeshBasicMaterial({map:tex(festive),transparent:true,depthWrite:false,side:THREE.DoubleSide});
 for(const [edge,toward,length] of [[HD,mainView,L],[HD_SIDE,sideView,sideLength]]){
  segDecal(edge,.51,length*.85,.43,2.18,lightString,toward,.174).name='Help Desk warm icicle string lights';
  for(const t of [.18,.50,.82]){
   const [c,x]=cvs(180,180);x.strokeStyle='#dddcd1';x.lineWidth=4;
   x.translate(90,90);for(let i=0;i<6;i++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-73);for(const y of [-35,-55]){x.moveTo(-17,y-12);x.lineTo(0,y);x.lineTo(17,y-12)}x.stroke();}
   segDecal(edge,t,.19,.19,2.03,new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,side:THREE.DoubleSide}),toward,.176);
  }
 }
 // Small tabletop tree and gift boxes behind the customer-facing counter.
 const tree=mountFace(HELP_DESK_FRONT[0],HELP_DESK_FRONT[1],mainView,.18,-.18);
 tree.name='Help Desk holiday counter tree';
 const needles=std({color:0x245737,roughness:.95});
 for(const [y,r,h] of [[1.28,.16,.27],[1.43,.125,.26],[1.56,.09,.23]]){
  const cone=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),needles);cone.position.set(0,y,0);tree.add(cone);
 }
 box3(tree,.10,.09,.10,0,1.10,0,std({color:0x86573b}));
 for(let i=0;i<14;i++){
  const a=i*2.4,y=1.20+i*.025,r=.15*(1-(y-1.20)/.55);
  const bauble=new THREE.Mesh(new THREE.SphereGeometry(.018,6,4),i%2?M.red:M.light);
  bauble.position.set(Math.cos(a)*r,y,Math.sin(a)*r);tree.add(bauble);
 }
 for(const [t,w] of [[.30,.14],[.34,.18],[.78,.12]]){
  front(t,w,.09,.12,1.14,M.red,-.13);front(t,.025,.095,.125,1.14,cream,-.13);
 }
 exitBox(1090,598,Math.PI/4);


}
// IMG_8892: Media Services after-hours return door beside the Copy Center.
{
 const door=mountFace([1075,545],[1095,545],[1085,575]);
 door.name='3.132 Media Services after-hours return';
 closedOakDoor(door,{w:1.35,h:2.28,sign:plaqueTex('3.132',''),latchSide:-1});
 const [c,x]=cvs(640,220);x.fillStyle='#1b1c1b';x.fillRect(0,0,640,220);
 x.fillStyle='#eee';x.font='600 43px '+SIGNF;x.textAlign='center';
 x.fillText('MSB MEDIA SERVICES',320,76);x.fillText('AFTER-HOURS RETURN',320,139);
 facedGraphic(door,.42,.145,0,1.13,.032,tex(c));
 box3(door,.44,.125,.035,0,.985,.041,M.black);
 box3(door,.39,.025,.017,0,1.012,.064,M.dark);
 box3(door,.25,.045,.055,.45,2.20,.07,M.dark);
 box3(door,.32,.025,.028,.36,2.255,.14,M.frame).rotation.z=.14;
 box3(door,.085,.18,.035,-.85,.83,.045,M.black);
 box3(door,.066,.009,.005,-.85,.907,.065,M.red);
}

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
  const bladeMount=957;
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

  // IMG_8890: full-height retractable banner in front of the glazing.
  const [green,g]=cvs(480,1280),gradient=g.createLinearGradient(0,0,0,1280);
  gradient.addColorStop(0,'#008b82');gradient.addColorStop(.30,'#188b76');
  gradient.addColorStop(.63,'#a68d48');gradient.addColorStop(1,'#c95a1d');
  g.fillStyle=gradient;g.fillRect(0,0,480,1280);g.fillStyle='#fff4df';g.textAlign='center';
  g.font='700 67px '+SIGNF;g.fillText('DOCUMENT',240,98);g.fillText('SOLUTIONS',240,174);
  g.textAlign='left';g.font='21px '+SIGNF;
  ['We provide economic, convenient and','high quality printing and copy services to','The University of Texas community.'].forEach((s,i)=>g.fillText(s,28,230+i*27));
  g.fillRect(26,330,428,3);
  for(let i=0;i<3;i++){
   const y=395+i*235;
   g.strokeStyle='#fff5df';g.lineWidth=3;g.beginPath();g.ellipse(99,y+65,68,85,0,0,Math.PI*2);g.stroke();
   g.save();g.translate(59,y+17);g.scale(2.7,2.7);g.stroke(icons[i===0?0:i===1?1:4]);g.restore();
   g.fillStyle='#eee5c8';g.fillRect(191,y+2,255,49);g.fillStyle='#52725e';g.font='30px monospace';g.fillText(['c o p y','m a i l','p r i n t'][i],201,y+37);
   g.fillStyle='#fff4df';g.font='20px '+SIGNF;
   [['flyers','business cards','booklets','course packets','posters'],['interoffice & US mail delivery','shredding services','courier services','bulk mail','outgoing mail'],['small & large press','envelopes & letterheads','electronic prepress','binding services']][i].forEach((s,j)=>g.fillText(s,192,y+79+j*25));
  }
  g.font='600 34px '+SIGNF;g.fillText('Document Solutions',38,1190);g.font='20px '+SIGNF;g.fillText('Copy · Mail · Printing',38,1220);
  const rollup=mountFace([985,548],[1000,548],[993,575]);rollup.name='Document Solutions retractable floor banner';
  facedGraphic(rollup,.82,2.12,0,1.13,.011,tex(green));
  box3(rollup,.85,.035,.035,0,2.20,0,silver);box3(rollup,.91,.09,.20,0,.047,0,silver);
  for(const x of [-.31,.31])box3(rollup,.055,.026,.39,x,.019,0,silver);
  const [rx,rz]=W_(992.5,548);addCollider(rx-.45,rz-.17,rx+.45,rz+.17);
  // Visible shop counter, copiers, paper boxes and back-wall services banner.
  const oak=restroomDesign.hallwayFixtures.oak,cardboard=std({color:0xab895c,roughness:1});
  OB(1037,520,1069,529,.79,.87,oak,detail);
  for(const x of [1038,1067])OB(x,520,x+1.4,529,0,.79,oak,detail);
  OB(1031,513,1037,525,0,1.15,white,detail).name='Copy Center floor copier';
  OB(1030.5,512.5,1037.5,521,1.15,1.23,laminate,detail);
  OB(1034,521,1037.1,524,1.20,1.27,metal,detail);
  for(const [x,z,y,w,d,h] of [[1048,515,0,5,5,.65],[1052,515,.65,4,4,.44],[1057,517,0,4,6,.82],[1043,513,0,4,4,.38]]){
   OB(x,z,x+w,z+d,y,y+h,cardboard,detail);
   OB(x+w*.47,z,x+w*.53,z+d,y+h,y+h+.003,laminate,detail);
  }
  const [bc,b]=cvs(1200,550),bg=b.createLinearGradient(0,0,1200,0);
  bg.addColorStop(0,'#d55b20');bg.addColorStop(.5,'#c76b2f');bg.addColorStop(1,'#008c7d');b.fillStyle=bg;b.fillRect(0,0,1200,550);
  b.fillStyle='#fff7e4';b.textAlign='center';b.font='700 77px '+SIGNF;b.fillText('DOCUMENT SOLUTIONS',600,95);
  b.strokeStyle='#fff5df';b.lineWidth=5;
  for(let i=0;i<3;i++){b.beginPath();b.arc(178+i*270,280,96,0,Math.PI*2);b.stroke();b.save();b.translate(135+i*270,228);b.scale(3.2,3.2);b.stroke(icons[i===2?4:i]);b.restore();}
  b.font='34px '+SIGNF;b.fillText('Copy · Mail · Printing',600,476);
  OD(1048,501,'s',3.6,1.65,1.68,new THREE.MeshBasicMaterial({map:tex(bc)}),.03);
  const binBlue=std({color:0x1464bd,roughness:.6});
  OB(1040,528,1044.5,532.5,0,.82,binBlue,detail).name='Copy Center blue interior recycling bin';
  OB(1039.8,527.8,1044.7,532.7,.82,.88,std({color:0x2b90db,roughness:.4}),detail);
  for(let i=0;i<6;i++)OB(1046+i*2,522,1047.3+i*2,523,.87,.90+(i%3)*.065,i%2?white:metal,detail);
  // Fire hose cabinet in the broad wall between the shop and return door.
  const cabinet=mountFace([1052,545],[1075,545],[1063,575]);cabinet.name='Recessed red fire hose cabinet';
  box3(cabinet,.69,1.12,.028,0,1.30,.018,std({color:0x811c20,roughness:.45}));
  const [fc,f]=cvs(300,480);f.fillStyle='#891d25';f.fillRect(0,0,300,480);f.strokeStyle='#461517';f.lineWidth=8;f.strokeRect(8,8,284,464);
  f.fillStyle='#d1b69c';f.textAlign='center';f.font='700 32px sans-serif';f.fillText('FIRE HOSE',150,141);f.font='18px sans-serif';f.fillText('FIRE EXTINGUISHER',150,208);f.fillText('EMERGENCY',150,265);f.fillText('DIAL 911',150,310);
  facedGraphic(cabinet,.66,1.09,0,1.30,.034,tex(fc));
  box3(cabinet,.033,.12,.016,-.27,1.14,.05,M.steel);
}

// West entrance surround: large staggered travertine slabs, fine horizontal pores,
// black skirting, a rectangular WELCOME mat, intercom and alarm beside the oak door.
{const [c,x]=cvs(1024,1024);x.fillStyle='#e1d8c4';x.fillRect(0,0,1024,1024);
 for(let i=0;i<14000;i++){x.fillStyle=`rgba(103,86,59,${.025+rnd()*.16})`;x.fillRect(rnd()*1024,rnd()*1024,1+rnd()*12,.4+rnd()*1.3)}
 x.fillStyle='rgba(97,84,63,.5)';for(let row=0;row<4;row++){x.fillRect(0,row*256,1024,2);x.fillRect(row%2?350:700,row*256,2,256)}
 const tr=std({map:tex(c),roughness:.74});OD(950,535,'w',(OY(545)-OY(525))*S,H,H/2,tr,.016);
 const {west,east,jambInside,revealBack,face,end,doorX,doorWidth,doorHeight}=westSuiteEntry;
 const pier=box(OX(jambInside),OY(revealBack),OX(east),OY(end),0,H,tr);
 pier.name='Solid travertine return beside the west entrance';
 OD(east,(525+end)/2,'e',(OY(end)-OY(525))*S,H,H/2,tr,.017);

 // Frame a real opening in the stone. The closed door sits back inside its reveal.
 const halfOpening=(doorWidth/2+.066)*.5176/S;
 const left=doorX-halfOpening,right=doorX+halfOpening;
 const head=doorHeight+.057;
 for(const [from,to] of [[west,left],[right,jambInside]]){
  OB(from,revealBack,to,face,0,H,tr);
 }
 OB(left,revealBack,right,face,head,H,tr);
 addCollider(...W_(left,face-.6),...W_(right,face));
 const door=mountFace([left,face],[right,face],[doorX,555],.5,-.081);
 door.name='3.140 oak door beside the west entrance';
 closedOakDoor(door,{w:doorWidth,h:doorHeight,
  vision:{left:.21,right:.33,bottom:1.03,top:1.90}});
 OD((right+jambInside)/2,face,'s',.16,.237,1.50,new THREE.MeshBasicMaterial({map:plaqueTex('3.140','')}),.022);
 OD(950,545,'s',.36,H,H/2,tr,.021);
 OD(950,535,'w',(OY(545)-OY(525))*S,.10,.05,M.base,.022);
 OD(east,(525+end)/2,'e',(OY(end)-OY(525))*S,.10,.05,M.base,.023);}
{const [c,x]=cvs(512,1024);x.fillStyle='#303330';x.fillRect(0,0,512,1024);
 for(let i=0;i<22000;i++){x.fillStyle=rnd()<.5?'rgba(206,198,175,.12)':'rgba(0,0,0,.17)';x.fillRect(rnd()*512,rnd()*1024,1,2)}
 x.save();x.translate(256,765);x.rotate(Math.PI/2);x.fillStyle='#9c5940';x.font='48px Georgia';x.textAlign='center';x.fillText('WELCOME',0,16);x.restore();
 const [x_,z_]=W_(921.5,558),m=new THREE.Mesh(new THREE.PlaneGeometry(2.1,3.1),std({map:tex(c),roughness:1}));m.rotation.x=-Math.PI/2;m.position.set(x_,.009,z_);scene.add(m);}
{const [c,x]=cvs(160,220);x.fillStyle='#a7a79b';x.fillRect(0,0,160,220);x.strokeStyle='#686b63';x.lineWidth=5;x.strokeRect(5,5,150,210);
 x.fillStyle='#333b35';for(let row=0;row<5;row++)for(let k=0;k<6;k++){x.beginPath();x.arc(35+k*9,63+row*8,2,0,7);x.fill()}
 x.fillStyle='#7acc3e';x.fillRect(116,52,10,8);x.fillStyle='#efeee1';x.fillRect(15,162,130,21);x.fillStyle='#41463c';x.font='10px sans-serif';x.fillText('TALK TO UNLOCK DOOR',18,176);
 OD(950,542.4,'w',.18,.25,1.42,std({map:tex(c),roughness:.57,metalness:.3}),.038);}
{const [c,x]=cvs(160,220);x.fillStyle='#ac2527';x.fillRect(0,0,160,220);x.fillStyle='#f1eadd';x.textAlign='center';x.font='bold 18px sans-serif';x.fillText('FIRE ALARM',80,29);
 x.fillStyle='#242424';x.fillRect(18,64,124,100);x.fillStyle='#eae7dc';x.fillRect(26,80,108,22);x.fillStyle='#272727';x.font='14px sans-serif';x.fillText('PULL DOWN',80,96);x.fillStyle='#b9b8af';x.fillRect(70,105,20,45);
 OD(950,542.4,'w',.17,.23,1.02,std({map:tex(c),roughness:.55}),.04);}
exitBox(921.5,548,Math.PI/2,2.95);

// MBA Legacy area: blue wall + plaque grid, black bench, 3.142A door, the 3.140 door with the Carpenter Family plaque
{const [c,x]=cvs(512,256);x.clearRect(0,0,512,256);x.fillStyle='#1d1d1f';x.font='italic 700 26px Georgia,serif';x.fillText('MBA Legacy',190,30);
 x.fillStyle='#6f7376';x.fillRect(150,44,250,48);x.fillStyle='#d8dadc';for(let i=0;i<4;i++)x.fillRect(160,52+i*10,230,3);
 for(let r=0;r<4;r++)for(let k=0;k<6;k++){x.fillStyle='#6f7376';x.fillRect(110+k*52+(r%2)*14,108+r*34,46,26);x.fillStyle='#c9cdd0';x.fillRect(116+k*52+(r%2)*14,116+r*34,34,3)}
 OD(782,550,'s',2.7,1.35,1.75,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),.03);}
doorO(762,598,'e',{tex:(()=>{const [c,x]=cvs(256,600);x.fillStyle='#c98f4a';x.fillRect(0,0,256,600);x.fillStyle='#4a4f55';x.fillRect(46,46,164,500);x.fillStyle='#9a6a36';x.fillRect(0,0,256,10);return tex(c)})(),w:1.0,h:2.3,label:'3.142A'});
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
{const [x,z]=W_(plazaOverlookX+3,plazaJointZ+2),c=new THREE.Mesh(new THREE.BoxGeometry(.62,H,.62),M.wall);
 c.name='Column at the plaza glazing joint';c.position.set(x,H/2,z);scene.add(c);
 camBlockers.push(c);addCollider(x-.31,z-.31,x+.31,z+.31)}

// The standalone floor needs its own curtain wall. In the campus, Level 2 supplies the continuous plaza glazing and stone end walls.
if(!sharedPlaza){const xi=X(OX(plazaOverlookX)),xo=X(OX(752)),z1=Z(OY(plazaJointZ)),z2=Z(OY(plazaSouthWallZ)),yb=-4.6;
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
 const sx0=X(OX(plazaOverlookX-45)),sx1=X(OX(plazaOverlookX-7)),za=Z(OY(935)),zb=Z(OY(1052)),n=24,stepM=std({color:0x8b7f74,roughness:.7});
 for(let i=0;i<n;i++){const z=za+(zb-za)*(i+.5)/n,y=-(i+.5)*4.6/n,st=new THREE.Mesh(new THREE.BoxGeometry(sx1-sx0,4.6/n,(zb-za)/n+.02),stepM);st.position.set((sx0+sx1)/2,y,z);scene.add(st)}
 const sl=new THREE.PointLight(0xfff3df,.6,14,1.4);sl.position.set((sx0+sx1)/2,-1.5,(za+zb)/2);scene.add(sl);}

// travertine end walls closing the balcony under the sloped glass (north one carries the Hall of Fame lettering)
if(!sharedPlaza){const [c,x]=cvs(512,512);x.fillStyle='#e6dcc7';x.fillRect(0,0,512,512);for(let i=0;i<700;i++){x.fillStyle=`rgba(150,125,90,${rnd()*.16})`;x.fillRect(0,rnd()*512,512,1)}
 x.fillStyle='rgba(120,100,70,.35)';for(let r=0;r<6;r++){x.fillRect(0,r*86,512,2);x.fillRect((r%2)*170+40,r*86,2,86);x.fillRect((r%2)*170+300,r*86,2,86)}
 const st=tex(c,true);st.repeat.set(2,2.5);const stone=std({map:st,roughness:.65});
 box(OX(752),OY(plazaJointZ-6),OX(plazaOverlookX),OY(plazaJointZ),-4.6,H,stone,{collide:false});
 box(OX(752),OY(plazaSouthWallZ),OX(plazaOverlookX),OY(plazaSouthWallZ+6),-4.6,H,stone,{collide:false});
 const [hc,hx]=cvs(1024,420);hx.clearRect(0,0,1024,420);hx.fillStyle='#6b5a3a';hx.font='600 54px Georgia,serif';hx.textAlign='center';
 hx.fillText('McCOMBS SCHOOL',512,70);hx.fillText('OF BUSINESS',512,134);hx.font='600 64px Georgia,serif';hx.fillText('HALL OF FAME',512,212);
 for(let r=0;r<2;r++)for(let k=0;k<9;k++){const g=hx.createLinearGradient(0,0,80,0);g.addColorStop(0,'#cfae66');g.addColorStop(1,'#a8873f');hx.fillStyle=g;hx.fillRect(140+k*84,250+r*80,70,64);hx.fillStyle='#5a4320';hx.fillRect(152+k*84,266+r*80,46,3);hx.fillRect(152+k*84,276+r*80,34,3)}
 OD((752+plazaOverlookX)/2,plazaJointZ,'s',(OX(plazaOverlookX)-OX(752))*S-.4,3.3,-.6,new THREE.MeshBasicMaterial({map:tex(hc),transparent:true}),.02);}

// IMG_8891: shop entrance stands open, with its oak leaf swung into the room.
{
  const trim={collide:false,cam:false},metal=std({color:0x201f1d,roughness:.49});
  metal.color.convertSRGBToLinear();
  const oak=restroomDesign.hallwayFixtures.oak;
  OB(1036,542,1036.4,545,0,2.3,M.wall,trim);
  OB(1051.6,542,1052,545,0,2.3,M.wall,trim);
  for(const x of [1036.4,1050.98])OB(x,542.85,x+.62,544.94,0,2.3,metal,trim);
  OB(1036.4,542.85,1051.6,544.94,2.242,2.3,metal,trim);
  const leaf=mountFace([1051.0,545],[1051.0,530.744],[1044,538]);
  leaf.name='Copy Center open oak entrance door';
  box3(leaf,1.35,2.23,.045,0,1.125,0,oak);
  box3(leaf,.13,.03,.055,-.55,1.04,.047,metal);
  // Room boundary stays at the back of the furnished recess.
  addCollider(...W_(1036,499),...W_(1075,501));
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
// The classroom doors and two poster rails face the escalator hall.
{
 for(const [x,label] of [[classroom104X,'3.104'],[classroom106X,'3.106']]){
  const [px,pz]=W_(x,classroomRecess),scale=cbaDoorScale(x);
  const door=new THREE.Group();
  door.name=`Classroom ${label} · escalator hall door`;
  door.position.set(px,0,pz+.048);door.scale.x=scale;scene.add(door);
  closedOakDoor(door,{w:cbaSingleDoorWidth,h:cbaOakHeight,vision:{left:.20,right:.31,bottom:1.04,top:1.91}});
  const plaqueX=x+.70*scale*cbaSpanPerMetre;
  OD(plaqueX,classroomFront,'s',.16*scale,.28,1.47,new THREE.MeshBasicMaterial({map:plaqueTex(label,'Classroom',146)}),.025);
  flagSign(plaqueX+2,classroomFront,'s','CLASSROOM',label);
 }

 const [,wallZ]=W_(0,classroomFront);
 const [localCenter]=W_(984,classroomFront);
 const worldCenter=level3XAxis.world(localCenter);
 const localAt=offset=>level3XAxis.local(worldCenter+offset);
 const rail=std({color:0xd2d1c8,roughness:.46,metalness:.24});
 const posterRows=[
  {y:1.84,railWidth:2.52,posters:[['LIFT FELLOWS','SPRING COHORT','#efebe3','#aa4e3b'],
    ['SCHOLARSHIPS','GLOBAL CHANGEMAKERS','#26465b','#f3f2e9'],['STUDENT RESEARCH','INFORMATION SESSIONS','#942f22','#fff4e2']]},
  {y:1.12,railWidth:1.88,posters:[['PAREKH PRIZE','VENTURE SEED GRANT','#f1ede4','#a74633'],
    ['CAREERSPRING','BBA CAREER MANAGEMENT','#466984','#fff9ec'],['PEER COACH','DROP-IN HOURS','#f3ede2','#292523']]},
 ];
 for(const {y,railWidth,posters} of posterRows){
  const left=localAt(-railWidth/2),right=localAt(railWidth/2);
  box3(scene,right-left,.036,.074,(left+right)/2,y,wallZ+.036,rail);
  for(const [i,[title,subtitle,bg,ink]] of posters.entries()){
   const [c,g]=cvs(216,288);
   g.fillStyle=bg;g.fillRect(0,0,216,288);
   g.fillStyle=ink;g.fillRect(15,20,186,4);
   fitText(g,title,186,42,700,SIGNF);g.fillText(title,15,69);
   fitText(g,subtitle,186,23,600,SIGNF);g.fillText(subtitle,15,99);
   g.globalAlpha=.15;g.fillRect(15,118,186,84);g.globalAlpha=.7;
   for(const [j,w] of [155,172,139].entries())g.fillRect(15,220+j*12,w,3);
   const offset=(i-1)*.59+(y>1.5?.19:0),a=localAt(offset-.273),b=localAt(offset+.273);
   const poster=new THREE.Mesh(new THREE.PlaneGeometry(b-a,.69),new THREE.MeshBasicMaterial({map:tex(c)}));
   poster.position.set((a+b)/2,y+.365,wallZ+.029);scene.add(poster);
  }
 }
 tealBenchO(1009,912.5,1023,918);
}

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
function glassRunY(xc,ya,yb,ops,walkThrough=false){
  const spans=[];let cur=ya;for(const [o0,o1] of ops){spans.push([cur,o0,false],[o0,o1,true]);cur=o1}spans.push([cur,yb,false]);
  const cx=X(OX(xc));
  for(const [s0,s1,open] of spans){const z0=Z(OY(s0)),z1=Z(OY(s1)),len=z1-z0,zc=(z0+z1)/2;
    const hb=new THREE.Mesh(new THREE.BoxGeometry(.25,H-2.6,len),M.wall);hb.position.set(cx,(2.6+H)/2,zc);scene.add(hb);
    const tr=new THREE.Mesh(new THREE.BoxGeometry(.1,.08,len),mull);tr.position.set(cx,2.6,zc);scene.add(tr);
    if(open){
      if(walkThrough){
        // Park the glass leaf perpendicular to the facade, leaving a clear route.
        const door=new THREE.Group();door.name='Open glass door from atrium to O’s Café lounge';door.position.set(cx,0,z1-.05);scene.add(door);
        const leafWidth=Math.min(1.12,len-.16);
        box3(door,leafWidth,2.39,.024,-leafWidth/2,1.25,0,M.glass);
        for(const x of [0,-leafWidth])box3(door,.045,2.48,.055,x,1.27,0,mull);
        for(const y of [.055,2.49])box3(door,leafWidth,.055,.055,-leafWidth/2,y,0,mull);
        box3(door,.025,.39,.055,-leafWidth+.14,1.08,.055,M.frame);
        addCollider(cx-leafWidth,z1-.085,cx,z1-.015);
        for(const zz of [z0,z1])box3(scene,.1,2.6,.075,cx,1.3,zz,mull);
        continue;
      }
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
  const topMaterial=std({color:topCol,roughness:.44});topMaterial.color.convertSRGBToLinear();
  const tp=new THREE.Mesh(new THREE.BoxGeometry(1.02,.04,1.02),topMaterial);tp.position.set(x,.74,z);scene.add(tp);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.72,8),M.dark);st.position.set(x,.36,z);scene.add(st);
  const ft=new THREE.Mesh(new THREE.CylinderGeometry(.28,.3,.03,16),M.dark);ft.position.set(x,.015,z);scene.add(ft);addCollider(x-.42,z-.42,x+.42,z+.42);
  const seats=[];for(const a of angles){const g=new THREE.Group(),cx=x+Math.sin(a)*.77,cz=z+Math.cos(a)*.77;g.position.set(cx,0,cz);g.rotation.y=a+Math.PI;
    const cm=std({color:chairCol||0xd9902f,roughness:.65});cm.color.convertSRGBToLinear();const s=new THREE.Mesh(new THREE.BoxGeometry(.46,.035,.44),M.oak);s.position.y=.47;g.add(s);
    const b=new THREE.Mesh(new THREE.BoxGeometry(.46,.4,.04),cm);b.position.set(0,.74,-.21);g.add(b);
    for(const xx of [-.20,.20])for(const zz of [-.18,.18]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.46,6),M.black);l.position.set(xx,.23,zz);g.add(l)}
    for(const xx of [-.24,.24]){box3(g,.025,.17,.025,xx,.55,.12,M.black);box3(g,.026,.026,.34,xx,.635,-.02,M.black);box3(g,.025,.40,.025,xx,.66,-.19,M.black);}
    scene.add(g);seats.push([cx,cz,a+Math.PI])}
  return seats}
const SEATS=[];

// --- corridor (photos 18, 27, 29) ---
// Walk-through opening from the lounge into the CBA corridor.
OB(loungeColumnFace,1182,650,1190,0,H,M.green,{mm:MMC.cba});
OB(676,1182,710,1190,0,H,M.green,{mm:MMC.cba});
OB(650,1182,676,1190,2.3,H,M.green,{collide:false});
for(const [a,b,c,d] of [[708,1178,722,1194],[851,1180,863,1192],[986,1178,1000,1194]])OB(a,b,c,d,0,H,M.orange,{mm:'#d9612a'});
OB(718,1182,995,1186,H-.4,H,M.dark,{collide:false,cam:false});
{const [x1,z1]=W_(722,1184),[x2]=W_(986,1184),t=new THREE.Mesh(new THREE.PlaneGeometry(x2-x1,.05),M.steel);t.rotation.x=-Math.PI/2;t.position.set((x1+x2)/2,.006,z1);scene.add(t)}
// MBA Program Awards plaque wall + teal benches
{const [c,x]=cvs(1024,420);x.clearRect(0,0,1024,420);x.fillStyle='#8a6a48';x.font='700 54px Georgia,serif';x.fillText('MBA PROGRAM AWARDS',230,58);
 x.fillStyle='#6b4325';x.fillRect(20,80,984,330);x.fillStyle='#efe6d4';x.fillRect(36,96,952,298);
 for(let r=0;r<3;r++)for(let k=0;k<8;k++){const px=56+k*116,py=110+r*94;x.fillStyle=k===3&&r===0?'#5d5a55':'#7a4a28';x.fillRect(px,py,100,82);x.fillStyle='#c9a25a';x.beginPath();x.arc(px+16,py+16,9,0,7);x.fill();
   x.fillStyle='#1c1c1c';x.fillRect(px+30,py+8,64,16);x.fillStyle='#c9a25a';for(let i=0;i<4;i++)x.fillRect(px+10,py+32+i*11,80,5)}
 OD(623.5,1182,'n',(OX(646)-OX(601))*S,1.44,1.65,new THREE.MeshBasicMaterial({map:tex(c),transparent:true}),.02);}
tealBenchO(601,1175,617,1181);tealBenchO(621,1175,637,1181);tealBenchO(1066,1175,1082,1181);tealBenchO(1090,1175,1106,1181);
for(const [ox,oy] of [[641,1176],[646,1176]]){const [bx,bz]=W_(ox,oy),b=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.8,18),std({color:0xc2c6c4,roughness:.5}));b.position.set(bx,.4,bz);scene.add(b);addCollider(bx-.25,bz-.25,bx+.25,bz+.25)}
{
 const frame=mountFace([650,1190],[676,1190],[663,1200]);
 frame.name='CBA lounge doorway to the hallway';
 const width=(OX(676)-OX(650))*S;
 const oak=restroomDesign.hallwayFixtures.oak;
 for(const side of [-1,1]){
  box3(frame,.065,2.30,.16,side*width/2,1.15,-.035,M.frame);
  // Park the oak leaves against the lounge wall to leave the opening clear.
  const leaf=width/2-.07;
  box3(frame,leaf,2.23,.052,side*(width+leaf)/2,1.14,.085,oak);
  box3(frame,.038,.26,.055,side*(width/2+leaf-.15),1.02,.13,M.steel);
 }
 box3(frame,width+.065,.07,.16,0,2.29,-.035,M.frame);
}
// Stair 8, mail drop, oak doors and restroom fixtures along the left wall.
{
 const oak=restroomDesign.hallwayFixtures.oak;
 const dark=std({color:0x292725,roughness:.48});
 const brass=std({color:0x776343,roughness:.42,metalness:.55});
 for(const door of cbaSouthDoors){
  const {x,w,h,scale,type,label,sub,latch=1}=door;
  const [px,pz]=W_(x,cbaWallFront-cbaDoorSetback);
  const frame=new THREE.Group();
  frame.name=type==='stair'?'Stair 8 · 3.358 · oak double doors':label+' · CBA south corridor';
  frame.position.set(px,0,pz+.048);
  frame.scale.x=scale;
  scene.add(frame);
  if(type==='stair'){
   const leafWidth=w/2-.046,glazing=.32;
   for(const side of [-1,1]){
    const leaf=new THREE.Group();
    leaf.position.x=side*w/4;frame.add(leaf);
    for(const x of [-1,1]){
     box3(leaf,(leafWidth-glazing)/2,h,.041,x*(leafWidth+glazing)/4,h/2,0,oak);
     box3(leaf,.027,glazing+.028,.047,x*glazing/2,1.45,.019,dark);
    }
    box3(leaf,glazing,1.29,.041,0,.645,0,oak);
    box3(leaf,glazing,h-1.61,.041,0,(h+1.61)/2,0,oak);
    for(const y of [1.29,1.61])box3(leaf,glazing,.027,.047,0,y,.019,dark);
    box3(leaf,.297,.297,.025,0,1.45,.024,M.glass);
    box3(leaf,leafWidth-.105,.044,.075,0,.96,.071,brass);
    box3(leaf,.36,.045,.027,.18,.96,.118,dark);
    box3(leaf,.065,.17,.09,leafWidth/2-.087,.96,.088,dark);
   }
   for(const x of [-w/2-.029,0,w/2+.029])box3(frame,.061,h+.051,.075,x,(h+.051)/2,.03,dark);
   box3(frame,w+.115,.058,.073,0,h+.025,.03,dark);
  }else{
   const vision=type==='restroom'?{left:-.245,right:.245,bottom:1.29,top:1.80}:null;
   closedOakDoor(frame,{w,h,finish:oak,vision,latchSide:latch});
   if(vision){
    box3(frame,w,.16,.021,0,.088,.032,dark);
    const pull=latch*(w/2-.16);
    box3(frame,.025,.27,.042,pull,1.02,.11,brass);
    for(const y of [.9,1.14])box3(frame,.025,.028,.095,pull,y,.073,brass);
   }
   if(type==='vent'){
    box3(frame,.47,.43,.026,0,.43,.033,dark);
    for(let slat=0;slat<14;slat++)box3(frame,.425,.013,.013,0,.245+slat*.028,.051,M.steel);
   }
  }
  const plaqueX=x+(w/2+.25)*scale*cbaSpanPerMetre*(type==='restroom'?-1:1);
  const plaqueWidth=.16,plaqueHeight=.28;
  const map=plaqueTex(label,sub,type==='stair'?256:Math.round(256*plaqueWidth/plaqueHeight));
  OD(plaqueX,cbaWallFront,'s',plaqueWidth*scale,plaqueHeight,1.47,new THREE.MeshBasicMaterial({map}),.025);
 }
 const mail=mountFace([632,1141],[636,1141],[634,1162],.5,.018);
 box3(mail,.22,3.22,.065,0,1.61,0,M.steel);
 box3(mail,.156,2.96,.016,0,1.58,.041,dark);
 box3(mail,.19,.06,.025,0,1.55,.053,M.steel);
 box3(mail,.13,.024,.012,0,1.49,.052,M.black);
 const [mailLabel,ink]=cvs(140,150);
 ink.fillStyle='#ede9dc';ink.fillRect(0,0,140,150);ink.fillStyle='#272723';ink.font='22px Georgia';ink.textAlign='center';
 ['Outgoing','Business','Mail'].forEach((line,i)=>ink.fillText(line,70,43+i*31));
 facedGraphic(mail,.13,.14,0,1.32,.054,tex(mailLabel));
 const flag=mountFace([618,1141],[622,1141],[620,1160]);
 box3(flag,.045,.34,.37,0,2.68,.185,M.frame);
 const [stairSign,signInk]=cvs(180,155);
 signInk.fillStyle='#f2eee3';signInk.fillRect(0,0,180,155);signInk.fillStyle='#242622';signInk.font='25px Arial';signInk.textAlign='center';
 signInk.fillText('STAIR 8',90,64);signInk.fillText('Floor 3',90,106);
 for(const side of [-1,1]){
  const sideFace=new THREE.Group();sideFace.position.set(side*.025,0,.185);sideFace.rotation.y=side*Math.PI/2;flag.add(sideFace);
  facedGraphic(sideFace,.33,.30,0,2.68,0,tex(stairSign));
 }
 tealBenchO(637,1141.4,657,1147.6);
 pictoFlag(728,1141,'s','M');pictoFlag(830,1141,'s','W');
 fountainO(805,1141,'s');
 for(const x of [785,810,887,941,983]){
  const trim=mountFace([x-.2,1141],[x+.2,1141],[x,1160],.5,.02);
  box3(trim,.057,1.04,.025,0,.57,0,dark);
 }
 function corridorPoster(x,lines,orange=false,width=1.03,height=1.32){
  const frame=mountFace([x-1,1141],[x+1,1141],[x,1160],.5,.025);
  box3(frame,width,height,.046,0,1.64,0,M.frame);
  const [c,p]=cvs(384,500);
  p.fillStyle='#b95731';p.fillRect(0,0,384,500);
  p.fillStyle=orange?'#b75736':'#f3efe7';p.fillRect(7,7,370,486);
  p.fillStyle=orange?'#fff7e8':'#aa4727';p.textAlign='center';p.font='bold 20px Arial';
  p.fillText('WE ARE TEXAS McCOMBS',192,63);
  p.font='bold 43px Barlow Condensed, Arial';
  lines.forEach((line,i)=>p.fillText(line,192,164+i*55,344));
  p.font='18px Georgia';p.fillText('McCombs School of Business',192,447);
  facedGraphic(frame,width-.065,height-.065,0,1.64,.025,tex(c));
 }
 corridorPoster(745,['A LABORATORY','FOR THE','CURIOUS.']);
 corridorPoster(758,['ADVANCING','THE WORLD,','TOGETHER.'],true);
 corridorPoster(936,['POWERING','POSITIVE','CHANGE.'],false,.78,1.25);
 const [plan,inkPlan]=cvs(192,228);
 inkPlan.fillStyle='#242627';inkPlan.fillRect(0,0,192,228);
 inkPlan.fillStyle='#d7a66e';inkPlan.fillRect(36,30,111,144);
 inkPlan.fillStyle='#6191ad';inkPlan.fillRect(55,49,35,41);inkPlan.fillRect(98,100,26,61);
 inkPlan.strokeStyle='#faf2e5';inkPlan.lineWidth=2;
 for(let i=0;i<6;i++){inkPlan.strokeRect(39+i*16,120,12,44);inkPlan.strokeRect(42+i*15,95,12,15)}
 inkPlan.fillStyle='#f4eee1';inkPlan.font='14px Arial';inkPlan.textAlign='center';inkPlan.fillText('LEVEL 3',96,202);
 OD(817,1141,'s',.44,.52,1.54,new THREE.MeshBasicMaterial({map:tex(plan)}),.028);
 exitBox(859,1160,Math.PI/2,2.86);
}
hangX(612,1161,"O's Café");hangX(1120,1161,'CBA Events Room');
{const [cx_,cz]=W_(906,1149),ck=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.12,28),[M.dark,new THREE.MeshBasicMaterial({map:clockTex}),new THREE.MeshBasicMaterial({map:clockTex})]);ck.rotation.z=Math.PI/2;ck.position.set(cx_,2.75,cz);scene.add(ck)}
// Steel gate on the far-left wall at the start of the walkthrough.
{
 const gate=mountFace([westCorridorWall,1152],[westCorridorWall,1172],[westCorridorCenter,1162],.5,.036);
 gate.name='Steel gate at the west end of the CBA south corridor';
 const steel=std({color:0x737a7e,roughness:.48,metalness:.3});
 closedOakDoor(gate,{w:1.23,h:2.25,finish:steel,vision:{left:.22,right:.39,bottom:1.26,top:1.89}});
 box3(gate,1.05,.069,.058,0,1.02,.067,M.steel);
}
exitBox(westCorridorWall+10,1162,0,2.95);
// twin water fountains in the GSB connector
fountainO(884,1112,'w');fountainO(884,1121,'w');

// --- atrium 3.400 (photos 19, 28): brick courtyard open to the sky through a skylight ---
const AT={x0:X(OX(716)),x1:X(OX(997)),z0:Z(OY(1182)),z1:Z(OY(1495))},TOP=H+9;
const atriumBrickReturns=[];
function atriumBrick(a,b,c,d){const mesh=OB(a,b,c,d,0,H,M.wall);mesh.name='Level 3 atrium corner return · shared brick';atriumBrickReturns.push(mesh);return mesh;}
atriumBrick(969,1493.8,997,1495);
atriumBrick(714,1450,716,1478);
// The café entrance occupies this former solid corner return.
function finishAtriumGroundFloor(brickMaterial){
 for(const mesh of atriumBrickReturns){
  mesh.material=brickMaterial;mesh.updateWorldMatrix(true,false);
  const {position,normal,uv}=mesh.geometry.attributes,p=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
   uv.setXY(i,(Math.abs(normal.getZ(i))>.5?p.x:p.z)/2.16,p.y/1.2);
  }
  uv.needsUpdate=true;
 }
}
// south side: "Research that impacts the world" wall
// Leave a real entrance and kitchen bay beside the media wall.
const mediaDoorX=753.475,mediaDoorWidth=1.34,mediaDoorTop=2.54;
const mediaDoorHalf=mediaDoorWidth*.5176/S/2;
const mediaDoorLeft=mediaDoorX-mediaDoorHalf,mediaDoorRight=mediaDoorX+mediaDoorHalf;
const mediaDoorBack=1519,mediaWallTop=ATRIUM_BRICK_BAND_BOTTOM-.005;
OB(736,1495,mediaDoorLeft,1660,0,mediaWallTop,M.wall,{mm:MMC.cba});
OB(mediaDoorRight,1495,1000,1660,0,mediaWallTop,M.wall,{mm:MMC.cba});
OB(mediaDoorLeft,mediaDoorBack,mediaDoorRight,1660,0,mediaWallTop,M.wall,{mm:MMC.cba});
OB(mediaDoorLeft,1495,mediaDoorRight,mediaDoorBack,mediaDoorTop,mediaWallTop,M.wall,{collide:false});
addCollider(...W_(mediaDoorLeft,1494.6),...W_(mediaDoorRight,1495.4));
// Recess the backing above the trim so the shared brick face has its own depth.
OB(736,1496.4,1000,1660,ATRIUM_BRICK_BAND_BOTTOM,H,M.wall);
OB(710,1555,736,1660,0,H,M.wall,{mm:MMC.cba});
{
 const wall=mountFace([736,1495],[969,1495],[856,1450],.5,.033);
 wall.name='Third-floor atrium · reference-matched research media wall';
 const width=(OX(969)-OX(736))*S;
 const paint=color=>{const m=std({color,roughness:.73});m.color.convertSRGBToLinear();return m;};
 const sage=paint(0x899279),ivory=paint(0xd8ddd3),seam=paint(0x252c29),frame=paint(0x252723);
 const at=t=>(t-.5)*width;
 const doorAt=(969-mediaDoorX)/(969-736),doorHalf=mediaDoorWidth/(2*width);
 const doorFrom=doorAt-doorHalf,doorTo=doorAt+doorHalf;
 for(const [a,b,y0,y1] of [[0,doorFrom,0,2.88],[doorTo,1,0,2.88],[doorFrom,doorTo,mediaDoorTop,2.88]]){
  box3(wall,(b-a)*width,y1-y0,.03,at((a+b)/2),(y0+y1)/2,0,seam);
 }
 // Subdivide the facade into disjoint panels. The pale regions used to sit
 // directly on sage faces at the same depth, causing z-fighting as you moved.
 const panelRegions=[
  [0,1,.02,2.855,sage],
  [0,.14,1.09,2.37,ivory],[.34,.51,.965,2.395,ivory],
  [.88,1,2.505,2.855,ivory],[.51,.72,2.505,2.855,ivory],
  [0,1,.935,1.065,ivory],[0,1,2.29,2.43,ivory],
  [.51,.73,.04,.82,ivory],
 ];
 const xs=[...new Set([0,.14,.34,.51,.72,.73,.88,1,doorFrom,doorTo])].sort((a,b)=>a-b);
 const ys=[...new Set([...panelRegions.flatMap(r=>[r[2],r[3]]),mediaDoorTop])].sort((a,b)=>a-b);
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
  const a=xs[i],b=xs[i+1],lo=ys[j],hi=ys[j+1],cx=(a+b)/2,cy=(lo+hi)/2;
  if(cx>=doorFrom&&cx<doorTo&&cy<mediaDoorTop)continue;
  const region=panelRegions.slice().reverse().find(r=>cx>=r[0]&&cx<r[1]&&cy>=r[2]&&cy<r[3]);
  if(region)box3(wall,(b-a)*width-.003,hi-lo-.001,.066,at(cx),cy,.041,region[4]);
 }
 box3(wall,width,.13,.08,0,2.96,.04,frame);
 for(let y=2.92;y<3.01;y+=.017)box3(wall,width-.12,.006,.014,0,y,.086,seam);
 const [west]=W_(736,1495),[east]=W_(969,1495);
 const wallStretch=(level3XAxis.world(east)-level3XAxis.world(west))/width;
 const lettering=(text,w,h,px,y,color,fontSize,fontFamily,fontStyle='normal')=>{
  const pixelsPerMetre=240;
  const [c,x]=cvs(Math.round(w*wallStretch*pixelsPerMetre),Math.round(h*pixelsPerMetre));
  x.fillStyle=color;x.font=`${fontStyle} ${Math.round(fontSize*pixelsPerMetre)}px ${fontFamily}`;
  x.textAlign='center';x.textBaseline='middle';x.fillText(text,c.width/2,c.height/2);
  facedGraphic(wall,w,h,px,y,.091,tex(c));
 };
 lettering('RESEARCH THAT IMPACTS THE WORLD',width*.66,.30,at(.48),2.68,'#495345',.26,'Arial');
 lettering('Leaders of Tomorrow',width*.40,.48,at(.68),.46,'#8c9587',.36,'Georgia','italic');
 const reference=await new THREE.TextureLoader().loadAsync(CAMPUS_ASSETS.atriumWallReference);
 reference.encoding=THREE.sRGBEncoding;reference.anisotropy=ANISO;
 // Reuse the actual artwork from the supplied wall photograph, with UV crops.
 function artwork(t,y,w,h,rect){
  const map=reference.clone();map.needsUpdate=true;
  map.repeat.set(rect[2]/2047,rect[3]/626);map.offset.set(rect[0]/2047,1-(rect[1]+rect[3])/626);
  box3(wall,w+.065,h+.065,.069,at(t),y,.102,frame);
  facedGraphic(wall,w,h,at(t),y,.141,map);
 }
 artwork(.125,1.80,.68,1.26,[238,159,76,143]);
 artwork(.42,1.61,.79,1.42,[725,195,91,160]);
 artwork(.76,2.11,1.12,.78,[1292,143,111,73]);
 artwork(.635,1.23,1.17,.78,[1118,261,125,73]);
 artwork(.26,2.02,1.16,.76,[455,143,105,70]);
 artwork(.505,1.91,1.20,.83,[843,203,119,77]);
 function plaque(t,y,w,h,lines){
  const [c,x]=cvs(700,300);x.fillStyle='#403b2f';x.fillRect(0,0,700,300);x.fillStyle='#e4decb';x.textAlign='center';x.textBaseline='middle';x.font='600 59px Georgia';
  lines.forEach((line,i)=>x.fillText(line,350,150+(i-(lines.length-1)/2)*69,675));
  box3(wall,w,h,.065,at(t),y,.108,paint(0x453c2c));facedGraphic(wall,w-.025,h-.025,at(t),y,.144,tex(c));
 }
 plaque(.31,.99,1.28,.66,['COMMUNITY','OF','EXCELLENCE']);
 plaque(.075,.40,1.75,.60,['NETWORK OF','FRIENDS AND','COLLABORATORS']);
 plaque(.59,1.97,.89,.69,['RIGOROUS','ACADEMIC','PURSUITS']);
 plaque(.76,1.40,3.0,.29,['WHERE LEADERSHIP IS EARNED™']);
 for(const t of [.035,.26,.965])box3(wall,.34,.36,.045,at(t),t===.26?.43:1.85,.101,M.darkWood);
 for(const t of [.09,.845])box3(wall,.085,.14,.035,at(t),2.04,.111,M.red);
 // IMG_8917: the unlabeled black-framed glass door and transom reveal a locker alcove.
 const door=new THREE.Group();door.name='Atrium glass door immediately left of O’s Café';
 door.position.set(at(doorAt),0,.070);wall.add(door);
 const metal=paint(0x272526),oak=restroomDesign.hallwayFixtures.oak;
 const glass=std({color:0xccd6d4,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide,roughness:.16});
 for(const x of [-.624,.624])box3(door,.092,mediaDoorTop,.118,x,mediaDoorTop/2,0,metal);
 for(const [bottom,top] of [[0,.22],[2.03,2.22],[2.48,mediaDoorTop]]){
  box3(door,1.17,top-bottom,.095,0,(bottom+top)/2,0,metal);
 }
 for(const [bottom,top] of [[.22,2.03],[2.22,2.48]]){
  box3(door,1.17,top-bottom,.018,0,(bottom+top)/2,.012,glass);
 }
 box3(door,1.16,.043,.034,0,.91,.07,M.steel);
 const pull=new THREE.Mesh(new THREE.CylinderGeometry(.020,.020,.43,14),M.steel);
 pull.position.set(-.447,.96,.124);door.add(pull);
 for(const y of [.79,1.14])box3(door,.034,.033,.08,-.447,y,.08,M.steel);
 const lockerWall=paint(0xc7baaa),lockerFloor=paint(0x303f4b,.91),lockerTrim=paint(0x403b36);
 const detail={collide:false,cam:false};
 OB(mediaDoorLeft,1495,mediaDoorRight,mediaDoorBack,0,.012,lockerFloor,detail);
 OB(mediaDoorLeft,mediaDoorBack-.18,mediaDoorRight,mediaDoorBack,0,mediaDoorTop,lockerWall,detail);
 OB(mediaDoorLeft+.02,1495,mediaDoorLeft+.23,mediaDoorBack,0,mediaDoorTop,lockerWall,detail);
 OB(mediaDoorLeft,1495,mediaDoorRight,mediaDoorBack,mediaDoorTop-.10,mediaDoorTop-.075,lockerWall,detail);
 for(let i=0;i<4;i++){
  const start=1499+i*4.45,end=start+4.29,x=mediaDoorRight-.85;
  OB(x,start,mediaDoorRight,end,.04,2.12,oak,detail);
  OB(x-.09,start,x,end,.04,2.12,lockerTrim,detail);
  OD(x,(start+end)/2,'w',.37,2.03,1.08,oak,.016);
  for(let row=0;row<5;row++)OB(x-.14,(start+end)/2-1.22,x-.10,(start+end)/2+1.22,.19+row*.046,.205+row*.046,lockerTrim,detail);
  OB(x-.16,start+.39,x-.11,start+.63,1.0,1.11,lockerTrim,detail);
 }
 OB(mediaDoorLeft+2,1501,mediaDoorRight-2,1503,mediaDoorTop-.118,mediaDoorTop-.103,M.light,detail);
 // First corner: exposed brick, dedication plaque, rail and small wall sconce.
 const corner=mountFace([969,1495],[997,1495],[983,1460],.5,.145);
 corner.name='Third-floor atrium brick corner with dedication plaque and rail';
 const [pc,p]=cvs(640,400);p.fillStyle='#191b18';p.fillRect(0,0,640,400);p.strokeStyle='#a58a50';p.lineWidth=4;p.strokeRect(9,9,622,382);p.fillStyle='#c3ae79';p.textAlign='center';p.font='25px Georgia';
 p.fillText('McCOMBS SCHOOL OF BUSINESS',320,106);p.font='19px Georgia';p.fillText('CBA ATRIUM',320,151);for(let i=0;i<8;i++)p.fillRect(75+(i%3)*20,193+i*18,490-(i%3)*40,2);
 box3(corner,.95,.61,.047,0,1.42,.02,frame);facedGraphic(corner,.91,.57,0,1.42,.046,tex(pc));
 box3(corner,2.05,.045,.045,0,.96,.092,M.steel);
 for(const x of [-.89,0,.89])box3(corner,.044,.08,.077,x,.96,.052,M.steel);
 box3(corner,.14,.38,.06,0,2.78,.045,M.steel);box3(corner,.075,.25,.04,0,2.78,.09,M.light);
}
// east side: CBA Events Room behind glass with white curtains
const eventsDoorX=1048,eventsDoorWidth=2.46,eventsDoorHeight=cbaOakHeight;
const eventsDoorHalfBay=(eventsDoorWidth+.14)*cbaSpanPerMetre/2;
OB(1000,1184,1136,1250,0,H,M.wall,{mm:MMC.cba});
OB(1000,1182,eventsDoorX-eventsDoorHalfBay,1184,0,H,M.wall);
OB(eventsDoorX+eventsDoorHalfBay,1182,1136,1184,0,H,M.wall);
OB(eventsDoorX-eventsDoorHalfBay,1182,eventsDoorX+eventsDoorHalfBay,1184,eventsDoorHeight+.065,H,M.wall,{collide:false});
OB(1000,1250,1245,1500,0,H,M.wall,{mm:MMC.cba});
{const [c,x]=cvs(2048,256);x.fillStyle='#f2f0ea';x.fillRect(0,0,2048,256);for(let i=0;i<2048;i+=10){x.fillStyle=i%20?'rgba(0,0,0,.05)':'rgba(255,255,255,.4)';x.fillRect(i,0,5,256)}
 OD(1000,1340,'w',(OY(1495)-OY(1190))*S,2.6,1.3,new THREE.MeshBasicMaterial({map:tex(c)}),.012);}
glassRunY(997,1194,1495,[[1463,1474],[1474,1485]]);
// Third-floor curtain pleats, dark door pulls and compact wall sconces.
{
 const curtain=std({color:0xe3e2d9,roughness:.98,side:THREE.DoubleSide});
 for(let oy=1195;oy<1493;oy+=2.2){
  const [x,z]=W_(999.1,oy),pleat=new THREE.Mesh(new THREE.PlaneGeometry(.13,2.48),curtain);
  pleat.position.set(x,.1+2.48/2,z);pleat.rotation.y=-Math.PI/2+(Math.round(oy*10)%3-1)*.22;scene.add(pleat);
 }
 for(const oy of [1472.5,1475.5]){
  const door=mountFace([997,oy-1],[997,oy+1],[975,oy]);
  box3(door,.028,.40,.045,0,1.05,.07,M.frame);
  for(const y of [.88,1.22])box3(door,.03,.024,.055,0,y,.04,M.frame);
 }
 const housing=std({color:0x656e6b,roughness:.46,metalness:.55});
 for(const oy of [1230,1300,1370,1440]){
  const fixture=mountFace([997,oy-2],[997,oy+2],[970,oy]);fixture.name='Third-floor atrium wall sconce';
  box3(fixture,.13,.39,.05,0,2.78,.08,housing);box3(fixture,.072,.24,.04,0,2.78,.12,M.light);
  for(const y of [2.65,2.78,2.91])box3(fixture,.11,.012,.028,0,y,.147,housing);
 }
}
const courtFrom=scene.children.length;
// IMG_8908 / IMG_8916: Level 3 furniture and floor only. The shared brick,
// upper-floor facades and roof remain owned by campus-layout.js.
{
 const finish=(color,roughness=.65)=>{const m=std({color,roughness});m.color.convertSRGBToLinear();return m;};
 const tube=finish(0x252c29,.43),wood=finish(0xc58d3d,.55),leather=finish(0x234b3e,.46);
 const [slab,stone]=cvs(512,512);stone.fillStyle='#8d8a80';stone.fillRect(0,0,512,512);
 for(let i=0;i<27000;i++){stone.fillStyle=['#bbb9a8','#75796f','#a6a597','#666d62'][i%4];stone.globalAlpha=.18+rnd()*.27;stone.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1+rnd()*2)}stone.globalAlpha=1;
 const top=std({map:tex(slab),roughness:.40});
 const [cloth,stitch]=cvs(128,128);stitch.fillStyle='#534e45';stitch.fillRect(0,0,128,128);
 for(let i=0;i<128;i+=3){stitch.fillStyle='rgba(215,210,185,.16)';stitch.fillRect(i,0,1,128);stitch.fillStyle='rgba(10,15,9,.25)';stitch.fillRect(0,i,128,1)}
 const woven=std({map:tex(cloth),roughness:.97});
 function rod(parent,a,b,r,mat){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),v=bv.clone().sub(av);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),6),mat);mesh.position.copy(av.add(bv).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());parent.add(mesh);return mesh;}
 function dining(ox,oy,angles){const [x,z]=W_(ox,oy),table=new THREE.Group();table.name='Level 3 atrium · stone-top pedestal dining table';table.position.set(x,0,z);scene.add(table);
  box3(table,1.05,.038,1.05,0,.755,0,top);box3(table,1.066,.025,1.066,0,.731,0,tube);
  rod(table,[0,.03,0],[0,.73,0],.045,tube);
  const foot=new THREE.Mesh(new THREE.CylinderGeometry(.29,.34,.035,24),tube);foot.position.y=.023;table.add(foot);addCollider(x-.54,z-.54,x+.54,z+.54);
  const seats=[];
  for(const [i,a] of angles.entries()){
   const chair=new THREE.Group(),cx=x+Math.sin(a)*.79,cz=z+Math.cos(a)*.79;chair.position.set(cx,0,cz);chair.rotation.y=a+Math.PI;chair.name='Atrium dining chair · wood seat and tubular black frame';scene.add(chair);
   box3(chair,.46,.034,.44,0,.465,0,wood);box3(chair,.45,.35,.035,0,.695,-.205,i%3===0?wood:woven);
   for(const side of [-1,1]){
    rod(chair,[side*.20,.44,-.16],[side*.235,.025,-.22],.014,tube);rod(chair,[side*.20,.44,.16],[side*.235,.025,.24],.014,tube);
    rod(chair,[side*.215,.40,-.18],[side*.215,.87,-.205],.013,tube);
    rod(chair,[side*.245,.44,.12],[side*.245,.635,.12],.012,tube);rod(chair,[side*.245,.635,.12],[side*.245,.635,-.18],.014,tube);
   }
   seats.push([cx,cz,a+Math.PI]);
  }
  return seats;
 }
 for(const ox of [745,782,818,894,930,966])for(const oy of [1222,1262,1302,1420,1460])if(ox!==745||oy===1222||oy===1460)SEATS.push(...dining(ox,oy,[0,Math.PI/2,Math.PI,-Math.PI/2]));
 for(const ox of [782,930,966])for(const oy of [1342,1382])SEATS.push(...dining(ox,oy,[Math.PI/2,-Math.PI/2]));
 // Gray polished stone inset stops at the atrium boundary; corridor terrazzo stays outside.
 const [fc,f]=cvs(512,512);f.fillStyle='#777773';f.fillRect(0,0,512,512);
 for(let i=0;i<55000;i++){f.fillStyle=i%3?'rgba(225,219,205,.24)':'rgba(32,39,38,.36)';f.fillRect(rnd()*512,rnd()*512,.5+rnd()*1.4,.5+rnd()*1.4)}
 f.fillStyle='rgba(32,35,34,.42)';f.fillRect(0,0,512,1);f.fillRect(0,0,1,512);
 const ft=tex(fc,true);ft.repeat.set((AT.x1-AT.x0)/1.5,(AT.z1-AT.z0)/1.5);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(AT.x1-AT.x0-.05,AT.z1-AT.z0-.05),std({map:ft,roughness:.29}));floor.name='Third-floor atrium polished gray stone inset';floor.rotation.x=-Math.PI/2;floor.position.set((AT.x0+AT.x1)/2,.014,(AT.z0+AT.z1)/2);scene.add(floor);
 const pc=W_(856,1360),planter=new THREE.Group();planter.name='Atrium snake-plant planter with four green lounge chairs';planter.position.set(pc[0],0,pc[1]);scene.add(planter);
 box3(planter,1.20,.53,1.20,0,.265,0,leather);box3(planter,1.09,.025,1.09,0,.54,0,finish(0x34392d));
 // Slender upright leaves with yellow edges replace the broad cone foliage.
 const leafMat=finish(0x3d6335,.88),edge=finish(0xc2ac4e,.8);
 for(let i=0;i<30;i++){
  const a=i*2.399,r=.12+Math.sqrt((i+.5)/30)*.37,h=.65+rnd()*.62;
  const leaf=new THREE.Group();leaf.position.set(Math.cos(a)*r,.54,Math.sin(a)*r);leaf.rotation.y=a;leaf.rotation.z=(rnd()-.5)*.17;
  const shape=new THREE.Shape();shape.moveTo(-.028,0);shape.quadraticCurveTo(-.06,h*.55,0,h);shape.quadraticCurveTo(.06,h*.55,.028,0);shape.closePath();
  const blade=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshStandardMaterial({color:leafMat.color,roughness:.88,side:THREE.DoubleSide}));leaf.add(blade);
  rod(leaf,[-.028,0,.002],[-.026,h*.58,.002],.003,edge);rod(leaf,[.028,0,.002],[.026,h*.58,.002],.003,edge);planter.add(leaf);
 }
 function armchair(x,z,a){const g=new THREE.Group();g.name='Atrium green leather lounge chair with oak arm caps';g.position.set(x,0,z);g.rotation.y=a;scene.add(g);
  box3(g,.87,.18,.87,0,.14,0,wood);box3(g,.79,.20,.73,0,.34,.03,leather);box3(g,.87,.13,.77,0,.49,.035,leather);
  box3(g,.87,.49,.17,0,.70,-.34,leather);
  for(const side of [-1,1]){box3(g,.14,.37,.86,side*.44,.51,0,leather);box3(g,.14,.032,.83,side*.44,.713,0,wood);for(const zz of [-.33,.33])box3(g,.09,.14,.09,side*.35,.07,zz,wood);}
  addCollider(x-.51,z-.51,x+.51,z+.51);
 }
 // Four chairs form the square cluster shown in IMG_8916, backs toward the planter.
 for(let i=0;i<4;i++){const a=i*Math.PI/2;armchair(pc[0]+Math.sin(a)*1.18,pc[1]+Math.cos(a)*1.18,a);}
 for(const ox of [769,808,905,947]){const [x,z]=W_(ox,1480);armchair(x,z,Math.PI);}
}

const courtFurniture=new THREE.Group();
courtFurniture.add(...scene.children.slice(courtFrom));scene.add(courtFurniture);
// --- lounge 3.328 (photos 21, 24) ---
glassRunY(714,1194,1450,[[1222,1248],[1392,1418]],true);
// Align the west row of pillars with the directory squares along the lounge edge.
const loungeColumnCenters=[1200,1276,1349,1402];
for(const center of loungeColumnCenters){
 const column=OB(loungeColumnFace,center-4,loungeColumnBack,center+4,0,H,M.green,{mm:'#a3b182'});
 column.name='CBA lounge green column';
}
OB(loungeColumnFace,1190,loungeColumnBack,1196,0,H,M.green,{mm:'#a3b182'});
// The return separates the cooler area from the stair alcove. Its open end
// meets the microwave cabinet, with a passage between the cabinet and column.
const cafeReturnStart=1485,cafeReturnEnd=1545;
const cafeReturn=OB(loungeColumnFace,cafeReturnStart,loungeColumnBack,cafeReturnEnd,0,H,M.green,{mm:'#a3b182'});
cafeReturn.name='Green café wall aligned with the lounge columns';
OB(loungeColumnFace-.3,cafeReturnStart,loungeColumnFace,cafeReturnEnd,0,.17,M.oak,{collide:false,cam:false});
OB(loungeColumnFace-.6,cafeReturnStart,loungeColumnBack+.3,cafeReturnEnd,2.91,3.06,M.oak,{collide:false,cam:false});

// IMG_8949: leave a clear passage beside the north corner column.
// The study counter starts after this bay, so the lounge connects to the west hall.
OB(loungeColumnFace,1204,loungeColumnBack,1230,2.65,H,M.green,{collide:false,cam:false});
for(const [a,b] of [[1230,1272],[1280,1345],[1353,1398]]){OB(loungeColumnBack-3,a,loungeColumnBack+3,b,0,1.05,M.darkWood);
  const [x1,z1]=W_(loungeColumnBack,a),[,z2]=W_(568,b);for(let k=0;k<3;k++){const zz=z1+(z2-z1)*(k+.5)/3;const pn=new THREE.Mesh(new THREE.BoxGeometry(.03,.42,1.3),std({color:0xe6e8ea,roughness:.3,transparent:true,opacity:.85}));pn.position.set(x1+.25,1.27,zz);scene.add(pn);
    const st=new THREE.Group();st.position.set(x1-.55,0,zz);const sm=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.06,14),std({color:0x3a4250}));sm.position.y=.76;st.add(sm);
    for(const q of [[.13,.13],[-.13,.13],[.13,-.13],[-.13,-.13]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.76,5),M.steel);l.position.set(q[0],.38,q[1]);st.add(l)}scene.add(st)}}
// IMG_8914–8915: high patterned booth backs face the atrium, with the café visible
// through the dark bronze glazing behind them. Door approaches stay open.
{
 const [c,x]=cvs(256,256);x.fillStyle='#c1c4a6';x.fillRect(0,0,256,256);
 for(let row=0;row<4;row++)for(let col=-1;col<9;col++){
  const px=col*32+(row%2)*16,py=row*64;x.fillStyle=['#73836b','#9a8d72','#e0ddbd'][(row+col+12)%3];
  x.beginPath();x.moveTo(px,py);x.bezierCurveTo(px+27,py+20,px-14,py+45,px+7,py+64);x.bezierCurveTo(px+35,py+45,px+14,py+20,px+23,py);x.closePath();x.fill();
 }
 const fabric=std({map:tex(c,true),roughness:.97}),green=std({color:0x3a4d41,roughness:.77}),black=std({color:0x252a25,roughness:.63});green.color.convertSRGBToLinear();black.color.convertSRGBToLinear();
 const stoneTop=std({color:0x929a89,roughness:.44});stoneTop.color.convertSRGBToLinear();
 for(const oy of [1270,1320,1370,1440]){
  const [bx,bz]=W_(730,oy),g=new THREE.Group();g.name='Atrium café-side patterned dining booth';g.position.set(bx,0,bz);scene.add(g);
  for(const side of [-1,1]){
   box3(g,1.72,.18,.67,0,.14,side*.77,black);
   box3(g,1.70,.16,.55,0,.43,side*.72,green);
   box3(g,1.74,1.06,.16,0,.68,side*1.02,fabric);
   addCollider(bx-.88,bz+side*1.02-.09,bx+.88,bz+side*1.02+.09);
   for(const seatX of [-.40,.40])SEATS.push([bx+seatX,bz+side*.72,side>0?Math.PI:0]);
  }
  box3(g,1.55,.04,.95,0,.76,0,stoneTop);
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.73,8),black);stem.position.y=.365;g.add(stem);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.28,.31,.035,20),black);base.position.y=.025;g.add(base);
  addCollider(bx-.79,bz-.49,bx+.79,bz+.49);
 }
 // Café-side upholstered benches visible through the glass.
 for(const oy of [1280,1340]){OB(698,oy-15,704,oy+15,0,.46,green);OB(704,oy-15,709,oy+15,0,1.12,fabric);}
 for(const oy of [1250,1310,1370,1450]){
  const fixture=mountFace([714,oy-1],[714,oy+1],[740,oy]);fixture.name='Café-side atrium wall sconce';
  box3(fixture,.13,.36,.06,0,2.80,.08,M.steel);box3(fixture,.07,.23,.035,0,2.80,.13,M.light);
 }
}
for(const ox of [623,648,673])for(const oy of [1225,1265,1305,1345,1385])SEATS.push(...tableO(ox,oy,0x929a89,[0,Math.PI],(ox+oy)%3?0x58604f:0x544d42));
 // IMG_8945 and IMG_8947: print release station to the right of the doorway.
{
 const station=mountFace([690,1190],[708,1190],[699,1207],.5,.39);
 station.name='CBA lounge printer and print release station';
 const white=std({color:0xe5e3dd,roughness:.55});
 const screenBlue=new THREE.MeshBasicMaterial({color:0x95cde9});
 box3(station,1.62,.04,.67,0,.75,0,white);
 for(const x of [-.72,.72])for(const z of [-.25,.25])box3(station,.035,.73,.035,x,.365,z,M.steel);
 box3(station,.58,.52,.49,.45,1.03,-.065,white);
 box3(station,.60,.09,.50,.45,1.33,-.065,M.dark);
 box3(station,.44,.08,.12,.45,1.40,-.22,M.dark);
 box3(station,.30,.028,.025,.45,1.38,-.143,M.black);
 box3(station,.10,.025,.018,.59,1.344,.187,screenBlue);
 for(const y of [.87,.99])box3(station,.29,.019,.012,.45,y,.184,M.dark);
 box3(station,.20,.025,.18,-.26,.786,-.11,M.dark);
 box3(station,.052,.20,.058,-.26,.89,-.13,M.dark);
 box3(station,.48,.29,.038,-.26,1.106,-.13,M.black);
 box3(station,.18,.12,.008,-.18,1.102,-.107,screenBlue);
 box3(station,.40,.019,.12,-.26,.785,.17,M.dark);
 box3(station,.062,.022,.083,.022,.786,.18,M.dark);
 box3(station,.24,.018,.22,-.65,.785,.015,white);
 const notices=mountFace([690,1190],[708,1190],[699,1207],.56,.017);
 for(const [i,label] of ['HOW TO PRINT','PRINT RELEASE','COLOR','BLACK & WHITE'].entries()){
  const [c,ink]=cvs(180,120);
  ink.fillStyle='#f3f0e6';ink.fillRect(0,0,180,120);
  ink.fillStyle=i===2?'#a34428':'#252524';
  ink.font='bold 17px Arial';ink.textAlign='center';ink.fillText(label,90,42);
  ink.fillStyle='#a29b8e';for(let line=0;line<3;line++)ink.fillRect(25,60+line*12,130-line*15,2);
  facedGraphic(notices,.36,.24,i%2?.22:-.22,i<2?1.89:1.60,0,tex(c));
 }
 addCollider(...W_(690.5,1190.5),...W_(707.5,1198));
}

{const [x_,z_]=W_(705,1458),p=new THREE.Mesh(new THREE.CylinderGeometry(.3,.26,.5,14),std({color:0xe8e6e0}));p.position.set(x_,.25,z_);scene.add(p);addCollider(x_-.3,z_-.3,x_+.3,z_+.3);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2,lf=new THREE.Mesh(new THREE.ConeGeometry(.12,1.5,5),std({color:0x3f7a3a}));lf.position.set(x_+Math.cos(a)*.25,1.15,z_+Math.sin(a)*.25);lf.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6);scene.add(lf)}}
{const [x_,z_]=W_(loungeColumnBack+6,1405),b=new THREE.Mesh(new THREE.BoxGeometry(.55,.9,.55),std({color:0xe8501e,roughness:.5}));b.position.set(x_,.45,z_);scene.add(b);addCollider(x_-.3,z_-.3,x_+.3,z_+.3)}
for(let ox=623;ox<=700;ox+=38)for(let oy=1215;oy<=1465;oy+=50)lightO(ox,oy);
{const [lx,lz]=W_(636,1320),l=new THREE.PointLight(0xfff4e2,.35,20,1.3);l.position.set(lx,H-.4,lz);scene.add(l)}

// --- O's Café: entrance from the atrium, kitchen ahead, servery to the right ---
const cafeIslandOffset=10;
const cafeIslandX=x=>x+cafeIslandOffset;
{
 const paint=(color,roughness=.65)=>{const m=std({color,roughness});m.color.convertSRGBToLinear();return m;};
 const bronze=paint(0x252725,.42),yellow=paint(0xf3ad12),orange=paint(0xec7929),blue=paint(0x7196bc),steel=paint(0xa6aca9,.30),top=paint(0x555650,.38),cream=paint(0xe8e1ce),detail={collide:false,cam:false};
 const B=(a,b,c,d,y0,y1,m)=>OB(a,b,c,d,y0,y1,m,detail);
 // The south-facing doorway opens from the atrium.
 // This clear vestibule is continuous with the kitchen and the café aisle on its west.
 OB(loungeColumnFace,1545,710,1660,0,H,M.wall,{mm:MMC.cba});
 OB(710,1524,712,1555,0,H,orange);
 B(710,1478,736,1480,2.72,H,yellow);
 glassRunY(714,1478,1493.8,[]);
 OB(716,1494.8,736,1495.5,2.70,H,orange,{collide:false});
 for(const ox of [716,735.5])OB(ox-.25,1494.5,ox+.25,1495.5,0,2.70,bronze);
 B(716,1494.5,736,1495.5,2.62,2.70,bronze);
 const entry=mountFace([716,1495],[736,1495],[726,1470]);entry.name='Open O’s Café entrance from the atrium';
 const ew=(OX(736)-OX(716))*S,leaf=new THREE.Group();leaf.position.x=ew/2-.06;leaf.rotation.y=Math.PI/2;entry.add(leaf);
 box3(leaf,.87,2.52,.024,-.435,1.28,0,M.glass);
 for(const x of [0,-.87])box3(leaf,.04,2.56,.065,x,1.28,0,bronze);
 for(const y of [.04,2.54])box3(leaf,.91,.04,.065,-.435,y,0,bronze);
 box3(leaf,.025,.42,.06,-.73,1.10,.06,bronze);
 // Orange vestibule: a wide oak kitchen slider straight ahead, with an open half.
 OB(712,1524,716,1526,0,H,orange);OB(734,1524,736,1526,0,H,orange);
 OB(716,1524,734,1526,2.52,H,orange,{collide:false});
 B(715,1523.6,735,1524,2.55,2.60,bronze);
 OB(725.5,1524.3,734,1525.2,0,2.50,M.oak);
 B(726.2,1523.8,726.6,1524.3,1.0,1.42,bronze);
 B(712,1526,736,1555,0,.025,cream);
 B(712,1553.5,736,1555,0,H,cream);
 // Kitchen stainless prep surfaces and hood remain visible through the open slider.
 OB(714,1545,733,1552,0,.90,steel);B(713.6,1544.6,733.4,1552.4,.90,.96,steel);
 B(714,1547,733,1553,1.94,2.12,steel);B(720,1549,727,1553,2.12,2.90,steel);
 B(714,1533,717,1543,0,.90,steel);B(713.8,1532.8,717.3,1543.2,.90,.95,steel);
 for(const ox of [720,726,731])B(ox,1547,ox+2,1550,.96,1.08,bronze);
 // IMG_8940–8944: a detached café island, with circulation on all four sides.
 // The kitchen and hot-food counter sit along the outer walls of the room.
 B(loungeColumnBack,1543.5,635,1545,1.0,H,blue);
 B(635,1543.5,710,1545,1.0,H,orange);
 const islandWall=paint(0xd4b082),awningMaterial=paint(0x9b522d,.9);
 OB(cafeIslandX(611),1419,cafeIslandX(676),1422,0,2.86,islandWall);
 B(cafeIslandX(611),1418.8,cafeIslandX(676),1419,.025,.105,bronze);
 const brand=mountFace([cafeIslandX(611),1419],[cafeIslandX(676),1419],[cafeIslandX(643),1400],.5,.019);
 const [wordmark,ink]=cvs(640,360);
 ink.strokeStyle='#b74123';ink.lineWidth=19;
 ink.beginPath();ink.ellipse(300,185,89,145,0,0,Math.PI*2);ink.stroke();
 ink.fillStyle='#486436';ink.font='italic 102px Georgia';ink.fillText('’s',372,113);
 ink.fillStyle='#211d17';ink.font='48px Georgia';ink.textAlign='center';
 ink.fillText('C A M P U S  C A F É',316,206);
 facedGraphic(brand,3.43,1.93,.67,1.28,0,tex(wordmark));
 const door=mountFace([cafeIslandX(611),1419],[cafeIslandX(676),1419],[cafeIslandX(643),1400],.18,.022);
 box3(door,1.00,2.19,.06,0,1.11,0,cream);
 box3(door,.90,2.10,.025,0,1.06,.041,islandWall);
 for(const x of [-.222,.222]){
  for(const [y,h] of [[.38,.43],[.98,.59],[1.67,.36]]){
   box3(door,.31,h,.013,x,y,.059,cream);
   box3(door,.27,h-.04,.013,x,y,.067,islandWall);
  }
 }
 box3(door,.062,.064,.056,.34,1.02,.076,steel);
 const canopy=box3(brand,6.32,.064,.83,0,2.64,.31,awningMaterial);
 canopy.rotation.x=.63;
 box3(brand,6.32,.095,.064,0,2.40,.645,awningMaterial);
 for(const x of [-2,0,2])box3(brand,.09,.035,.12,x,2.395,.43,M.light);

 const [fasciaCanvas,fasciaInk]=cvs(512,100);
 fasciaInk.fillStyle='#d4e8ba';fasciaInk.fillRect(0,0,512,100);
 for(let i=0;i<160;i++){
  fasciaInk.fillStyle=i%2?'#e3f0ce':'#cbdcb2';
  fasciaInk.fillRect((i*137)%512,(i*47)%100,12,1);
 }
 fasciaInk.fillStyle='#904026';fasciaInk.font='italic bold 67px Georgia';fasciaInk.textAlign='center';
 fasciaInk.fillText('O’s',256,73);
 const fasciaMap=tex(fasciaCanvas);
 function counterFace(from,to,outward){
  const face=mountFace(from,to,outward);
  const [x0,z0]=W_(...from),[x1,z1]=W_(...to);
  const length=Math.hypot(x1-x0,z1-z0);
  for(const x of [-length/2,0,length/2])box3(face,.088,2.82,.104,x,1.41,0,bronze);
  box3(face,length,.14,.12,0,2.80,0,bronze);
  box3(face,length,.06,.12,0,2.27,0,bronze);
  box3(face,length,.08,.09,0,.10,0,blue);
  box3(face,length,.47,.09,0,2.53,0,cream);
  for(const side of [-1,1])facedGraphic(face,length/2-.10,.44,side*length/4,2.53,.051,fasciaMap);
 }
 // The serving counter turns the corner. Both faces look onto public aisles.
 OB(cafeIslandX(611),1422,cafeIslandX(618),1466,0,.92,yellow);
 B(cafeIslandX(610.65),1422,cafeIslandX(618.3),1466,.92,.99,top);
 counterFace([cafeIslandX(611),1422],[cafeIslandX(611),1466],[cafeIslandX(595),1443]);
 OB(cafeIslandX(618),1459,cafeIslandX(676),1466,0,.92,yellow);
 B(cafeIslandX(618),1458.7,cafeIslandX(676.3),1466.3,.92,.99,top);
 counterFace([cafeIslandX(611),1466],[cafeIslandX(676),1466],[cafeIslandX(642),1480]);
 OB(cafeIslandX(669),1422,cafeIslandX(676),1450,0,.92,yellow);
 B(cafeIslandX(668.65),1422,cafeIslandX(676.3),1450,.92,.99,top);
 counterFace([cafeIslandX(676),1422],[cafeIslandX(676),1450],[cafeIslandX(692),1436]);
 for(const x of [623,641,658]){
  B(cafeIslandX(x),1460,cafeIslandX(x+13),1464,1.0,1.48,M.glass);
  B(cafeIslandX(x),1460,cafeIslandX(x+13),1464,1.48,1.51,steel);
  for(const end of [x,x+13])B(cafeIslandX(end),1459.8,cafeIslandX(end+.25),1464,1.0,1.48,bronze);
  for(let i=0;i<3;i++)B(cafeIslandX(x+1+i*3.7),1461,cafeIslandX(x+3+i*3.7),1464,1.0,1.09,cream);
 }
 B(cafeIslandX(612),1430,cafeIslandX(617),1438,.99,1.43,bronze);
 B(cafeIslandX(612),1430,cafeIslandX(617),1438,1.43,1.65,M.glass);
 B(cafeIslandX(670),1434,cafeIslandX(675),1445,.99,1.45,steel);
 for(let i=0;i<5;i++)B(cafeIslandX(613),1441+i*2,cafeIslandX(615),1442+i*2,.99,1.12+(i%3)*.08,cream);

 function menuPanel(ox,oy,dir,w,col){
  const g=mountFace([ox-w/2,oy],[ox+w/2,oy],dir==='n'?[ox,oy-10]:[ox,oy+10]);
  box3(g,w*.0966,.95,.045,0,2.45,0,bronze);
  const [c,p]=cvs(128,192);p.fillStyle=col;p.fillRect(0,0,128,192);p.fillStyle='#f5e8c6';p.fillRect(25,27,78,7);
  for(let i=0;i<6;i++){p.globalAlpha=.65;p.fillRect(20,68+i*17,88-(i%3)*13,3)}p.globalAlpha=1;
  facedGraphic(g,w*.0966-.05,.90,0,2.45,.027,tex(c));
 }
 for(let i=0;i<5;i++)menuPanel(642+i*12,1543.3,'n',11,['#75a73b','#c83b30','#d53827','#da8f23','#2296b6'][i]);
 // Blue tile joints on the hot-food counter, left side of the westbound aisle.
 OB(635,1533,704,1543,0,.93,blue);B(634.5,1532.5,704.5,1543,.93,1.01,top);
 for(let oy=1533;oy<1543;oy+=3)B(634.96,oy,635.02,oy+.09,.07,.91,cream);
 for(const y of [.25,.49,.73])B(635,1532.96,704,1533.02,y,y+.009,cream);
 for(let ox=638;ox<704;ox+=7)B(ox,1532.96,ox+.08,1533.02,.02,.92,cream);
 // Heated glass cases are separate solids with a clear walking aisle between counters.
 for(const ox of [642,663,684]){
  B(ox,1533,ox+17,1542,1.01,1.65,M.glass);B(ox,1533,ox+17,1542,1.65,1.72,bronze);
  for(const px of [ox,ox+17])B(px,1533,px+.4,1542,1.01,1.65,bronze);
  for(const y of [1.09,1.35]){B(ox+1,1534,ox+16,1541,y,y+.025,steel);for(let k=0;k<3;k++)B(ox+2+k*4,1535,ox+4.8+k*4,1539,y+.025,y+.09,yellow);}
 }
 // Yellow central pillar, round Pepsi sign and a Celsius cooler in front.
 OB(612,1490,618,1497,0,H,yellow);
 const pillar=mountFace([612,1497],[618,1497],[615,1510]);pillar.name='Café yellow Pepsi pillar';
 const [pc,p]=cvs(256,256);p.fillStyle='#171b23';p.beginPath();p.arc(128,128,122,0,Math.PI*2);p.fill();p.strokeStyle='#e5e3d9';p.lineWidth=5;p.stroke();p.strokeStyle='#c73237';p.beginPath();p.arc(128,125,98,Math.PI*1.13,Math.PI*1.87);p.stroke();p.strokeStyle='#2871bb';p.beginPath();p.arc(128,135,98,.13*Math.PI,.87*Math.PI);p.stroke();p.fillStyle='#e8e6dc';p.font='bold 52px Arial';p.textAlign='center';p.fillText('PEPSI',128,147);
 facedGraphic(pillar,.88,.88,0,2.35,.03,tex(pc));
 function cooler(a,b,c,d,label,brand,dir='s'){
  OB(a,b,c,d,0,1.96,bronze);const w=dir==='e'?(OY(d)-OY(b))*S:(OX(c)-OX(a))*S;
  const [fc,f]=cvs(192,480);f.fillStyle='#171e24';f.fillRect(0,0,192,480);f.fillStyle=brand;f.fillRect(7,6,178,54);f.fillStyle='#fff';f.font='bold 23px Arial';f.textAlign='center';f.fillText(label,96,41,170);f.fillStyle='#75b7d1';f.fillRect(14,72,164,367);
  for(let row=0;row<4;row++){for(let col=0;col<5;col++){f.fillStyle=['#d65a81','#d5d5b6','#83b5d3','#adbd4c'][(row+col)%4];f.fillRect(25+col*29,91+row*82,17,51)}f.fillStyle='#dce8e7';f.fillRect(17,150+row*82,158,4)}
  const face=dir==='e'?[c,(b+d)/2]:[(a+c)/2,dir==='s'?d:b];
  OD(...face,dir,w-.05,1.90,.99,new THREE.MeshBasicMaterial({map:tex(fc)}),.021);
 }
 cooler(610,1498,619,1507,'CELSIUS','#c87d21');
 // Blue back wall with the drink coolers and the multi-panel longhorn artwork.
 cooler(loungeColumnBack,1521,loungeColumnBack+8,1531.2,'poppi','#d84e7c','e');
 cooler(609,1535,619,1543,'WATER','#438caa','n');
 cooler(622,1535,634,1543,'PEPSI','#1c468d','n');
 const art=mountFace([loungeColumnBack,1543.4],[635,1543.4],[621,1510]);
 const [ac,ap]=cvs(600,250);ap.fillStyle='#cfb68d';ap.fillRect(0,0,600,250);ap.fillStyle='#78828e';ap.fillRect(0,0,600,110);ap.fillStyle='#8b482c';ap.beginPath();ap.ellipse(300,180,50,64,0,0,Math.PI*2);ap.fill();ap.strokeStyle='#73452e';ap.lineWidth=12;ap.beginPath();ap.moveTo(270,157);ap.bezierCurveTo(194,158,149,88,55,91);ap.moveTo(330,157);ap.bezierCurveTo(406,158,451,88,545,91);ap.stroke();
 for(let i=0;i<5;i++){const t=tex(ac);t.repeat.set(.2,1);t.offset.x=i*.2;facedGraphic(art,.65,.64,(i-2)*.67,2.42,.025,t);}
 // Condiments and cup dispenser on the small freestanding wooden island.
 OB(629,1517,648,1524,0,.91,M.oak);B(628.5,1516.5,648.5,1524.5,.91,.98,top);
 for(const ox of [632,637])B(ox,1519,ox+2,1521,.98,1.31,steel);
 B(642,1518,646,1522,.98,1.64,bronze);B(642.3,1517.9,645.7,1518,1.04,1.59,M.glass);
 // Café-side brick pier plaque and square bins remain next to the entry.
 for(const oy of [1458,1467]){
  const [x,z]=W_(723,oy),bin=new THREE.Group();bin.position.set(x,0,z);scene.add(bin);
  box3(bin,.59,.86,.57,0,.43,0,paint(0x8a7b69));box3(bin,.62,.035,.60,0,.88,0,bronze);box3(bin,.24,.004,.15,0,.90,0,bronze);addCollider(x-.32,z-.32,x+.32,z+.32);
 }
 const plaque=mountFace([714,1450],[714,1478],[740,1464],.5,.11);
 const [sc,q]=cvs(300,380);q.fillStyle='#20211e';q.fillRect(0,0,300,380);q.fillStyle='#d6c8a1';q.textAlign='center';q.font='20px Georgia';q.fillText('McCOMBS ATRIUM',150,116);q.fillText('MEDIA WALL',150,148);facedGraphic(plaque,.40,.52,0,1.58,.12,tex(sc));
 for(const ox of [585,630,675,726])for(const oy of [1509,1538])lightO(ox,oy);
 const [lx,lz]=W_(685,1508),light=new THREE.PointLight(0xfff0da,.45,14,1.4);light.position.set(lx,2.9,lz);scene.add(light);
}


// --- west corridor (photos 23, 25, 26): green walls, acoustic panels, 3.332, Frito-Lay glass + doors ---
OB(380,1141,westCorridorWall,1660,0,H,M.wall,{mm:MMC.cba});
OD(westCorridorWall,1365,'e',(OY(1548)-OY(1182))*S,H,H/2,M.green,.008);
const acoustic=(()=>{const [c,x]=cvs(256,256);x.fillStyle='#8f8790';x.fillRect(0,0,256,256);for(let i=0;i<1600;i++){x.fillStyle=['#a79fa8','#7e7680','#c4bcc4','#9b8f84'][i%4];x.fillRect((rnd()*32|0)*8,(rnd()*32|0)*8,8,8)}
  x.fillStyle='rgba(60,50,60,.6)';x.fillRect(0,0,256,3);x.fillRect(0,0,3,256);return tex(c,true)})();
for(const [a,b] of [[1192,1328],[1492,1545]]){const t=acoustic.clone();t.needsUpdate=true;const L=(OY(b)-OY(a))*S;t.repeat.set(L/1.4,1.6);OD(westCorridorWall,(a+b)/2,'e',L,2.3,1.35,std({map:t,roughness:1}),.02)}
doorO(westCorridorWall,1345,'e',{w:1,h:2.2});
OD(westCorridorWall,1356,'e',.3,.3,1.55,new THREE.MeshBasicMaterial({map:plaqueTex('3.332')}),.02);
{const [x_,z_]=W_(westCorridorWall+5,1364),b=new THREE.Mesh(new THREE.BoxGeometry(.5,.85,.45),std({color:0x1f5fbf,roughness:.5}));b.position.set(x_,.425,z_);scene.add(b);addCollider(x_-.27,z_-.25,x_+.27,z_+.25)}
// frosted Frito-Lay glass, double doors 3.328A with sidelight, "Stair 9 / Floor 3"
{const [c,x]=cvs(1024,256);x.fillStyle='#c9cfcf';x.fillRect(0,0,1024,256);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,0,1024,110);x.fillStyle='rgba(255,255,255,.55)';x.font='italic 700 44px Georgia,serif';x.fillText('fritolay',420,120);
 x.fillStyle='#a4743c';x.fillRect(0,0,1024,10);x.fillRect(0,232,1024,24);for(let k=0;k<=4;k++)x.fillRect(k*254,0,10,256);
 OD(westCorridorWall,1412,'e',(OY(1448)-OY(1376))*S,2.5,1.25,std({map:tex(c),roughness:.2,metalness:.1}),.02);}
for(const oy of [1382,1389,1396]){const [x_,z_]=W_(westCorridorWall+7,oy),b=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.8,16),std({color:0xbfc2c0,roughness:.5}));b.position.set(x_,.4,z_);scene.add(b);addCollider(x_-.23,z_-.23,x_+.23,z_+.23)}
{const [c,x]=cvs(512,512);x.fillStyle='#c98f4a';x.fillRect(0,0,512,512);for(let i=0;i<160;i++){x.fillStyle=`rgba(120,70,20,${rnd()*.12})`;x.fillRect(rnd()*512,0,2,512)}
 x.fillStyle='#a4743c';x.fillRect(0,0,512,24);x.fillRect(252,0,8,512);x.fillStyle='#111';x.fillRect(70,90,110,300);x.fillRect(330,90,110,300);x.fillStyle='#6b5a4a';x.fillRect(80,100,90,280);x.fillRect(340,100,90,280);
 x.fillStyle='#2a2a2a';x.fillRect(232,230,14,60);x.fillRect(266,230,14,60);x.fillStyle='#3b3b3b';x.fillRect(160,40,190,26);
 OD(westCorridorWall,1461,'e',(OY(1472)-OY(1450))*S,2.4,1.2,std({map:tex(c),roughness:.55}),.02);}
{const [c,x]=cvs(256,256);x.fillStyle='#4a3a2c';x.fillRect(0,0,256,256);x.fillStyle='#e6e8e8';x.fillRect(0,100,256,70);x.fillStyle='#bf5700';x.font='500 14px Georgia,serif';x.fillText('McCombs School of Business',14,128);
 x.fillStyle='#333';x.font='700 12px Rubik,sans-serif';x.fillText('FRITO LAY STUDENT LEADERSHIP CENTER',8,156);x.fillStyle='#a4743c';x.fillRect(0,0,256,10);x.fillRect(0,0,10,256);x.fillRect(246,0,10,256);
 OD(westCorridorWall,1482,'e',(OY(1490)-OY(1474))*S,2.4,1.2,new THREE.MeshBasicMaterial({map:tex(c)}),.02);}
OD(westCorridorWall,1497,'e',.4,.3,2.05,new THREE.MeshBasicMaterial({map:(()=>{const [c,x]=cvs(160,120);x.fillStyle='#f4f2ee';x.fillRect(0,0,160,120);x.fillStyle='#222';x.font='500 26px Rubik,sans-serif';x.fillText('STAIR 9',24,52);x.fillText('Floor 3',24,90);return tex(c)})()}),.025);
// IMG_8934: oak Stair 9 doors with square vision panels and push bars.
{
 const x=583.5,face=1548,back=1552;
 const half=(.95*2+.03+.14)*.5176/S/2;
 const left=x-half,right=x+half;
 OB(westCorridorWall,face,left,back,0,H,M.green,{mm:MMC.cba});
 OB(right,face,loungeColumnFace,back,0,H,M.green,{mm:MMC.cba});
 OB(left,face,right,back,2.32,H,M.green,{collide:false});
 OB(westCorridorWall,back,loungeColumnFace,1660,0,H,M.wall,{mm:MMC.cba});
 const entry=mountFace([left,face],[right,face],[x,1535]);
 const doors=restroomDesign.hallwayFixtures.stairDoubleDoor(9);
 entry.add(doors);
 box3(doors,.017,1.09,.026,.044,1.67,.054,M.frame);
 addCollider(...W_(left,face-.55),...W_(right,face+.40));
 for(const [a,b] of [[westCorridorWall,left],[right,loungeColumnFace]]){
  OB(a,face-.22,b,face,0,.13,restroomDesign.hallwayFixtures.oak,{cam:false,collide:false});
 }
 OD(left-2.3,face,'n',.15,.29,1.48,new THREE.MeshBasicMaterial({map:plaqueTex('Stair 9','Floor 3')}),.023);
 exitBox(x,face-.9,Math.PI/2,2.85);
}
{
 const cabinet=mountFace([loungeColumnFace+4,cafeReturnStart-8],[loungeColumnFace+4,cafeReturnStart],[westCorridorCenter,cafeReturnStart-4]);
 cabinet.name='Microwave and oak cabinet at the café wall end';
 const wood=restroomDesign.hallwayFixtures.oak;
 const metal=std({color:0xa6aba9,roughness:.3,metalness:.35});
 const window=std({color:0x252c30,roughness:.27});
 box3(cabinet,.73,.86,.57,0,.47,0,wood);
 box3(cabinet,.76,.045,.6,0,.91,0,wood);
 for(const side of [-1,1])box3(cabinet,.044,.2,.58,side*.353,.99,0,wood);
 box3(cabinet,.62,.36,.024,0,.44,.294,wood);
 box3(cabinet,.038,.038,.035,.244,.49,.317,metal);
 box3(cabinet,.60,.32,.43,0,1.101,.012,metal);
 box3(cabinet,.40,.235,.017,-.078,1.101,.234,M.black);
 box3(cabinet,.351,.178,.009,-.083,1.104,.246,window);
 box3(cabinet,.028,.193,.035,.139,1.104,.254,metal);
 box3(cabinet,.094,.232,.014,.226,1.104,.235,M.black);
 box3(cabinet,.058,.023,.012,.226,1.172,.247,M.light);
 const dial=new THREE.Mesh(new THREE.CylinderGeometry(.033,.033,.019,16),metal);
 dial.rotation.x=Math.PI/2;dial.position.set(.226,1.052,.254);cabinet.add(dial);
 addCollider(...W_(loungeColumnFace+.8,cafeReturnStart-8),...W_(loungeColumnBack-.8,cafeReturnStart));
}
// Two laminate tables and the mixed chairs along the café side of the nook.
{
 const [c,grain]=cvs(256,256);
 grain.fillStyle='#a86750';grain.fillRect(0,0,256,256);
 for(let i=0;i<2200;i++){
  grain.fillStyle=i%2?'rgba(248,198,171,.17)':'rgba(89,44,33,.13)';
  grain.fillRect(rnd()*256,rnd()*256,3+rnd()*48,1+rnd()*5);
 }
 const laminate=std({map:tex(c),roughness:.62}),tube=M.black;
 const oak=restroomDesign.hallwayFixtures.oak;
 const woven=std({map:acoustic, color:0x81796d,roughness:.97});
 const paper=std({color:0xe8dcc3,roughness:.86});
 for(const [ox,oz,w,d,roll] of [[589,1514,.66,1.06,true],[587.7,1527,1.12,.63,false]]){
  const [x,z]=W_(ox,oz),table=new THREE.Group();
  table.name='Stair 9 nook · reddish laminate table';
  table.position.set(x,0,z);scene.add(table);
  box3(table,w,.028,d,0,.744,0,laminate);
  box3(table,w+.013,.024,d+.013,0,.722,0,tube);
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.69,10),tube);
  post.position.y=.35;table.add(post);
  box3(table,w*.69,.038,.044,0,.035,0,tube);
  box3(table,.044,.038,d*.70,0,.035,0,tube);
  addCollider(x-w/2,z-d/2,x+w/2,z+d/2);
  if(roll){
   const towel=new THREE.Mesh(new THREE.CylinderGeometry(.091,.091,.23,22),paper);
   towel.position.set(.08,.873,.11);table.add(towel);
   const core=new THREE.Mesh(new THREE.CircleGeometry(.025,20),std({color:0x7b6554}));
   core.rotation.x=-Math.PI/2;core.position.set(.08,.989,.11);table.add(core);
   const loose=box3(table,.075,.185,.002,.145,.83,.11,paper);
   loose.rotation.z=-.35;
  }
 }
 for(const [ox,oz,angle,cloth] of [[589,1503,0,false],[578.7,1515,Math.PI/2,true],
   [576.8,1528,Math.PI/2,true],[586.5,1535,Math.PI,true]]){
  const [x,z]=W_(ox,oz),chair=new THREE.Group();
  chair.name=cloth?'Stair 9 nook · fabric-back chair':'Stair 9 nook · oak-back chair';
  chair.position.set(x,0,z);chair.rotation.y=angle;scene.add(chair);
  box3(chair,.45,.04,.43,0,.45,0,oak);
  const back=box3(chair,.43,.35,cloth?.06:.036,0,.69,-.22,cloth?woven:oak);
  back.rotation.x=-.10;
  for(const side of [-1,1]){
   for(const z of [-.18,.17])box3(chair,.027,.43,.027,side*.20,.225,z,tube);
   box3(chair,.029,.17,.029,side*.22,.55,.12,tube);
   box3(chair,.032,.032,.35,side*.22,.633,-.035,tube);
   box3(chair,.025,.30,.025,side*.20,.57,-.213,tube);
  }
  addCollider(x-.23,z-.23,x+.23,z+.23);
 }
}
// cream tube pendants hanging across the west corridor
{const tm=std({color:0xeae2cf,roughness:.5,emissive:0x6a5f48});const [x1]=W_(westCorridorWall+2,1200),[x2]=W_(loungeColumnFace,1200);
 for(let oy=1200;oy<=1535;oy+=34){const [,z]=W_(westCorridorCenter,oy),t=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,x2-x1-.3,12),tm);t.rotation.z=Math.PI/2;t.position.set((x1+x2)/2,2.75,z);scene.add(t);
   for(const xx of [x1+.6,x2-.6]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,H-2.75,4),M.steel);r.position.set(xx,(H+2.75)/2,z);scene.add(r)}}
 const [lx,lz]=W_(westCorridorCenter,1400),l=new THREE.PointLight(0xfff4e2,.35,16,1.4);l.position.set(lx,H-.5,lz);scene.add(l);}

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
 // Vending 3.308. Two beverage machines face two snack machines across the aisle.
 {
  const casework=std({color:0x24282e,roughness:.48});
  const trim=std({color:0x858a8a,roughness:.5,metalness:.18});
  const blueScreen=new THREE.MeshBasicMaterial({color:0x83bbf9});
  for(const [x,dir,kind] of [[944,1,'SNACKS'],[981,-1,'PEPSI']]){
   const [c,p]=cvs(256,480);
   p.fillStyle=kind==='PEPSI'?'#c3dff0':'#a7bbce';p.fillRect(0,0,256,480);
   p.fillStyle='#252b33';p.fillRect(0,0,256,37);p.fillRect(0,408,256,72);
   for(let row=0;row<6;row++){
    for(let col=0;col<7;col++){
     const x=12+col*34,y=48+row*57;
     p.fillStyle=['#294e96','#32684e','#deaa45','#ac4744','#5c86a7'][(row*2+col)%5];
     p.fillRect(x,y,21,42);
     p.fillStyle='#dfebee';p.fillRect(x+4,y+4,13,9);
    }
    p.fillStyle='#f1f5f4';p.fillRect(6,93+row*57,244,3);
   }
   p.fillStyle='#f3f3ee';p.font='bold 48px Arial';p.textAlign='center';p.fillText(kind,128,458,217);
   const map=tex(c);
   for(const z of [1110,1124]){
    const g=mountFace([x,z-1],[x,z+1],[x+dir*10,z]);
    g.name=kind+' vending machine in 3.308';
    box3(g,1.13,1.93,.80,0,.965,0,casework);
    facedGraphic(g,.84,1.81,-.095,.965,.407,map);
    box3(g,.171,1.86,.025,.459,.965,.412,trim);
    box3(g,.115,.147,.04,.459,1.25,.438,M.black);
    box3(g,.071,.046,.012,.459,1.276,.461,blueScreen);
    box3(g,.112,.085,.032,.459,.63,.441,M.black);
    const [wx,wz]=W_(x,z);addCollider(wx-.40,wz-.565,wx+.40,wz+.565);
   }
  }
  OB(958,1100,965,1103,0,H,M.wall);
  const rack=mountFace([943,1133],[943,1138],[960,1135]);
  for(const x of [-.26,.26])box3(rack,.031,1.28,.035,x,.67,0,trim);
  for(const y of [.25,.53,.81,1.09])box3(rack,.52,.033,.19,0,y,.06,trim);
  OD(985,1141,'s',.16,.25,1.53,new THREE.MeshBasicMaterial({map:plaqueTex('3.308','Vending')}),.023);
 }
 // Preserve the recessed opening; campus installs the shared Level 4 door and controls.
 {const cx=1055,ow=11.5;
  OB(1040,1116,cx-ow/2,1118,0,H,M.wall);OB(cx+ow/2,1116,1070,1118,0,H,M.wall);OB(cx-ow/2,1116,cx+ow/2,1118,2.2,H,M.wall,{collide:false});
  addCollider(X(OX(cx-ow/2)),Z(OY(1116)),X(OX(cx+ow/2)),Z(OY(1118)));
  mmRects.push([1040,1088,1070,1116,'#4a433d']);
 }
 OD(1082,1141,'s',.14,.14,1.6,new THREE.MeshBasicMaterial({map:plaqueTex('3')}),.02);
 for(const ox of [1045,1068]){const [x_,z_]=W_(ox,1130),d=new THREE.Mesh(new THREE.CircleGeometry(.09,16),M.light);d.rotation.x=Math.PI/2;d.position.set(x_,2.55,z_);scene.add(d)}
 for(const [ox,col] of [[1095,0xc2c6c4],[1101,0x1f4fa0]]){const [bx,bz]=W_(ox,1146),b=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.8,18),std({color:col,roughness:.5}));b.position.set(bx,.4,bz);scene.add(b);addCollider(bx-.25,bz-.25,bx+.25,bz+.25)}
 // IMG_501: solid oak double doors, with seating and a screen toward the atrium.
 {
  const door=mountFace([1047,1184],[1049,1184],[1048,1160],.5,.063);
  door.name='CBA Events Room · 3.304 · double oak entrance';
  const oak=restroomDesign.hallwayFixtures.oak;
  const brass=std({color:0x817050,roughness:.36,metalness:.53});
  const width=eventsDoorWidth,height=eventsDoorHeight;
  for(const side of [-1,1]){
   box3(door,.066,height+.06,.09,side*(width/2+.033),(height+.06)/2,.02,M.frame);
   box3(door,width/2-.012,height-.018,.054,side*width/4,(height+.018)/2,0,oak);
   for(const y of [.20,1.03,1.92])box3(door,.032,.085,.029,side*(width/2-.022),y,.035,M.frame);
  }
  box3(door,width+.132,.061,.09,0,height+.029,.02,M.frame);
  box3(door,.029,height,.029,0,height/2,.031,M.frame);
  box3(door,.05,.11,.034,.10,1.012,.046,brass);
  box3(door,.14,.032,.052,.15,1.01,.08,brass);

  const [letters,ink]=cvs(1200,156);
  ink.fillStyle='#171716';ink.textAlign='center';ink.textBaseline='middle';
  ink.font='bold 124px Georgia';ink.fillText('CBA EVENTS ROOM',600,78,1110);
  OD(eventsDoorX,1182,'n',2.82,.37,2.53,new THREE.MeshBasicMaterial({map:tex(letters),transparent:true}),.024);
  OD(1031,1182,'n',.21,.30,1.48,new THREE.MeshBasicMaterial({map:plaqueTex('CBA EVENTS ROOM','3.304')}),.025);

  const tv=mountFace([1019,1182],[1021,1182],[1020,1160],.5,.10);
  tv.name='Wall TV beside the CBA Events Room';
  box3(tv,.25,.23,.17,0,2.51,-.013,M.frame);
  const screen=new THREE.Group();screen.position.set(0,2.51,.13);screen.rotation.x=.12;tv.add(screen);
  box3(screen,1.03,.62,.052,0,0,0,M.black);
  box3(screen,.982,.567,.012,0,0,.029,std({color:0x202328,roughness:.18,metalness:.20}));

  const cushion=std({color:0x63958c,roughness:.66});
  for(const x of [1009,1024]){
   const bench=mountFace([x-1,1182],[x+1,1182],[x,1160],.5,.27);
   bench.name='Teal bench beside the CBA Events Room';
   box3(bench,1.31,.086,.47,0,.387,0,oak);
   box3(bench,1.22,.054,.44,0,.454,0,cushion);
   for(const side of [-1,1])box3(bench,.065,.43,.48,side*.62,.215,0,oak);
   addCollider(...W_(x-6.8,1176.6),...W_(x+6.8,1181.8));
  }
 }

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
  [[718,1188,1000,1500],'CBA atrium · 3.400'],[[cafeIslandX(611),1419,cafeIslandX(676),1467],"O's Campus Café · 3.318"],[[loungeColumnBack,1478,712,1548],"O's Campus Café · 3.318"],[[loungeColumnFace,1188,712,1478],'CBA lounge · 3.328'],[[westCorridorWall,1182,loungeColumnFace,1548],'West corridor · Frito-Lay Center'],
  [[1136,1158,1259,1182],'Global Sustainability Leadership Institute'],[[940,1100,985,1141],'Vending · 3.308'],[[1030,1118,1080,1141],'CBA elevator'],
  [[westCorridorWall,1141,1305,1190],'CBA · south corridor'],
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
  '3104':{...RM('Classroom 3.104','GSB',[classroom104X,924],'3.104','The 3.104 door is'),beacon:[classroom104X,classroomFront]},
  '3106':{...RM('Classroom 3.106','GSB',[classroom106X,924],'3.106','The 3.106 door is'),beacon:[classroom106X,classroomFront]},
  '3102':RM('GSB 3.102','Room by the elevators',[866,1046],'3.102','The 3.102 door is'),
  '3108':RM('GSB 3.108','Room by the restrooms',[1025,1002],'3.108','The 3.108 door is'),
  '3114':RM('GSB 3.114 · Electrical','Double doors beside the women’s restroom',[1290,1026],'3.114','The electrical doors are'),
  '3116':RM('GSB 3.116','Room by the restrooms',[1289,1048],'3.116','The 3.116 door is'),
  'elevator':RM('GSB elevators','3.1EA · 3.1EB',[945,976],'ELEV','The elevators are'),
  'restroom':RM('Men’s restroom','GSB · near Stair 1',[1030,1000],'WC','The men’s restroom is'),
  'women':RM('Women’s restroom','GSB · at the end of the escalator wall',[1291,998],'WC','The women’s restroom is'),
  '3358':RM('Stair 8','CBA 3.358 · south corridor',[stair8X,1156],'3.358','The Stair 8 doors are'),
  '3308':RM('Vending','CBA 3.308 · Pepsi machines',[962,1150],'3.308','The vending machines are'),
  'cbaelevator':RM('CBA elevator','CBA',[1055,1150],'ELEV','The CBA elevator is'),
  'schwab':RM('Financial Education and Research Center','Charles Schwab Financial Planning Lab · GSB 3.120',[1375,1040],'3.120','The 3.120 door is'),
  '3303':RM('Global Sustainability Leadership Institute','CBA 3.303',[1239.5,1168],'3.303','The institute door is'),
  '3304':RM('CBA Events Room','CBA 3.304',[1048,1172],'3.304','The Events Room doors are'),
  '3400':RM('CBA Atrium','CBA 3.400',[856,1215],'3.400','The atrium is'),
  '3318':RM("O's Campus Café",'CBA 3.318 · off the atrium',[686,1510],"O'S","O's counter is"),
  '3328a':RM('Frito Lay Student Leadership Center','CBA 3.328A',[westCorridorWall+11,1461],'3.328A','The Frito-Lay doors are'),
  '3332':RM('CBA 3.332','Office suite',[westCorridorWall+11,1345],'3.332','The 3.332 door is'),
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
  'stair8':'3358','atrium':'3400','eventsroom':'3304','events':'3304','lounge':'3328','fritolay':'3328a','fritolaycenter':'3328a','studentleadershipcenter':'3328a','os':'3318','oscafe':'3318','cafe':'3318','campuscafe':'3318','ocampuscafe':'3318','coffee':'3318','food':'3318','3328ab':'3328','northexit':'exit','north':'exit','outside':'exit','northentrance':'exit','gsli':'3303','vending':'3308','pepsi':'3308','planninglab':'schwab','ferc':'schwab','sustainability':'3303','globalsustainability':'3303','sustainabilityinstitute':'3303','activelearning':'3128','activelearningclassroom':'3128','corporaterelations':'3126','foundationrelations':'3126','salemcenterforpolicy':'3124','policy':'3124','ticker':'3124','stockticker':'3124','bathroom':'restroom','toilet':'restroom','printing':'3136','printer':'3136','copies':'3136','mbalounge':'3142','mslounge':'3142','eventroom':'3304','cbaeventsroom':'3304','courtyard':'3400','snacks':'3308','sodamachine':'3308','drinks':'3308','escalators':'escalator','bloomberg':'schwab','bloombergs':'schwab','bloombergterminal':'schwab','bloombergterminals':'schwab','terminal':'schwab','terminals':'schwab','financialeducation':'schwab','financialeducationandresearchcenter':'schwab','financiallab':'schwab','copycenter':'3136','utcopycenter':'3136','documentsolutions':'3136','helpdesk':'3132','swat':'3132','avhelpdesk':'3132','technologysolutions':'3132','technologyservices':'3132','reservations':'3132','computerservices':'3132','3140':'3140','westexit':'westentrance','west':'westentrance','collaborationcenter':'3142','mslounge':'3142','studentlounge':'3142'};
for(const [k,v] of Object.entries(ALIAS))ROOM_DB[k]=ROOM_DB[v];
const NODES=[[862,946],[868,1000],[868,1060],[868,1110],[868,1162],[700,1162],[stair8X,1162],[1000,1162],[1150,1162],[1290,1162],[1290,1110],[1290,1040],[1296,1046],[1323,1047],[1348,1038],[1364,1038],[1375,1038],[1290,975],[950,935],[984,975],[984,999],[1015,1000],[1100,938],[1200,938],[1220,915],[1300,945],[1380,893],[1408,855],[1126,880],[1126,760],[1127,700],[1127,625],[1133,615],[1080,575],[1033,575],[1000,567],[922,567],[922,538],[840,575],[781,600],[781,700],[781,800],[785,845],[810,858],[855,900],[westCorridorCenter,1162],[westCorridorCenter,1250],[westCorridorCenter,1350],[westCorridorCenter,1450],[westCorridorCenter-10,1520],[cafeIslandX(595),1440],[cafeIslandX(643),1479],[696,1440],[695,1235],[663,1200],[668,1164],[668,1186],[673,1225],[635,1300],[730,1235],[730,1405],[856,1200],[856,1300],[800,1420],[920,1420],[995,1162],[1150,1160],[1283,1162],[1060,1150],[962,1150],[westCorridorCenter,1216],[loungeColumnFace,1216],[620,1216],[cafeIslandX(595),1412],[696,1412],[595,1473],[626,1473],[595,1479],[696,1479],[692,1508],[727,1474],[727,1508],[704,1508],[686,1510],[655,1510],[629,1508],[626,1509]].map(([a,b])=>W_(a,b));
const ENTRANCES=[
  {id:'ferc',name:'FERC · Financial Education and Research Center',pos:[1369,1034],look:[1375,1049]},
  {id:'north',name:'GSB north entrance · by Salem Center',outdoor:true,pos:[1405,858],look:[1290,960]},
  {id:'west',name:'GSB west entrance',outdoor:true,pos:[921.5,537],look:[921.5,620]},
  {id:'hall',name:'GSB escalator hallway · photo spot',pos:[1265,945],look:[900,945]},
  {id:'cba',name:'CBA south corridor · from the CBA side',pos:[1000,1162],look:[868,1162]},
  {id:'south-corridor',name:'CBA south corridor · Stair 8 end',pos:[westCorridorCenter,1172],look:[stair8X,1143]},
  {id:'cafe-island',name:'O’s Café · lounge side of the island',pos:[cafeIslandX(595),1412],look:[cafeIslandX(636),1430]},
  {id:'cafe',name:'O’s Café · atrium entrance',pos:[727,1480],look:[727,1532]},
  {id:'atrium',name:'CBA atrium · by the lounge',pos:[856,1440],look:[856,1200]},
];
return {scene,H,colliders,segs,camBlockers,finishAtriumGroundFloor,point:p=>W_(...p),
  cbaElevatorMount:{pos:W_(1055,1118),rotation:0,edges:[W_(1040,1118),W_(1070,1118)],height:2.2},zoneAt,ROOM_DB,
  mapPlan:level3Plan(p=>W_(...p),{westCorridorWall,loungeColumnFace,loungeColumnBack,loungeRoom,
    loungeEntry:[...loungeDoorReturn,[loungeFront.east,plazaReturn[0][1]]],
    overlookExtension:[...plazaReturn,[plazaOverlookX,plazaSouthWallZ],[plazaSurveyEdgeX,plazaSouthWallZ],[plazaSurveyEdgeX,plazaJointZ]]}),
  NODES,ENTRANCES,floor,floorShape:shape,ceiling,ceilingShape,courtFurniture,
  animate(dt, time, position){updateLobby(dt);},
  bounds:[[X(BOUNDS.x1),Z(BOUNDS.y1)],[X(BOUNDS.x2),Z(BOUNDS.y2)]],
  footprint:sharedPlaza?[floorOutline.map(([x,z])=>[X(x),Z(z)])]:undefined,
  banks:{gsb:W_(934.25,988),cba:W_(1055,1118)},
  gsbDoors:[W_(913.5,988),W_(955,988)],elevatorFace:[W_(893,988),W_(975,988)],
  plazaVoid:[X(VOID[0]),Z(VOID[1]),X(VOID[2]),Z(VOID[3])],plazaWindow:plazaReturn.map(point=>W_(...point)).flat(),
  plazaLobbySurveyX:X(OX(plazaSurveyEdgeX)),
  plazaSouthWall:{
    face:[W_(plazaSouthWallX,plazaSouthWallZ),W_(plazaSouthWallEnd,plazaSouthWallZ)],
    fascia:[[X(OX(plazaSouthWallX)),Z(OY(plazaSouthWallZ)-plazaFasciaDepth)],
      [X(VOID[2]),Z(OY(plazaSouthWallZ)-plazaFasciaDepth)]],
    fasciaHeight:plazaFasciaHeight,
  },
  ...level3Registration,cbaJunction:W_(1290,1162),cbaHallStart:W_(1290,970)};
}
