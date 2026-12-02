// Level 6 architecture and room directory from the sixth-floor plan and walkthroughs.
// Campus owns navigation, input, the shared atrium shell and the escalator flights.
async function buildLevel6(ANISO, reference) {
const scene=new THREE.Group();
const S=.045,H=2.75; // meters per pixel in the CBA floor plan
const X=m=>(m-770)*S,Z=m=>(m-480)*S;
const point=([x,z])=>[X(x),Z(z)];

// The CBA North walkway was measured on its own plan.
const walkwayScale=.644;
const wu=u=>8+(u-1660)*walkwayScale,wv=v=>525+(v-375)*walkwayScale;

// ---------- helpers ----------
let seed=11;
const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function tex(c,rep){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=ANISO;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
const std=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
const EGG='#e6d09c',EGG_HEX=0xe6d09c; // eggshell wall paint (photos)
const stdS=(hex,o={})=>{const m=std(Object.assign({color:hex},o));m.color.convertSRGBToLinear();return m};
const colliders=[], camBlockers=[], segs=[];
function addCollider(x1,z1,x2,z2){colliders.push({minX:Math.min(x1,x2),maxX:Math.max(x1,x2),minZ:Math.min(z1,z2),maxZ:Math.max(z1,z2)})}
function boxM(x1,z1,x2,z2,y0,y1,mat,o={}){ // meters
  const m=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2-x1),y1-y0,Math.abs(z2-z1)),mat);
  m.position.set((x1+x2)/2,(y0+y1)/2,(z1+z2)/2);scene.add(m);
  if(o.collide!==false)addCollider(x1,z1,x2,z2);
  if(o.cam!==false)camBlockers.push(m);
  return m;
}
const box=(a,b,c,d,y0,y1,mat,o)=>boxM(X(a),Z(b),X(c),Z(d),y0,y1,mat,o);
const DIR={s:{r:0,n:[0,1]},n:{r:Math.PI,n:[0,-1]},e:{r:Math.PI/2,n:[1,0]},w:{r:-Math.PI/2,n:[-1,0]}};
function decalM(x,z,dir,w,h,yc,mat,off=0.012){
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  const d=DIR[dir];p.position.set(x+d.n[0]*off,yc,z+d.n[1]*off);p.rotation.y=d.r;scene.add(p);return p;
}
const decal=(mx,my,dir,w,h,yc,mat,off)=>decalM(X(mx),Z(my),dir,w,h,yc,mat,off);
function fitText(ctx,txt,max,size,weight,family){let s=size;do{ctx.font=`${weight} ${s}px ${family}`;s-=2}while(ctx.measureText(txt).width>max&&s>10);}
const SIGNF='"Barlow Condensed",sans-serif', UIF='Rubik,sans-serif';
const inR=(r,x,y)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];

// ---------- textures (from the photos) ----------
// glossy speckled vinyl tile, 12" squares
const [fc,fx]=cvs(512,512);
for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=226+rnd()*10|0;fx.fillStyle=`rgb(${v},${v},${v-2})`;fx.fillRect(i*128,j*128,128,128)}
for(let i=0;i<9000;i++){const g=120+rnd()*90|0;fx.fillStyle=`rgba(${g},${g},${g},${.25+rnd()*.5})`;const s=.8+rnd()*2.2;fx.fillRect(rnd()*512,rnd()*512,s,s*(.5+rnd()))}
fx.fillStyle='rgba(150,150,145,.55)';for(let p=0;p<=512;p+=128){fx.fillRect(p-1,0,2,512);fx.fillRect(0,p-1,512,2)}
const vctTex=tex(fc,true);vctTex.repeat.set(1/1.22,1/1.22);
// taupe loop carpet
const [kc,kx]=cvs(256,256);kx.fillStyle='#9d9287';kx.fillRect(0,0,256,256);
for(let i=0;i<14000;i++){const g=rnd();kx.fillStyle=g<.5?'rgba(70,62,56,.35)':g<.8?'rgba(200,190,178,.35)':'rgba(120,96,86,.3)';kx.fillRect(rnd()*256,rnd()*256,1.4,1.4)}
const carpetTex=tex(kc,true);carpetTex.repeat.set(1/1.4,1/1.4);
// walkway: dark speckled terrazzo with divider strips, polished (video)
const [dc,dx]=cvs(512,512);dx.fillStyle='#3b312d';dx.fillRect(0,0,512,512);
for(let i=0;i<900;i++){dx.fillStyle=`rgba(${58+rnd()*20|0},${48+rnd()*16|0},${44+rnd()*14|0},.3)`;dx.beginPath();dx.arc(rnd()*512,rnd()*512,3+rnd()*9,0,7);dx.fill()}
const dchips=['#857d76','#5f5650','#2a2422','#5a4c43','#4a413c','#221d1b','#6e655e','#9a928a'];
for(let i=0;i<22000;i++){dx.fillStyle=dchips[rnd()*dchips.length|0];const z=.35+rnd()*.9;dx.fillRect(rnd()*512,rnd()*512,z,z*(.6+rnd()*.8))}
dx.fillStyle='rgba(120,112,104,.5)';dx.fillRect(0,0,512,1);
const dterrTex=tex(dc,true);dterrTex.repeat.set(1/1.7,1/1.7);
// 2'×4' acoustic ceiling tiles
const [cc,cx]=cvs(256,512);cx.fillStyle='#efede8';cx.fillRect(0,0,256,512);
for(let i=0;i<5200;i++){cx.fillStyle=`rgba(110,104,96,${.12+rnd()*.3})`;const s=.8+rnd()*1.8;cx.fillRect(rnd()*256,rnd()*512,s,s)}
cx.fillStyle='#d2cec6';cx.fillRect(0,0,4,512);cx.fillRect(0,0,256,4);
const ceilTex=tex(cc,true);ceilTex.repeat.set(1/0.61,1/1.22);
// painted walls with a black rubber base (cream wing) and a fabric-wrapped panel wall with a brown base (suite)
function wallTex(top,base,noise){
  const [c,x]=cvs(64,512);x.fillStyle=top;x.fillRect(0,0,64,512);
  if(noise)for(let i=0;i<900;i++){x.fillStyle=`rgba(0,0,0,${rnd()*.05})`;x.fillRect(rnd()*64,rnd()*512,1,1)}
  const g=x.createLinearGradient(0,0,0,480);g.addColorStop(0,'rgba(255,255,255,.05)');g.addColorStop(1,'rgba(0,0,0,.03)');x.fillStyle=g;x.fillRect(0,0,64,480);
  x.fillStyle=base;x.fillRect(0,512-19,64,19);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,512-19,64,1);
  return tex(c);
}
// door leaves: oak with cathedral grain in black hollow-metal frames, like 6.492
function doorTex(kind){
  const [c,x]=cvs(256,512);
  const frame=kind==='suite'?'#3b2c25':'#17181a';
  x.fillStyle=frame;x.fillRect(0,0,256,512);
  const lx=14,ly=14,lw=228,lh=498;
  if(kind==='stair9'||kind==='paleOak'||kind==='paleVision'){
    x.fillStyle='#d8c6a0';x.fillRect(lx,ly,lw,lh);
    x.save();x.beginPath();x.rect(lx,ly,lw,lh);x.clip();
    for(let u=14;u<242;u+=3){
      x.strokeStyle=u%2?'rgba(118,88,54,.13)':'rgba(249,234,191,.26)';
      x.lineWidth=1.45;x.beginPath();x.moveTo(u,ly);
      for(let v=24;v<=512;v+=12)x.lineTo(u+2.8*Math.sin(v*.015+u*.09),v);
      x.stroke();
    }
    x.restore();
    if(kind!=='stair9'){
      const vision=kind==='paleVision', latch=vision?212:45;
      x.fillStyle='#4c4134';x.beginPath();x.arc(latch,231,6,0,Math.PI*2);x.fill();
      x.beginPath();x.arc(latch,270,8,0,Math.PI*2);x.fill();
      x.fillRect(vision?186:43,266,27,7);
      if(vision){
        x.fillStyle='#28292a';x.fillRect(151,78,31,169);
        const pane=x.createLinearGradient(157,83,176,240);
        pane.addColorStop(0,'#93a1a6');pane.addColorStop(.38,'#f5f4ed');pane.addColorStop(1,'#c5cdcb');
        x.fillStyle=pane;x.fillRect(157,84,19,157);
        x.fillStyle='#f3f2eb';x.fillRect(34,61,57,73);
        x.fillStyle='#33435c';x.beginPath();x.arc(62,83,8,0,Math.PI*2);x.fill();
        x.fillStyle='#f3f2eb';x.fillRect(58,82,8,2);
        x.fillStyle='#92968f';for(const y of [105,112,119])x.fillRect(43,y,36,2);
      }
      return tex(c);
    }
    x.fillStyle='#28292a';x.fillRect(65,115,86,79);
    const opening=x.createLinearGradient(70,121,145,189);
    opening.addColorStop(0,'#e1e6e5');opening.addColorStop(.5,'#fafaf3');opening.addColorStop(1,'#c7cecd');
    x.fillStyle=opening;x.fillRect(72,122,72,65);
    x.fillStyle='rgba(255,255,255,.5)';x.fillRect(78,126,7,56);
    return tex(c);
  }
  if(kind==='steel'||kind==='plain'){x.fillStyle=kind==='steel'?'#8c9196':'#e9e5dc';x.fillRect(lx,ly,lw,lh);
    if(kind==='steel'){x.fillStyle='#2a2e33';x.fillRect(150,60,40,150);x.fillStyle='#9fb3bd';x.fillRect(155,65,30,140)}}
  else if(kind==='elev'){
    const g=x.createLinearGradient(lx,0,lx+lw,0);g.addColorStop(0,'#a9adb1');g.addColorStop(.5,'#d9dcdf');g.addColorStop(1,'#a2a6aa');
    x.fillStyle=g;x.fillRect(lx,ly,lw,lh);for(let i=0;i<180;i++){x.fillStyle=`rgba(255,255,255,${rnd()*.12})`;x.fillRect(lx,ly+rnd()*lh,lw,1)}
    x.fillStyle='#55595e';x.fillRect(127,ly,3,lh);
  }else{
    const base=kind==='suite'?[196,132,58]:kind==='tan'?[190,172,112]:(kind==='yellow'||kind==='yellowwin')?[222,186,72]:[214,168,118];
    x.fillStyle=`rgb(${base})`;x.fillRect(lx,ly,lw,lh);
    for(let i=0;i<260;i++){const xx=lx+rnd()*lw;x.fillStyle=`rgba(120,70,30,${.05+rnd()*.12})`;x.fillRect(xx,ly,1+rnd()*1.5,lh)}
    if(kind==='oak'){x.lineWidth=1.6;for(let k=0;k<3;k++){const cxk=lx+40+k*76;for(let j=0;j<9;j++){x.strokeStyle=`rgba(140,85,40,${.25+rnd()*.2})`;x.beginPath();const y0=60+j*52+rnd()*10;x.moveTo(cxk-22,y0+50);x.quadraticCurveTo(cxk,y0-30,cxk+22,y0+50);x.stroke()}}}
    else{const g=x.createLinearGradient(lx,0,lx+lw,0);g.addColorStop(0,'rgba(255,255,255,.06)');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.08)');x.fillStyle=g;x.fillRect(lx,ly,lw,lh)}
  }
  if(kind==='double'){ // pair of oak fire doors with push bars and small windows
    x.fillStyle='#17181a';x.fillRect(0,0,256,512);
    for(const ox of [12,132]){x.fillStyle='rgb(206,176,130)';x.fillRect(ox,12,112,500);
      for(let i=0;i<80;i++){x.fillStyle=`rgba(140,100,60,${.05+rnd()*.1})`;x.fillRect(ox+rnd()*112,12,1+rnd(),500)}
      x.fillStyle='#202224';x.fillRect(ox+38,70,38,38);x.fillStyle='#e8ecee';x.fillRect(ox+42,74,30,30);
      x.fillStyle='#2a2a2a';x.fillRect(ox+8,262,96,10);x.fillRect(ox+8,256,6,22);x.fillRect(ox+90,256,6,22)}
    return tex(c)}
  if(kind==='oakwin'){ // honey-oak door with a narrow vision window on the latch side, dark frame (6.402, photo)
    x.fillStyle='#17181a';x.fillRect(0,0,256,512);x.fillStyle='rgb(214,146,70)';x.fillRect(14,14,228,498);
    for(let i=0;i<220;i++){x.fillStyle=`rgba(150,80,30,${.04+rnd()*.08})`;x.fillRect(14+rnd()*228,14,1+rnd()*1.5,498)}
    x.fillStyle='#8a5a2a';x.fillRect(66,110,58,200);const g=x.createLinearGradient(0,114,0,306);g.addColorStop(0,'#b8c2c6');g.addColorStop(1,'#8f9aa0');x.fillStyle=g;x.fillRect(70,114,50,192);
    x.fillStyle='#5a4a3a';x.beginPath();x.arc(36,330,6,0,7);x.fill();x.fillRect(32,326,30,8);
    return tex(c)}
  if(kind==='yellowwin'){x.fillStyle='#2a2e33';x.fillRect(146,56,50,184);x.fillStyle='#8fa1a9';x.fillRect(152,62,38,172);x.fillStyle='rgba(255,255,255,.25)';x.fillRect(154,64,10,80)}
  if(kind!=='elev'){
    const hw=kind==='suite'?'#c9a45a':'#6f5a3c';
    x.fillStyle=hw;x.beginPath();x.arc(46,236,7,0,7);x.fill();
    x.beginPath();x.arc(46,272,9,0,7);x.fill();x.fillRect(42,266,46,11);
  }
  return tex(c);
}
// ADA room plaque: black upper panel with the number, grey insert below
function plaqueTex(num,sub){
  const [c,x]=cvs(128,192);
  x.fillStyle='#bfc2c5';x.fillRect(0,0,128,192);
  x.fillStyle='#111214';x.fillRect(0,0,128,124);
  x.fillStyle='#f4f1ea';fitText(x,num,108,40,500,'Georgia,serif');x.fillText(num,12,60);
  x.fillStyle='#8d9094';x.font='600 12px sans-serif';x.fillText('⠼⠋⠲'+(num.replace(/\D/g,'').slice(-3)),12,84);
  if(sub){x.fillStyle='#cfd1d3';fitText(x,sub,108,15,500,UIF);x.fillText(sub,12,108)}
  x.fillStyle='#d3d5d8';x.fillRect(6,132,116,54);
  return tex(c);
}
function eastHallPlaque(num,braille,top='',insert=''){
  const [c,x]=cvs(96,172);
  x.fillStyle='#232326';x.fillRect(0,0,96,172);
  x.fillStyle='#1e1e20';x.fillRect(0,111,96,61);
  x.fillStyle='#898881';x.fillRect(0,110,96,1);
  x.fillStyle='#d1cbb9';x.font='400 16px Georgia,serif';
  if(top)x.fillText(top,10,21);
  x.fillText(num,10,88);
  x.fillStyle='#878277';x.font='10px sans-serif';
  x.fillText(braille,10,101);
  if(insert){
    x.strokeStyle='#c0bcb3';x.lineWidth=2;x.strokeRect(1,111,94,60);
    x.fillStyle='#e0ded5';x.font='500 15px Arial,sans-serif';x.textAlign='center';
    x.fillText(insert,48,145);
  }
  return tex(c);
}
function signTex(top,sub,col='#bf5700'){
  const [c,x]=cvs(640,160);
  x.fillStyle='#2f3236';x.fillRect(0,0,640,160);
  x.fillStyle=col;x.fillRect(0,0,12,160);
  x.fillStyle='#fff';x.textBaseline='middle';
  if(sub){fitText(x,top,590,64,700,SIGNF);x.fillText(top,34,58);x.fillStyle='#d4d6d8';fitText(x,sub,590,38,500,SIGNF);x.fillText(sub,34,118)}
  else{fitText(x,top,590,80,700,SIGNF);x.fillText(top,34,82)}
  return tex(c);
}

// ---------- materials ----------
const M={
  cream:std({map:wallTex(EGG,'#141414',true),roughness:.45}),
  grey:std({map:wallTex('#b6b3c0','#3a2c26',true),roughness:.95}),
  plain:std({color:0xe8e3d6,roughness:.6}),
  vct:std({map:vctTex,roughness:.16,metalness:.02}),
  carpet:std({map:carpetTex,roughness:1}),
  dterr:std({map:dterrTex,roughness:.07,metalness:.08}),
  white:std({map:wallTex(EGG,'#151515',true),roughness:.5}),
  bright:std({map:wallTex(EGG,'#121212',true),roughness:.45}),
  copper:std({color:0xb5774f,roughness:.8}),
  green:std({color:0x4c6156,roughness:.95}),
  ceil:std({map:ceilTex,roughness:1,side:THREE.DoubleSide}),
  steel:std({color:0xb7babd,roughness:.35,metalness:.7}),
  dark:std({color:0x2a2d30,roughness:.6}),
  black:std({color:0x141414,roughness:.45}),
  bronze:std({color:0x2e2620,roughness:.4,metalness:.4}),
  glass:new THREE.MeshStandardMaterial({color:0xcfe6ec,transparent:true,opacity:.2,roughness:.05,metalness:.2,side:THREE.DoubleSide,depthWrite:false}),
  light:new THREE.MeshBasicMaterial({color:0xfffdf6}),
  wood:std({color:0x9a6a3e,roughness:.6}),
  red:std({color:0xb3221c,roughness:.5}),
};
const basketM=std({color:0x161616,roughness:.55});basketM.color.convertSRGBToLinear();
M.copper.color.convertSRGBToLinear();M.green.color.convertSRGBToLinear();
const doorMats={};for(const k of ['oak','suite','steel','plain','elev','tan','yellow','yellowwin','double','oakwin','stair9','paleOak','paleVision'])doorMats[k]=new THREE.MeshStandardMaterial({map:doorTex(k),roughness:.5});

