const PLAN_COLORS={
  background:'#27232b',hall:'#cab3ba',office:'#d48e79',classroom:'#78a5bd',
  study:'#8fb0bd',restroom:'#75a697',service:'#ba9e96',atrium:'#d5bbc3',
  opening:'#b4a0ac',line:'#fff3e6',type:'#261c27',
};

function rectangle([left,top,right,bottom]){
  return [[left,top],[right,top],[right,bottom],[left,bottom]];
}

function floorPlan(point,outline,rooms){
  const points=shape=>(typeof shape[0]==='number'?rectangle(shape):shape).map(point);
  return {
    outline:outline.map(points),
    rooms:rooms.map(([number,shape,type='office',anchor])=>
      ({number,points:points(shape),type,anchor:anchor&&point(anchor)})),
  };
}

function level3Plan(point){
  return floorPlan(point,[
    [[560,515],[560,300],[1100,300],[1262,604],[1405,604],[1462,812],[1470,870],[1470,1062],[1305,1062],[1305,1182],[520,1182],[520,1085],[600,1085],[600,550]],
    [[380,1141],[1305,1141],[1305,1208],[1245,1208],[1245,1500],[1000,1500],[1000,1548],[380,1548]],
  ],[
    ['3.104',[[800,830],[880,912],[973,912],[973,770],[800,770]],'classroom'],
    ['3.106',[[973,770],[1108,770],[1108,870],[1065,912],[973,912]],'classroom'],
    ['3.130',[980,637,1108,770],'classroom'],['3.138',[800,637,980,770],'classroom'],
    ['3.128',[1145,600,1245,883],'classroom'],['3.126',[[1245,600],[1405,600],[1405,812],[1312,893],[1245,893]]],
    ['3.124',[[1304,1030],[1310,1000],[1322,972],[1340,950],[1362,932],[1390,921],[1418,919],[1440,914],[1456,902],[1463,887],[1470,870],[1470,1062],[1305,1062]],'study',[1390,1006]],
    ['3.120',[1305,1062,1470,1148],'study'],['3.142',[600,550,762,860],'study'],
    ['3.140',[560,300,873,550]],['3.136',[950,440,1075,545]],['3.134',[1075,440,1095,545]],
    ['3.132',[[1104,552],[1100,440],[1262,604],[1168,622]],'office'],
    ['3.102',[835,1012,852,1061],'service'],['3.108',[975,1013,1043,1063],'restroom'],
    ['', [1043,988,1178,1063],'restroom'],['3.114',[1178,988,1276,1029]],['3.116',[1178,1029,1276,1063]],
    ['3.304',[1000,1182,1130,1264],'classroom'],['3.302',[1130,1182,1245,1264]],
    ['3.400',[716,1182,997,1495],'atrium',[854,1342]],
    ['3.328',[568,1190,714,1420],'study'],['3.318',[568,1420,714,1545],'study'],
    ['3.332',[380,1285,520,1415]],['3.328A',[380,1415,520,1548]],
    ['3.330',[518,1085,715,1141]],['3.324',[715,1085,780,1141],'restroom'],
    ['3.312',[884,1063,915,1141],'service'],['3.310',[915,1063,940,1141],'service'],
    ['3.308',[940,1063,985,1141],'service'],['3.306',[985,1063,1030,1141],'service'],
    ['', [1030,1063,1080,1141],'service'],
  ]);
}

