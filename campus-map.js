const PLAN_COLORS={
  background:'#27232b',hall:'#cab3ba',office:'#d48e79',classroom:'#78a5bd',
  study:'#8fb0bd',restroom:'#75a697',service:'#ba9e96',atrium:'#d5bbc3',
  opening:'#b4a0ac',line:'#fff3e6',type:'#261c27',
};

function rectangle([left,top,right,bottom]){
  return [[left,top],[right,top],[right,bottom],[left,bottom]];
}

function floorPlan(point,halls,rooms,cores=[]){
  const points=shape=>(typeof shape[0]==='number'?rectangle(shape):shape).map(point);
  return {
    halls:halls.map(points),
    cores:cores.map(points),
    rooms:rooms.map(([number,shape,type='office',anchor,doorBeacon])=>{
      const room={number,points:points(shape),type,anchor:anchor&&point(anchor)};
      if(doorBeacon)room.doorBeacon=point(doorBeacon);
      return room;
    }),
  };
}

function level6Plan(point,{rooms,doors,footprint,cores=[]}){
  const doorByRoom=new Map(doors.map(door=>[door.label,[door.mx,door.my]]));
  const solid=rooms.filter(([label])=>!label||label==='SHAFT');
  const labelled=rooms.filter(([label])=>label&&label!=='SHAFT');
  const type=label=>label==='MEN'||label==='WOMEN'?'restroom':
    label==='STAIR'||label==='ELEVATOR'?'service':'office';
  return floorPlan(point,footprint,labelled.map(([label,x1,z1,x2,z2])=>
    [label,[x1,z1,x2,z2],type(label),undefined,doorByRoom.get(label)]),
    [...cores,...solid.map(([,x1,z1,x2,z2])=>[x1,z1,x2,z2])]);
}

function level2Plan(point,halls,holes,wings,locker,pointInside){
  const rooms=[];
  for(const {rings,transform,doors,flip} of wings){
    const footprints=rings.map(ring=>ring.map(p=>transform(...p))).filter(ring=>{
      const twiceArea=ring.reduce((sum,[x,z],i)=>{
        const [nextX,nextZ]=ring[(i+1)%ring.length];
        return sum+x*nextZ-z*nextX;
      },0);
      return Math.abs(twiceArea)>2.4;
    });
    const labels=new Map(),used=new Set();
    for(const door of doors){
      if(!door.num||door.t==='exit'||door.t==='glass'||used.has(door.num))continue;
      const [x,z]=transform(door.x,door.y),nx=flip*door.ny,nz=-flip*door.nx;
      for(const depth of [.45,.9,1.5,2.3]){
        const p=[x-nx*depth,z-nz*depth];
        const room=footprints.find(shape=>pointInside(p,shape));
        if(!room)continue;
        if(!labels.has(room)){
          labels.set(room,[door.num,door.t==='class'?'classroom':door.t==='wc'?'restroom':'office']);
          used.add(door.num);
        }
        break;
      }
    }
    for(const shape of footprints){
      const [label,type]=labels.get(shape)||['','office'];
      rooms.push([label,shape,type]);
    }
  }
  rooms.push(['2.116',locker.career],['2.116A',locker.storage]);
  return floorPlan(point,halls,rooms,[...holes,[locker.wallX-.49,locker.lockerNorth,locker.wallX,locker.lockerSouth]]);
}

const SALEM_PASSAGE=[
  [[1302.22,1058.48],[1325,1058.5],[1343,1049],[1384,1049]],
  [[1303.64,1035.76],[1324,1035.5],[1342,1026],[1384,1026]],
];
const STAIR7_RESTROOM_EDGE=[[1277.5,988],[1277.5,1034],[1271.9,1050],[1263.5,1067],
  [1258.5,1070],[1258.5,1092.5],[1276,1099],[1276,1141]];
const CLASS128_CORNER=[[1145,878],[1162,895]];
const HELP_DESK_FRONT=[[1104,552],[1148,600],[1148,627]];
const HELP_DESK_ROOM=[HELP_DESK_FRONT[0],[1100,440],[1262,604],[1175,604],[1175,627],
  HELP_DESK_FRONT[2],HELP_DESK_FRONT[1]];

