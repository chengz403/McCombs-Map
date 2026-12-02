// Touch devices use a bounded texture budget; desktop artwork stays at full resolution.
const CAMPUS_MOBILE=matchMedia('(pointer: coarse)').matches;
const mobileTextureImages=new WeakMap();
const mobileLiveImages=new WeakSet();
function optimizeCampusTextures(root){
  if(!CAMPUS_MOBILE)return;
  const textures=new Set();
  root.traverse(object=>{
    if(!object.isMesh)return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
    }
  });
  for(const texture of textures)if(texture.userData?.liveCanvas&&texture.image)mobileLiveImages.add(texture.image);
  for(const texture of textures){
    const source=texture.image;
    if(!source||mobileLiveImages.has(source))continue;
    const width=source.width||0,height=source.height||0;
    if(!width||!height)continue;
    let image=mobileTextureImages.get(source);
    if(!image){
      const scale=Math.min(1,1024/Math.max(width,height),256/Math.sqrt(width*height));
      if(scale>=1)continue;
      image=document.createElement('canvas');
      image.width=Math.max(1,Math.round(width*scale));image.height=Math.max(1,Math.round(height*scale));
      image.getContext('2d').drawImage(source,0,0,image.width,image.height);
      mobileTextureImages.set(source,image);
      // Mark the reduced source as already processed, including texture clones.
      mobileTextureImages.set(image,image);
    }
    if(texture.image!==image){texture.image=image;texture.needsUpdate=true;}
    texture.anisotropy=Math.min(texture.anisotropy,2);
  }
}