// ---------- the plan: rooms as solid blocks, corridors are what's left ----------
// [label, x1,y1,x2,y2, door] door: side n/s/e/w + optional position along that side (0..1), '' = none
const SUITE=[1095,205,1400,640];
const ROOMS=[
  // north wing (left on the plan) — the cream hallway with the dead end
  ['6.322',15,15,103,125,'e.6'],['6.318',15,125,103,212,'e'],['6.316',15,212,103,300,'e'],['6.308',15,300,103,398,'e'],['6.306',15,398,103,485,'e.4'],
  ['6.324',140,15,205,90,'w'],['6.326',140,115,205,168,'w'],['STAIR',205,15,290,122,'w.81'],['6.302A',205,122,245,168,'s'],['',245,122,290,168,''],
  ['SHAFT',290,108,430,168,''],['6.486',290,15,475,108,'s.88'],
  ['6.314',140,205,208,300,'w'],['6.312',140,300,208,400,'w'],['',140,400,208,415,''],
  ['6.489',208,205,300,300,'e'],['6.490',208,300,300,393,'e'],['6.492',208,393,290,485,'e.60'],
  ['6.488',335,205,415,245,'n'],['6.487',415,205,478,252,'n'],['6.484',478,155,555,252,'n.6'],['',335,245,415,275,''],['6.495A',415,252,540,275,''],
  ['6.491',335,275,398,355,'w'],['6.493',335,355,398,432,'w'],['',335,432,398,465,''],['6.494',398,275,432,320,'s'],
  ['6.495',432,275,540,330,'w.85'],['6.496',432,330,540,395,'w'],['6.497',432,395,540,465,'w'],['6.498',432,465,538,530,'w.8'],['6.498A',335,465,398,505,'s'],
  // east row (top of the plan)
  ['6.480',475,15,655,108,'s.2'],['6.478',655,15,738,108,'s'],['6.472',738,15,822,108,'s'],['6.466',822,15,912,108,'s'],['6.462',912,15,980,108,'s'],['6.458',980,15,1065,108,'s'],['6.454',1065,15,1255,108,'s.15'],
  ['6.482',555,155,635,252,'n'],['6.476',635,155,712,252,'n'],['6.474',712,155,770,252,'n'],['6.470',770,155,828,252,'n'],['6.468',828,155,885,252,'n'],['6.464',885,155,945,252,'n'],['6.460',945,155,1005,252,'n'],['6.456',1005,155,1068,240,'n'],
  ['SHAFT',1110,108,1255,168,''],['STAIR',1255,15,1300,168,'s'],['',1300,15,1335,122,''],
  ['6.448',1300,122,1335,168,'s'],['6.446',1335,15,1381,168,'s'],['6.444',1381,15,1530,156,'s.20'],['',1430,156,1530,195,''],
  // 6.432 / 6.426 suite: grey fabric walls, carpet
  ['6.452',1068,205,1150,240,'n'],['6.450',1150,205,1235,240,'n'],['6.447',1305,205,1340,240,'n'],
  ['',1340,205,1395,249,''],['6.432H',1340,249,1367,290,'s'],
  ['6.432E',1095,240,1175,290,'s'],['6.432F',1175,240,1255,290,'s'],['6.432G',1255,240,1340,290,'s'],
  ['6.432D',1005,240,1095,320,'e.86'],['6.432C',1005,320,1095,400,'e.27'],['6.432B',1005,400,1095,480,'e'],['6.426C',1005,480,1095,560,'e.30'],['6.426B',1005,560,1095,640,'e'],
  ['6.432K',1150,330,1255,400,'n'],['6.432J',1255,330,1345,400,'n'],['6.432L',1137,400,1220,485,'s'],['6.432M',1220,400,1305,485,'s'],['6.432N',1305,400,1388,485,'s'],
  // Close the side pocket and retain a short return beside the table, outside the glazed hall.
  ['',1345,330,1395,334,''],['',1395,283,1400,290,''],['',1395,330,1400,400,''],
  ['',1388,400,1400,485,''],['',1395,522,1400,640,''],
  // The blank room is enclosed. The opening at the west end leads only to 6.426B.
  ['',1095,522,1140,540,''],['',1170,522,1395,540,''],['',1170,540,1175,640,''],
  ['6.420',1005,640,1255,787,'e.73'],['6.426A',1255,640,1400,715,'e.78'],['',1319,780,1339,855,''],
  // south side (right on the plan)
  ['6.442',1430,195,1530,250,'w'],['6.440',1430,250,1530,330,'w'],['6.438',1430,330,1530,415,'w'],['6.436',1430,415,1530,480,'w'],['6.434',1430,480,1530,535,'w'],['6.428',1430,535,1530,680,'w'],['6.424',1430,680,1530,780,'w.76'],
  ['6.422',1339,780,1417,945,'n.332'],['6.422A',1380,781,1416,849,''],['6.424A',1417,780,1530,945,''],
  // west side (bottom of the plan): stairs, elevator, restrooms
  ['STAIR',1135,855,1339,945,'n.79'],['6.418',1060,855,1135,945,'n'],['MEN',940,855,1060,945,'n.3'],['6.414',905,855,940,945,'n'],['WOMEN',795,855,905,945,'n.7'],
  ['6.410',750,855,795,945,'n'],['6.408',720,855,750,945,'n'],['6.406',690,855,720,945,'n'],['6.404A',595,855,690,945,'n'],['6.404',485,855,595,945,'n'],
  ['ELEVATOR',410,882,474,945,'n'],['',400,855,410,945,''],['',474,855,485,945,''],['STAIR',205,855,400,945,'n.17'],
  ['6.499',290,535,390,790,'w.88'],['6.402',390,535,540,772,'s.81'],['',390,772,488,788,''],['',290,485,298,503,''],
  // 6.304 suite
  ['6.304A',90,565,210,610,'s.3'],['6.304B',15,565,90,640,'e.88'],['6.304C',15,640,90,745,'e'],['6.304D',15,745,90,855,'e'],['6.304H',125,650,210,730,'w'],['6.304G',125,730,210,815,'w'],
  ['6.304E',15,855,115,945,'n'],['6.304F',115,855,205,945,'n'],
];
// walkway offices 6.220 → 6.202 (u,v on the walkway plan)
{const us=[175,310,440,570,705,830,965,1095,1225,1355,1495];for(let i=0;i<10;i++)ROOMS.push([`6.${220-i*2}`,wu(us[i]),wv(720),wu(us[i+1]),wv(905),'n.55',{walk:true}])}
const NAMES={'6.424':['Herb Kelleher Entrepreneurship Center','6.424 · 6.424A'],'6.422':['CBA 6.422','Conference Room · 6.422A inside'],'6.420':['Republic Capital Group','Wealth Management Conference Room · 6.420'],'6.402':['Behavioral Lab','6.402 · rooms A–D inside'],'6.499':['6.499','Behavioral Lab booths'],
  'WOMEN':['Women\'s restroom','Restroom'],'MEN':['Men\'s restroom','Restroom'],'ELEVATOR':['Elevator','South-west elevator'],'STAIR':['Stairs','Stairwell']};

const SUITE2=[103,15,204,485];
const ATR=[540,252,1005,772];
const eggshellHallAreas=[
  [1100,110,1433,240],[1395,190,1433,330],[1364,238,1433,397],
  [1092,287,1398,333],[1344,327,1401,400],[1092,327,1153,523],
  [1092,482,1398,524],[1092,519,1176,642],[1370,519,1398,642],
];
function faceMat(mx,my,halfWidth,halfDepth){
  if(eggshellHallAreas.some(([x1,y1,x2,y2])=>mx+halfWidth>=x1&&mx-halfWidth<=x2&&my+halfDepth>=y1&&my-halfDepth<=y2))return M.cream;
  return inR(SUITE2,mx,my)?M.grey:mx<8?M.white:inR(SUITE,mx,my)?M.grey:(mx<545&&my<860&&!(my>772&&mx>210))?M.bright:M.cream;
}
const DOORS=[];
const customFacadeFaces={'6.420':0,'6.424':1,'6.422':5};
const glazedSuiteRooms=new Set(['6.432E','6.432F','6.432G']);
const unrenderedFace=new THREE.MeshBasicMaterial({visible:false});
for(const R of ROOMS){
  const [label,x1,y1,x2,y2,door,opt]=R;
  const cxm=(x1+x2)/2,cym=(y1+y2)/2;
  const halfWidth=(x2-x1)/2,halfDepth=(y2-y1)/2;
  const mats=[faceMat(x2+3,cym,0,halfDepth),faceMat(x1-3,cym,0,halfDepth),M.plain,M.plain,
    faceMat(cxm,y2+3,halfWidth,0),faceMat(cxm,y1-3,halfWidth,0)];
  const facadeFace=customFacadeFaces[label];
  if(facadeFace!==undefined)mats[facadeFace]=unrenderedFace;
  if(glazedSuiteRooms.has(label))mats[4]=unrenderedFace;
  const allSame=mats[0]===mats[1]&&mats[0]===mats[4]&&mats[0]===mats[5];
  box(x1,y1,x2,y2,0,H,label==='6.422A'?unrenderedFace:allSame?mats[0]:mats);
  if(!door)continue;
  const side=door[0],t=door.length>1?parseFloat(door.slice(1)):.5;
  let dx,dy;
  if(side==='n'){dx=x1+(x2-x1)*t;dy=y1}else if(side==='s'){dx=x1+(x2-x1)*t;dy=y2}else if(side==='e'){dx=x2;dy=y1+(y2-y1)*t}else{dx=x1;dy=y1+(y2-y1)*t}
  const n=DIR[side].n;
  DOORS.push({label,side,mx:dx,my:dy,n,dest:[dx+n[0]*20,dy+n[1]*20],walk:!!(opt&&opt.walk)});
  if(facadeFace!==undefined)continue;
  const suite=inR(SUITE,dx+n[0]*3,dy+n[1]*3)||inR(SUITE2,dx+n[0]*3,dy+n[1]*3);
  const stair9=label==='STAIR'&&x1===1255&&y2===168;
  const suiteOffice=label==='6.432B';
  const paleOak=label==='6.426C'||inR([1095,290,1345,460],dx,dy)||inR([1255,140,1430,329],dx,dy);
  const kind=stair9?'stair9':label==='6.432J'?'paleVision':label==='6.402'?'oakwin':(label==='STAIR'&&(x1===1135||x1===205))?'double':label==='STAIR'?'steel':label==='ELEVATOR'?'elev':paleOak?'paleOak':suite?'suite':label==='6.498'?'yellow':(label==='6.494'||label==='6.499')?'yellowwin':opt&&opt.walk?'tan':'oak';
  const dw=label==='ELEVATOR'?1.25:kind==='double'?1.9:.98;
  decal(dx,dy,side,dw,2.24,1.12,doorMats[kind],.014);
  const rt=[n[1],-n[0]];// viewer's right
  if(kind==='paleVision'){
    const pocket=new THREE.Group();
    pocket.position.set(X(dx)-rt[0]*.21,1.21,Z(dy)-rt[1]*.21);
    pocket.rotation.y=DIR[side].r;
    const plastic=stdS(0x282723,{roughness:.58});
    const front=new THREE.Shape();
    front.moveTo(-.19,.082);front.lineTo(-.105,.082);front.lineTo(-.054,.032);
    front.lineTo(.079,.032);front.lineTo(.12,.082);front.lineTo(.19,.082);
    front.lineTo(.156,-.083);front.lineTo(-.156,-.083);front.closePath();
    const lip=new THREE.Mesh(new THREE.ExtrudeGeometry(front,{depth:.014,bevelEnabled:false}),plastic);
    lip.position.z=.089;pocket.add(lip);
    for(const x of [-.17,.17]){
      const edge=new THREE.Mesh(new THREE.BoxGeometry(.023,.164,.082),plastic);
      edge.position.set(x,0,.051);pocket.add(edge);
    }
    const base=new THREE.Mesh(new THREE.BoxGeometry(.34,.027,.083),plastic);
    base.position.set(0,-.073,.051);pocket.add(base);
    scene.add(pocket);
  }
  if(stair9||label==='6.448'||suiteOffice){
    const offset=suiteOffice ? .64 : -.64;
    const plaqueX=X(dx)+rt[0]*offset, plaqueZ=Z(dy)+rt[1]*offset;
    const map=stair9?eastHallPlaque('6.459','⠼⠋⠲⠙⠑⠊','Stair')
      :suiteOffice?eastHallPlaque('6.432B','⠼⠋⠲⠙⠉⠃⠰⠠⠃','','Office')
      :eastHallPlaque('6.448','⠼⠋⠲⠙⠙⠓');
    const plaque=new THREE.MeshBasicMaterial({map});
    decalM(plaqueX,plaqueZ,side,.15,.269,1.49,plaque,.02);
    if(stair9){
      const hardware=new THREE.Group();
      hardware.position.set(X(dx),1.03,Z(dy));hardware.rotation.y=DIR[side].r;
      const barMetal=stdS(0x414344,{roughness:.52,metalness:.22});
      const bar=new THREE.Mesh(new THREE.BoxGeometry(.76,.062,.052),barMetal);
      bar.position.z=.066;hardware.add(bar);
      for(const x of [-.36,.36]){
        const mount=new THREE.Mesh(new THREE.BoxGeometry(.077,.099,.063),M.black);
        mount.position.set(x,0,.036);hardware.add(mount);
      }
      scene.add(hardware);
    }
    continue;
  }
  if(label&&label!=='SHAFT'){
    const txt=label==='STAIR'?'STAIR':label==='ELEVATOR'?'':label==='WOMEN'?'WOMEN':label==='MEN'?'MEN':label;
    if(txt&&kind==='double'){
      // STAIR sign on the wall right beside the frame at its top corner, card reader and switch below it (photo)
      const e0=dw/2+.17,ep=e0/S,sg=ROOMS.some(Q=>Q!==R&&inR([Q[1],Q[2],Q[3],Q[4]],dx-rt[0]*ep+n[0]*2,dy-rt[1]*ep+n[1]*2))?-1:1,e=e0*sg;
      const px=X(dx)+n[0]*.016-rt[0]*e,pz=Z(dy)+n[1]*.016-rt[1]*e;
      decalM(px,pz,side,.17,.255,2.0,new THREE.MeshBasicMaterial({map:plaqueTex(txt,'')}),0);
      const c=X(dx)-rt[0]*e,cz=Z(dy)-rt[1]*e;
      const rd=new THREE.Mesh(new THREE.BoxGeometry(.06,.1,.03),M.black);rd.position.set(c+n[0]*.015,1.32,cz+n[1]*.015);rd.rotation.y=Math.atan2(n[0],n[1]);scene.add(rd);
      decalM(c,cz,side,.07,.11,1.07,std({color:0xeee8d8,roughness:.6}),.008);
    }else if(txt){const off=Math.max(.82,dw/2+.3),px=X(dx)+n[0]*.016-rt[0]*off,pz=Z(dy)+n[1]*.016-rt[1]*off;decalM(px,pz,side,.19,.285,1.52,new THREE.MeshBasicMaterial({map:plaqueTex(txt,label==='6.402'?'BEHAVIORAL LAB':'')}),0)}
  }
}
// outer walls of the main building (west side opening = CBA North walkway)
box(0,0,1545,15,0,H,M.cream);box(0,945,1545,960,0,H,M.cream);box(1530,0,1545,960,0,H,M.cream);
box(0,0,15,485,0,H+.35,M.cream);box(0,565,15,960,0,H+.35,M.cream);box(0,485,15,565,H,H+.35,M.cream,{collide:false});
// end door of the north hallway (photo: dead end with a door under the EXIT sign)
decal(121,15,'s',.98,2.24,1.12,doorMats.plain,.014);

// ---------- floors & ceilings ----------
function rectPath(p,a,b,c,d){p.moveTo(X(a),-Z(b));p.lineTo(X(c),-Z(b));p.lineTo(X(c),-Z(d));p.lineTo(X(a),-Z(d));p.lineTo(X(a),-Z(b))}
function polyPath(p,pts){pts.forEach(([a,b],i)=>i?p.lineTo(X(a),-Z(b)):p.moveTo(X(a),-Z(b)));p.lineTo(X(pts[0][0]),-Z(pts[0][1]))}
function flat(shape,mat,y){const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.y=y;scene.add(m);return m}
const ESC_N=403,ESC_S=462; // escalator centrelines (walkway plan v)
const WALK_WALL=350; // north edge of the walkway at the escalator well
const PIT=[wu(540),wv(WALK_WALL),wu(1170),wv(515)];
const WALK=[[wu(165),wv(WALK_WALL)],[wu(1460),wv(WALK_WALL)],[wu(1460),wv(265)],[wu(1660),wv(265)],[wu(1660),wv(485)],[wu(1495),wv(485)],[wu(1495),wv(905)],[wu(165),wv(905)]];
const BOUNDS=[8,8,1537,952];
const footprintPlan=[rectangle(BOUNDS),WALK];
const insideFloor=(x,y)=>inR(BOUNDS,x,y)||(x>=wu(165)&&x<8&&y>=wv(x<wu(1460)?WALK_WALL:265)&&y<=wv(x<wu(1495)?905:485));

function slabShape(outline,opening){
  const shape=new THREE.Shape();
  polyPath(shape,outline);
  if(opening){
    const hole=new THREE.Path();
    rectPath(hole,...opening);
    shape.holes.push(hole);
  }
  return shape;
}

const floorShape=slabShape(footprintPlan[0],ATR),ceilingShape=slabShape(footprintPlan[0],ATR);
const floor=flat(floorShape,M.vct,0),ceiling=flat(ceilingShape,M.ceil,H);
flat(slabShape(WALK,PIT),M.dterr,0);
flat(slabShape(WALK),M.ceil,H+.35);
{
  const carpet=new THREE.Shape();rectPath(carpet,1095,205,1400,640);flat(carpet,M.carpet,.004);
  for(const r of [[103,15,140,485],[140,415,208,485]]){const sh=new THREE.Shape();rectPath(sh,...r);flat(sh,M.carpet,.0042)}
  for(const r of [[1367,249,1400,290],[1345,330,1400,400]]){const sh=new THREE.Shape();rectPath(sh,...r);flat(sh,M.vct,.005)}
  // Rosenbaum Center: cream tile with scattered brown and tan squares
  const [ac_,ax_]=cvs(512,512);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=238+rnd()*8|0;ax_.fillStyle=`rgb(${v},${v-3},${v-12})`;ax_.fillRect(i*64,j*64,64,64)}
  for(let k=0;k<9;k++){const i=rnd()*8|0,j=rnd()*8|0;ax_.fillStyle=k%3===0?'#5a3526':'#cdb98c';ax_.fillRect(i*64,j*64,64,64);
    if(rnd()<.35){const i2=(i+1)%8;ax_.fillStyle=k%2?'#5a3526':'#cdb98c';ax_.fillRect(i2*64,j*64,64,64)}}
  for(let i=0;i<5000;i++){ax_.fillStyle=`rgba(150,140,120,${rnd()*.3})`;ax_.fillRect(rnd()*512,rnd()*512,1.2,1.2)}
  ax_.fillStyle='rgba(170,160,145,.5)';for(let p=0;p<=512;p+=64){ax_.fillRect(p,0,1,512);ax_.fillRect(0,p,512,1)}
  const accT=tex(ac_,true);accT.repeat.set(1/2.44,1/2.44);const accM=std({map:accT,roughness:.12,metalness:.02});
  for(const r of [[15,15,540,772],[15,565,290,855]]){const sh=new THREE.Shape();rectPath(sh,...r);flat(sh,M.vct,.003)}
  for(const r of [[335,505,432,535],[398,320,432,535]]){const sh=new THREE.Shape();rectPath(sh,...r);flat(sh,accM,.0045)}
  // Brown and tan tiles at the threshold give way to plain polished tile by 6.492.
  const thresholdTiles=[stdS(0x824726,{map:vctTex,roughness:.16}),stdS(0xc3a977,{map:vctTex,roughness:.16})];
  const tile=1.22/(4*S);
  for(const [column,row,tone] of [[0,0,0],[3,0,1],[4,0,1],[3,1,1],[4,1,0],[0,2,1],[1,2,0],[2,3,0],[3,4,1],[0,5,0],[6,5,0]]){
    const x=290+column*tile,z=480+row*tile;
    const sh=new THREE.Shape();rectPath(sh,x,z,Math.min(x+tile,335),z+tile);flat(sh,thresholdTiles[tone],.0045);
  }
  for(const r of [[8,485,290,565],[210,565,290,855],[290,788,490,855],[410,855,474,882]]){const sh=new THREE.Shape();rectPath(sh,...r);flat(sh,M.dterr,.006)}
  // Herb Kelleher section: white tile with pairs of grey squares down the middle
  const greyTex=(tr,squares=[[3,0],[4,1],[3,4],[4,5],[4,4]])=>{const [gc_,gx_]=cvs(512,512);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=236+rnd()*8|0;gx_.fillStyle=`rgb(${v},${v-2},${v-8})`;gx_.fillRect(i*64,j*64,64,64)}
    for(let i=0;i<5000;i++){gx_.fillStyle=`rgba(150,145,135,${rnd()*.3})`;gx_.fillRect(rnd()*512,rnd()*512,1.2,1.2)}
    for(const [a,b] of squares){const [i,j]=tr?[b,a]:[a,b];gx_.fillStyle=(i+j)%2?'#9a9893':'#b4b1aa';gx_.fillRect(i*64,j*64,64,64);
      for(let k=0;k<500;k++){gx_.fillStyle=`rgba(70,70,70,${rnd()*.35})`;gx_.fillRect(i*64+rnd()*64,j*64+rnd()*64,1.3,1.3)}}
    gx_.fillStyle='rgba(170,165,155,.5)';for(let p=0;p<=512;p+=64){gx_.fillRect(p,0,1,512);gx_.fillRect(0,p,512,1)}
    const t=tex(gc_,true);t.repeat.set(1/2.44,1/2.44);return t};
  const fr=v=>v-Math.floor(v);
  // centre the grey squares on each hall's middle line
  const recordedPairs=[[3,0],[4,1],[3,4],[4,5]];
  for(const [area,acrossX,mid,height] of [
    [[1400,290,1430,715],false,1415,.0045],[[1095,290,1400,330],true,310,.006],
    [[1095,330,1150,522],false,1117,.006],[[1150,485,1400,522],true,503.5,.006]
  ]){
    const t=greyTex(acrossX,recordedPairs);
    if(acrossX)t.offset.y=fr(.5-fr(-Z(mid)/2.44));else t.offset.x=fr(.5-fr(X(mid)/2.44));
    const sh=new THREE.Shape();rectPath(sh,...area);flat(sh,std({map:t,roughness:.12}),height);
  }
  {const sh=new THREE.Shape();rectPath(sh,1409,279,1421,291);flat(sh,stdS(0xb6b7b2,{map:vctTex,roughness:.15}),.008)}
}

