'use strict';
// Exercise the released flour-road patrol under the original controller.
// Only the starting positions, optional companion and random source are
// fixtures. End Turn owns both attacks, the ally response and the clocks.
const fs=require('node:fs');
const {boot}=require('../../mapper/checks.cjs');
const {studio,entry}=require('../../mapper/settlement_driver.cjs');
const capture=process.env.CAPTURE==='1',candidate=process.env.CANDIDATE==='1';
async function arrange({d,hz,roll,who,scenario,gear,warm}){
 const s=mapperSession,z=s.zone.mapper,c=state.combat;
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:raf(f);
 await new Promise(r=>raf(()=>raf(r)));
 const scout=getNpcCombatant('trail-flour-spear'),lead=getNpcCombatant('trail-flour-lead');
 const enemy=scenario==='gun'?lead:scout,other=enemy===lead?scout:lead;
 if(!enemy||!other||!s.tactics)throw Error('patrol absent');
 const toPlayer=scenario==='player';
 Object.assign(state,{armor:'jacket',appearance:'A',active:1,hands:[null,null],hp:29});
 if(!toPlayer&&!recruitCompanion2274(who))throw Error('recruit');
 const cp=state.companion,receiver=toPlayer?player:cp;
 if(!toPlayer&&gear){
  state.bag[gear]=(state.bag[gear]||0)+1;
  if(!equipCompanionWeapon2274(gear))throw Error('equip');
 }

 await mapperBanks.ensure(state,s.map.actors);
 Object.assign(other,{dead:true,fallT:8,hp:0});
 if(warm)await window.actorTakes?.prepare(enemy.skin,enemy.weapon);
 const origin=z.scene.byHex.get('14,10');
 const distance=p=>Math.hypot(p.x-origin.x,p.y-origin.y);
 // The sandbag by the trailer blocks one side of the original
 // combat hex. Find the nearest complete ring for matched facings.
 const lane=(p,i)=>p.near.find(v=>toward(v.x-p.x,v.y-p.y)===i&&!z.trace(p,v,'interact'));
 const ring=p=>p.near.length===6&&p.near.every(v=>!z.trace(p,v,'interact'))&&
   (scenario!=='far'||lane(lane(p,d),d));
 const cell=[...z.scene.byHex.values()].sort((a,b)=>distance(a)-distance(b)).find(ring);
 if(!cell)throw Error('no open ring '+d);
 const adjacent=lane(cell,d),near=scenario==='far'?lane(adjacent,d):adjacent;
 const from=lane(cell,(d+2)%6);
 if(!near||!from)throw Error('no lane '+d);
 for(const [t,k] of [[enemy,cell],[receiver,near],...(!toPlayer?[[player,from]]:[])]){
  Object.assign(t,{x:k.x,y:k.y,cell:k,moved:true,movingPose:0});
  if(t.isNpc)syncNpcVisual(t);
 }
 if(cp){
  cp.tactic='aggressive';cp.dir=(d+3)%6;followSteps.delete(cp);
  if(scenario==='down')cp.hp=1;
 }
 Object.assign(enemy,{watch:false,hostile:true,dir:d});
 Object.assign(c,{active:false,action:null});
 let n=0,inside=-1,draws=[];
 const log={d,hz,roll,scenario,actor:enemy.id,gear:[enemy.weapon,cp?.weapon],skins:[enemy.skin,cp?.skin],
  anchors:[enemy.x,enemy.y,receiver.x,receiver.y],states:[],poses:[],cues:[],receipts:[]};
 const draw=drawHumanCombatant,cast=castFrame,sound=audio.play.bind(audio);
 drawHumanCombatant=(t,...args)=>{
  const prior=inside;
  inside=t===enemy?0:t===cp?1:-1;
  try{return draw(t,...args)}finally{inside=prior}
 };
 castFrame=(g,skin,row,key,x,y,h,style)=>{
  if(inside>=0&&g===ctx){
   const m=g.getTransform();
   draws[inside]=[key,row,m.e+m.a*x+m.c*y,m.f+m.b*x+m.d*y,h,style||''];
  }
  return cast(g,skin,row,key,x,y,h,style);
 };
 audio.play=(cue,...args)=>{log.cues.push([n,cue]);return sound(cue,...args)};
 Math.random=()=>roll;
 if(!startCombat(false,enemy)||c.turn!=='player')throw Error('missing player turn');
 renderScene16();
 const t0=10000,step=1000/hz;
 previous=t0;now=t0/1000;
 endTurn();
 window.fieldPair=log;
 window.playField=()=>{
  draws=[];previous=t0+(n-1)*step;frame(t0+n*step);
  const a=c.action;
  log.states.push([n,c.turn,c.ap,c.enemyAP,c.attacks,c.guard,a?.kind,a?.t,a?.span,a?.contact,c.round,
   state.hp,player.x,player.y,player.dir,player.row,enemy.hp,enemy.x,enemy.y,enemy.dir,enemy.weapon,enemy.rounds,
   enemy.hitT,!!enemy.dead,cp?.hp,cp?.x,cp?.y,cp?.dir,cp?.hitT,cp?.weapon,!!cp?.downed,cp?.tactic]);
  if(cp&&enemy.weapon==='spear'&&a?.kind==='wait'&&c.attacks&&!a.t){
   const [x,y]=targetAimPoint(cp);
   const range=armorSize*(enemy.scale||.90)/232.5;
   const gaps=['Thrust','Low','Near'].map(label=>{
    const m=humanFrames[enemy.skin]['spear/'+label][3][enemy.dir];
    return [label,Math.hypot(Math.round(enemy.x)+range*m[7]-x,Math.round(enemy.y)+range*m[8]-y)];
   });
   log.receipts.push([n,gaps.sort((a,b)=>a[1]-b[1])]);
  }
  log.poses.push(draws);
  n++;
 };
 const r=ctx.canvas.getBoundingClientRect(),view=window.mapperViewport?.stats()||{x:0,y:0};
 return [r.x+((enemy.x+receiver.x)*.5-view.x)*r.width/ctx.canvas.width,
   r.y+((enemy.y+receiver.y)*.5-view.y)*r.height/ctx.canvas.height];
}
boot(async ctx=>{
 const {site}=await studio(ctx),{assert,pass,file,p}=ctx;
 const [dirs='4',rates='25',scenario='contact',who='bex',gear='',seed='.18']=process.argv.slice(3);
 assert(['contact','down','far','miss','player','gun'].includes(scenario));
 assert(/^[0-5]+$/.test(dirs));
 const report=[];
 for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
  assert([25,60,120].includes(hz));
  const {f}=await site('trail-flour','city',{bag:{jacket:1}});
  const [left,top]=await f.evaluate(arrange,{d,hz,roll:Number(seed),who,gear,scenario,warm:!capture});
  const parent=await p.locator('iframe').boundingBox(),{width,height}=p.viewportSize();
  const clip={x:Math.max(0,Math.min(width-640,Math.round(parent.x+left-320))),
   y:Math.max(0,Math.min(height-420,Math.round(parent.y+top-264))),width:640,height:420};
  const count=Math.ceil(hz*3.52);
  if(capture){
   assert.equal(report.length,0);assert.equal(hz,25);
   for(let n=0;n<count;n++){
    await f.evaluate(()=>playField());
    await p.screenshot({clip,path:file('f'+String(n).padStart(3,'0')+'.png')});
   }
  }else await f.evaluate(count=>{for(let n=0;n<count;n++)playField()},count);
  const log=await f.evaluate(()=>fieldPair);
  report.push(log);fs.writeFileSync(file('road.json'),JSON.stringify(report)+'\n');
  const changes=log.poses.map(p=>p[0]?.[0]).filter((v,i,a)=>i===0||v!==a[i-1]);
  console.log(scenario,d,hz,log.skins,log.gear,changes.join(' '),JSON.stringify(log.cues));
  assert(log.poses.every(p=>p[0]));
  if(scenario==='player'){
   assert(log.states.some(r=>r[6]==='npcPunch'));
   assert(changes.includes('spear/Thrust:3'));
   continue;
  }
  if(scenario==='gun'){
   assert(!changes.some(k=>String(k).startsWith('spear/')));
   continue;
  }
  assert.equal(log.skins[0],'Jacket');assert.equal(log.gear[0],'spear');
  const events=log.cues.filter(v=>v[1]==='spearThrust');
  assert.equal(events.length,1);assert.equal(log.receipts.length,1);
  const [at,distances]=log.receipts[0];
  assert.equal(at,events[0][0]);
  const before=log.states[at-1],hit=log.states[at];
  assert.equal(before[3]-hit[3],5);assert.equal(hit[6],'wait');
  assert.equal(hit[8],.64);assert.equal(hit[19],d);
  assert.equal(before[24]>hit[24],scenario!=='miss');
  assert.equal(hit[30],scenario==='down');
  const stem='spear/'+distances[0][0]+':';
  const attack=changes.filter(k=>/^spear\/(?:Near|Low|Thrust):/.test(k));
  assert.deepEqual(attack,candidate?[3,4,5,6,7,8].map(i=>stem+i):[]);
  assert.equal(log.poses[at][0][0],candidate?stem+'3':'spear/Ready:0');
  if(candidate){
   const returned=log.states.find(r=>r[6]==='bexFire'&&r[22]>0&&r[16]>0);
   if(returned){
    const impact=log.poses[returned[0]][0][0];
    assert(/^@spear\/React:[02]$/.test(impact),'Missing armed return hit '+impact);
    for(const tick of log.states.filter(s=>s[6]==='bexFire'&&s[22]>0)){
     assert.deepEqual(log.poses[tick[0]][0].slice(2,4),tick.slice(17,19).map(Math.round));
    }
   }
  }
 }
 pass('Flour scout encounter',report.length);
},entry);
