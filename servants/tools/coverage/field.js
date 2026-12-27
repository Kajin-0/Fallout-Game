'use strict';
// The private registration adds only artwork. All ages come from existing
// combat clocks. A missing plate keeps the previous presentation.
function fieldClips(data){
 const pending=new Map(),ready=new Map();
 function load(take){
  if(!take)return;
  if(!pending.has(take))pending.set(take,(async()=>{
   try{
    const image=await loadImage('Contact '+take.size.join('x'),take.src,45000,{lowPriority:true});
    if(image.naturalWidth===take.size[0]&&image.naturalHeight===take.size[1])ready.set(take,image);
   }catch{
    // Optional presentation, including old regional bundles.
   }
  })());
  return pending.get(take);
 }
 const prepare=()=>Promise.all(Object.values(data.floors).map(load));
 function draw(g,image,cell,x,y,s){
  const [u,v,w,h,dx,dy]=cell;
  if(g.canvas&&window.mapperSession?.bitmaps?.blit(
      g,image,u,v,w,h,x-dx*s,y-dy*s,w*s,h*s))return;
  g.drawImage(image,u,v,w,h,x-dx*s,y-dy*s,w*s,h*s);
 }
 function spread(g,stain,d,x,y,s,age){
  if(reduced||!(age>=0&&age<.285))return false;
  const take=data.floors[stain],image=ready.get(take);
  if(!image)return false;
  const frame=Math.min(2,Math.floor((age+1e-7)/.095));
  draw(g,image,take.frames[frame][d],x,y,s);
  return true;
 }
 return {prepare,spread};
}