function level3Plan(point,{westCorridorWall,loungeColumnFace,loungeColumnBack,loungeRoom=[600,550,762,860],loungeEntry,overlookExtension}){
  const [passageSouth,passageNorth]=SALEM_PASSAGE;
  return floorPlan(point,[
    [762,550,800,846],[873,440,950,593],[762,545,1108,585],[1108,579,1145,895],
    [[762,827],[800,827],[880,912],[1065,912],[1108,870],[1145,875],[1245,875],[1245,893],[1312,893],[1389,923],[1304,1030],[1276,1030],[1276,988],[835,988],[835,925]],
    ...(overlookExtension?[overlookExtension]:[]),
    ...(loungeEntry?[loungeEntry]:[]),
    [[1312,893],[1405,812],[1462,870],[1456,902],[1418,919],[1389,923]],
    [835,975,893,1141],[[1305,988],[1305,1182],[1276,1182],...[...STAIR7_RESTROOM_EDGE].reverse()],
    [...passageSouth,...[...passageNorth].reverse()],
    [westCorridorWall,1141,1305,1182],[westCorridorWall,1182,loungeColumnFace,1548],[loungeColumnBack,1495,712,1545],[714,1178,1000,1194],
  ],[
    ['3.104',[[800,830],[880,912],[973,912],[973,770],[800,770]],'classroom'],
    ['3.106',[[973,770],[1108,770],[1108,870],[1065,912],[973,912]],'classroom'],
    ['3.130',[[980,585],[1050,585],[1108,637],[1108,770],[980,770]],'classroom',[1044,703.5],[1033,585]],
    ['3.138',[800,637,980,770],'classroom'],
    ['3.128',[[1145,660],...CLASS128_CORNER,[1205,895],[1205,884],[1236,884],[1236,895],[1245,895],[1245,660]],'classroom',[1195,742],[1227,884]],
    ['3.126',[[1245,600],[1405,600],[1405,812],[1312,893],[1245,893]],'office',undefined,[1299,893]],
    ['3.124',[[1304,1030],[1310,1000],[1322,972],[1340,950],[1362,932],[1390,921],[1418,919],[1440,914],[1456,902],[1463,887],[1470,870],[1470,1062],[1302,1062],...passageSouth,...[...passageNorth].reverse()],'study',[1390,1006]],
    ['3.120',[1305,1062,1470,1148],'study'],['3.142',loungeRoom,'study'],
    ['3.140',[560,300,873,550]],['3.136',[950,440,1075,545]],['3.134',[1075,440,1095,545]],
    ['3.132',HELP_DESK_ROOM,'office',[1182,566]],
    ['3.102',[835,1012,852,1061],'service'],['3.108',[975,1013,1043,1063],'restroom'],
    ['', [1043,988,1178,1063],'restroom'],['3.114',[1178,988,1277.5,1034]],
    ['3.116',[[1178,1034],...STAIR7_RESTROOM_EDGE.slice(1,4),[1178,1067]]],
    ['3.304',[997,1182,1130,1495],'classroom'],['3.303',[1130,1182,1259,1495]],
    ['3.400',[716,1182,997,1495],'atrium',[854,1342]],
    ['3.328',[loungeColumnFace,1190,714,1420],'study',[641,1305]],['3.318',[loungeColumnFace,1420,714,1545],'study',[641,1482.5]],
    ['3.332',[380,1285,westCorridorWall,1415]],['3.328A',[380,1415,westCorridorWall,1548]],
    ['3.330',[518,1085,715,1141]],['3.324',[715,1085,780,1141],'restroom'],
    ['3.312',[884,1063,915,1141],'service'],['3.310',[915,1063,940,1141],'service'],
    ['3.308',[940,1063,985,1141],'service'],['3.306',[985,1063,1030,1141],'service'],
    ['', [1030,1063,1080,1141],'service'],
  ],[[893,988,975,1063],[[1080,1067],...STAIR7_RESTROOM_EDGE.slice(3),[1080,1141]],[380,1141,westCorridorWall,1285]]);
}

