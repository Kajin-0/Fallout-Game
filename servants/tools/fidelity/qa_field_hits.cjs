'use strict';
// The two actual freight patrols in the F04 recoil check. Read the painted
// action, rather than assuming the equipped idle fallback won selection.
const fs=require('node:fs');
const {boot}=require('../../mapper/checks.cjs');
const {studio,entry}=require('../../mapper/settlement_driver.cjs');
const record=process.env.CAPTURE==='1',candidate=process.env.CANDIDATE==='1';
const actor=process.argv[3]||'lead',outcome=process.argv[4]||'hit',hz=Number(process.argv[5]||25);
async function prepare({actor,outcome,hz,warm}){
 const s=mapperSession,z=s.zone.mapper,c=state.combat;
 const names=['lead','spear'].map(x=>getNpcCombatant('trail-flour-'+x));
 const [target,other]=actor==='spear'?names.reverse():names;
 const actions=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:actions(f);
 await new Promise(r=>actions(()=>actions(r)));
 Object.assign(state,{armor:'jacket',appearance:'A',active:1,hands:[null,null],hp:29});
 await mapperBanks.ensure(state,s.map.actors);
 if(warm)await window.actorTakes?.prepare(target.skin,target.weapon);
 Object.assign(other,{dead:true,fallT:8,hp:0});
 const center=z.scene.byHex.get('14,10');
 const next=center.near.find(k=>!z.trace(k,center,'interact'));
 for(const [t,cell] of [[target,center],[player,next]]){
  Object.assign(t,{x:cell.x,y:cell.y,cell,moved:true});
  if(t.isNpc)syncNpcVisual(t);
 }
 Object.assign(target,{watch:false,hostile:true,dir:1});
 Object.assign(c,{active:false,action:null});
 const track={skin:target.skin,gun:target.weapon,actor,outcome,hz,poses:[],ticks:[],events:[],start:target.hp};
 const previousCast=castFrame,draw=drawHumanCombatant,land=makeImpact;
 let active=false,pose=null,j=0;
 drawHumanCombatant=(t,...args)=>{
  active=t===target;
  try{return draw(t,...args)}finally{active=false}
 };
 castFrame=(g,skin,row,cell,x,y,h,id)=>{
  if(active&&skin===target.skin&&g===ctx){
   const m=g.getTransform();
   pose=[cell,row,Math.round(m.e+m.a*x+m.c*y),Math.round(m.f+m.b*x+m.d*y),h,id||''];
  }
  return previousCast(g,skin,row,cell,x,y,h,id);
 };
 makeImpact=a=>{
  const result=land(a);
  track.events.push([j,a.kind,a.t,a.wind,a.result?.hit,a.result?.damage,target.hp,player.x,player.y]);
  return result;
 };
 Math.random=()=>outcome==='hit'?.18:.94;
 if(!startCombat(false,target)||c.turn!=='player')throw Error('Player turn unavailable');
 track.ap=c.ap;
 const lead=Math.ceil(.48*hz),step=1000/hz,time=performance.now()+100;
 renderScene16();
 window.runPatrol=()=>{
  pose=null;
  if(j===lead)attackTarget(false,target);
  previous=time+(j-1)*step;
  frame(time+j*step);
  const a=c.action;
  track.poses.push(pose);
  track.ticks.push([j,c.turn,c.ap,c.enemyAP,c.guard,state.hp,target.hp,target.hitT,target.dead,
   target.x,target.y,target.dir,target.rounds,player.x,player.y,player.row,player.dir,a?.kind,a?.t,a?.wind,
   a?.contact,a?.pending?.hit,handAction(state),canManage()]);
  j++;
 };
 window.patrol=track;
 const r=ctx.canvas.getBoundingClientRect(),view=window.mapperViewport?.stats()||{x:0,y:0};
 return [r.x+((player.x+target.x)*.5-view.x)*r.width/ctx.canvas.width,
         r.y+((player.y+target.y)*.5-view.y)*r.height/ctx.canvas.height];
}
boot(async ctx=>{
 const {site}=await studio(ctx),{assert,pass,file,p}=ctx;
 assert(['lead','spear'].includes(actor)&&['hit','miss'].includes(outcome));
 const {f}=await site('trail-flour','city',{bag:{jacket:1}});
 const [left,top]=await f.evaluate(prepare,{actor,outcome,hz,warm:!record});
 const parent=await p.locator('iframe').boundingBox(),{width,height}=p.viewportSize();
 const clip={x:Math.max(0,Math.min(width-640,Math.round(parent.x+left-320))),
             y:Math.max(0,Math.min(height-420,Math.round(parent.y+top-268))),width:640,height:420};
 const count=Math.ceil(hz*2.12);
 if(record){
  assert.equal(hz,25);
  for(let j=0;j<count;j++){
   await f.evaluate(()=>runPatrol());
   await p.screenshot({clip,path:file('f'+String(j).padStart(3,'0')+'.png')});
  }
 }else await f.evaluate(n=>{for(let j=0;j<n;j++)runPatrol()},count);
 const r=await f.evaluate(()=>patrol);
 fs.writeFileSync(file('patrol.json'),JSON.stringify(r)+'\n');
 const motion=r.poses.map(p=>p?.[0]).filter((v,j,a)=>v!==a[j-1]);
 console.log(r.skin,r.gun,JSON.stringify(r.events),motion.join(' '));
 assert.equal(r.events.length,1);
 const [at,kind,t,wind,hit]=r.events[0];
 assert.equal(kind,'kick');
 assert.equal(hit,outcome==='hit');
 assert(t>=wind&&t-wind<=1/hz+1e-6);
 assert.equal(r.ap-r.ticks.at(-1)[2],4);
 assert(r.ticks.at(-1).at(-1));
 assert(r.poses.every(Boolean));
 const name='@'+r.gun+(hit?'/React:':'/Dodge:');
 const changes=motion.filter(m=>String(m).startsWith(name));
 if(candidate){
  assert(String(r.poses[at][0]).startsWith(name),motion);
  if(hit)assert([0,2].some(k=>changes.join()===([k,k+1,k].map(i=>name+i)).join()));
  else assert.deepEqual(changes,Array.from({length:actor==='lead'?8:11},(_,i)=>name+i));
 }else assert.equal(changes.length,0);
 pass('Freight patrol paint, actor, AP, kick result and recovery',{actor,outcome,changes});
},entry);