function level4Plan(point,{outline,nrg,ford,fordCore,fordInterview,nrgStudy,eastReading,custody,bridgeOffices}){
  const rooms=[
    ['4.112A',nrg,'study',[710,760]],['4.114',ford,'atrium',[1018,909]],['',fordCore,'service'],
    ['4.112B',eastReading,'study',[1198,920]],
    ['4.112CA',[[1290,911],[1339,911],[1361,934],[1342,955],[1290,955]]],
    ['4.112CB',[1234,913,1290,955]],
    ['4.112CF',[[1401,894],[1436,869],[1470,897],[1447,921],[1426,945]]],
    ['4.116',custody,'service'],['4.118',[1053,1047,1191,1120],'restroom'],
    ['4.120',[1191,1047,1289.4,1098],'restroom'],['4.122',[1191,1098,1292,1113],'service'],
    ['4.124',[[1191,1113],[1287,1113],[1268,1129],[1268,1150],[1191,1150]],'service'],
    ['4.132',[[1530,950],[1565,985],[1530,985]],'office'],['4.130',[1530,985,1565,1010]],
    ['4.104',[[880,1081],[911,1081],[911,1135],[880,1135]],'service'],
    ['4.302',[1161,1150,1258,1193]],['4.304',[980,1230,1122,1347],'classroom'],['4.304A',[980,1347,1122,1400]],
    ['4.344',[980,1400,1122,1530],'classroom'],
    ['4.352',[1170,1230,1280,1345]],['',[1170,1345,1280,1401],'study'],
    ['4.350',[1170,1401,1280,1508],'classroom'],['4.348',[1170,1508,1280,1610],'classroom'],
    ['4.320',[628,1140,682,1193],'service'],['',[682,1140,723,1193],'restroom'],
    ['4.316',[723,1140,784,1193],'restroom'],['',[784,1140,832,1193],'restroom'],
    ['4.312',[881,1151,903,1193],'service'],['4.310',[903,1151,925,1193],'service'],
    ['4.308',[925,1151,970,1193],'service'],['4.306',[970,1151,1005,1193],'service'],
    ['4.322',[572,1230,712,1311],'classroom'],['4.328',[572,1311,712,1465],'classroom'],['4.334',[572,1465,712,1530]],
    ...bridgeOffices,
  ];
  const divide=(ids,bounds,axis,type)=>{
    const count=ids.length;
    const step=(bounds[axis+2]-bounds[axis])/count;
    ids.forEach((id,i)=>{
      const r=[...bounds];r[axis]=bounds[axis]+i*step;r[axis+2]=r[axis]+step;
      rooms.push([id,r,type]);
    });
  };
  divide([...'ABCDEFGH'].map(l=>'4.100'+l),[1342,987,1500,1013],0,'office');
  divide([...'ACEG'].map(l=>'4.128'+l),[1342,1013,1500,1053],0,'office');
  divide([...'BDFH'].map(l=>'4.128'+l),[1342,1081,1507,1127],0,'office');
  rooms.push(['4.128J',[1507,1065,1560,1127]]);
  divide([...'BDFH'].map(l=>'4.126'+l),[1342,1127,1507,1180],0,'office');
  rooms.push(['4.126K',[1507,1127,1560,1180]]);
  divide([...'ACEGJ'].map(l=>'4.126'+l),[1342,1206,1560,1268],0,'office');
  const westCuts=[1193,1270,1366,1493,1610];
  ['4.324','4.326','4.330','4.332'].forEach((id,i)=>rooms.push([id,[420,westCuts[i],530,westCuts[i+1]],'classroom']));
  const southCuts=[594,680,750,860,974,1122];
  ['4.336','4.338','4.340','4.342','4.346'].forEach((id,i)=>rooms.push([id,[southCuts[i],1572,southCuts[i+1],1610],'classroom']));
  return floorPlan(point,outline,[...rooms,...fordInterview.map(o=>[o.number,o.pts]),
    ...nrgStudy.map(o=>[o.number,o.footprint,'study'])]);
}