// The south atrium corridor retains its photographed glass, handrail, piers and seating.
{const z=Z(ATR[3]),xa=X(ATR[0]),xb=X(ATR[2]),fr=stdS(0x1c1e20,{roughness:.5});
 const gp=new THREE.Mesh(new THREE.PlaneGeometry(xb-xa,H-.1),M.glass);gp.position.set((xa+xb)/2,(H-.1)/2,z);scene.add(gp);
 boxM(xa,z-.05,xb,z+.07,0,.1,fr,{collide:false,cam:false});boxM(xa,z-.05,xb,z+.05,H-.12,H,fr,{collide:false,cam:false});
 boxM(xa,z-.03,xb,z+.06,1.02,1.09,fr,{collide:false,cam:false});
 for(let k=0;k<=14;k++){const x=xa+(xb-xa)*k/14;boxM(x-.012,z-.012,x+.012,z+.012,0,H,fr,{collide:false,cam:false})}}
for(const mx of [598,714,830,946])box(mx-7,773,mx+7,787,0,H,M.copper);
{const beige=stdS(0xbcb092,{roughness:.55});clubChair(656,785,Math.PI,beige);clubChair(888,785,Math.PI,beige);} // beige lounge chairs by the glass (photo)
// Energy Management Program display on the corridor wall just past the atrium glass.
{
 const [c,x]=cvs(2200,790);
 x.font='700 68px Georgia,serif';x.textAlign='center';x.textBaseline='middle';
 x.shadowColor='rgba(37,29,21,.38)';x.shadowOffsetX=3;x.shadowOffsetY=4;x.shadowBlur=3;
 x.fillStyle='#201e1b';x.fillText('Energy Management Program',1005,67);
 x.shadowColor='transparent';

 function plaque(left,top,width,height){
   x.fillStyle='rgba(50,34,26,.26)';x.fillRect(left+5,top+6,width,height);
   x.fillStyle='#803925';x.fillRect(left,top,width,height);
   x.fillStyle='#a46b53';x.fillRect(left+3,top+3,width-6,height-6);
   const finish=x.createLinearGradient(left,top,left+width*.6,top+height);
   finish.addColorStop(0,'#deded6');finish.addColorStop(.55,'#bdc0b9');finish.addColorStop(1,'#d4d5cc');
   x.fillStyle=finish;x.fillRect(left+6,top+6,width-12,height-12);
   x.strokeStyle='rgba(255,255,250,.65)';x.strokeRect(left+7,top+7,width-14,height-14);
   x.fillStyle='#696b64';
   for(const u of [left+12,left+width-12])for(const y of [top+12,top+height-12]){
     x.beginPath();x.arc(u,y,1.4,0,Math.PI*2);x.fill();
   }
 }
 const rowCounts=[12,11,11,6],width=121,height=148;
 for(const [row,count] of rowCounts.entries())for(let column=0;column<count;column++){
   const left=179+column*136+(row%2)*12,top=122+row*158,mid=left+width/2;
   plaque(left,top,width,height);
   x.strokeStyle='#5a5b53';x.lineWidth=2;
   x.beginPath();x.arc(mid,top+29,12,0,Math.PI*2);x.stroke();
   x.lineWidth=1;x.beginPath();x.arc(mid,top+29,8,0,Math.PI*2);x.stroke();
   x.fillStyle='#5a5b53';x.fillRect(mid-2,top+24,4,9);
   x.fillStyle='#43433c';x.fillRect(mid-35,top+52,70,2.8);
   // At this scale the smaller dedication lines read as print on the brushed metal.
   for(let line=0;line<5+(row+column)%3;line++){
     const length=39+(column*13+line*19+row*7)%50;
     x.fillRect(mid-length/2,top+67+line*8,length,1.8);
   }
 }
 plaque(14,285,132,303);
 x.fillStyle='#3e4039';x.font='600 15px Georgia,serif';x.textAlign='center';
 x.fillText('ENERGY',80,321);x.fillText('MANAGEMENT',80,340);x.fillText('PROGRAM',80,359);
 for(let y=382;y<560;y+=14)x.fillRect(37+(y%6),y,83-2*(y%6),1.7);

 plaque(1843,251,333,398);
 const description="The University of Texas at Austin’s Energy Management Program in the McCombs School of Business prepares undergraduate students for careers in energy. Students across disciplines can pursue it alongside a traditional degree. They study business, geoscience, petroleum engineering, and law to understand and meet the challenges of the energy industry.";
 x.fillStyle='#383831';x.font='18px Georgia,serif';x.textAlign='left';x.textBaseline='top';
 let line='',y=282;
 for(const word of description.split(' ')){
   const next=line?line+' '+word:word;
   if(x.measureText(next).width>276){x.fillText(line,1872,y);y+=24;line=word;}
   else line=next;
 }
 x.fillText(line,1872,y);
 decal(1085,787,'s',5.45,1.957,1.48,new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false}),.018);
}
// ---------- elevator alcove (floor plan + photo): recessed lobby with a lowered soffit, two downlights, stainless door and frame,
// call buttons, fire sign and position indicator on the east side, the Ethics Unwrapped poster on the west side ----------
{const eg=std({color:EGG_HEX,roughness:.6});eg.color.convertSRGBToLinear();
 box(410,855,474,857,2.38,H,M.cream,{collide:false});            // header over the opening
 box(410,857,474,882,2.36,2.4,eg,{collide:false});                // soffit
 const dl=new THREE.MeshBasicMaterial({color:0xfff6e0});
 for(const mx of [430,455]){const c=new THREE.Mesh(new THREE.CircleGeometry(.07,18),dl);c.rotation.x=Math.PI/2;c.position.set(X(mx),2.355,Z(868));scene.add(c)}
 {const l=new THREE.PointLight(0xffe9c8,.5,6,1.6);l.position.set(X(442),2.2,Z(870));scene.add(l)}
 {const sp=new THREE.Mesh(new THREE.CylinderGeometry(.02,.03,.05,10),stdS(0xb8933c,{roughness:.4,metalness:.7}));sp.position.set(X(446),2.33,Z(866));scene.add(sp)}
 // stainless frame around the doors
 const fr=stdS(0xb7babd,{roughness:.3,metalness:.75}),z=Z(882);
 boxM(X(442)-.66,z-.05,X(442)-.58,z,0,2.3,fr,{collide:false,cam:false});boxM(X(442)+.58,z-.05,X(442)+.66,z,0,2.3,fr,{collide:false,cam:false});
 boxM(X(442)-.66,z-.05,X(442)+.66,z,2.22,2.3,fr,{collide:false,cam:false});
 // position indicator, fire sign and call button, east of the doors
 {const [c,x]=cvs(64,128);x.fillStyle='#c4c7ca';x.fillRect(0,0,64,128);x.fillStyle='#5f6366';x.beginPath();x.moveTo(20,50);x.lineTo(44,50);x.lineTo(32,70);x.fill();x.fillRect(28,90,8,8);
  decal(462,882,'n',.08,.2,2.02,new THREE.MeshStandardMaterial({map:tex(c),roughness:.3,metalness:.6}),.012);}
 {const [c,x]=cvs(96,256);x.fillStyle='#c4c7ca';x.fillRect(0,0,96,256);x.fillStyle='#f4f1ea';x.fillRect(8,8,80,120);
  x.fillStyle='#c0281f';x.beginPath();x.moveTo(48,24);x.quadraticCurveTo(76,60,60,96);x.quadraticCurveTo(48,108,36,96);x.quadraticCurveTo(20,60,48,24);x.fill();
  x.fillStyle='#222';x.font='600 11px sans-serif';x.textAlign='center';x.fillText('IN CASE OF FIRE',48,116);
  x.fillStyle='#8d9194';x.beginPath();x.arc(48,190,14,0,7);x.fill();x.fillStyle='#e9ecee';x.beginPath();x.arc(48,190,8,0,7);x.fill();
  decal(462,882,'n',.11,.3,1.28,new THREE.MeshStandardMaterial({map:tex(c),roughness:.3,metalness:.4}),.012);}
 // Ethics Unwrapped poster, west of the doors
 {const [c,x]=cvs(192,288);x.fillStyle='#1c1b1d';x.fillRect(0,0,192,288);x.fillStyle='#b7312c';x.beginPath();x.arc(96,48,26,0,7);x.fill();
  x.fillStyle='#f2ede4';x.font='600 22px Georgia,serif';x.textAlign='center';x.fillText('The science',96,116);x.fillText('of conscience',96,144);
  x.fillStyle='#8d8a86';for(let i=0;i<3;i++)x.fillRect(32,168+i*10,128,4);
  x.fillStyle='#b7312c';x.fillRect(40,214,24,40);x.fillStyle='#f2ede4';x.font='700 26px sans-serif';x.textAlign='left';x.fillText('ETHICS',72,236);x.font='500 12px sans-serif';x.fillText('UNWRAPPED',74,252);
  decal(421,882,'n',.36,.54,1.55,new THREE.MeshBasicMaterial({map:tex(c)}),.012);}
}
// ---------- 6.402 door (floor plan + photo): set back in a recess beside the atrium's corner column ----------
{// glass-fronted bulletin case on the recess's west wall
 const [c,x]=cvs(256,320);x.fillStyle='#e7e5df';x.fillRect(0,0,256,320);x.fillStyle='#24262a';x.fillRect(16,16,224,288);
 x.fillStyle='#f3a7b6';x.fillRect(30,70,70,96);x.fillStyle='#c0284a';for(let i=0;i<6;i++)x.fillRect(38,82+i*13,54,5);
 x.fillStyle='#f4f1ea';x.fillRect(120,40,90,60);x.fillStyle='rgba(255,255,255,.16)';x.beginPath();x.moveTo(20,20);x.lineTo(110,20);x.lineTo(20,200);x.fill();
 decal(488,780,'e',.52,.66,1.42,new THREE.MeshStandardMaterial({map:tex(c),roughness:.2}),.015);
 // paper sign on the door: NOT AN ENTRANCE · PLEASE GO AROUND, red arrow pointing left
 const [s,y]=cvs(192,128);y.fillStyle='#fbfaf6';y.fillRect(0,0,192,128);y.fillStyle='#222';y.font='600 15px Georgia,serif';y.textAlign='center';y.fillText('NOT AN ENTRANCE.',96,34);y.fillText('PLEASE GO AROUND.',96,56);
 y.fillStyle='#9a2a2a';y.beginPath();y.moveTo(40,86);y.lineTo(64,70);y.lineTo(64,80);y.lineTo(150,80);y.lineTo(150,92);y.lineTo(64,92);y.lineTo(64,102);y.closePath();y.fill();
 decal(516,772,'s',.24,.16,1.42,new THREE.MeshBasicMaterial({map:tex(s)}),.022);
 // terracotta column right of the door, at the atrium's south-west corner
 box(522,772,538,788,0,H,M.copper);}
// terrazzo stops just east of the elevator, at a dark strip (photo)
box(489,788,491,855,0,.007,M.black,{collide:false,cam:false});


// ---------- frameless glass double doors with bronze rails, the right leaf swung out (photo) ----------
const pullTex=(()=>{const [c,x]=cvs(128,48);x.fillStyle='#111';x.fillRect(0,0,128,48);x.fillStyle='#e9d9a8';x.font=`700 30px ${SIGNF}`;x.textAlign='center';x.textBaseline='middle';x.fillText('PULL',64,26);return tex(c)})();
function glassDoors(xa,xb,gz,hgt=2.3){
  const leaf=(xb-xa)/2-.03;
  const mkLeaf=()=>{const g=new THREE.Group();
    const p=new THREE.Mesh(new THREE.PlaneGeometry(leaf,hgt-.06),M.glass);p.position.set(leaf/2,hgt/2,0);g.add(p);
    const rail=new THREE.Mesh(new THREE.BoxGeometry(leaf,.12,.05),M.bronze);rail.position.set(leaf/2,.06,0);g.add(rail);
    const top=new THREE.Mesh(new THREE.BoxGeometry(leaf,.08,.05),M.bronze);top.position.set(leaf/2,hgt-.04,0);g.add(top);
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.75,10),M.bronze);bar.position.set(leaf-.12,1.05,.06);g.add(bar);
    const plate=new THREE.Mesh(new THREE.BoxGeometry(.09,.85,.012),std({color:0x2c3a33,roughness:.3,transparent:true,opacity:.8}));plate.position.set(leaf-.12,1.05,.03);g.add(plate);
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(.2,.075),new THREE.MeshBasicMaterial({map:pullTex}));sg.position.set(leaf-.12,1.6,.03);g.add(sg);
    scene.add(g);return g};
  const l1=mkLeaf();l1.position.set(xa+.02,0,gz);addCollider(xa,gz-.05,xa+leaf+.02,gz+.05);
  const sw=1.35,l2=mkLeaf();l2.position.set(xb-.02,0,gz);l2.rotation.y=Math.PI+sw;
  const ex=xb-.02+Math.cos(Math.PI+sw)*leaf,ez=gz-Math.sin(Math.PI+sw)*leaf;segs.push({ax:xb-.02,az:gz,bx:ex,bz:ez,h:.04});
  boxM(xa-.02,gz-.04,xb+.02,gz+.04,0,.015,std({color:0xa8874a,roughness:.4,metalness:.5}),{collide:false,cam:false}); // brass threshold
}
// ---------- southeast hallway, conference rooms, and Herb Kelleher entrance ----------
const entryFrame=stdS(0x24211e,{roughness:.4,metalness:.2});
const entryGlass=new THREE.MeshStandardMaterial({color:0xc4dce5,transparent:true,opacity:.13,roughness:.15,side:THREE.DoubleSide,depthWrite:false});
// Glazed offices along the short hall off the 6.448 corridor turn.
{
 const trim={collide:false,cam:false},front=Z(290),sill=1.04,head=2.19;
 const [blindCanvas,blindCtx]=cvs(128,384);
 for(let y=0;y<380;y+=12){
   blindCtx.fillStyle='#d4d2c8';blindCtx.fillRect(0,y,128,10);
   blindCtx.fillStyle='#e6e3d8';blindCtx.fillRect(0,y,128,2);
   blindCtx.fillStyle='#b4b3aa';blindCtx.fillRect(0,y+8,128,2);
 }
 blindCtx.fillStyle='#a9a89f';blindCtx.fillRect(0,380,128,4);
 blindCtx.fillStyle='rgba(164,161,151,.64)';
 for(const x of [23,105])blindCtx.fillRect(x,0,1,384);
 const blinds=std({map:tex(blindCanvas),transparent:true,alphaTest:.15,roughness:.82});
 for(const [label,x1,,x2] of ROOMS.filter(room=>glazedSuiteRooms.has(room[0]))){
   const a=X(x1),b=X(x2),center=X(DOORS.find(door=>door.label===label).mx);
   const wall=(l,r,y0,y1)=>boxM(l,front-.09,r,front,y0,y1,M.cream,trim);
   wall(a,b,head,H);wall(center-.57,center+.57,0,head);
   boxM(a,Z(240),b,Z(242),0,H,M.cream,trim);
   for(const u of [a,b])boxM(u-.022,Z(242),u+.022,front,0,H,M.cream,trim);
   for(const [l,r] of [[a,center-.57],[center+.57,b]]){
     wall(l,r,0,sill);
     for(const u of [l,(l+r)/2,r])boxM(u-.022,front-.068,u+.022,front+.014,sill,head,entryFrame,trim);
     for(const y of [sill,head])boxM(l,front-.068,r,front+.014,y-.026,y+.026,entryFrame,trim);
     decalM((l+r)/2,front-.028,'s',r-l,head-sill,(head+sill)/2,entryGlass,0);
     decalM((l+r)/2,front-.117,'s',r-l-.062,head-sill-.073,(head+sill)/2+.013,blinds,0);
     boxM(l+.12,Z(245),r-.1,Z(255),.69,.76,M.wood,trim);
   }
 }
 // The small oak table and blue bin sit in the recess, clear of the main walking line.
 const top=stdS(0xc4ab77,{roughness:.62});
 box(1369,251,1386,283,.735,.77,top,trim);
 box(1369,251,1386,283,.68,.735,entryFrame,trim);
 for(const x of [1370,1384])for(const y of [252,281])box(x,y,x+1.3,y+1.3,0,.68,entryFrame,trim);
 addCollider(X(1369),Z(251),X(1386),Z(283));
 box(1368,260,1375,270,0,.42,stdS(0x284b82,{roughness:.68}),trim);
 // Black edge guards at the jog, like the ones beside the exit signs in the clip.
 for(const [x,y] of [[1395,205],[1430,156],[1367,290]]){
   box(x-.3,y-.3,x+.36,y+.36,0,1.12,entryFrame,trim);
 }
}
const oakStile=(()=>{
  const [c,x]=cvs(256,512);
  const color=x.createLinearGradient(0,0,256,0);
  color.addColorStop(0,'#a9753e');color.addColorStop(.32,'#bc9158');color.addColorStop(.66,'#caa268');color.addColorStop(1,'#af7e48');
  x.fillStyle=color;x.fillRect(0,0,256,512);
  for(let u=0;u<256;u+=2){
    x.strokeStyle=u%7===0?'rgba(252,214,151,.3)':'rgba(105,62,26,.19)';x.lineWidth=1+u%3*.3;
    x.beginPath();x.moveTo(u,0);
    for(let v=12;v<=516;v+=12)x.lineTo(u+2.2*Math.sin(v*.018+u*.06)+Math.sin(v*.034+u),v);
    x.stroke();
  }
  return std({map:tex(c),roughness:.5});
})();
const suiteDaylight=(()=>{
  const [c,x]=cvs(512,256),sky=x.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#9fd5ec');sky.addColorStop(.57,'#e0f1f2');sky.addColorStop(1,'#afb9bc');
  x.fillStyle=sky;x.fillRect(0,0,512,256);
  for(const [a,b,w,h] of [[0,183,112,73],[94,201,116,55],[150,162,42,52],[232,177,83,79],[303,148,39,82],[351,180,78,76],[396,195,116,61]]){
    x.fillStyle='#8299a8';x.fillRect(a,b,w,h);
    x.fillStyle='#cad5d6';for(let col=a+6;col<a+w-5;col+=12)for(let row=b+7;row<b+h-3;row+=10)x.fillRect(col,row,5,3);
  }
  return new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false});
})();
{const floor=new THREE.Shape();rectPath(floor,1255,715,1430,780);
 flat(floor,stdS(0xe7d9c2,{map:vctTex,roughness:.22,metalness:.015}),.008);}
