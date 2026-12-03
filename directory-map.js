// Directory photographs use the same 863 × 1150 reference grid. Landmarks tie
// the artwork to the model without changing the shape of the printed plans.
const DIRECTORY_GRID=[863,1150];
const DIRECTORY_BACKGROUND='#211f21';
const LEVEL6_DIRECTORY_COLORS={
  ...PLAN_COLORS,background:DIRECTORY_BACKGROUND,hall:'#ddbcc8',office:'#ed889d',
  restroom:'#5199a1',service:'#c8949e',atrium:'#d6b0c1',opening:'#c49eaa',line:'#fce6eb',
};
const DIRECTORY_LAYOUTS={
  2:{
    outline:[[440,146],[732,139],[741,308],[732,328],[771,327],[777,435],[739,436],
      [741,489],[753,492],[760,528],[743,541],[754,926],[454,936],[449,743],
      [352,747],[222,877],[223,977],[128,977],[122,983],[92,997],[83,562],
      [294,310],[325,339],[371,265],[396,265],[399,315],[442,315]],
    marker:{center:[554,328],radius:16,paint:[541,351]},
    shafts:{
      gsb:[[379,587],[380,507],[401,507],[400,587]],
      cba:[[550,429],[550,345],[577,345],[577,429]],
    },
    roomCenters:{
      '2.132':[144,802],'2.130':[142,692],'2.126':[151,582],
      '2.124':[237,491],'2.122':[301,416],'2.120':[351,355],
      '2.104':[333,688],'2.104A':[286,746],'2.116':[477,408],
      '2.304':[522,555],'2.312':[527,608],'2.564':[486,904],
    },
    destinations:{
      'gsb-elevators':[395,657],'cba-elevator':[478,596],outreach:[490,632],
      vending:[470,472],stair7:[482,535],success:[490,551],
    },
    entrances:{plaza:[380,728],'hall-of-honors':[749,380]},
    points:[
      [[38.45,16.58],[675,382]],[[28,16.6],[627,381]],
      // Use the corridor-side thresholds. Room centers are several metres off the walking path.
      [[37.335,55.756],[683,675]],[[37.625,60.038],[682,706]],
      [[41.88,57.895],[737,690]],[[44.24,57.895],[747,690]],[[46.2,57.895],[758,690]],
      [[-14.70,42.42],[331,558]],
      // Stair 2, the Halliburton recess and the edge of the Locker L aisle.
      [[-2.5,11.56],[399,335]],[[-3.73,12.7],[403,347]],[[-2.87,15.92],[410,383]],
      [[2.65,13.8],[437,361]],[[2.55,14.89],[437,369]],[[.5,15.2],[427,377]],[[.5,22.3],[427,431]],
    ],
  },
  3:{
    outline:[[35,282],[122,282],[130,280],[247,280],[247,270],[296,270],[300,282],
      [471,282],[703,539],[758,599],[719,601],[719,640],[837,640],
      [837,921],[669,923],[669,955],[564,955],[564,924],[94,926],[91,641],
      [273,641],[273,546],[126,397],[95,391],[0,392],[0,340],[85,341]],
    marker:{center:[656,732],radius:15,paint:[638,734]},
    shafts:{
      gsb:[[421,575],[510,575],[510,595],[421,595]],
      cba:[[565,754],[656,754],[656,779],[565,779]],
    },
    atrium:[[256,692],[393,692],[393,849],[256,849]],
    roomCenters:{
      '3.104':[328,493],'3.106':[416,493],'3.130':[418,405],'3.138':[330,405],
      '3.128':[511,471],'3.142':[218,422],'3.140':[273,320],'3.136':[402,312],
      '3.124':[619,590],'3.120':[627,664],'3.304':[428,766],'3.303':[507,737],
      '3.328':[207,757],'3.318':[226,891],
    },
    points:[
      [[974,770],[372,456]],[[835,929],[278,556]],[[868,1159],[321,681]],
      [[1290,1159],[572,683]],[[1412,850],[678,529]],[[562,1500],[156,874]],
      // Keep the directory marker registered along the straight lounge and café edge.
      [[603,1200],[180.7,715.3]],[[603,1276],[180.7,750]],[[603,1349],[181.3,784.7]],
      [[603,1402],[181.3,818]],[[603,1495],[181.3,865.3]],
    ],
  },
  4:{
    outline:[[27,352],[425,352],[706,649],[647,650],[647,686],[777,690],
      [774,954],[616,954],[616,983],[521,983],[521,955],[81,948],
      [79,684],[243,684],[243,571]],
    marker:{center:[544,774],radius:15,paint:[530,794]},
    shafts:{
      gsb:[[383,625],[469,625],[469,646],[383,646]],
      cba:[[520,797],[615,797],[615,822],[520,822]],
    },
    atrium:[[226,736],[353,736],[355,887],[227,887]],
    roomCenters:{
      '4.112A':[225,481],'4.112B':[456,551],'4.112AL':[212,410],
      '4.114':[375,583],'4.112CA':[528,570],'4.112CF':[574,571],
      '4.304':[389,770],'4.352':[474,766],'4.322':[191,763],
      '4.324':[109,726],'4.348':[475,915],'4.332':[111,910],
      '4.126D':[572,712],'4.126J':[625,746],
    },
    points:[
      [[411,582],[35,358]],[[820,994],[277,609]],[[886.4,962.3],[303,591]],[[950,947],[339,585]],
      [[855,1198],[310,706]],[[1316,1194],[519,705]],[[553,1512],[149,899]],
    ],
  },
  5:{
    outline:[[26,278],[435,272],[636,509],[678,510],[747,576],[681,578],
      [681,623],[823,621],[829,910],[681,910],[679,769],[542,771],
      [541,916],[78,920],[75,630],[288,624],[283,551],[32,290]],
    marker:{center:[574,712],radius:15,paint:[601,724]},
    shafts:{
      gsb:[[397,559],[490,560],[490,578],[397,577]],
      cba:[[561,738],[655,738],[655,765],[561,765]],
    },
    atrium:[[235,680],[376,678],[378,841],[236,842]],
    roomCenters:{
      '5.130':[623,539],'5.154':[463,337],'5.167':[601,492],
      '5.175':[218,439],'5.176A':[97,330],'5.176B':[86,293],
      '5.142A':[391,438],'5.142':[394,496],'5.336A':[503,704],
      '5.322':[110,658],'5.327':[178,701],'5.324A':[201,880],'5.304':[413,718],
    },
    points:[
      [[1262,1019],[553,644]],[[1063,1114],[459,712]],[[310,1432],[139,847]],
      [[571,275],[272,358]],[[758,801],[302,602]],
    ],
  },
};