function level5Plan(point,{c142,peggy,finance,alcoveP,gallery,office176,office176Point,westRooms,westWall}){
  const a=(l,t,r,b)=>rectangle([l,t,r,b]).map(([u,v])=>alcoveP(u,v));
  const rooms=[
    ['5.142',[c142.west,c142.partition,c142.east,c142.front],'classroom'],
    ['5.142A',[c142.west+c142.insideWidth,520,c142.roomEast,648],'classroom'],
    ['5.130',[1330,peggy.north,1540,peggy.south],'study'],
    ['5.133',[1027,583,1112,606]],['5.134',[1027,570,1112,583],'service'],['5.135',[1027,553,1112,570]],
    ['5.136',[1085,387,1133,460]],['5.142B',[finance.alcoveBack,400,870,468],'classroom'],
    ['5.148',[finance.east,630,c142.west,700]],['5.146',[finance.east,562,c142.west,630]],
    ['5.144',[finance.east,474,c142.west,562]],['5.175',[644,364,finance.west,690]],
    ['5.170J',[654,257,699,293]],['5.153',[[944,245],[979,207],[1039,266],[1002,304]],'classroom'],
    ['5.154',a(-101,0,0,97),'classroom'],['5.155',a(2,23,47,61)],['5.156',a(47,57,68,100)],['5.157',a(68,0,111,67)],
    ['5.118',[1187,822,1267,849],'restroom'],['5.120',[1187,849,1267,888],'service'],
    ['5.122',[[1187,888],[1267,888],[1267,910],[1220,945],[1187,945]],'service'],
    ['5.126',[1330,831,1540,859],'study'],['5.124',[1330,1005,1540,1033],'study'],
    ['5.312',[753,945,790,994],'service'],['5.310',[790,945,820,994],'service'],
    ['5.308',[820,945,864,994],'service'],['5.306',[864,945,935,994],'service'],
    ['5.304',[1000,1045,1063,1428],'classroom'],
    ['5.336A',[1117,1045,1242,1172],'study'],['5.334',[1117,1428,1267,1540]],
    ['5.320',[447,940,506,994],'service'],['5.318',[506,940,585,994],'restroom'],['5.314',[585,940,678,994],'restroom'],
    ['5.322',[160,998,310,1178],'study'],['5.328',[160,1178,310,1337],'classroom'],
    ['5.330',[354,1208,546,1368],'classroom'],['5.338',[354,1368,411,1428],'classroom'],
    ['5.327',[354,1045,449,1208],'study'],['5.326',[449,1045,546,1208],'study'],
    ['5.332',[411,1368,475,1428],'classroom'],['5.336',[475,1368,546,1428],'classroom'],
  ];
  const cuts=[354,447,552,708,860,1000];
  for(const [i,l] of [...'ABCDE'].entries())rooms.push(['5.324'+l,[cuts[i],1478,cuts[i+1],1540]]);
  const limits=[700,779.5,818,856.5,894.5,945];
  for(const [i,[id]] of westRooms.entries())rooms.push([id,[640,limits[i],westWall,limits[i+1]]]);
  for(const {depth,rooms:row} of gallery){
    const outer=depth>-20?65:-88;
    for(const [i,[id,left,door]] of row.entries()){
      const right=row[i+1]?.[1]??Math.min(365,door+15);
      rooms.push([id,a(left,depth,right,outer)]);
    }
  }
  const widthAlong={AA:19,A:28,B:19,C:32,D:22,E:40,F:23,G:30,H:15,J:13,K:22,L:19,M:28,N:24};
  for(const door of office176){
    if(door.secondary)continue;
    const [x,z]=door.center,[xx,zz]=office176Point(door,1),nx=xx-x,nz=zz-z,h=widthAlong[door.room]/2;
    rooms.push(['5.176'+door.room,[
      [x+nz*h,z-nx*h],[x-nz*h,z+nx*h],[x-nz*h-nx*25,z+nx*h-nz*25],[x+nz*h-nx*25,z-nx*h-nz*25],
    ]]);
  }
  return floorPlan(point,[
    [[224,154],[570,154],[611,240],[934,240],[979,197],[1055,251],[1148,309],[1342,512],[1560,622],[1560,1033],[1330,1033],[1266,1045],[678,1045],[640,945],[640,409],[224,331]],
    [[160,940],[678,940],[700,995],[1330,995],[1267,1172],[1267,1540],[160,1540]],
  ],rooms);
}

// A horizontal label is fitted to the interior of each room, including irregular
// interview rooms. Keeping its text within that run leaves doorways and halls clear.
function labelInterior(room){
  const {points}=room;
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...zs),right=Math.max(...xs),bottom=Math.max(...zs);
  const mid=(bottom+top)/2;
  const runs=z=>{
    const x=[];
    for(let i=0;i<points.length;i++){
      const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
      if((b>z)!==(d>z))x.push(a+(c-a)*(z-b)/(d-b));
    }
    x.sort((a,b)=>a-b);
    return x.flatMap((start,i)=>i%2?[]:[[start,x[i+1]]]);
  };
  if(room.anchor){
    const [x,z]=room.anchor,run=runs(z).find(([a,b])=>x>a&&x<b);
    if(run)return {x,z,width:2*Math.min(x-run[0],run[1]-x),height:bottom-top,bounds:[left,top,right,bottom]};
  }
  let best=null;
  for(const portion of [.5,.42,.58,.32,.68]){
    const z=top+(bottom-top)*portion;
    for(const [a,b] of runs(z)){
      const width=b-a,score=width-Math.abs(mid-z)*.65;
      if(!best||score>best.score)best={x:(a+b)/2,z,width,score};
    }
  }
  return {...best,height:bottom-top,bounds:[left,top,right,bottom]};
}

function mapDoor(room,beacon){
  if(!beacon)return null;
  let best=null;
  for(let i=0;i<room.points.length;i++){
    const a=room.points[i],b=room.points[(i+1)%room.points.length];
    const length=meters(a,b);
    if(length<.77)continue;
    const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    const distance=THREE.MathUtils.clamp((beacon[0]-a[0])*dx+(beacon[1]-a[1])*dz,.34,length-.34);
    const x=a[0]+dx*distance,z=a[1]+dz*distance,gap=meters([x,z],beacon);
    if(gap>1.55||(best&&gap>=best.gap))continue;
    const angle=Math.atan2(dz,dx);
    const flip=dx*(room.label.z-z)-dz*(room.label.x-x)<0?-1:1;
    best={x,z,angle,flip,gap};
  }
  return best;
}