// Herb Kelleher Entrepreneurship Center (6.424): a two-bay window beside one oak door.
{
  const [,west,north,east,south]=ROOMS.find(room=>room[0]==='6.424');
  const door=DOORS.find(entry=>entry.label==='6.424');
  const front=X(west), back=X(east)-.06, left=Z(north), right=Z(south);
  const center=Z(door.my), doorLeft=center-.49, doorRight=center+.49;
  const windowLeft=left+.23, windowRight=doorLeft-.37, windowMid=(windowLeft+windowRight)/2;
  const sill=.025, rail=.85, header=2.11;
  const plaster=stdS(EGG_HEX,{roughness:.65});
  const decor={collide:false,cam:false};
  const faceBox=(z1,z2,y1,y2,material,x1=front,x2=front+.1)=>
    boxM(x1,z1,x2,z2,y1,y2,material,decor);
  for(const [z1,z2,y1,y2] of [
    [left,right,header,H],[left,windowLeft,0,header],
    [windowLeft,windowRight,0,sill],[windowRight,doorLeft,0,header],[doorRight,right,0,header],
  ])faceBox(z1,z2,y1,y2,plaster);
  faceBox(left,windowLeft,0,.1,entryFrame,front-.014,front+.01);
  faceBox(windowRight,doorLeft,0,.1,entryFrame,front-.014,front+.01);
  faceBox(doorRight,right,0,.1,entryFrame,front-.014,front+.01);

  for(const z of [windowLeft,windowMid,windowRight]){
    faceBox(z-.024,z+.024,sill,header,entryFrame,front-.012,front+.065);
  }
  for(const y of [sill,rail,header]){
    faceBox(windowLeft,windowRight,y-.023,y+.023,entryFrame,front-.012,front+.065);
  }
  decalM(front+.026,windowMid,'w',windowRight-windowLeft,header-sill,(header+sill)/2,entryGlass,0);

  const frame=.034, leafLeft=doorLeft+frame, leafRight=doorRight-frame;
  const visionLeft=center-.13, visionRight=center+.13, visionBase=.22, visionTop=1.92;
  for(const z of [doorLeft,doorRight]){
    faceBox(z-frame,z+frame,0,header,entryFrame,front-.014,front+.083);
  }
  faceBox(doorLeft,doorRight,header-frame,header+frame,entryFrame,front-.014,front+.083);
  const leafWidth=leafRight-leafLeft, leafTop=header-frame;
  const leaf=new THREE.Shape(), opening=new THREE.Path();
  leaf.moveTo(0,.016);leaf.lineTo(leafWidth,.016);leaf.lineTo(leafWidth,leafTop);leaf.lineTo(0,leafTop);leaf.closePath();
  opening.moveTo(visionLeft-leafLeft,visionBase);opening.lineTo(visionLeft-leafLeft,visionTop);
  opening.lineTo(visionRight-leafLeft,visionTop);opening.lineTo(visionRight-leafLeft,visionBase);opening.closePath();
  leaf.holes.push(opening);
  const leafGeometry=new THREE.ExtrudeGeometry(leaf,{depth:.046,bevelEnabled:false});
  const {position,uv}=leafGeometry.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/leafWidth,position.getY(i)/leafTop);
  const leafMesh=new THREE.Mesh(leafGeometry,oakStile);
  leafMesh.position.set(front+.061,0,leafLeft);leafMesh.rotation.y=-Math.PI/2;
  scene.add(leafMesh);
  for(const z of [visionLeft,visionRight]){
    faceBox(z-.015,z+.015,visionBase,visionTop,entryFrame,front+.006,front+.068);
  }
  for(const y of [visionBase,visionTop]){
    faceBox(visionLeft,visionRight,y-.015,y+.015,entryFrame,front+.006,front+.068);
  }
  decalM(front+.038,center,'w',visionRight-visionLeft,visionTop-visionBase,(visionTop+visionBase)/2,entryGlass,0);
  const latch=leafLeft+.11;
  faceBox(latch-.023,latch+.023,.97,1.09,entryFrame,front+.001,front+.015);
  faceBox(latch-.017,latch+.017,1.029,1.062,entryFrame,front-.05,front+.002);
  faceBox(latch-.017,latch+.117,1.029,1.062,entryFrame,front-.066,front-.043);

  // The clear window looks into a carpeted room with a chair, daylight and an oak bookcase.
  const greyCarpet=stdS(0x96989c,{map:carpetTex,roughness:1});
  const officeWall=stdS(0x78868b,{roughness:.82});
  boxM(front+.09,left,back,right,0,.009,greyCarpet,decor);
  boxM(front+.09,left,back,left+.085,0,H,officeWall,decor);
  boxM(front+.09,right-.085,back,right,0,H,officeWall,decor);
  boxM(back,left,back+.04,right,0,H,officeWall,decor);
  boxM(front+.09,left,back,right,H-.015,H,M.ceil,decor);
  const rearLeft=left+.19, rearRight=left+1.72, rearSill=.855, rearHeader=2.225;
  decalM(back-.004,(rearLeft+rearRight)/2,'w',rearRight-rearLeft,rearHeader-rearSill,
    (rearSill+rearHeader)/2,suiteDaylight,0);
  for(const z of [rearLeft,(rearLeft+rearRight)/2,rearRight]){
    boxM(back-.035,z-.018,back,z+.018,rearSill,rearHeader,entryFrame,decor);
  }
  for(const y of [rearSill,rearHeader]){
    boxM(back-.035,rearLeft,back,rearRight,y-.018,y+.018,entryFrame,decor);
  }
  clubChair(west+30,north+29,-Math.PI/2,stdS(0x514944,{roughness:.9}));
  const shelfLeft=left+1.8, shelfRight=left+2.88, shelfFront=back-.32;
  for(const z of [shelfLeft,(shelfLeft+shelfRight)/2,shelfRight]){
    boxM(shelfFront,z-.025,back,z+.025,0,1.92,oakStile,decor);
  }
  const darkBacking=stdS(0x65442d);
  boxM(back-.018,shelfLeft,back,shelfRight,0,1.92,darkBacking,decor);
  const books=[0x546d78,0x8f5636,0xb39c6c,0x3a4c44,0xc4af95].map(color=>stdS(color));
  for(const [i,y] of [.1,.48,.84,1.2,1.56,1.89].entries()){
    boxM(shelfFront,shelfLeft,back,shelfRight,y,y+.03,oakStile,decor);
    if(i===5)continue;
    books.forEach((material,j)=>{
      const z=shelfLeft+.1+j*.16+(j>2?.16:0);
      boxM(shelfFront+.065,z,back-.025,z+.04+(j%2)*.025,y+.03,y+.19+(i+j)%3*.035,material,decor);
    });
  }

  const [pc,px]=cvs(160,232);
  px.fillStyle='#1b1a18';px.fillRect(0,0,160,232);
  px.fillStyle='#73706a';px.fillRect(0,94,160,3);px.fillRect(0,158,160,3);
  px.fillStyle='#f2eee7';px.textAlign='center';px.textBaseline='middle';
  px.font='600 38px Arial,sans-serif';px.fillText('6.424',80,50);
  px.font='500 18px Arial,sans-serif';px.fillText('HERB KELLEHER',80,126);
  for(const [u,v] of [[48,185],[48,192],[55,192],[70,185],[77,185],[77,199],[92,185],[92,199]]){
    px.beginPath();px.arc(u,v,1.7,0,Math.PI*2);px.fill();
  }
  decalM(front,(windowRight+doorLeft)/2,'w',.165,.24,1.48,new THREE.MeshBasicMaterial({map:tex(pc)}),.014);

  const [c,x]=cvs(1024,300);
  x.textAlign='center';x.fillStyle='#211e1a';x.shadowColor='rgba(35,30,23,.4)';x.shadowOffsetX=2;
  x.shadowOffsetY=4;x.shadowBlur=3;
  x.font='700 78px Georgia,serif';
  x.fillText('HERB KELLEHER',512,84);x.fillText('ENTREPRENEURSHIP',512,180);x.fillText('CENTER',512,276);
  decalM(front,(windowLeft+doorRight)/2,'w',1.94,.52,2.43,
    new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false}),.017);
}
// dark threshold strip where the corridor meets the vestibule, with an EXIT sign over it (video)
box(1400,714,1430,716,0,.006,M.black,{collide:false,cam:false});
exitSign(1415,714,'s',H-.12);
// 6.422: the glazed oak leaf, dark transom and sidelight all look into the conference room.
{
 const cx=X(1365),front=Z(780),trim={collide:false,cam:false};
 const panel=(l,r,base,top,material,depth=.06,setback=0)=>
   boxM(cx-r,front+setback,cx-l,front+setback+depth,base,top,material,trim);
 const leafL=-.49,leafR=.48,sideR=.79,leafTop=2.17,header=H-.025;
 panel(cx-X(1417),leafL,0,H,M.cream,.14);
 panel(sideR,cx-X(1339),0,H,M.cream,.14);
 panel(leafL,sideR,header,H,M.cream,.14);
 box(1334,775,1346,781,0,H,M.cream);
 const glass=(l,r,b,t,mat=entryGlass)=>decalM(cx-(l+r)/2,front,'n',r-l,t-b,(b+t)/2,mat,-.027);
 const darkGlass=entryGlass.clone();darkGlass.color.set(0x344653).convertSRGBToLinear();darkGlass.opacity=.66;
 glass(leafR,sideR,.026,leafTop,darkGlass);glass(leafL,sideR,leafTop,header,darkGlass);
 for(const u of [leafL,sideR])panel(u-.027,u+.027,0,header,entryFrame,.085,-.022);
 panel(leafR-.030,leafR+.025,0,leafTop,entryFrame,.085,-.022);
 for(const y of [leafTop,header])panel(leafL,sideR,y-.029,y+.018,entryFrame,.085,-.022);
 panel(leafR,sideR,0,.033,entryFrame,.075,-.016);

 const glassL=-.315,glassR=.295,glassB=.285,glassT=1.96;
 for(const [l,r,b,t] of [[leafL+.027,glassL,0,leafTop-.029],[glassR,leafR-.030,0,leafTop-.029],
   [glassL,glassR,0,glassB],[glassL,glassR,glassT,leafTop-.029]]){
   const wood=panel(l,r,b,t,oakStile,.052);
   const {position,uv}=wood.geometry.attributes;
   for(let i=0;i<position.count;i++){
     const u=cx-wood.position.x-position.getX(i),y=wood.position.y+position.getY(i);
     uv.setXY(i,(u-leafL)/(leafR-leafL),y/leafTop);
   }
 }
 glass(glassL,glassR,glassB,glassT);
 for(const u of [glassL,glassR])panel(u-.016,u+.016,glassB,glassT,entryFrame,.059,-.008);
 for(const y of [glassB,glassT])panel(glassL-.016,glassR+.016,y-.017,y+.017,entryFrame,.059,-.008);
 panel(.335,.424,.97,1.20,entryFrame,.036,-.032);
 panel(.255,.400,.959,1,entryFrame,.040,-.069);
 for(const y of [.33,1.06,1.87])panel(leafL+.025,leafL+.055,y-.044,y+.044,entryFrame,.04,-.015);
 const [kc,kx]=cvs(72,132);
 kx.fillStyle='#282726';kx.fillRect(0,0,72,132);kx.fillStyle='#aea9a3';kx.textAlign='center';kx.font='600 12px sans-serif';
 for(let row=0;row<4;row++)for(let col=0;col<3;col++){
   const x=15+col*21,y=30+row*22;kx.fillText(row===3?['•','0','•'][col]:String(row*3+col+1),x,y);
 }
 decalM(cx-.379,front,'n',.061,.116,1.126,new THREE.MeshBasicMaterial({map:tex(kc)}),.034);
 const [pc,px]=cvs(128,192);px.fillStyle='#252423';px.fillRect(0,0,128,192);
 px.fillStyle='#9b9993';px.fillRect(0,148,128,44);
 px.fillStyle='#e4ded3';px.font='19px Georgia,serif';px.fillText('Conference',12,35);px.fillText('Room',12,59);px.fillText('6.422',12,125);
 decalM(cx+.80,front,'n',.185,.278,1.44,new THREE.MeshBasicMaterial({map:tex(pc)}),.021);
 const stop=new THREE.Mesh(new THREE.CylinderGeometry(.025,.030,.018,16),entryFrame);
 stop.rotation.x=Math.PI/2;stop.position.set(cx+1.04,.81,front-.01);scene.add(stop);
 const [oc,ox]=cvs(72,106);
 ox.fillStyle='#d7c9aa';ox.fillRect(0,0,72,106);
 ox.fillStyle='#8c7b62';
 for(const y of [22,65]){ox.fillRect(28,y,4,12);ox.fillRect(41,y,4,12);ox.fillRect(34,y+15,6,5);}
 decalM(cx+1.24,front,'n',.087,.128,.335,new THREE.MeshBasicMaterial({map:tex(oc)}),.016);

 const grey=stdS(0x8394a0,{roughness:.83}),roomBase=stdS(0x394247);
 const floor=new THREE.Shape();rectPath(floor,1339,780,1417,945);flat(floor,M.carpet,.009);
 for(const [a,b,c,d] of [[1339,780,1342,945],[1414,780,1417,945],[1339,942,1417,945]]){
   box(a,b,c,d,0,H,grey,trim);box(a-.025,b-.025,c+.025,d+.025,0,.105,roomBase,trim);
 }
 const rear=Z(941.8);
 decalM(X(1378),rear,'n',2.92,1.29,1.86,suiteDaylight,.018);
 for(const mx of [1345,1366,1388,1411])box(mx-.7,941,mx+.7,942,1.215,2.51,entryFrame,trim);
 for(const y of [1.19,2.51])box(1345,941,1411,942,y,y+.035,entryFrame,trim);
 box(1351,924,1371,937,0,.76,stdS(0x675d55),trim);
 box(1401,892,1412,916,0,1.12,stdS(0x8e8070),trim);
 const tableTop=stdS(0x566c77,{roughness:.24,metalness:.17});
 const table=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.060,40),tableTop);
 table.scale.set(.56,1,1.35);table.position.set(X(1374),.755,Z(881));scene.add(table);
 for(const mz of [866,896])box(1369,mz-2,1379,mz+2,0,.73,entryFrame,trim);
 const seatMaterial=stdS(0x5a6063),chairBack=stdS(0xb9c1c3);
 for(const [mx,mz,rot] of [[1374,846,0],[1374,916,Math.PI],[1352,868,Math.PI/2],[1352,893,Math.PI/2],[1396,868,-Math.PI/2],[1396,893,-Math.PI/2]]){
   const chair=new THREE.Group();chair.position.set(X(mx),0,Z(mz));chair.rotation.y=rot;
   const part=(w,h,d,material,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);chair.add(m)};
   part(.45,.071,.45,seatMaterial,0,.45,0);part(.45,.38,.064,chairBack,0,.72,-.19);
   part(.049,.40,.049,chairBack,0,.228,0);part(.5,.034,.05,chairBack,0,.045,0);part(.05,.034,.5,chairBack,0,.045,0);
   for(const x of [-.24,.24]){part(.04,.19,.033,chairBack,x,.54,0);part(.066,.037,.31,seatMaterial,x,.632,-.04);}
   scene.add(chair);
 }
 const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.101,.073,.047,16),stdS(0x9d5940,{roughness:.6}));
 bowl.position.set(X(1374),.81,Z(880));scene.add(bowl);
 for(const mx of [1354,1396])for(const mz of [814,858,905])box(mx-6,mz-13,mx+6,mz+13,H-.026,H-.013,M.light,trim);
}
// stair lobby: recessed extinguisher cabinet on the thick wall west of 6.422
{const [ec,ex]=cvs(128,320);ex.fillStyle='#2f3336';ex.fillRect(0,0,128,320);
 ex.fillStyle='#c0281f';ex.fillRect(40,90,46,190);ex.beginPath();ex.arc(63,90,23,Math.PI,0);ex.fill();ex.fillStyle='#1b1b1b';ex.fillRect(52,40,22,30);ex.fillRect(84,60,8,150);
 ex.fillStyle='#f08a24';ex.fillRect(74,110,26,40);ex.fillStyle='rgba(255,255,255,.18)';ex.beginPath();ex.moveTo(6,6);ex.lineTo(60,6);ex.lineTo(6,170);ex.fill();
 const o=new THREE.Mesh(new THREE.BoxGeometry(.04,.78,.34),stdS(0xb9bcbf,{roughness:.3,metalness:.7}));o.position.set(X(1319)-.02,1.36,Z(812));scene.add(o);
 decalM(X(1319)-.04,Z(812),'w',.27,.7,1.36,std({map:tex(ec),roughness:.15}),.003);}