function directoryLandmarks(layout,f,reference){
  const pairs=layout.points.map(([plan,pixel])=>[f.plan(plan),pixel]);
  if(f.level===2){
    const x=f.model.crossCenter;
    for(const [z,pixel] of [[27.6,[488,460]],[46.86,[487,598]],[55.5,[491,672]]])
      pairs.push([f.plan([x,z]),pixel]);
  }
  for(const [number,pixel] of Object.entries(layout.roomCenters)){
    const room=f.mapPlan.rooms.find(r=>r.number===number);
    if(room)pairs.push([[room.label.x,room.label.z],pixel]);
  }
  for(const [id,pixel] of Object.entries(layout.destinations||{})){
    const room=f.rooms.get(id);
    if(room)pairs.push([room.dest,pixel]);
  }
  for(const [id,pixel] of Object.entries(layout.entrances||{})){
    const entry=f.entrances.find(entry=>entry.id===id);
    if(entry)pairs.push([entry.pos,pixel]);
  }
  for(const wing of ['gsb','cba']){
    rectangle(reference[wing]).forEach((point,i)=>pairs.push([point,layout.shafts[wing][i]]));
  }
  if(layout.atrium)rectangle(reference.atrium).forEach((point,i)=>pairs.push([point,layout.atrium[i]]));
  return pairs;
}

