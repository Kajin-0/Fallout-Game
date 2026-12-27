'use strict';
// The private registration adds only artwork. All ages come from existing
// combat clocks. A missing plate keeps the previous presentation.
function fieldClips(data){
 const pending=new Map(),ready=new Map(),active=new Map(),rests=new Map();
 function load(take){
  if(!take)return;
  if(!pending.has(take))pending.set(take,(async()=>{
   try{
    const image=await loadImage('Contact '+take.size.join('x'),take.src,45000,{lowPriority:true});
    if(image.naturalWidth!==take.size[0]||image.naturalHeight!==take.size[1])return;
    ready.set(take,image);
    if(take.frames?.[0][0]?.[0]?.length){
     // Only the last pose is needed by distant corpses. Release older
     // full pages after a bounded number of distinct target changes.
     active.set(take,true);
     while(active.size>3){
      const cold=active.keys().next().value;
      active.delete(cold);ready.delete(cold);pending.delete(cold);
     }
    }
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
 function supported(t){
  if(!t||t.isRat||t.isDog||t.prone||t.ko>0||Appearance.clean(t.appearance))return;
  return data.endings?.[t.skin];
 }
 function prime(t,id){
  if(!t?.isNpc||t.dead)return;
  const bank=supported(t);
  if(!bank||!['smg10','combatShotgun','huntingRifle'].includes(id))return;
  const jobs=[load(bank.Ripped)];
  if(hasTrait21('bloodyMess'))jobs.push(load(bank.Explode));
  return Promise.all(jobs);
 }
 function finish(t,a,hp){
  if(!t.dead||t.death||t.hp!==0||!t.isNpc)return;
  const bank=supported(t);
  if(!bank)return;
  const clip=maleMotion.shotOutcome(a,hp)?.clip,take=bank[clip];
  // No mid-fall swap if decoding misses the actual contact.
  if(!take||!ready.has(take))return;
  t.terminalPose=clip;
 }
 function takeFor(t){
  const key=t.terminalPose??t.death?.terminalPose;
  if(key==='Ripped'||key==='Explode')return supported(t)?.[key];
 }
 function endTime(t){
  const take=takeFor(t);
  if(take)return .095*take.frames.length;
 }
 function finalFrame(g,take,i,d,x,y,h){
  const last=take.frames.length-1;
  const id=i===last&&rests.get(take)?.[d];
  let image=id?.image||ready.get(take);
  if(!image){load(take);return false}
  let pair=id?.pair||take.frames[i][d];
  if(!id&&i===last){
   const tile=document.createElement('canvas');
   tile.width=Math.max(...pair.map(c=>c[2]))+8;
   tile.height=pair[0][3]+pair[1][3]+16;
   const context=tile.getContext('2d');
   let top=4;
   pair=pair.map(([u,v,w,a,...rest])=>{
    context.drawImage(image,u,v,w,a,4,top,w,a);
    const cell=[4,top,w,a,...rest];top+=a+8;
    return cell;
   });
   image=tile;
   if(!rests.has(take))rests.set(take,[]);
   rests.get(take)[d]={image,pair};
  }
  for(const cell of [pair[1],pair[0]])draw(g,image,cell,Math.round(x),Math.round(y),h*170/310/cell[6]);
  return true;
 }
 function terminal(g,t,x,y,h,row){
  const take=takeFor(t);
  if(!take)return false;
  const last=take.frames.length-1;
  const i=reduced?last:Math.min(last,Math.max(0,Math.floor(((t.fallT??10)+1e-7)/.095)));
  return finalFrame(g,take,i,t.downDir??row,x,y,h);
 }
 return {prepare,spread,prime,finish,endTime,terminal};
}