// 6.420: a closed left leaf and a right leaf swung out beside the bench hall.
{
  const wallX=X(1255), center=Z(640+(787-640)*.73), half=.95, head=2.24, jamb=.045;
  const right=center-half, left=center+half;
  const decor={collide:false,cam:false};
  boxM(wallX-.13,Z(640),wallX,right,0,H,M.cream,decor);
  boxM(wallX-.13,left,wallX,Z(787),0,H,M.cream,decor);
  boxM(wallX-.13,right,wallX,left,head,H,M.cream,decor);
  for(const j of [right,left-jamb])boxM(wallX-.105,j,wallX+.025,j+jamb,0,head,entryFrame,decor);
  boxM(wallX-.105,right,wallX+.025,left,head-.048,head,entryFrame,decor);
  boxM(wallX-.12,right,wallX+.07,left,0,.013,entryFrame,decor);

  const leafWidth=half-jamb-.014;
  for(const [hinge,angle,open] of [[left-jamb-.006,Math.PI/2,false],[right+jamb+.006,-.14,true]]){
    const pivot=new THREE.Group();
    pivot.position.set(wallX+.018,0,hinge);
    pivot.rotation.y=angle;
    scene.add(pivot);
    const leaf=new THREE.Mesh(new THREE.BoxGeometry(leafWidth,head-.065,.042),oakStile);
    leaf.position.set(leafWidth/2,head/2-.004,0);
    pivot.add(leaf);
    if(open){
      camBlockers.push(leaf);
      segs.push({ax:pivot.position.x,az:hinge,bx:pivot.position.x+Math.cos(angle)*leafWidth,bz:hinge-Math.sin(angle)*leafWidth,h:.025});
    }
    for(const face of [-1,1]){
      const lockX=leafWidth-.065;
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.036,.10,.012),entryFrame);
      plate.position.set(lockX,1.02,face*.025);
      pivot.add(plate);
      const neck=new THREE.Mesh(new THREE.BoxGeometry(.027,.028,.048),entryFrame);
      neck.position.set(lockX,1.02,face*.048);
      pivot.add(neck);
      const lever=new THREE.Mesh(new THREE.BoxGeometry(.105,.027,.023),entryFrame);
      lever.position.set(lockX-.041,1.02,face*.071);
      pivot.add(lever);
    }
  }
  decalM(wallX,left+.21,'e',.17,.255,1.48,new THREE.MeshBasicMaterial({map:plaqueTex('6.420','CONFERENCE')}),.017);

  const [name,letters]=cvs(1024,172);
  letters.textAlign='center';
  for(const [word,y,size] of [['REPUBLIC CAPITAL GROUP',69,67],['WEALTH MANAGEMENT CONFERENCE ROOM',142,38]]){
    fitText(letters,word,995,size,600,'Georgia,serif');
    letters.fillStyle='rgba(78,58,39,.5)';letters.fillText(word,515,y+4);
    letters.fillStyle='#191715';letters.fillText(word,512,y);
  }
  decalM(wallX,center,'e',2.34,.39,2.445,new THREE.MeshBasicMaterial({map:tex(name),transparent:true}),.019);

  const [exit,sign]=cvs(240,88);
  sign.fillStyle='#f4f1e9';sign.fillRect(0,0,240,88);
  sign.strokeStyle='#ca1d24';sign.lineWidth=8;
  sign.beginPath();sign.moveTo(51,25);sign.lineTo(31,44);sign.lineTo(51,63);sign.stroke();
  sign.fillStyle='#ca1d24';sign.font='700 63px sans-serif';sign.textAlign='center';sign.textBaseline='middle';sign.fillText('EXIT',143,47);
  const exitFace=new THREE.MeshBasicMaterial({map:tex(exit),toneMapped:false});
  boxM(wallX+.016,center-.245,wallX+.074,center+.245,H-.151,H-.017,
    [exitFace,M.plain,M.plain,M.plain,M.plain,M.plain],decor);

  // Furnish the room behind the real opening, with daylight through vertical blinds.
  const floor=new THREE.Shape();rectPath(floor,1006,641,1253,786);flat(floor,M.carpet,.005);
  box(1005,640,1007,787,0,H,M.cream,decor);
  box(1005,640,1253,642,0,H,M.cream,decor);
  box(1005,785,1253,787,0,H,M.cream,decor);
  const blind=stdS(0xe5e1d4,{roughness:.84});
  for(const [a,b] of [[660,696],[697,733],[734,770]]){
    const z=(a+b)/2;
    decal(1007,z,'e',(b-a)*S,1.58,1.72,suiteDaylight,.02);
    box(1007,a,1010,b,.92,.98,entryFrame,decor);
    box(1007,a,1010,b,2.46,2.52,entryFrame,decor);
    for(const j of [a,b])box(1007,j-.6,1009,j+.6,.98,2.46,entryFrame,decor);
    for(let i=a+2;i<b;i+=4)box(1010,i-.55,1012,i+.55,1.02,2.45,blind,decor);
  }
  const walnut=stdS(0x4d3026,{roughness:.48});
  box(1060,723,1182,755,.72,.80,walnut,decor);
  for(const x of [1079,1163])box(x-3,727,x+3,751,0,.72,walnut,decor);
  for(const x of [1071,1097,1123,1149,1175]){
    chair(x,714,0,'black');
    chair(x,764,Math.PI,'black');
  }
  const screen=stdS(0x1d2229,{roughness:.28});
  box(1037,697,1040,725,1.12,1.83,entryFrame,decor);
  box(1040,698,1040.4,724,1.15,1.80,screen,decor);
  box(1038,709,1043,713,.74,1.13,entryFrame,decor);
  box(1030,699,1050,723,.67,.74,walnut,decor);
  const daylight=new THREE.PointLight(0xe9f2ff,.85,12,1.35);
  daylight.position.set(X(1035),2.32,Z(735));scene.add(daylight);
}
// Round waste bin and teal benches on the right; blue recycling bin around the left corner.
for(const [u1,u2] of [[1268,1295],[1297,1324]]){
  box(u1,715,u2,727,.37,.44,M.wood,{cam:false});
  box(u1+1,716,u2-1,726,.44,.53,stdS(0x4f8a84,{roughness:.9}),{collide:false,cam:false});
  for(const x of [u1+2,u2-5])box(x,717,x+3,725,0,.37,M.wood,{collide:false,cam:false});
}
{
  const waste=stdS(0xf0efea,{roughness:.6}),x=X(1261),z=Z(721);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.24,.22,.72,24,1,true),waste);
  body.position.set(x,.36,z);scene.add(body);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.016,8,24),waste);
  rim.position.set(x,.72,z);rim.rotation.x=Math.PI/2;scene.add(rim);
  const opening=new THREE.Mesh(new THREE.CircleGeometry(.222,24),M.dark);
  opening.position.set(x,.66,z);opening.rotation.x=-Math.PI/2;scene.add(opening);
  addCollider(x-.24,z-.24,x+.24,z+.24);
}
bin(1261,792,true);
// waiting chairs inside the suite lounge (photo): black, teal fabric, orange leather
function chair(mx,my,rot,kind){
  const g=new THREE.Group();g.position.set(X(mx),0,Z(my));g.rotation.y=rot;
  const B=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
  if(kind==='orange'){const m=stdS(0xd2552f,{roughness:.45});B(.78,.42,.74,m,0,.25,0);B(.78,.5,.16,m,0,.68,-.3);B(.13,.3,.74,m,-.33,.56,0);B(.13,.3,.74,m,.33,.56,0);B(.7,.06,.66,M.black,0,.03,0)}
  else{const seat=kind==='teal'?stdS(0x86b8b8,{roughness:.95}):stdS(0x1e1f22,{roughness:.5});const fr=kind==='teal'?stdS(0x4a1f14,{roughness:.45}):stdS(0x141414,{roughness:.45});
    B(.58,.1,.56,seat,0,.46,0);B(.58,.48,.08,seat,0,.8,-.26);
    for(const sx of [-1,1]){B(.05,.46,.05,fr,sx*.27,.23,.24);B(.05,.46,.05,fr,sx*.27,.23,-.24);B(.06,.05,.56,fr,sx*.3,.68,0);B(.05,.22,.05,fr,sx*.3,.57,.24)}}
  scene.add(g);addCollider(X(mx)-.38,Z(my)-.38,X(mx)+.38,Z(my)+.38);
}
function clubChair(mx,my,rot,mat=M.green){
  const g=new THREE.Group();g.position.set(X(mx),0,Z(my));g.rotation.y=rot;
  const B=(w,h,d,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);g.add(o);return o};
  B(.84,.3,.78,0,.2,0);B(.6,.14,.6,0,.42,.06);B(.84,.5,.18,0,.6,-.32);B(.15,.32,.74,-.36,.52,0);B(.15,.32,.74,.36,.52,0);
  for(const [x,z] of [[-.34,-.3],[.34,-.3],[-.34,.3],[.34,.3]]){const f=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.05,8),M.steel);f.position.set(x,.025,z);g.add(f)}
  scene.add(g);addCollider(X(mx)-.43,Z(my)-.43,X(mx)+.43,Z(my)+.43);
}
for(const [u,v,r] of [[250,532,.5],[585,538,0],[628,540,.15],[900,538,0],[945,540,-.15],[1215,538,0],[1258,540,.2]])clubChair(wu(u),wv(v),r);