function campusMap(f,reference){
  const convert=poly=>poly.map(f.toWorld);
  const plan=f.model?.mapPlan;
  const outlines=plan?.outline.map(convert)||[];
  for(const ext of f.extensions)outlines.push(rectangle(ext));
  const rooms=(plan?.rooms||[]).map(r=>({...r,points:convert(r.points),anchor:r.anchor&&f.toWorld(r.anchor)}));
  const court=reference.atrium;
  if(f.level!==3)rooms.push({number:'ATRIUM',points:rectangle(court),type:'atrium'});
  const shafts=f.level===6?[reference.cba]:[reference.gsb,reference.cba];
  for(const r of rooms){
    r.label=labelInterior(r);
    if(!/^\d/.test(r.number))continue;
    const id=r.number.replace('.','').toLowerCase();
    r.door=mapDoor(r,f.rooms.get(id)?.beacon);
  }
  return {outlines,rooms,shafts};
}

function paintPlan(ctx,plan,screen){
  const {width,height,scale,x,z}=screen;
  const frame=[-x/scale,-z/scale,(width-x)/scale,(height-z)/scale];
  const intersects=b=>b[2]>=frame[0]&&b[0]<=frame[2]&&b[3]>=frame[1]&&b[1]<=frame[3];
  const poly=pts=>{
    ctx.beginPath();ctx.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
    ctx.closePath();
  };
  ctx.fillStyle=PLAN_COLORS.background;ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(x,z);ctx.scale(scale,scale);
  ctx.lineJoin='round';ctx.strokeStyle=PLAN_COLORS.line;ctx.lineWidth=.12;
  ctx.fillStyle=PLAN_COLORS.hall;
  for(const shape of plan.outlines){poly(shape);ctx.fill();ctx.stroke();}
  for(const room of plan.rooms){
    if(!intersects(room.label.bounds))continue;
    poly(room.points);ctx.fillStyle=PLAN_COLORS[room.type];ctx.fill();ctx.stroke();
  }
  for(const r of plan.rooms){
    if(!r.door||!intersects(r.label.bounds))continue;
    const {x,z,angle,flip}=r.door;
    ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.scale(1,flip);
    ctx.strokeStyle=PLAN_COLORS.hall;ctx.lineWidth=.16;
    ctx.beginPath();ctx.moveTo(-.31,0);ctx.lineTo(.31,0);ctx.stroke();
    ctx.strokeStyle=PLAN_COLORS.line;ctx.lineWidth=.067;
    ctx.beginPath();ctx.moveTo(-.30,0);ctx.lineTo(-.30,.60);ctx.arc(-.30,0,.60,Math.PI/2,0,true);ctx.stroke();
    ctx.restore();
  }
  for(const [a,b,c,d] of plan.shafts){
    ctx.fillStyle=PLAN_COLORS.opening;ctx.fillRect(a,b,c-a,d-b);
    ctx.strokeStyle=PLAN_COLORS.line;ctx.lineWidth=.10;ctx.strokeRect(a,b,c-a,d-b);
    ctx.beginPath();ctx.moveTo(a,(b+d)/2);ctx.lineTo(c,(b+d)/2);ctx.stroke();
    ctx.lineWidth=.055;
    for(let x=a+.31;x<c-.2;x+=.26){ctx.beginPath();ctx.moveTo(x,b+.20);ctx.lineTo(x,d-.20);ctx.stroke();}
  }
  ctx.restore();

  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=PLAN_COLORS.type;
  for(const {number,label} of plan.rooms){
    if(!number||!intersects(label.bounds))continue;
    const cx=x+label.x*scale,cy=z+label.z*scale;
    const available=(label.width-.24)*scale,vertical=(label.height-.20)*scale;
    if(available<8||vertical<4)continue;
    const size=Math.min(/^\d/.test(number)?14:15,vertical*.63,Math.max(8,available*.41));
    ctx.font=`700 ${size}px "Barlow Condensed",sans-serif`;
    const suffix=number.match(/^(\d\.\d{3})([A-Z]{1,2})$/);
    if(suffix&&ctx.measureText(number).width>available&&vertical>size*1.9){
      ctx.fillText(suffix[1],cx,cy-size*.44,available);
      ctx.fillText(suffix[2],cx,cy+size*.47,available);
    }else ctx.fillText(number,cx,cy,available);
  }
}