function level4Plan(point,{nrg,ford,fordCore,fordInterior,fordInterview,nrgStudy,eastReading,custody,bridgeOffices,stairBlocks}){
  const rooms=[
    ['4.112A',nrg,'study',[710,760]],['4.114',ford,'atrium',[1018,909]],['',fordCore,'service'],
    ['4.112B',eastReading,'study',[1198,920]],
    ['4.112CA',[[1290,911],[1339,911],[1361,934],[1342,955],[1290,955]]],
    ['4.112CB',[1234,906,1290,955]],['4.112CC',[1234,865,1290,906]],
    ['4.112CD',[[1290,875],[1338,875],[1350,898],[1339,911],[1290,911]]],
    ['4.112CE',[[1342,955],[1361,934],[1385,924],[1426,945],[1417,955]]],
    ['4.112CF',[[1385,924],[1401,894],[1436,869],[1470,897],[1447,921],[1426,945]]],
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
  const halls=[
    fordInterior,
    [[820,994],[905,953],[975,945],[1150,935],[1195,957],[1342,955],[1500,955],[1530,945],[1530,1008],[1565,1025],[1565,1053],[1500,1053],[1500,987],[1342,987],[1342,1047],[885,1047],[880,1081],[838,1081],[838,998]],
    [[838,1047],[885,1047],[880,1081],[880,1193],[832,1193],[832,1140],[838,1135]],
    [[1292,1047],[1342,1047],[1342,1268],[1280,1268],[1280,1193],[1288,1193],[1288,1129],[1268,1129],[1292,1104]],
    [1342,1053,1500,1081],[1342,1180,1560,1206],
    [530,1193,1288,1230],[530,1230,572,1572],[572,1530,1122,1572],[1122,1230,1170,1572],
  ];
  return floorPlan(point,halls,[...rooms,...fordInterview.map(o=>[o.number,o.pts]),
    ...nrgStudy.map(o=>[o.number,o.footprint,'study'])],stairBlocks);
}

function level5Plan(point,{c142,peggy,finance,alcoveP,gallery,office176,office176Halls,westRooms,westWall}){
  const a=(l,t,r,b)=>rectangle([l,t,r,b]).map(([u,v])=>alcoveP(u,v));
  const northDepth=gallery[0].depth,southDepth=gallery[1].depth;
  const origin=alcoveP(0,0),unit=alcoveP(1,0).map((p,i)=>p-origin[i]);
  const run=([x,z])=>(x-origin[0])*unit[0]+(z-origin[1])*unit[1];
  const end=depth=>(peggy.north-alcoveP(0,depth)[1])/unit[1];
  const galleryEnd=depth=>alcoveP(end(depth),depth);
  const loungeWest=1330,loungeEast=1540;
  // Trace the two office banks parallel to the gallery, with the last
  // northeast office chamfered where it meets the lounge frontage.
  const northOuter=88;
  const northEnd=(loungeEast-alcoveP(0,northOuter)[0])/unit[0];
  const outerTip=alcoveP(northEnd,northOuter);
  const tipDepth=(peggy.north-alcoveP(northEnd,0)[1])/(alcoveP(0,1)[1]-origin[1]);
  const southCorner=[1268,peggy.north];
  const southTurn=[1161,southCorner[1]-(southCorner[0]-1161)*unit[1]/unit[0]];
  const southEdge=[[1161,454],southTurn,southCorner,galleryEnd(southDepth)];
  const classroomCorner=alcoveP(-166,97);
  const alongSouthEdge=u=>{
    const i=southEdge.findIndex(p=>run(p)>=u);
    const [a,b]=[southEdge[i-1],southEdge[i]];
    const t=(u-run(a))/(run(b)-run(a));
    return a.map((v,j)=>v+(b[j]-v)*t);
  };
  const alcoveEdge=[[0,0],[0,22],[47,22],[47,57],[68,57],[68,0],[107,0],[111,northDepth]]
    .map(([u,v])=>alcoveP(u,v));
  const rooms=[
    ['5.142',[c142.west,c142.partition,c142.east,c142.front],'classroom'],
    ['5.142A',[c142.west,520,c142.roomEast,648],'classroom'],
    ['5.130',[[loungeWest,peggy.north],[loungeEast,peggy.north],[loungeEast,peggy.south],
      [loungeWest,peggy.south],[loungeWest,c142.front]],'study'],
    ['5.133',[1027,596,1127,648]],['5.134',[1027,566,1100,596],'service'],['5.135',[1027,489,1127,566]],
    ['5.136',[[1056,356],[1127,397],[1127,489],[1027,489],[1027,397],[1056,397]]],
    ['5.142B',[[c142.west,397],[1027,397],[1027,520],[c142.west,520],[c142.west,451],
      [finance.alcoveBack,451],[finance.alcoveBack,420],[c142.west,420]],'classroom'],
    ['5.140',[finance.east,356,843,397]],['5.139',[843,356,900,397]],
    ['5.138',[900,356,990,397]],['5.137',[990,356,1056,397]],
    ['5.148',[finance.east,630,c142.west,700]],['5.146',[finance.east,562,c142.west,630]],
    ['5.144',[[finance.east,397],[c142.west,397],[c142.west,562],[finance.east,562],
      [finance.east,451],[finance.alcoveBack,451],[finance.alcoveBack,420],[finance.east,420]]],
    ['5.175',[644,364,finance.west,690]],
    ['5.153',[[979,175],classroomCorner,[1011,241],[981,269],[979,268]],'classroom'],
    ['5.154',[classroomCorner,alcoveP(0,97),alcoveP(0,0),[1011,241]],'classroom'],
    ['5.155',a(0,22,47,97)],['5.156',a(47,57,68,91)],
    ['5.157',[[68,0],[107,0],[111,northDepth],[111,northOuter],[68,70]].map(([u,v])=>alcoveP(u,v))],
    ['5.118',[1187,822,1267,849],'restroom'],['5.120',[1187,849,1267,888],'service'],
    ['5.122',[[1187,888],[1267,888],[1267,910],[1220,945],[1187,945]],'service'],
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
  // Fit the reference office banks around the two modeled suite corridors.
  const suiteCuts=[1330,1384,1436,1488,1540];
  const suiteRows=[
    ['5.126','ACEG',776,831,true],['5.126','BDFH',859,927,false],
    ['5.124','BDFH',927,1005,true],['5.124','ACEG',1033,1111,false],
  ];
  for(const [suite,letters,top,bottom,doorOnSouth] of suiteRows){
    for(const [i,letter] of [...letters].entries()){
      const left=suiteCuts[i],right=suiteCuts[i+1];
      const door=[letters==='ACEG'?left+13:right-13,doorOnSouth?bottom:top];
      rooms.push([suite+letter,[left,top,right,bottom],'office',undefined,door]);
    }
  }
  rooms.push(
    ['5.126',[1330,831,1540,859],'study'],
    ['5.126J',[1540,822,1605,913],'office',undefined,[1540,845]],
    ['5.124',[1330,1005,1549,1033],'study'],
    ['5.124K',[[1540,913],[1605,913],[1605,941],[1595,941],[1595,1005],[1540,1005]],'office',undefined,[1545,1005]],
    ['5.124L',[1549,1005,1595,1033],'service',undefined,[1549,1019]],
    ['5.124J',[1540,1033,1595,1111],'office',undefined,[1545,1033]],
  );
  const limits=[700,779.5,818,856.5,894.5,945];
  for(const [i,[id]] of westRooms.entries())rooms.push([id,[640,limits[i],westWall,limits[i+1]]]);
  for(const {depth,rooms:row} of gallery){
    for(const [i,[id,left]] of row.entries()){
      const next=row[i+1]?.[1];
      const right=next??end(depth);
      const front=[alcoveP(left,depth),alcoveP(right,depth)];
      const back=depth===northDepth
        ? [...(next===undefined?[alcoveP(northEnd,tipDepth),outerTip]:[alcoveP(next,northOuter)]),
           alcoveP(left,northOuter)]
        : [...(next===undefined?[]:[alongSouthEdge(right)]),
           ...southEdge.filter(p=>run(p)>left&&run(p)<right).reverse(),
           i===0?southEdge[0]:alongSouthEdge(left)];
      rooms.push([id,[...front,...back]]);
    }
  }
  // Fit the office partitions to the modeled hallway and paired door jambs.
  const office176Doors=new Map(office176.filter(door=>!door.secondary).map(door=>[door.room,door.center]));
  const office176Shapes=[
    ['AA',[[220,190],[252,190],[252,249],[212,217]],'service'],
    ['A',[[252,218],[305,218],[305,231],[267,273],[252,257]]],
    ['B',[238,112,283.5,190]],['C',[283.5,112,346,190]],
    ['D',[[346,112],[392,112],[392,182],[354,182],[346,190]]],
    ['E',[392,112,448,182]],['F',[448,112,512.5,182]],['G',[512.5,112,571,182]],
    ['H',[571,112,635,199]],['J',[571,199,635,273]],
    ['N',[[360,209],[388,209],[388,273],[309,273],[309,263]]],
    ['M',[388,209,446,273]],['L',[446,209,503.5,273]],['K',[503.5,209,542,273]],
  ];
  for(const [letter,shape,type] of office176Shapes){
    rooms.push(['5.176'+letter,shape,type,undefined,office176Doors.get(letter)]);
  }
  rooms.push(
    ['5.170D',[635,112,741,159],'office',undefined,[724,159]],
    ['5.170E',[741,112,846,169],'office',undefined,[833,169]],
    ['5.170F',[846,112,979,175],'office',undefined,[892,175]],
    ['5.170C',[635,159,702,197],'office',undefined,[702,185]],
    ['5.170B',[635,197,702,230],'office',undefined,[702,214]],
    ['5.170A',[[702,159],[741,159],[741,169],[846,169],[846,175],[979,175],[979,187],
      [886,187],[886,232],[979,232],[979,242],[702,242]]],
    ['5.170G',[886,187,979,232],'office',undefined,[886,218]],
    ['5.170',[[635,230],[702,230],[702,242],[979,242],[979,260],[700,260],[700,233],
      [652,233],[652,273],[635,273]],'office',undefined,[643,273]],
    ['5.170J',[[652,233],[700,233],[700,306],[652,273]]],
    ['5.170K',[700,260,786,306],'office',undefined,[718,260]],
    ['5.170L',[786,260,867,306],'office',undefined,[804,260]],
    ['5.170M',[[867,260],[979,260],[979,268],[981,269],[1010,278],[979,306],[867,306]],'office',undefined,[883,260]],
  );
  const halls=[
    [224,273,652,302],[224,252,267,273],[322,302,342,310],...office176Halls,
    [[652,273],[700,306],[757,306],[757,356],[710,356],[652,302]],
    [finance.west,329,finance.east,710],
    [[finance.west,306],[979,306],[1010,278],[981,269],[1011,241],...alcoveEdge,
      alcoveP(108,southDepth),[1161,454],[1127,454],[1127,397],[1056,356],[finance.west,356]],
    [alcoveP(111,northDepth),galleryEnd(northDepth),galleryEnd(southDepth),alcoveP(108,southDepth)],
    [[1127,454],...southEdge.slice(0,3),[loungeWest,peggy.north],[loungeWest,c142.front],
      [1127,c142.front],[1127,596],[1100,596],[1100,566],[1127,566]],
    [finance.east,420,finance.alcoveBack,451],
    [710,700,1330,822],[1262,801,1330,1045],[710,822,752,995],
    [310,994,1330,1045],[310,1045,354,1478],[354,1428,1063,1478],[1063,1045,1117,1478],
  ];
  const cores=[[752,822,875,945],[875,822,975,875],[975,822,1187,945],[935,945,975,994],
    [975,945,1262,994]];
  return floorPlan(point,halls,rooms,cores);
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
  const halls=plan?.halls.map(convert)||[];
  const cores=plan?.cores.map(convert)||[];
  if(f.cbaConnector?.loungeWall)cores.push(rectangle(f.cbaConnector.loungeWall));
  for(const ext of f.extensions)halls.push(rectangle(ext));
  const rooms=(plan?.rooms||[]).map(r=>({...r,points:convert(r.points),anchor:r.anchor&&f.toWorld(r.anchor)}));
  const court=reference.atrium;
  if(f.level>=4)rooms.push({number:'ATRIUM',points:rectangle(court),type:'atrium'});
  const shafts=f.level===6?[reference.cba]:[reference.gsb,reference.cba];
  const study=reference.cbaStudy;
  const [west,top,east,south]=study.bounds;
  const [shaftWest,shaftNorth,shaftEast]=reference.cba;
  if(f.level===4){
    for(const rect of [[west,top,east,shaftNorth],[west,shaftNorth,shaftWest,south],[shaftEast,shaftNorth,east,south],
      [west,south,study.hammerRight,study.hammerBack],[study.deskLeft,south,east,study.deskBack]])halls.push(rectangle(rect));
  }
  // Locker banks sit across the study area, with space to walk around both ends.
  if(f.level>=3&&f.level<6)cores.push(rectangle([shaftWest,shaftNorth-1.19,shaftEast,shaftNorth-.52]));
  for(const r of rooms){
    r.label=labelInterior(r);
    if(!/^\d/.test(r.number))continue;
    const id=r.number.replace('.','').toLowerCase();
    const beacon=r.doorBeacon?f.toWorld(r.doorBeacon):f.rooms.get(id)?.beacon;
    r.door=mapDoor(r,beacon);
  }
  return {halls,cores,rooms,shafts};
}

function paintPlan(ctx,plan,screen,colors=PLAN_COLORS){
  const {width,height,scale,x,z}=screen;
  const frame=[-x/scale,-z/scale,(width-x)/scale,(height-z)/scale];
  const intersects=b=>b[2]>=frame[0]&&b[0]<=frame[2]&&b[3]>=frame[1]&&b[1]<=frame[3];
  const poly=pts=>{
    ctx.beginPath();ctx.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);
    ctx.closePath();
  };
  ctx.fillStyle=colors.background;ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(x,z);ctx.scale(scale,scale);
  ctx.lineJoin='round';ctx.strokeStyle=colors.line;ctx.lineWidth=.12;
  // Put outlines below all hall fills so joins read as one continuous passage.
  for(const shape of plan.halls){poly(shape);ctx.stroke();}
  ctx.fillStyle=colors.hall;
  for(const shape of plan.halls){poly(shape);ctx.fill();}
  ctx.fillStyle=colors.service;
  for(const shape of plan.cores){poly(shape);ctx.fill();ctx.stroke();}
  for(const room of plan.rooms){
    if(!intersects(room.label.bounds))continue;
    poly(room.points);ctx.fillStyle=colors[room.type];ctx.fill();ctx.stroke();
  }
  for(const r of plan.rooms){
    if(!r.door||!intersects(r.label.bounds))continue;
    const {x,z,angle,flip}=r.door;
    ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.scale(1,flip);
    ctx.strokeStyle=colors.hall;ctx.lineWidth=.16;
    ctx.beginPath();ctx.moveTo(-.31,0);ctx.lineTo(.31,0);ctx.stroke();
    ctx.strokeStyle=colors.line;ctx.lineWidth=.067;
    ctx.beginPath();ctx.moveTo(-.30,0);ctx.lineTo(-.30,.60);ctx.arc(-.30,0,.60,Math.PI/2,0,true);ctx.stroke();
    ctx.restore();
  }
  for(const [a,b,c,d] of plan.shafts){
    ctx.fillStyle=colors.opening;ctx.fillRect(a,b,c-a,d-b);
    ctx.strokeStyle=colors.line;ctx.lineWidth=.10;ctx.strokeRect(a,b,c-a,d-b);
    ctx.beginPath();ctx.moveTo(a,(b+d)/2);ctx.lineTo(c,(b+d)/2);ctx.stroke();
    ctx.lineWidth=.055;
    for(let x=a+.31;x<c-.2;x+=.26){ctx.beginPath();ctx.moveTo(x,b+.20);ctx.lineTo(x,d-.20);ctx.stroke();}
  }
  ctx.restore();

  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle=colors.type;
  for(const {number,label} of plan.rooms){
    if(!number||!intersects(label.bounds))continue;
    const cx=x+label.x*scale,cy=z+label.z*scale;
    const available=(label.width-.24)*scale,vertical=(label.height-.20)*scale;
    if(available<8||vertical<4)continue;
    const size=Math.min(/^\d/.test(number)?14:15,vertical*.63,Math.max(8,available*.41));
    ctx.font=`700 ${size}px "Barlow Condensed",sans-serif`;
    const suffix=number.match(/^(\d\.\d{3})([A-Z]{1,2})$/);
    const keepOfficeSuffix=/^5\.17[06][A-Z]/.test(number);
    if(suffix&&!keepOfficeSuffix&&ctx.measureText(number).width>available&&vertical>size*1.9){
      ctx.fillText(suffix[1],cx,cy-size*.44,available);
      ctx.fillText(suffix[2],cx,cy+size*.47,available);
    }else ctx.fillText(number,cx,cy,available);
  }
}