// ---------- walkway between CBA and CBA North ----------
const wb=(u1,v1,u2,v2,y0,y1,mat,o)=>box(wu(u1),wv(v1),wu(u2),wv(v2),y0,y1,mat,o);
// Let daylight into both landings, with solid wall alongside the escalator runs.
{
  const wall=Z(wv(WALK_WALL)),wallBack=Z(wv(WALK_WALL-15)),top=H+.35;
  const sill=.48,head=2.59,trim={collide:false,cam:false};
  const banks=[[178,528],[1182,1448]];
  const wallPart=(a,b,y0,y1)=>boxM(a,wallBack,b,wall,y0,y1,M.white,{collide:false});
  let edge=X(wu(165));
  for(const [u0,u1] of banks){
    const a=X(wu(u0)),b=X(wu(u1)),width=b-a;
    wallPart(edge,a,0,top);wallPart(a,b,0,sill);wallPart(a,b,head,top);
    boxM(a,wall-.008,b,wall+.012,0,.1,entryFrame,trim);
    for(const y of [sill,head])boxM(a-.03,wall-.13,b+.03,wall+.014,y-.033,y+.033,entryFrame,trim);
    const count=Math.ceil(width/1.75);
    for(let i=0;i<=count;i++){
      const x=a+i*width/count;
      boxM(x-.029,wall-.13,x+.029,wall+.012,sill,head,entryFrame,trim);
    }
    boxM(a,wall-.055,b,wall-.042,sill,head,entryGlass,{collide:false});
    const viewLeft=Math.max(a-1.05,X(wu(165))),viewRight=Math.min(b+1.05,X(wu(1445)));
    decalM((viewLeft+viewRight)/2,wall-.6,'s',viewRight-viewLeft,4.1,1.45,suiteDaylight,0);
    edge=b;
  }
  wallPart(edge,X(wu(1460)),0,top);
  addCollider(X(wu(165)),wallBack,X(wu(1460)),wall);
}
wb(1445,250,1460,WALK_WALL,0,H+.35,M.white);wb(1460,250,1660,265,0,H+.35,M.white);wb(1495,485,1660,500,0,H+.35,M.white);
// ---- CBA North corridor (photos): glass-front suite on the left, bench hall on the right, Rosenbaum Center ahead ----
{
  const hang=(lines,arrow,w,h,mx,my,rot)=>{const TW=1024,TH=Math.round(1024*h/w);const [c,x]=cvs(TW,TH);
    x.fillStyle='#2a2220';x.fillRect(0,0,TW,TH);x.fillStyle='#f6f5f1';x.fillRect(12,12,TW-24,TH-24);x.fillStyle='#1c1c1c';
    const L0=arrow==='←'?TW*.15:TW*.05,R0=arrow==='→'?TW*.85:TW*.95,avail=R0-L0;
    let fs=(TH-48)/(lines.length*1.25);x.font=`500 ${fs}px ${UIF}`;
    const wmax=Math.max(...lines.map(t=>x.measureText(t).width));if(wmax>avail){fs*=avail/wmax;x.font=`500 ${fs}px ${UIF}`}
    const flushR=arrow==='←',gap=fs*1.25,yA=TH/2-(lines.length-1)*gap/2;x.textBaseline='middle';x.textAlign=flushR?'right':'left';
    lines.forEach((t,k)=>x.fillText(t,flushR?R0:L0,yA+k*gap));
    if(arrow){const ay=flushR?TH/2:yA,len=TW*.085,hw=Math.min(TH*.11,fs*.55),x0=flushR?TW*.04:TW*.955-len;
      x.strokeStyle='#1c1c1c';x.lineWidth=Math.max(6,fs*.14);x.lineCap='round';x.lineJoin='round';x.beginPath();
      if(flushR){x.moveTo(x0+len,ay);x.lineTo(x0,ay);x.moveTo(x0+hw,ay-hw);x.lineTo(x0,ay);x.lineTo(x0+hw,ay+hw)}
      else{x.moveTo(x0,ay);x.lineTo(x0+len,ay);x.moveTo(x0+len-hw,ay-hw);x.lineTo(x0+len,ay);x.lineTo(x0+len-hw,ay+hw)}
      x.stroke()}
    const m=new THREE.MeshBasicMaterial({map:tex(c)});const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.05),[M.dark,M.dark,M.dark,M.dark,m,m]);
    b.position.set(X(mx),H-.12-h/2,Z(my));b.rotation.y=rot;scene.add(b);
    for(const d of [-w*.4,w*.4]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.12,6),M.steel);r.position.set(X(mx)+Math.cos(rot)*d,H-.06,Z(my)-Math.sin(rot)*d);scene.add(r)}};
  hang(['Republic Capital Group','Wealth Management Conference Room'],'→',1.45,.27,1305,746,Math.PI/2);
  // big hanging sign at the start of the corridor (photo)
  {const [c,x]=cvs(1024,300);x.fillStyle='#2a2220';x.fillRect(0,0,1024,300);x.fillStyle='#f6f5f1';x.fillRect(10,26,1004,264);
   x.fillStyle='#9a3324';x.font='500 15px Georgia,serif';x.textAlign='left';x.fillText('THE UNIVERSITY OF TEXAS AT AUSTIN',300,52);
   x.fillStyle='#1c1c1c';x.textAlign='right';x.font=`500 46px ${UIF}`;
   x.fillText('Rosenbaum Center for',985,100);x.fillText('Behavioral Business Studies',985,150);x.fillText('Republic Capital Group',985,212);x.fillText('Wealth Management Conference Room',985,262);
   x.lineWidth=8;x.strokeStyle='#1c1c1c';x.beginPath();x.moveTo(70,250);x.lineTo(70,190);x.stroke();x.beginPath();x.moveTo(48,212);x.lineTo(70,186);x.lineTo(92,212);x.stroke();
   const sm=new THREE.MeshBasicMaterial({map:tex(c)});
   const hs=new THREE.Mesh(new THREE.BoxGeometry(2.1,.62,.06),[M.dark,M.dark,M.dark,M.dark,sm,sm]);hs.position.set(X(32),H-.36,Z(525));hs.rotation.y=-Math.PI/2;scene.add(hs);
   for(const dz of [-.8,.8]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.06,6),M.steel);r.position.set(X(32),H-.03,Z(525)+dz);scene.add(r)}}
  // glass front of the office suite on the left, right leaf swung open (photo)
  {const gz=Z(485),xa=X(103),xb=X(208),da=X(129),db=X(180);
   for(const [a,b] of [[xa,da],[db,xb]]){const gp=new THREE.Mesh(new THREE.PlaneGeometry(b-a,H-.2),M.glass);gp.position.set((a+b)/2,(H-.2)/2,gz);scene.add(gp);addCollider(a,gz-.05,b,gz+.05);
     boxM(a,gz-.05,b,gz+.05,0,.12,M.bronze,{collide:false,cam:false})}
   boxM(xa,gz-.07,xb,gz+.07,H-.2,H,M.bronze,{collide:false,cam:false});
   boxM(da-.03,gz-.05,da+.03,gz+.05,0,H-.2,M.bronze,{collide:false,cam:false});boxM(db-.03,gz-.05,db+.03,gz+.05,0,H-.2,M.bronze,{collide:false,cam:false});
   glassDoors(da,db,gz,H-.25);}
  // waiting area: black · light blue · orange · black chairs against the grey partition, light blue by the glass (photo)
  chair(150,428,0,'black');chair(162,428,0,'teal');chair(175,430,0,'orange');chair(188,433,-.35,'black');chair(199,462,-1.25,'teal');
  basket(110,468);
  // end wall: Rosenbaum Center opening with its name and an EXIT sign above
  box(289,503,298,535,2.3,H,M.bright,{collide:false});
  {const [lc,lx]=cvs(1024,150);lx.clearRect(0,0,1024,150);lx.fillStyle='#3a3530';lx.textAlign='center';
   lx.font=`600 62px ${SIGNF}`;lx.fillText('Rosenbaum Center for',512,62);lx.fillText('Behavioral Business Studies',512,134);
   decal(289,519,'w',2.5,.37,2.47,new THREE.MeshBasicMaterial({map:tex(lc),transparent:true}),.012);}
  exitSign(285,497,'w',H-.1);
  // whiteboard easel with a STOP drawing and a small sign stand, left of the opening (photos)
  {const [c,x]=cvs(320,420);x.fillStyle='#fbfbf8';x.fillRect(0,0,320,420);x.fillStyle='#b9bdc0';x.fillRect(0,0,320,8);x.fillRect(0,412,320,8);x.fillRect(0,0,8,420);x.fillRect(312,0,8,420);
   x.strokeStyle='#c8433a';x.lineWidth=4;x.font='italic 34px "Comic Sans MS",cursive';x.fillStyle='#c8433a';x.fillText('Welcome to the',40,70);x.fillText('Behavioral Lab',44,112);
   x.beginPath();for(let k=0;k<8;k++){const a=k/8*Math.PI*2+Math.PI/8;x.lineTo(170+Math.cos(a)*48,220+Math.sin(a)*48)}x.closePath();x.stroke();x.font='700 26px sans-serif';x.fillText('STOP',138,230);
   x.beginPath();x.moveTo(40,220);x.lineTo(110,220);x.lineTo(98,210);x.moveTo(110,220);x.lineTo(98,230);x.stroke();
   x.fillStyle='#2f5fa8';x.font='italic 26px "Comic Sans MS",cursive';x.fillText('We will be',90,320);x.fillText('with you shortly',60,356);
   const wm=new THREE.MeshStandardMaterial({map:tex(c),roughness:.3,side:THREE.DoubleSide});
   const eg=new THREE.Group();eg.position.set(X(280),0,Z(494));eg.rotation.y=-Math.PI/2+.35;
   const bd=new THREE.Mesh(new THREE.PlaneGeometry(.68,.9),wm);bd.position.set(0,1.3,0);bd.rotation.x=-.12;eg.add(bd);
   for(const [lx_,lz,rx] of [[-.3,.12,-.12],[.3,.12,-.12],[0,-.35,.35]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1.85,6),M.steel);l.position.set(lx_,.9,lz);l.rotation.x=rx;eg.add(l)}
   scene.add(eg);addCollider(X(280)-.3,Z(494)-.3,X(280)+.3,Z(494)+.3);
   const st=new THREE.Group();st.position.set(X(268),0,Z(490));st.rotation.y=-Math.PI/2;
   const base_=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.03,16),M.black);base_.position.y=.015;st.add(base_);
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1.05,8),M.black);pole.position.y=.53;st.add(pole);
   const [c2,x2]=cvs(128,170);x2.fillStyle='#111';x2.fillRect(0,0,128,170);x2.fillStyle='#fafafa';x2.fillRect(8,8,112,154);x2.fillStyle='#222';x2.font='600 13px sans-serif';
   ['Rosenbaum Center','Study participants:','please wait to be','called by a','researcher.'].forEach((t,i)=>x2.fillText(t,14,34+i*22));
   const sp_=new THREE.Mesh(new THREE.PlaneGeometry(.28,.37),new THREE.MeshBasicMaterial({map:tex(c2),side:THREE.DoubleSide}));sp_.position.y=1.2;sp_.rotation.x=-.25;st.add(sp_);
   scene.add(st);}
  // small Rosenbaum Center arrow plaque on the left wall (photo)
  {const [c,x]=cvs(128,170);x.fillStyle='#1c1c1c';x.fillRect(0,0,128,170);x.fillStyle='#f4f1ea';x.fillRect(8,8,112,154);x.fillStyle='#1c1c1c';x.font='600 15px sans-serif';
   ['Rosenbaum','Center for','Behavioral','Business Studies'].forEach((t,i)=>x.fillText(t,14,34+i*22));x.font='700 30px sans-serif';x.fillText('→',40,145);
   decal(258,485,'s',.2,.27,1.5,new THREE.MeshBasicMaterial({map:tex(c)}),.015);}
  // notices and the bench on the end wall right of the opening, someone waiting there (photos)
  const cush=std({color:0x3f7f78,roughness:.6});cush.color.convertSRGBToLinear();
  const bench=(x1,y1,x2,y2)=>{box(x1,y1,x2,y2,0,.44,M.wood,{cam:false});box(x1+.6,y1+.6,x2-.6,y2-.6,.44,.5,cush,{collide:false,cam:false})};
  {const [c,x]=cvs(128,160);x.fillStyle='#fafafa';x.fillRect(0,0,128,160);x.strokeStyle='#c8433a';x.lineWidth=8;x.beginPath();x.arc(64,80,38,0,7);x.stroke();x.beginPath();x.moveTo(38,54);x.lineTo(90,106);x.stroke();
   decal(290,548,'w',.3,.36,1.62,new THREE.MeshBasicMaterial({map:tex(c)}),.015);
   const [c2,x2]=cvs(192,128);x2.fillStyle='#fafafa';x2.fillRect(0,0,192,128);x2.fillStyle='#9a2a2a';x2.fillRect(10,10,172,108);x2.fillStyle='#fff';x2.font='700 18px sans-serif';x2.fillText('STUDENTS:',22,42);x2.font='500 14px sans-serif';x2.fillText('Participate in',22,66);x2.fillText('research studies',22,86);
   decal(290,548,'w',.36,.24,1.2,new THREE.MeshBasicMaterial({map:tex(c2)}),.015);}
  bench(278,537,290,563);
  {
   const av=reference.makeAvatar({shirt:0x1b1b1b,skin:0x9c6a48,skinHex:'#9c6a48',hair:0x18110d,pants:0x2f3a55,shoes:0x8a8f96});
   av.g.name='Visitor waiting at the Rosenbaum Center';
   av.g.scale.setScalar(.9);scene.add(av.g,av.sh);
   av.g.position.set(X(283),-.24,Z(551));av.g.rotation.y=-Math.PI/2;av.legL.rotation.x=av.legR.rotation.x=-Math.PI/2;av.armL.rotation.x=av.armR.rotation.x=-1.0;av.head.rotation.x=.35;
   av.sh.position.set(av.g.position.x,.02,av.g.position.z);}
  // hanging signs where the bench hall turns off: Republic Capital Group → (facing the corridor), Rosenbaum Center (facing the bench hall)
  hang(['Republic Capital Group','Wealth Management Conference Room'],'→',1.5,.4,232,540,-Math.PI/2);
  hang(['Rosenbaum Center for','Behavioral Business Studies'],'',1.0,.36,268,580,0);
  // White exit door and charcoal jamb at the end of the 6.492 hall.
  {
    const mx=317.5,my=168,cx=X(mx),wall=Z(my),half=.47,head=2.19,jamb=.041;
    const trim={collide:false,cam:false};
    const leaf=stdS(0xeeeae3,{roughness:.44});
    for(const edge of [cx-half,cx+half-jamb]){
      boxM(edge,wall,edge+jamb,wall+.056,0,head,entryFrame,trim);
    }
    boxM(cx-half,wall,cx+half,wall+.056,head-jamb,head,entryFrame,trim);
    boxM(cx-half+jamb+.005,wall,cx+half-jamb-.005,wall+.028,.012,head-jamb-.006,leaf,trim);
    const latch=cx+.324;
    boxM(latch-.023,wall+.028,latch+.023,wall+.039,.976,1.088,entryFrame,trim);
    boxM(latch-.016,wall+.037,latch+.016,wall+.076,1.003,1.035,entryFrame,trim);
    boxM(latch-.105,wall+.065,latch+.016,wall+.09,1.006,1.032,entryFrame,trim);
    exitSign(mx,my+1.5,'s',H-.21);
  }
  // long cork bulletin board on the right, just inside the Rosenbaum opening (video)
  {const [c,x]=cvs(1024,288);x.fillStyle='#b58a52';x.fillRect(0,0,1024,288);x.fillStyle='#c49a63';x.fillRect(14,14,996,260);
   for(let i=0;i<5000;i++){x.fillStyle=`rgba(120,80,40,${rnd()*.3})`;x.fillRect(14+rnd()*996,14+rnd()*260,1.5,1.5)}
   for(let i=0;i<14;i++){const fx=30+i*70+(rnd()-.5)*16,fy=30+rnd()*100,fw=46+rnd()*20,fh=70+rnd()*50;x.save();x.translate(fx+fw/2,fy+fh/2);x.rotate((rnd()-.5)*.1);
     x.fillStyle=['#f7f5ee','#eaf0f7','#fff4c9','#f4e1e1','#e6f2e6'][i%5];x.fillRect(-fw/2,-fh/2,fw,fh);x.fillStyle=['#bf5700','#1f4e8c','#333','#7a3b6e'][i%4];x.fillRect(-fw/2+5,-fh/2+6,fw-10,10);
     x.fillStyle='rgba(60,60,60,.6)';for(let k=0;k<5;k++)x.fillRect(-fw/2+5,-fh/2+24+k*9,fw-10-rnd()*12,3);x.fillStyle='#c8433a';x.beginPath();x.arc(0,-fh/2+3,3,0,7);x.fill();x.restore()}
   decal(340,535,'n',4.0,1.3,1.5,new THREE.MeshStandardMaterial({map:tex(c),roughness:.9}),.02);}

  // ---- bench hall down to the stairs (photos): 6.304 suite on the right, 6.499 on the left ----
  bench(277,600,290,638);bench(277,641,290,679);bench(277,682,290,720);   // row on the left
  bench(210,662,223,695);bench(210,698,223,728);                           // right side, past the first 6.304 opening
  box(211,738,226,755,0,.5,M.wood,{cam:false});                            // low wood cube
  bin(218,575);bin(218,591,true);                                          // grey + blue, where the suite starts
  {const [c,x]=cvs(128,96);x.fillStyle='#1c1c1c';x.fillRect(0,0,128,96);x.fillStyle='#e8e2d4';x.font='italic 500 20px Georgia,serif';x.fillText('Quiet Please',14,40);x.fillText('Office Area',18,70);
   decal(210,570,'e',.22,.16,1.6,new THREE.MeshBasicMaterial({map:tex(c)}),.015);}
  box(210,582,212.5,602,1.6,2.25,M.black,{collide:false,cam:false});
  decal(212.5,592,'e',.85,.6,1.925,std({color:0x15181b,roughness:.2,metalness:.3}),.01);
  decal(210,606,'e',.3,1.5,1.15,std({color:0xf6f0dc,roughness:.8}),.011); // the lighter patch of wall where the suite opening starts
  // 6.304 plaques at both suite openings, Rosenbaum arrow sign, fountain and extinguisher cabinet (photos)
  const pl304=new THREE.MeshBasicMaterial({map:plaqueTex('6.304','')});
  decal(210,656,'e',.19,.285,1.52,pl304,.015);decal(210,811.5,'e',.19,.285,1.75,pl304,.015);
  {const [c,x]=cvs(256,170);x.fillStyle='#1c1c1c';x.fillRect(0,0,256,170);x.fillStyle='#f4f1ea';x.fillRect(8,8,240,154);x.fillStyle='#1c1c1c';x.font='600 24px sans-serif';
   ['Rosenbaum Center','for Behavioral','Business Studies'].forEach((t,i)=>x.fillText(t,18,40+i*30));x.font='500 18px sans-serif';x.fillText('6.402 / 6.499',18,148);x.font='700 34px sans-serif';x.fillText('→',190,148);
   decal(210,802,'e',.36,.24,1.78,new THREE.MeshBasicMaterial({map:tex(c)}),.015);}
  {const wx=X(210),cz=Z(803),ss=stdS(0xc4c7ca,{roughness:.3,metalness:.75}),bowl=stdS(0x8f9296,{roughness:.22,metalness:.85}),body=stdS(0x8b867e,{roughness:.6});
   const bx=(x0,x1,y0,y1,z0,z1,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),m);o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);scene.add(o);return o};
   bx(wx,wx+.46,.78,.92,cz-.23,cz+.23,ss);                       // basin housing
   bx(wx+.06,wx+.41,.915,.925,cz-.18,cz+.18,bowl);               // basin
   bx(wx+.455,wx+.472,.8,.865,cz-.19,cz+.19,stdS(0x3a3d40,{roughness:.5})); // front push bar
   {const b=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.07,10),ss);b.position.set(wx+.32,.955,cz-.15);scene.add(b);
    const sp=bx(wx+.29,wx+.35,.985,1.0,cz-.165,cz-.135,ss);}       // bubbler at the south end
   bx(wx,wx+.32,.36,.78,cz-.2,cz+.2,body);                        // louvered body under the basin
   const [lc,lx]=cvs(128,128);lx.fillStyle='#8b867e';lx.fillRect(0,0,128,128);lx.fillStyle='#4f4b46';for(let k=0;k<9;k++)lx.fillRect(14+k*12,20,6,88);
   const lm=std({map:tex(lc),roughness:.6});
   for(const sd of [-1,1]){const d=new THREE.Mesh(new THREE.PlaneGeometry(.3,.38),lm);d.position.set(wx+.16,.57,cz+sd*.201);d.rotation.y=sd>0?0:Math.PI;scene.add(d)}
   decalM(wx,cz-.02,'e',.42,.52,1.19,ss,.006);                    // stainless backsplash on the wall
   addCollider(wx,cz-.24,wx+.48,cz+.24);}
  {const wx=X(210),cz=Z(788),[ec,ex]=cvs(128,320);ex.fillStyle='#2f3336';ex.fillRect(0,0,128,320);
   ex.fillStyle='#c0281f';ex.fillRect(40,90,46,190);ex.beginPath();ex.arc(63,90,23,Math.PI,0);ex.fill();ex.fillStyle='#1b1b1b';ex.fillRect(52,40,22,30);ex.fillRect(84,60,8,150);
   ex.fillStyle='#f08a24';ex.fillRect(74,110,26,40);ex.fillStyle='rgba(255,255,255,.18)';ex.beginPath();ex.moveTo(6,6);ex.lineTo(60,6);ex.lineTo(6,170);ex.fill();
   const fr=stdS(0xb9bcbf,{roughness:.3,metalness:.7});
   const o=new THREE.Mesh(new THREE.BoxGeometry(.04,.78,.34),fr);o.position.set(wx+.02,1.36,cz);scene.add(o);
   decalM(wx+.04,cz,'e',.27,.7,1.36,std({map:tex(ec),roughness:.15}),.003);}
  // inside the 6.304 suite: TUF poster on the end door, EXIT sign, bench in the lower passage (photos)
  {const [c,x]=cvs(160,224);x.fillStyle='#fbf8f4';x.fillRect(0,0,160,224);x.fillStyle='#9a2a2a';x.font='700 22px Georgia,serif';x.fillText('Are you',40,40);x.fillText('TUF enough?',14,68);
   x.fillStyle='#555';for(let i=0;i<8;i++)x.fillRect(16,90+i*14,128-rnd()*30,6);x.fillStyle='#222';x.fillRect(60,200,40,16);
   decal(90,631,'e',.3,.42,1.55,new THREE.MeshBasicMaterial({map:tex(c)}),.022);}
  exitSign(104,613,'e',H-.2);
  bench(150,843,185,855);
  // stairs at the bottom: double oak doors straight ahead, the corridor along the atrium turns left
  hang(['Republic Capital Group','Wealth Management Conference Room'],'←',1.45,.36,273,843,0);
  {const [c,x]=cvs(160,120);x.fillStyle='#fafafa';x.fillRect(0,0,160,120);x.strokeStyle='#c8433a';x.lineWidth=7;x.beginPath();x.arc(80,62,40,0,7);x.stroke();x.fillStyle='#333';x.fillRect(66,36,28,50);x.beginPath();x.moveTo(52,34);x.lineTo(108,90);x.stroke();
   decal(290,742,'w',.3,.22,1.5,new THREE.MeshBasicMaterial({map:tex(c)}),.015);}
}
wb(145,WALK_WALL-15,165,920,0,H+.35,unrenderedFace); // Finance frontage remains the walkable boundary
wb(165,905,1495,920,0,H+.35,M.white);wb(1495,485,1515,920,0,H+.35,M.white);
const walkwayColumn=stdS(0xa95b3c,{roughness:.75});
wb(1470,555,1495,585,0,H+.35,walkwayColumn);
for(const u of [540,855,1170])wb(u-12,516,u+12,540,0,H+.35,walkwayColumn);
// The Finance doors and fixed glazing share one storefront and transom line.
{
 const wall=X(wu(165)), low=Z(wv(WALK_WALL)), high=Z(wv(905)), top=H+.35, head=2.35;
 const center=Z(wv(665)), doorMin=center-1, doorMax=center+1, clock=Z(wv(546.5));
 const trim=stdS(0x232a2d,{roughness:.43,metalness:.22});
 const decor={collide:false,cam:false};
 const metal=(z1,z2,y1,y2)=>boxM(wall-.069,z1,wall+.04,z2,y1,y2,trim,decor);
 for(const z of [low,...[415,481,589,768,837].map(v=>Z(wv(v))),doorMin,doorMax,high]){
   metal(z-.031,z+.031,0,top);
 }
 metal(clock-.184,clock+.184,0,top);
 for(const y of [head,top-.029])metal(low,high,y-.03,y+.03);
 metal(low,doorMin,0,.061);metal(doorMax,high,0,.061);
 metal(doorMin,doorMax,0,.018);

 const [c,x]=cvs(1536,384);
 const tint=x.createLinearGradient(0,0,0,384);
 tint.addColorStop(0,'rgba(44,72,91,.63)');
 tint.addColorStop(.55,'rgba(85,140,164,.37)');
 tint.addColorStop(1,'rgba(48,87,105,.56)');
 x.fillStyle=tint;x.fillRect(0,0,c.width,c.height);
 const reflected=x.createLinearGradient(0,0,0,295);
 reflected.addColorStop(0,'rgba(193,230,247,.22)');
 reflected.addColorStop(1,'rgba(193,230,247,.02)');
 x.fillStyle=reflected;
 for(const px of [40,390,910,1240]){
   x.beginPath();x.moveTo(px,320);x.lineTo(px+185,24);x.lineTo(px+226,24);
   x.lineTo(px+58,357);x.closePath();x.fill();
 }
 x.strokeStyle='rgba(223,242,249,.28)';x.lineWidth=3;
 for(const px of [94,321,548,772,999,1226,1450]){
   x.beginPath();x.moveTo(px,77);x.lineTo(px+44,84);x.stroke();
 }
 const glazing=new THREE.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,toneMapped:false});
 decalM(wall-.034,(low+high)/2,'e',high-low,top,top/2,glazing,0);

 const inner=wall-2.55, insideWall=stdS(0xc5c9c5,{roughness:.8});
 boxM(inner,low,wall-.024,high,-.049,-.008,M.terr,decor);
 boxM(inner,low,wall,high,top-.043,top,M.ceil,decor);
 boxM(inner,low-.044,wall,low,0,top,insideWall,decor);
 boxM(inner,high,wall,high+.044,0,top,insideWall,decor);
 boxM(inner-.04,low,inner,high,0,top,insideWall,decor);
 for(const [a,b] of [[low+.22,low+4.26],[low+4.5,high-4.5],[high-4.26,high-.22]]){
   decalM(inner,(a+b)/2,'e',b-a,1.96,1.58,suiteDaylight,.008);
   boxM(inner-.012,(a+b)/2-.023,inner+.032,(a+b)/2+.023,.6,2.56,trim,decor);
 }

 for(const [a,b] of [[doorMin+.032,center-.013],[center+.013,doorMax-.032]]){
   for(const z of [a,b])metal(z-.019,z+.019,.019,head-.027);
   metal(a,b,.019,.099);metal(a,b,head-.077,head-.027);
 }
 const pull=stdS(0x8d989c,{roughness:.33,metalness:.75});
 for(const z of [center-.135,center+.135]){
   const bar=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.49,12),pull);
   bar.position.set(wall+.105,1.12,z);scene.add(bar);
   for(const y of [.93,1.31])boxM(wall-.034,z-.012,wall+.105,z+.012,y-.013,y+.013,pull,decor);
 }

 const [fc,fx]=cvs(256,144);fx.fillStyle='#f4f7f6';fx.font=`600 32px ${SIGNF}`;fx.fillText('FINANCE',19,56);
 fx.font=`600 68px ${SIGNF}`;fx.fillText('6',19,123);
 decalM(wall,Z(wv(389)),'e',1.25,.7,1.53,new THREE.MeshBasicMaterial({map:tex(fc),transparent:true,depthWrite:false}),.052);

 // Keep the clock and STAIR 4 plaque on the narrow structural post.
 const [cc,cx]=cvs(128,128);cx.fillStyle='#f6f4ef';cx.beginPath();cx.arc(64,64,60,0,Math.PI*2);cx.fill();
 cx.lineWidth=6;cx.strokeStyle='#222';cx.stroke();cx.fillStyle='#222';
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;cx.fillRect(64+Math.cos(a)*48-2,64+Math.sin(a)*48-2,4,4)}
 const now=new Date(), hr=(now.getHours()%12+now.getMinutes()/60)/12*Math.PI*2, mn=now.getMinutes()/60*Math.PI*2;
 cx.lineCap='round';cx.lineWidth=6;cx.beginPath();cx.moveTo(64,64);cx.lineTo(64+Math.sin(hr)*28,64-Math.cos(hr)*28);cx.stroke();
 cx.lineWidth=4;cx.beginPath();cx.moveTo(64,64);cx.lineTo(64+Math.sin(mn)*42,64-Math.cos(mn)*42);cx.stroke();
 decalM(wall,clock,'e',.36,.36,2.15,new THREE.MeshBasicMaterial({map:tex(cc),transparent:true}),.054);
 const [sc,sx]=cvs(128,56);sx.fillStyle='#111';sx.fillRect(0,0,128,56);sx.fillStyle='#e8e2d4';sx.textAlign='center';
 sx.font=`700 22px ${SIGNF}`;sx.fillText('STAIR 4',64,24);sx.font=`500 16px ${SIGNF}`;sx.fillText('Floor 6',64,46);
 decalM(wall,clock,'e',.24,.105,1.62,new THREE.MeshBasicMaterial({map:tex(sc)}),.054);
}
{const [hc,hx]=cvs(512,140);hx.fillStyle='#f3f1ec';hx.fillRect(0,0,512,140);hx.fillStyle='#2b2d30';hx.fillRect(0,0,512,8);hx.fillRect(0,132,512,8);
 hx.font=`600 44px ${SIGNF}`;hx.fillText('↑',30,88);hx.fillText('Finance Office',90,88);
 const hm=new THREE.MeshBasicMaterial({map:tex(hc)});
 const hs=new THREE.Mesh(new THREE.BoxGeometry(.05,.34,1.25),[hm,hm,M.dark,M.dark,M.dark,M.dark]);hs.position.set(X(wu(255)),H+.35-.42,Z(wv(665)));scene.add(hs);
 for(const dz of [-.5,.5]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,.25,6),M.steel);r.position.set(X(wu(255)),H+.35-.12,Z(wv(665))+dz);scene.add(r)}}