// A least-squares alignment supplies the bearing and scale. Interpolate the
// local corrections on a grid so nearby landmarks cannot reverse the map.
function directoryProjection(pairs){
  const count=pairs.length;
  const center=pairs.reduce(([x,z],[[a,b]])=>[x+a/count,z+b/count],[0,0]);
  const mean=pairs.reduce(([x,y],[,[a,b]])=>[x+a/count,y+b/count],[0,0]);
  let xx=0,xz=0,zz=0,xu=0,zu=0,xv=0,zv=0;
  for(const [[a,b],[u,v]] of pairs){
    const x=a-center[0],z=b-center[1],du=u-mean[0],dv=v-mean[1];
    xx+=x*x;xz+=x*z;zz+=z*z;xu+=x*du;zu+=z*du;xv+=x*dv;zv+=z*dv;
  }
  const det=xx*zz-xz*xz;
  const horizontal=[(zz*xu-xz*zu)/det,(xx*zu-xz*xu)/det];
  const vertical=[(zz*xv-xz*zv)/det,(xx*zv-xz*xv)/det];
  const affine=([x,z])=>[
    mean[0]+(x-center[0])*horizontal[0]+(z-center[1])*horizontal[1],
    mean[1]+(x-center[0])*vertical[0]+(z-center[1])*vertical[1],
  ];
  const orientation=horizontal[0]*vertical[1]-horizontal[1]*vertical[0];
  const offsets=pairs.map(([point,[u,v]])=>{
    const [a,b]=affine(point);
    const x=u-a,z=v-b;
    return {point,x:(vertical[1]*x-horizontal[1]*z)/orientation,
      z:(horizontal[0]*z-vertical[0]*x)/orientation};
  });
  const pixelsPerMeter=(Math.hypot(horizontal[0],vertical[0])+Math.hypot(horizontal[1],vertical[1]))/2;
  const step=1, margin=6;
  const [left,top,right,bottom]=directoryImageBounds(pairs.map(([point])=>point));
  const startX=left-margin,startZ=top-margin;
  const width=Math.ceil((right-left+margin*2)/step)+1;
  const depth=Math.ceil((bottom-top+margin*2)/step)+1;
  function sample(x,z){
    let dx=0,dz=0,total=0;
    for(const {point:[a,b],x:ox,z:oz} of offsets){
      const weight=1/((x-a)**2+(z-b)**2+16)**2;
      dx+=ox*weight;dz+=oz*weight;total+=weight;
    }
    return [dx/total,dz/total];
  }
  const grid=Array.from({length:depth},(_,j)=>Array.from({length:width},(_,i)=>
    sample(startX+i*step,startZ+j*step)));
  let maxSlope=0;
  for(let j=1;j<depth;j++)for(let i=1;i<width;i++){
    const a=grid[j-1][i-1],b=grid[j-1][i],c=grid[j][i-1],d=grid[j][i];
    const across=Math.max(meters(a,b),meters(c,d))/step;
    const along=Math.max(meters(a,c),meters(b,d))/step;
    maxSlope=Math.max(maxSlope,Math.hypot(across,along));
  }
  // In walking coordinates, a correction with slope below one leaves the
  // forward component positive even where two reference points disagree.
  const strength=maxSlope>.78?.78/maxSlope:1;
  function project([x,z]){
    const column=THREE.MathUtils.clamp((x-startX)/step,0,width-1);
    const row=THREE.MathUtils.clamp((z-startZ)/step,0,depth-1);
    const i=Math.min(Math.floor(column),width-2),j=Math.min(Math.floor(row),depth-2);
    const u=column-i,v=row-j;
    const offset=k=>THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(grid[j][i][k],grid[j][i+1][k],u),
      THREE.MathUtils.lerp(grid[j+1][i][k],grid[j+1][i+1][k],u),v);
    return affine([x+strength*offset(0),z+strength*offset(1)]);
  }
  return {project,pixelsPerMeter};
}

function prepareDirectoryImage(image,layout){
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d'),[cols,rows]=DIRECTORY_GRID;
  const sx=canvas.width/cols,sy=canvas.height/rows;
  ctx.scale(sx,sy);
  ctx.beginPath();
  layout.outline.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.clip();
  ctx.drawImage(image,0,0,cols,rows);
  // Cover the board's fixed location dot with the neighboring corridor finish.
  const {center,radius,paint}=layout.marker;
  const [r,g,b]=ctx.getImageData(Math.round(paint[0]*sx),Math.round(paint[1]*sy),1,1).data;
  ctx.fillStyle=`rgb(${r},${g},${b})`;
  ctx.beginPath();ctx.arc(...center,radius,0,Math.PI*2);ctx.fill();
  return canvas;
}

// Draw the sixth-floor directory from its traced rooms and keep the printed
// plan's north-left orientation after the model is registered to the campus.
function level6Directory(f,reference){
  const local=f.toLocal;
  const halls=f.mapPlan.halls.map(polygon=>polygon.map(local));
  const cores=f.mapPlan.cores.map(polygon=>polygon.map(local));
  const shafts=f.mapPlan.shafts.map(rect=>directoryImageBounds(rectangle(rect).map(local)));
  const rooms=f.mapPlan.rooms.map(room=>{
    const mapped={...room,points:room.points.map(local),anchor:room.anchor&&local(room.anchor)};
    mapped.label=labelInterior(mapped);
    mapped.door=room.door?mapDoor(mapped,local([room.door.x,room.door.z])):null;
    return mapped;
  });
  const [west,north,east,south]=directoryImageBounds([...halls.flat(),...rooms.flatMap(room=>room.points)]);
  const padding=1,scale=18;
  const image=document.createElement('canvas');
  image.width=Math.ceil((east-west+2*padding)*scale);
  image.height=Math.ceil((south-north+2*padding)*scale);
  const x=(padding-west)*scale,z=(padding-north)*scale;
  paintPlan(image.getContext('2d'),{halls,cores,shafts,rooms},{
    width:image.width,height:image.height,scale,x,z,
  },LEVEL6_DIRECTORY_COLORS);
  const atrium=rectangle(reference.atrium),[a,b,,d]=atrium.map(local);
  const pixelsPerMeter=scale*(meters(a,b)/meters(atrium[0],atrium[1])+meters(a,d)/meters(atrium[0],atrium[3]))/2;
  const project=point=>{
    const [u,v]=local(point);
    return [x+u*scale,z+v*scale];
  };
  const grid=[image.width,image.height];
  return {image,grid,outline:rectangle([0,0,...grid]),project,pixelsPerMeter};
}

