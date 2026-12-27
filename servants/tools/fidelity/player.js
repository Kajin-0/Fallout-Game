'use strict';
// The private stage appends this module to male.js and supplies the frame
// registry. An absent family, unsupported appearance or failed page load
// leaves pose18 in charge. No extra items, timers, saves or hit callbacks.
function registeredTakes(registry){
 const ready=new Map(),pending=new Map(),failed=new Set();
 const clamp=(x,max)=>Math.max(0,Math.min(max,x));
 function prepare(skin){
  if(!registry[skin]||ready.has(skin)||failed.has(skin))return;
  if(pending.has(skin))return pending.get(skin);
  const jobs=Object.entries(registry[skin]).map(async ([key,take])=>{
   const image=await loadImage('Registered '+skin+' '+key,take.src,45000);
   if(image.naturalWidth!==take.size[0]||image.naturalHeight!==take.size[1])throw Error('Unexpected plate size');
   return [key,{...take,image}];
  });
  const task=Promise.all(jobs).then(pairs=>{ready.set(skin,Object.fromEntries(pairs))})
    .catch(()=>{failed.add(skin)}).finally(()=>pending.delete(skin));
  pending.set(skin,task);
  return task;
 }
 const key=(name,i)=>'@'+name+':'+i;
 function sample(bank,name,u){
  const n=bank[name].frames.length;
  return key(name,clamp(Math.floor(u*n+1e-7),n-1));
 }
 function attack(bank,name,a){
  // Map each side of the marked contact independently. In particular, the
  // contact frame survives an update that crosses wind exactly.
  const take=bank[name],hit=take.hit,ms=take.ms;
  const from=a.t<a.wind?0:hit,end=from===0?hit:ms.length;
  const phase=from===0?a.t/a.wind:(a.t-a.wind)/(a.span-a.wind);
  let clock=clamp(phase,1)*ms.slice(from,end).reduce((n,x)=>n+x,0);
  for(let i=from;i<end-1;i++){
   clock-=ms[i];
   if(clock<0)return key(name,i);
  }
  return key(name,end-1);
 }
 function blade(bank,p,c,plain,g,m){
  if(g?.gear){
   if(g.elapsed<g.out)return g.was==='ripper'?sample(bank,'knife/Unequip',g.elapsed/g.out):null;
   return g.next==='ripper'?sample(bank,'knife/Equip',(g.elapsed-g.out)/(g.duration-g.out)):null;
  }
  if(m){
   if(m.weapon!=='ripper'||!m.lead)return null;
   const t=m.clock-m.step;
   if(t<0)return null;
   if(t<m.lead)return sample(bank,'knife/Unequip',t/m.lead);
   const tail=t-m.lead-m.frames/11;
   return tail>=0&&tail<m.lead?sample(bank,'knife/Equip',tail/m.lead):null;
  }
  const a=c.action;
  // Both ordinary and aimed Ripper modes are Thrust. Height is only
  // the target landmark. The source slash has no equivalent command.
  if(a?.kind==='punch'&&a.mode?.weapon==='ripper'&&a.mode.thrust&&!a.mode.throwing){
   return attack(bank,'knife/Thrust',a);
  }
  if(maleMotion.held()!=='ripper'||a?.mode?.weapon==='ripper')return null;
  if(a?.reaction==='dodge'&&a.t>=a.wind-.125){
   return sample(bank,'knife/Dodge',(a.t-a.wind+.125)/.5);
  }
  if(p.moving){
   if(p.running)return null;
   return key('knife/Walk',Math.floor(p.phase*(armorSize===96?16:8))%8);
  }
  if(plain)return null;
  // A motorized blade stays in the fist. The loose knife toss is unsuitable.
  return key('knife/Thrust',0);
 }
 function shot(bank,a){
  if(a?.kind!=='pistol'||!a.high||a.motion||a.energyHold||a.result?.fumble)return null;
  if(a.mode?.weapon!=='pistol'&&a.mode?.weapon!=='pistol223')return null;
  const name='pistol/Fire',take=bank[name];
  if(!take)return null;
  let delta=(a.t-a.wind)*1000+take.ms[0]+1e-6;
  if(delta<0)return null;
  for(let i=0;i<take.ms.length;i++){
   delta-=take.ms[i];
   if(delta<0)return key(name,i);
  }
  return null;
 }
 function select(p,c,plain,g,m){
  if(c.death||c.turn==='down'||c.action?.kind==='down'||state.appearance)return null;
  const skin=playerSkin(),bank=ready.get(skin);
  if(!bank){prepare(skin);return null}
  if(!g?.gear&&!m){
   const fire=shot(bank,c.action);
   if(fire)return fire;
  }
  return bank['knife/Thrust']?blade(bank,p,c,plain,g,m):null;
 }
 function draw(g,skin,row,pose,x,y,h,layer=0){
  const [name,i]=pose.slice(1).split(':'),take=ready.get(skin)[name];
  const cell=take.frames[i][row],r=cell[Number(layer)];
  if(!r)return false;
  const [u,v,w,a,ox,oy,ppm]=r,z=h*(170/310)/ppm;
  g.drawImage(take.image,u,v,w,a,x-ox*z,y-oy*z,w*z,a*z);
  return true;
 }
 function discharge(g,skin,row,pose,h){
  g.save();
  if(reduced)g.globalAlpha*=.28;
  draw(g,skin,row,pose,0,0,h,2);
  g.restore();
 }
 return Object.freeze({initial:()=>prepare('Vault'),prepare,select,draw,discharge});
}