// The campus escalator guard carries this photographed warning.
const escalatorWarning=(()=>{
   const [c,x]=cvs(256,184);
   x.fillStyle='#f8f7f2';x.fillRect(0,0,256,184);
   x.strokeStyle=x.fillStyle='#252321';
   x.lineWidth=3;x.strokeRect(2,2,252,180);
   x.textAlign='center';x.textBaseline='middle';
   fitText(x,'DO NOT LEAN ON WALL',230,21,700,'Arial,sans-serif');
   x.fillText('DO NOT LEAN ON WALL',128,27);

   // Leaning figure, wall and slash inside the prohibition ring.
   x.lineWidth=5;x.beginPath();x.arc(128,96,41,0,Math.PI*2);x.stroke();
   x.beginPath();x.arc(137,72,7,0,Math.PI*2);x.fill();
   x.lineWidth=7;x.lineCap='round';x.lineJoin='round';
   x.beginPath();
   x.moveTo(132,83);x.lineTo(120,103);x.lineTo(108,123);
   x.moveTo(120,103);x.lineTo(127,123);
   x.moveTo(132,85);x.lineTo(141,94);x.lineTo(151,89);
   x.stroke();
   x.fillRect(153,76,4,46);
   x.lineWidth=5;x.beginPath();x.moveTo(99,67);x.lineTo(157,125);x.stroke();

   // The photo shows two fine lines of text beneath the symbol.
   x.fillRect(69,154,118,3);x.fillRect(86,164,84,3);
   return new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false});
})();

// Campus registers these local point lights and ceiling fixtures.
for(const [mx,my] of [[121,260],[310,330],[480,815],[900,815],[1262,560],[800,130],[1412,450],[wu(800),wv(600)]]){const l=new THREE.PointLight(0xfff6e8,.7,15,1.5);l.position.set(X(mx),H-.3,Z(my));scene.add(l)}

// ---------- collision ----------
function boxHit(x,z,r){for(const c of colliders)if(x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r)return c;return null}
function segClosest(x,z,s){const dx=s.bx-s.ax,dz=s.bz-s.az;const t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz)));return [s.ax+dx*t,s.az+dz*t]}
function segHit(x,z,r){for(const s of segs){const q=segClosest(x,z,s);if(Math.hypot(x-q[0],z-q[1])<r+s.h)return s}return null}
function blocked(x,z,r){return !!(boxHit(x,z,r)||segHit(x,z,r))}

// troffers on a grid wherever there is open floor below
{const panel=new THREE.PlaneGeometry(.6,1.2);
 const corridorLights=[
   [317,197,1],[317,258,1],[317,328,1],[312,405,1],[312,467,1],
   [1152,187,1],[1215,187,1],[1279,187,1],[1343,187,1],[1408,187,1],
   [1412,241,0],[1412,284,0],[1363,310,1],[1301,310,1],[1238,310,1],[1174,310,1],[1112,310,1],
   [1117,357,0],[1117,420,0],[1117,478,0],[1117,508,0],[1180,503,1],[1246,503,1],[1312,503,1],[1376,503,1],
 ];
 const lightPanel=(mx,my,alongX)=>{
   const p=new THREE.Mesh(panel,M.light);p.rotation.x=Math.PI/2;
   if(alongX)p.rotation.z=Math.PI/2;
   p.position.set(X(mx),(mx<8?H+.35:H)-.01,Z(my));scene.add(p);
 };
 for(const [mx,my,alongX] of corridorLights)lightPanel(mx,my,alongX);
 for(let mx=-940;mx<1540;mx+=58)for(let my=30;my<950;my+=58){
   if(!insideFloor(mx,my)||inR(ATR,mx,my)||inR(PIT,mx,my)||blocked(X(mx),Z(my),.55)||corridorLights.some(([x,y])=>Math.hypot(mx-x,my-y)<26))continue;
   const alongX=!blocked(X(mx)+1.2,Z(my),.3)&&!blocked(X(mx)-1.2,Z(my),.3);
   lightPanel(mx,my,alongX);
 }}

// ---------- props from the photos ----------
// Rosenbaum office hall threshold trim and ceiling vent.
{
  const trim={collide:false,cam:false};
  box(334.45,504.7,335.2,505.28,0,1.13,M.black,trim);
  box(308,338,318,348,H-.02,H-.004,M.steel,trim);
  for(let x=310;x<317;x+=1.4)box(x,339.7,x+.44,346.3,H-.023,H-.016,M.dark,trim);
}
// Kitchenette recessed into the east corridor opposite Stair 9 and 6.448.
{
  const x0=1240,x1=1301,back=239.6,counterFront=226.8,baseFront=228.2,upperFront=232.1,top=.91;
  const trim={collide:false,cam:false};
  const cabinetry=stdS(0xdfdccb,{roughness:.78});
  const counter=stdS(0xdad7c7,{roughness:.5});
  const backsplash=stdS(0xd1d1c8,{roughness:.55});
  const pulls=stdS(0x969690,{metalness:.48,roughness:.38});
  const appliance=stdS(0x212228,{roughness:.42});
  const enamel=stdS(0xe2bac3,{roughness:.41});
  const tinted=stdS(0x484c57,{metalness:.16,roughness:.23});
  const brushed=stdS(0x9c9fa1,{metalness:.56,roughness:.33});
  const floor=new THREE.Shape();rectPath(floor,1235,205,1305,240);flat(floor,M.vct,.008);
  box(1235,205,1235.4,240,0,H,M.cream,trim);
  box(1304.6,205,1305,240,0,H,M.cream,trim);
  box(1235,239.7,1305,240,0,H,M.cream,trim);
  box(x0,239.25,x1,239.7,top,1.5,backsplash,trim);
  box(x0+.5,baseFront+.7,x1-.5,back,0,.085,M.black,trim);
  box(x0,baseFront,x1,back,.085,top-.065,cabinetry);
  box(x0,upperFront,x1,back,1.52,2.57,cabinetry,trim);
  for(const [front,base,head,pullY] of [[baseFront,.09,top-.048,.72],[upperFront,1.52,2.57,1.64]]){
    for(let i=0;i<6;i++){
      const a=x0+i*(x1-x0)/6,b=x0+(i+1)*(x1-x0)/6,handle=i%2===0?b-1.25:a+1.25;
      box(a+.15,front-.48,b-.15,front-.035,base+.011,head-.01,cabinetry,trim);
      box(handle-.26,front-.89,handle+.26,front-.47,pullY-.054,pullY+.054,pulls,trim);
    }
  }
  {
    const [sheet,ink]=cvs(96,126);
    ink.fillStyle='#f1eee5';ink.fillRect(0,0,96,126);
    ink.fillStyle='#847363';ink.fillRect(12,14,25,20);ink.fillRect(59,14,25,20);
    ink.fillStyle='#ca966f';ink.fillRect(10,43,76,18);
    ink.fillStyle='#a8a29a';for(const y of [71,80,89,98])ink.fillRect(13,y,70,2);
    decal(1296,upperFront-.48,'n',.15,.197,1.83,new THREE.MeshBasicMaterial({map:tex(sheet)}),.003);
  }
  const basin=[1286.5,229.2,1296.4,237.8];
  for(const [a,b,c,d] of [[x0,counterFront,basin[0],back],[basin[2],counterFront,x1,back],
    [basin[0],counterFront,basin[2],basin[1]],[basin[0],basin[3],basin[2],back]]){
    box(a,b,c,d,top-.047,top,counter,trim);
  }
  const [a,b,c,d]=basin;
  box(a,b,c,d,top-.057,top-.042,brushed,trim);
  for(const [x,z,xx,zz] of [[a-.38,b-.38,c+.38,b+.27],[a-.38,d-.27,c+.38,d+.38],
    [a-.38,b+.27,a+.26,d-.27],[c-.26,b+.27,c+.38,d-.27]]){
    box(x,z,xx,zz,top-.045,top+.007,brushed,trim);
  }
  const drain=new THREE.Mesh(new THREE.CircleGeometry(.034,12),appliance);
  drain.position.set(X((a+c)/2),top-.04,Z((b+d)/2));drain.rotation.x=-Math.PI/2;scene.add(drain);
  const faucetX=X(1291.5),faucetZ=Z(238.2);
  const spout=new THREE.CubicBezierCurve3(
    new THREE.Vector3(faucetX,top+.014,faucetZ),new THREE.Vector3(faucetX,top+.34,faucetZ+.035),
    new THREE.Vector3(faucetX,top+.34,faucetZ-.2),new THREE.Vector3(faucetX,top+.14,faucetZ-.22));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(spout,12,.014,8,false),brushed));
  box(1293,237.45,1294.1,238.65,top,top+.04,brushed,trim);

  // Counter appliances, left to right from the hallway.
  box(1275.8,231.7,1281.7,237.3,top,top+.295,enamel,trim);
  const freezerWindow=new THREE.Mesh(new THREE.CircleGeometry(1,28),tinted);
  freezerWindow.scale.set(.073,.104,1);freezerWindow.rotation.y=Math.PI;
  freezerWindow.position.set(X(1278.7),top+.15,Z(231.7)-.003);scene.add(freezerWindow);
  box(1276.2,231.35,1276.65,231.71,top+.13,top+.19,pulls,trim);
  box(1264.7,230.8,1274.7,237.6,top,top+.278,appliance,trim);
  box(1266.8,230.69,1274.2,230.8,top+.045,top+.231,tinted,trim);
  box(1265.05,230.67,1266.26,230.8,top+.187,top+.215,brushed,trim);
  for(const y of [top+.15,top+.122,top+.094])box(1265.12,230.67,1266.18,230.8,y,y+.009,pulls,trim);
  const vessel=(mx,my,radius,height,material)=>{
    const body=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius*.91,height,18),material);
    body.position.set(X(mx),top+height/2,Z(my));scene.add(body);
  };
  vessel(1259.8,234.6,.132,.335,appliance);
  box(1256.8,230.9,1262.9,234.8,top,top+.053,appliance,trim);
  vessel(1253.1,234.5,.084,.172,brushed);
  box(1251,233.5,1251.8,235.2,top+.038,top+.144,appliance,trim);
  box(1241.6,231.3,1247.3,237.5,top,top+.066,appliance,trim);
  box(1241.8,234.8,1246.9,237.5,top+.065,top+.344,appliance,trim);
  box(1241.8,231.35,1246.9,235.2,top+.268,top+.344,appliance,trim);
  vessel(1244.6,233.1,.076,.17,tinted);
  vessel(1283.35,232.9,.037,.091,M.plain);
  vessel(1285,233.4,.038,.084,appliance);
  box(1262.5,213,1281.5,220.5,H-.053,H-.014,M.light,trim);

  // Recessed extinguisher cabinet and dispenser on the niche's left return.
  const side=X(1305),cabZ=Z(214.5),dispenserZ=Z(225.7),frame=stdS(0xb6b7b2,{metalness:.42,roughness:.5});
  boxM(side-.033,cabZ-.147,side-.018,cabZ+.147,1.05,1.63,appliance,trim);
  for(const [z0,z1,h0,h1] of [[-.159,-.124,1.04,1.64],[.124,.159,1.04,1.64],[-.124,.124,1.04,1.075],[-.124,.124,1.605,1.64]]){
    boxM(side-.081,cabZ+z0,side-.015,cabZ+z1,h0,h1,frame,trim);
  }
  const extinguisher=new THREE.Mesh(new THREE.CylinderGeometry(.065,.067,.29,14),stdS(0xc54a30,{roughness:.45}));
  extinguisher.scale.x=.46;extinguisher.position.set(side-.051,1.235,cabZ);scene.add(extinguisher);
  boxM(side-.08,cabZ-.044,side-.032,cabZ+.055,1.38,1.425,appliance,trim);
  decalM(side-.075,cabZ,'w',.247,.529,1.34,entryGlass,.009);
  boxM(side-.112,dispenserZ-.12,side-.02,dispenserZ+.12,1.33,1.66,appliance,trim);
  boxM(side-.125,dispenserZ-.104,side-.11,dispenserZ+.104,1.35,1.64,tinted,trim);
  boxM(side-.142,dispenserZ-.084,side-.11,dispenserZ+.084,1.335,1.358,appliance,trim);
}
// Cream casework and the burgundy chair at the turn toward 6.432B.
{
  const back=1150,front=1138,start=331,end=376,top=.91;
  const trim={collide:false,cam:false};
  const cream=stdS(0xdfd1a7,{roughness:.72});
  const gray=stdS(0x999c9d,{roughness:.48});
  const hardware=stdS(0x9c9c91,{metalness:.56,roughness:.33});
  box(front+1,start,back,end,0,.085,M.black,trim);
  box(front+.7,start,back,end,.085,top-.047,cream,trim);
  box(front,start-.35,back,end+.35,top-.047,top,gray);
  box(back-1,start,back,end,top,top+.11,gray,trim);
  box(1143.6,start+1,back,end-1,1.49,2.47,cream,trim);
  for(const [x,z0,z1,y0,y1,pullY] of [
    [front+.7,start,end,.087,top-.049,top-.145],
    [1143.6,start+1,end-1,1.49,2.47,1.62],
  ]){
    for(let i=0;i<3;i++){
      const a=z0+i*(z1-z0)/3,b=z0+(i+1)*(z1-z0)/3;
      box(x-.38,a+.12,x-.024,b-.12,y0+.012,y1-.01,cream,trim);
      const gx=X(x-.39),gz=Z(i%2===0?b-1.32:a+1.32);
      const pull=new THREE.CubicBezierCurve3(
        new THREE.Vector3(gx,pullY-.045,gz),new THREE.Vector3(gx-.04,pullY-.042,gz),
        new THREE.Vector3(gx-.04,pullY+.042,gz),new THREE.Vector3(gx,pullY+.045,gz));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(pull,8,.007,6,false),hardware));
    }
  }

  const chairGroup=new THREE.Group();
  chairGroup.position.set(X(1141),0,Z(386));chairGroup.rotation.y=-Math.PI/2;
  const cloth=stdS(0x74444d,{roughness:.93});
  const chairPart=(w,h,d,x,y,z,material=M.black)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);chairGroup.add(mesh);return mesh;
  };
  chairPart(.47,.09,.44,0,.47,0,cloth);
  chairPart(.45,.38,.075,0,.76,-.23,cloth).rotation.x=-.09;
  chairPart(.058,.31,.055,0,.53,-.22);
  chairPart(.055,.37,.06,0,.25,0);
  for(const side of [-1,1]){
    chairPart(.046,.034,.335,side*.26,.65,.024);
    chairPart(.04,.17,.04,side*.26,.56,-.05);
  }
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5,x=Math.sin(angle),z=Math.cos(angle);
    chairPart(.035,.027,.27,x*.125,.092,z*.125).rotation.y=angle;
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,.038,10),M.black);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x*.253,.048,z*.253);chairGroup.add(wheel);
  }
  scene.add(chairGroup);
  addCollider(X(1141)-.31,Z(386)-.29,X(1141)+.31,Z(386)+.29);

  const [face,c]=cvs(128,128);
  c.beginPath();c.arc(64,64,61,0,2*Math.PI);c.fillStyle='#1c1e1f';c.fill();
  c.beginPath();c.arc(64,64,56,0,2*Math.PI);c.fillStyle='#edede5';c.fill();
  c.strokeStyle='#252625';c.lineWidth=1.9;
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,s=Math.sin(angle),n=Math.cos(angle);
    c.beginPath();c.moveTo(64+s*45,64+n*45);c.lineTo(64+s*50,64+n*50);c.stroke();
  }
  c.lineCap='round';c.lineWidth=3.5;c.beginPath();c.moveTo(47,54);c.lineTo(64,64);c.lineTo(86,42);c.stroke();
  decal(1095,367,'e',.31,.31,2.24,new THREE.MeshBasicMaterial({map:tex(face),transparent:true}),.02);

  // Small black bins beneath the glazed wall, with a clear lane in front.
  for(const mx of [1110,1151]){
    const bin=new THREE.Mesh(new THREE.CylinderGeometry(.115,.096,.32,12,1,true),M.black);
    bin.position.set(X(mx),.16,Z(293.9));scene.add(bin);
    const darkBottom=new THREE.Mesh(new THREE.CircleGeometry(.102,12),M.dark);
    darkBottom.rotation.x=-Math.PI/2;darkBottom.position.set(X(mx),.085,Z(293.9));scene.add(darkBottom);
    addCollider(X(mx)-.115,Z(293.9)-.115,X(mx)+.115,Z(293.9)+.115);
  }
}
function bin(mx,my,blue){
  const g=new THREE.Group();g.position.set(X(mx),0,Z(my));
  const bm=blue?std({color:0x1d4fb8,roughness:.5}):std({color:0x9b968c,roughness:.6});bm.color.convertSRGBToLinear();const body=new THREE.Mesh(new THREE.CylinderGeometry(.22,.2,.72,18),bm);body.position.y=.36;g.add(body);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.1,18),blue?std({color:0xa9adb1,roughness:.5}):M.black);rim.position.y=.74;g.add(rim);
  scene.add(g);addCollider(X(mx)-.22,Z(my)-.22,X(mx)+.22,Z(my)+.22);
}
function basket(mx,my){const b=new THREE.Mesh(new THREE.BoxGeometry(.3,.42,.26),basketM);b.position.set(X(mx),.21,Z(my));scene.add(b);
  const lin=new THREE.Mesh(new THREE.BoxGeometry(.32,.05,.28),std({color:0x0c0c0c,roughness:.3}));lin.position.set(X(mx),.43,Z(my));scene.add(lin);addCollider(X(mx)-.17,Z(my)-.15,X(mx)+.17,Z(my)+.15)}