async function loadDirectoryMap(f,reference){
  if(f.level===6)return level6Directory(f,reference);
  const layout=DIRECTORY_LAYOUTS[f.level];
  if(!layout)return null;
  const image=new Image();
  image.src=CAMPUS_ASSETS['minimap'+f.level];
  try{await image.decode();}catch{return null;}
  const atlas=directoryProjection(directoryLandmarks(layout,f,reference));
  if(f.level===2){
    // Match the corner at the orange office wall. Fade the correction before the next hall.
    const corner=[-20.72,42.50],target=[302,561],baseProject=atlas.project;
    const projected=baseProject(f.plan(corner));
    const offset=target.map((v,i)=>v-projected[i]);
    atlas.project=point=>{
      const [z,x]=f.toLocal(point);
      const radius=Math.hypot((x-corner[0])/8.1,(-z-corner[1])/7.3);
      const weight=1-THREE.MathUtils.smoothstep(radius,0,1);
      return baseProject(point).map((v,i)=>v+offset[i]*weight);
    };
  }
  return {...atlas,image:prepareDirectoryImage(image,layout),
    grid:DIRECTORY_GRID,outline:layout.outline};
}

function paintDirectoryMap(ctx,atlas,position,width,height,metersScale){
  const [cx,cy]=atlas.project(position),scale=metersScale/atlas.pixelsPerMeter;
  const left=width/2-cx*scale,top=height/2-cy*scale;
  ctx.fillStyle=DIRECTORY_BACKGROUND;ctx.fillRect(0,0,width,height);
  ctx.drawImage(atlas.image,left,top,atlas.grid[0]*scale,atlas.grid[1]*scale);
  return point=>{
    const [x,y]=atlas.project(point);
    return [left+x*scale,top+y*scale];
  };
}

function paintHonorsDirectory(panel,levels){
  const canvas=document.createElement('canvas');
  canvas.width=1240;canvas.height=600;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=DIRECTORY_BACKGROUND;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#f3ece3';ctx.font='700 34px Georgia, serif';
  ctx.fillText('McCombs School of Business',29,48);
  ctx.strokeStyle='#be7b51';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(29,61);ctx.lineTo(1211,61);ctx.stroke();
  const slots=[[28,78,555,494],[612,78,285,232],[917,78,285,232],[612,334,285,232],[917,334,285,232]];
  for(const [i,[level,f]] of [...levels.entries()].entries()){
    const [x,y,w,h]=slots[i];
    ctx.fillStyle='#f3ece3';ctx.font='600 23px sans-serif';
    ctx.fillText('Level '+level,x,y+23);
    if(f.directoryMap){
      const {image,grid,outline}=f.directoryMap;
      const [minX,minY,maxX,maxY]=directoryImageBounds(outline);
      const sx=image.width/grid[0],sy=image.height/grid[1];
      const width=maxX-minX,height=maxY-minY,scale=Math.min(w/width,(h-32)/height);
      ctx.drawImage(image,minX*sx,minY*sy,width*sx,height*sy,x,y+32,width*scale,height*scale);
    }else{
      const points=[...f.mapPlan.halls.flat(),...f.mapPlan.rooms.flatMap(room=>room.points)];
      const [a,b,c,d]=directoryImageBounds(points);
      const scale=Math.min(w/(c-a),(h-32)/(d-b));
      ctx.save();ctx.translate(x,y+32);
      paintPlan(ctx,f.mapPlan,{width:w,height:h-32,scale,x:-a*scale,z:-b*scale});
      ctx.restore();
    }
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.encoding=THREE.sRGBEncoding;
  panel.material.map=texture;
  panel.material.needsUpdate=true;
}

function directoryImageBounds(points){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