for(const [mx,my] of [[110,140],[110,345],[133,250],[133,370],[405,345],[425,470],[96,700],[118,790],[218,600]])basket(mx,my);
bin(98,845);bin(112,845,true);
function rectBin(mx,my,col){const m=std({color:col,roughness:.6});m.color.convertSRGBToLinear();const b=new THREE.Mesh(new THREE.BoxGeometry(.34,.5,.28),m);b.position.set(X(mx),.25,Z(my));scene.add(b);addCollider(X(mx)-.18,Z(my)-.15,X(mx)+.18,Z(my)+.15)}
for(const my of [300,470,640]){rectBin(1426,my,0x1f4fa8);rectBin(1426,my+9,0x8a4a32)} // flush with the wall so the corridor stays walkable for routing
bin(900,845,true);bin(620,845,true);bin(1132,700);bin(1100,740);bin(520,840);bin(1310,840,true);
function exitSign(mx,my,dir,y=H-.2){
  const [c,x]=cvs(128,64);x.fillStyle='#f2f0ea';x.fillRect(0,0,128,64);x.fillStyle='#d4141a';x.font=`700 40px ${SIGNF}`;x.textAlign='center';x.textBaseline='middle';x.fillText('EXIT',64,34);
  const m=new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false});const b=new THREE.Mesh(new THREE.BoxGeometry(.34,.18,.06),[M.plain,M.plain,M.plain,M.plain,m,m]);
  b.position.set(X(mx),y,Z(my));b.rotation.y=DIR[dir].r;scene.add(b);
}
exitSign(121,45,'s');exitSign(165,102,'e');exitSign(228,852,'n',H-.15);exitSign(255,851,'e',H-.2);exitSign(1296,853,'n',H-.15);exitSign(wu(167),wv(665),'e');
exitSign(1414,182,'w',H-.17);exitSign(1384,160,'s',H-.15);exitSign(1102,312,'e',H-.15);
// At the end of the 6.432B leg, the notice door faces the hall and the route turns left.
{
 const trim={collide:false,cam:false};
 box(1095,475,1137,482,2.42,H,stdS(EGG_HEX,{roughness:.45}),trim);
 exitSign(1116,473,'n',2.46);exitSign(1117,514,'n',H-.16);
 decal(1112,522,'n',.97,2.24,1.12,doorMats.paleOak,.014);
 box(1118,521,1120,521.9,.89,1.12,entryFrame,trim);
 box(1116.8,520.6,1120,521,.944,.967,entryFrame,trim);
 const [c,x]=cvs(128,88);x.fillStyle='#f5f4ed';x.fillRect(0,0,128,88);x.fillStyle='#56554f';
 for(const [w,y] of [[84,23],[91,35],[71,47],[53,60]])x.fillRect((128-w)/2,y,w,2);
 decal(1112,522,'n',.24,.166,1.56,new THREE.MeshBasicMaterial({map:tex(c)}),.023);
}
// Stair 9 has a cream projecting flag and a separate red exit sign over the hallway.
{
  const stair=DOORS.find(door=>door.label==='STAIR'&&door.side==='s'&&door.my===168);
  const wall=Z(stair.my), door=X(stair.mx), flag=door-.64;
  const signOptions={collide:false,cam:false};
  const [c,x]=cvs(176,140);
  x.fillStyle='#242120';x.fillRect(0,0,176,140);
  x.fillStyle='#e9e6d6';x.fillRect(4,4,168,132);
  x.fillStyle='#1d1a18';x.textAlign='center';x.textBaseline='middle';
  x.font='700 25px Arial,sans-serif';x.fillText('STAIR 9',88,55);
  x.font='600 23px Arial,sans-serif';x.fillText('Floor 6',88,88);
  const face=new THREE.MeshBasicMaterial({map:tex(c)});
  boxM(flag-.035,wall,flag+.035,wall+.047,H-.35,H-.069,M.black,signOptions);
  boxM(flag-.013,wall+.041,flag+.013,wall+.374,H-.342,H-.077,
    [face,face,M.black,M.black,M.black,M.black],signOptions);
  const [ec,ex]=cvs(160,80);
  ex.clearRect(0,0,160,80);ex.fillStyle='rgba(244,231,211,.23)';ex.fillRect(0,0,160,80);
  ex.fillStyle='#ff4140';ex.textAlign='center';ex.textBaseline='middle';
  ex.font=`700 48px ${SIGNF}`;ex.shadowColor='#ff2425';ex.shadowBlur=4;
  ex.fillText('EXIT',80,43);
  const exitFace=new THREE.MeshBasicMaterial({map:tex(ec),transparent:true,depthWrite:false,toneMapped:false});
  const edge=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
  boxM(door-.014,wall+.495,door+.014,wall+.845,H-.355,H-.181,
    [exitFace,exitFace,edge,edge,edge,edge],signOptions);
  boxM(door-.044,wall+.488,door+.044,wall+.852,H-.181,H-.136,M.plain,signOptions);
  boxM(door-.022,wall+.629,door+.022,wall+.711,H-.136,H,M.plain,signOptions);
}
// The women's restroom marker projects from the wall so it reads from either end of the hall.
{
  const {mx,my}=DOORS.find(door=>door.label==='WOMEN');
  const wall=Z(my), mount=X(mx);
  const [c,x]=cvs(192,176);
  x.fillStyle='#201d1b';x.fillRect(0,0,192,176);
  x.fillStyle='#e6e1d4';x.fillRect(4,4,184,168);
  x.fillStyle=x.strokeStyle='#1e1b19';
  x.beginPath();x.arc(60,47,9,0,Math.PI*2);x.fill();
  x.beginPath();x.moveTo(50,62);x.lineTo(70,62);x.lineTo(79,109);
  x.lineTo(41,109);x.closePath();x.fill();
  x.lineWidth=7;x.lineCap='round';x.lineJoin='round';
  x.beginPath();
  x.moveTo(50,65);x.lineTo(39,96);
  x.moveTo(70,65);x.lineTo(81,96);
  x.moveTo(54,107);x.lineTo(54,135);
  x.moveTo(66,107);x.lineTo(66,135);
  x.stroke();
  x.beginPath();x.arc(118,57,8,0,Math.PI*2);x.fill();
  x.beginPath();
  x.arc(114,110,23,.42,4.29);x.stroke();
  x.beginPath();
  x.moveTo(119,70);x.lineTo(122,104);x.lineTo(146,104);x.lineTo(155,125);x.lineTo(165,121);
  x.moveTo(121,90);x.lineTo(142,90);
  x.stroke();
  const face=new THREE.MeshBasicMaterial({map:tex(c),toneMapped:false});
  const edge=stdS(0x201d1b);
  const options={collide:false,cam:false};
  boxM(mount-.027,wall-.05,mount+.027,wall,2.23,2.59,edge,options);
  boxM(mount-.012,wall-.386,mount+.012,wall-.045,2.253,2.567,[face,face,edge,edge,edge,edge],options);
}
decal(290,560,'e',1.8,.45,2.42,new THREE.MeshBasicMaterial({map:signTex('Behavioral Lab','6.402 · 6.499')}),.02);

// ---------- location and room directory ----------
const ZONES=[
  [[-2000,0,8,960],'CBA Sixth Floor Walkway'],
  [[1400,700,1430,780],'Herb Kelleher Entrepreneurship Center · entrance'],
  [[1095,205,1400,640],'6.426 / 6.432 suite'],
  [[1255,715,1400,780],'Hall · Republic Capital Group conference room'],
  [[1255,780,1319,855],'Stair lobby'],
  [[540,772,1005,800],'Atrium overlook'],
  [[210,565,290,855],'Bench hall · toward the atrium corridor'],
  [[8,485,290,565],'CBA North corridor · Rosenbaum Center ahead'],
  [[290,485,432,535],'Rosenbaum Center for Behavioral Business Studies'],
  [[15,565,210,945],'6.304 suite'],
  [[103,15,208,485],'Office suite behind the glass doors'],
  [[290,168,335,530],'Inner hallway · 6.489–6.492'],
  [[398,320,432,530],'Inner hallway · 6.494–6.498'],
  [[410,855,474,882],'Elevator lobby'],
  [[488,772,522,788],'6.402 · Behavioral Lab door'],
  [[400,772,1400,855],'West corridor · elevator & restrooms'],
  [[1395,100,1430,850],'South corridor'],
  [[103,100,1430,205],'East corridor'],
];
const mxOf=x=>x/S+770, myOf=z=>z/S+480;
function zoneAt([x,z]){const mx=mxOf(x),my=myOf(z);let name='CBA Level 6';for(const [r,n] of ZONES)if(inR(r,mx,my)){name=n;break}
  let best=null,bd=46;for(const d of DOORS){if(!d.label||d.label==='SHAFT')continue;const dd=Math.hypot(d.dest[0]-mx,d.dest[1]-my);if(dd<bd){bd=dd;best=d}}
  if(best){const L=NAMES[best.label]?NAMES[best.label][0]:best.label;if(!name.includes(L)&&!L.includes(name))return `${name} · by ${L}`}
  return name}

const ROOM_DB={};
const nk=v=>v.toLowerCase().replace(/gsb|cba|room|rm/g,'').replace(/[^0-9a-z]/g,'');
for(const d of DOORS){if(!d.label)continue;
  const nm=NAMES[d.label];const key=nk(d.label);
  const e={name:nm?nm[0]:`CBA ${d.label}`,full:nm?nm[1]:(d.walk?'Office on the walkway':inR(SUITE,d.dest[0],d.dest[1])?'Inside the 6.432 / 6.426 suite':'Office'),dest:d.dest,beacon:[d.mx+d.n[0]*8,d.my+d.n[1]*8],tag:d.label==='ELEVATOR'?'ELEV':d.label==='STAIR'?'STAIRS':d.label,say:`The ${nm?nm[0]:d.label} door is`};
  if(d.label==='STAIR'){
    if(d.my===168){
      ROOM_DB['6459']={...e,name:'CBA Stair 9 · 6.459',tag:'STAIR 9',say:'Stair 9 is'};
    }else{
      const suffix=d.mx<770?'north':'south';
      ROOM_DB['stair'+suffix]={...e,name:'CBA '+suffix+' stairwell',say:'The stair door is'};
    }
    continue;
  }
  if(!ROOM_DB[key])ROOM_DB[key]=e;}
const alias=(k,to)=>{if(ROOM_DB[to])ROOM_DB[k]=ROOM_DB[to]};
// Keep the approach points clear of the bins and office corners after the
// floor is registered to the shared campus footprint.
for(const [room,dest] of [
  ['6312',[124,350]],['6316',[119,256]],['6326',[124,142]],
  ['6494',[419,340]],['6495',[419,330]],
])ROOM_DB[room].dest=dest;
ROOM_DB['6495'].beacon=[424,326];
Object.assign(ROOM_DB['6304e'],{dest:[104,828],beacon:[104,832]});
for(const s of ['a','b','c','d'])alias('6402'+s,'6402');
alias('lab','6402');alias('behaviorallab','6402');alias('behavioral','6402');alias('schwab','6420');alias('republic','6420');alias('republiccapital','6420');alias('conference','6420');alias('conferenceroom','6420');
alias('elevator','elevator');alias('elev','elevator');alias('lift','elevator');alias('women','women');alias('womens','women');alias('men','men');alias('mens','men');
alias('restroom','women');alias('bathroom','women');alias('restrooms','women');ROOM_DB['6304']={name:'6.304 suite',full:'Entrance from the bench hall',dest:[232,630],beacon:[216,630],tag:'6.304',say:'The 6.304 suite entrance is'};
ROOM_DB['6426']={name:'6.426 / 6.432 suite',full:'Offices · entrance from the south corridor',dest:[1412,503],beacon:[1404,503],tag:'6.426',say:'The suite entrance is'};
if(ROOM_DB['6422'])ROOM_DB['6422a']=Object.assign({},ROOM_DB['6422'],{name:'CBA 6.422A',full:'Inside 6.422 · through the 6.422 door',tag:'6.422A'});
if(ROOM_DB['6424'])ROOM_DB['6424a']=Object.assign({},ROOM_DB['6424'],{name:'CBA 6.424A',full:'Inside the Herb Kelleher Entrepreneurship Center',tag:'6.424A'});
alias('suite','6426');alias('kelleher','6424');alias('herbkelleher','6424');alias('herb','6424');alias('entrepreneurship','6424');alias('lounge','6426');alias('6432','6432d');
ROOM_DB.walkway={name:'CBA Sixth Floor Walkway',full:'Escalators down to level 5',dest:[wu(470),wv(ESC_N)],beacon:[wu(450),wv(ESC_N)],tag:'WALKWAY',say:'The walkway escalators are'};
alias('escalator','walkway');alias('escalators','walkway');
ROOM_DB.cbanorth={name:'CBA North',full:'Doors at the end of the walkway',dest:[wu(200),wv(665)],beacon:[wu(178),wv(665)],tag:'CBA NORTH',say:'The CBA North doors are'};alias('north','cbanorth');
ROOM_DB.atrium={name:'Atrium overlook',full:'Railing over the atrium',dest:[772,790],beacon:[772,786],tag:'ATRIUM',say:'The atrium railing is'};
ROOM_DB.rosenbaum={name:'Rosenbaum Center for Behavioral Business Studies',full:'Entrance from the CBA North corridor',
  dest:[309,519],beacon:[294,519],tag:'ROSENBAUM',say:'The Rosenbaum Center entrance is'};
alias('stairs','6459');alias('stair','6459');alias('stair9','6459');alias('exit','6459');

const ENTRANCES=[
  {id:'escalator',name:'CBA North corridor · from the walkway',pos:[14,525],look:[300,519]},
  {id:'esctop',name:'Walkway · escalator toward Finance',pos:[wu(1310),wv(ESC_S)],look:[wu(530),wv(ESC_S-65)],pitch:.13,zoom:1.15},
  {id:'atrium',name:'Atrium overlook',pos:[772,805],look:[772,500]},
  {id:'energy',name:'Atrium corridor · Energy Management Program',pos:[1174,840],look:[1094,787],pitch:.10,zoom:1.15},
  {id:'elev',name:'Elevator · west corridor',pos:[484,806],look:[438,892]},
  {id:'lab',name:'6.402 · Behavioral Lab door',pos:[509,838],look:[512,760]},
  {id:'north',name:'Office suite · hallway',pos:[121,470],look:[121,20]},
  {id:'inner',name:'Hallway by 6.492',pos:[314,527],look:[317.5,168],pitch:.31,zoom:1.15},
  {id:'bench',name:'Bench hall · toward the stairs',pos:[245,612],look:[245,860]},
  {id:'glass',name:'Glass doors to the office suite',pos:[155,535],look:[155,420]},
  {id:'suite',name:'6.424 · Herb Kelleher Center entrance',pos:[1355,768],look:[1430,727],pitch:.10,zoom:1.15},
  {id:'hall',name:'6.420 · Republic Capital Group entrance',pos:[1330,748],look:[1255,748],pitch:.03,zoom:1.15},
  {id:'room6422',name:'6.422 · Conference room entrance',pos:[1406,720],look:[1365,780],pitch:.13,zoom:1.15},
  {id:'view6422',name:'6.422 · View through the glass',pos:[1365,742],look:[1365,880],pitch:.14,zoom:1.15},
  {id:'east',name:'South corridor · toward Herb Kelleher',pos:[1412,240],look:[1412,790]},
  {id:'stair9',name:'6.448 · Stair 9 corridor',pos:[1209,187],look:[1322,182],pitch:.03,zoom:1.15},
  {id:'glazed-suite',name:'6.432 suite · south corridor entrance',pos:[1414,503],look:[1235,503],pitch:.12,zoom:1.15},
  {id:'video',name:'Walkway · toward the Finance Office',pos:[wu(760),wv(678)],look:[wu(165),wv(630)]},
  {id:'walkway',name:'Walkway · top of the west escalator',pos:[wu(470),wv(ESC_N)],look:[wu(1400),wv(ESC_N)]},
  {id:'cbanorth',name:'Walkway · CBA North doors',pos:[wu(240),wv(665)],look:[wu(1400),wv(620)]},
];

// Door approaches supplement the corridor bends for the campus waypoint graph.
const corridorNodes=[
  ...[225,435,580,700,850,1000,1160,1310,1430].map(u=>[wu(u),wv(632)]),
  [wu(480),wv(ESC_N)],[wu(1285),wv(ESC_S)],[wu(1410),wv(457)],
  [wu(1530),wv(390)],[wu(1637),wv(374)],
  [20,525],[92,525],[142,525],[214,525],[267,525],[310,521],[365,519],[414,518],
  ...[451,389,335].map(y=>[414,y]),
  [121,55],[121,110],[121,175],[121,260],[124,350],
  [125,355],[118,359],[118,375],[121,454],
  [317,180],[317,230],[317,288],[317,343],[313,413],[312,463],
  [224,155],[242,187],[315,185],[398,183],[454,133],[500,132],[595,132],
  [722,132],[859,132],[979,132],[1087,132],[1086,184],[1180,187],[1278,187],[1374,185],[1406,180],
  [1413,211],[1413,267],[1413,310],[1413,370],[1413,440],[1413,502],[1413,569],[1413,651],[1413,746],
  [1372,310],[1310,310],[1248,310],[1188,310],[1120,310],[1117,350],[1117,408],[1117,464],[1117,505],
  [1155,503],[1236,502],[1315,502],[1387,502],
  [1155,545],[1155,590],[1155,618],
  [244,553],[246,602],[246,650],[245,721],[243,789],[242,821],[170,825],[102,823],
  [86,704],[104,671],[232,629],[104,620],[205,628],
  [288,821],[385,817],[443,824],[509,819],[578,813],[672,815],[771,813],[866,814],[968,814],
  [1071,815],[1171,814],[1269,812],[1291,756],[1342,744],[1388,744],
  [1347,820],[1389,818],[1414,820],
];
const NODES=[...corridorNodes,...DOORS.map(door=>door.dest)]
  .map(point)
  .filter(([x,z])=>!blocked(x,z,.27));

const localRect=([west,north,east,south])=>[X(west),Z(north),X(east),Z(south)];
return {
  scene,H,colliders,segs,camBlockers,point,zoneAt,ROOM_DB,NODES,ENTRANCES,
  atriumWallFinish:M.cream,
  floor,floorShape,ceiling,ceilingShape,
  bounds:[point([wu(165),BOUNDS[1]]),point([BOUNDS[2],BOUNDS[3]])],
  footprint:footprintPlan.map(poly=>poly.map(point)),
  holes:[rectangle(ATR),rectangle(PIT)].map(poly=>poly.map(point)),
  atrium:localRect(ATR),
  escalatorWell:localRect(PIT),
  escalatorLaneDepths:[Z(wv(ESC_N)),Z(wv(ESC_S))],
  walkwayMouth:point([8,525]),
  walkwayBend:point([wu(1460),wv(WALK_WALL)]),
  escalatorWarning,
  mapPlan:level6Plan(point,{rooms:ROOMS,doors:DOORS,footprint:footprintPlan,cores:[]}),
};
}
