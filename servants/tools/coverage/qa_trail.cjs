'use strict';
// Real Frontier stop, ordinary player attacks. Only the adjacent positions,
// orientation, seed and diagnostic clock are pinned by this fixture.
const fs=require('node:fs');
const {boot}=require('../../mapper/checks.cjs');
const {studio,entry}=require('../../mapper/settlement_driver.cjs');

async function place({route,d,hz,capture,flee}){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 await new Promise(done=>raf(()=>raf(done)));
 const t=getNpcCombatant('trail-dogs-lead'),c=state.combat;
 if(!t?.roadDog||yardDog.here())throw Error('Wrong dog');
 const rear=route==='Hit2',miss=route==='Dodge';
 const z=mapperSession.zone.mapper;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const ring=[...z.scene.byHex.values()].sort((a,b)=>distance(t,a)-distance(t,b))
  .find(p=>p.near.length===6&&p.near.every(v=>!z.trace(p,v,'interact')&&freeGround(v,t)));
 if(!ring)throw Error('No free space');
 const src=ring.near.find(v=>toward(v.x-ring.x,v.y-ring.y)===(d+(rear?3:0))%6);
 Object.assign(player,{cell:src,x:src.x,y:src.y});
 Object.assign(t,{cell:ring,x:ring.x,y:ring.y,moved:true,dir:d,movingPose:0});
 if(route==='Back')t.hp=1;
 syncNpcVisual(t);unequip(state);state.active=0;
 // These frozen-clock probes run all ticks in one JS task. Finish the optional decode first.
 if(!capture)await window.fieldMotion?.prime(t,handAction(state));
 renderSlot();setSize(148);
 let n=0,pose=null;
 const log=window.contactReplay={d,hz,route,states:[],poses:[],cues:[]};
 if(flee){log.steps=[];log.bounds=[]}
 const sound=audio.play.bind(audio),sample=poseResponses.frame;
 audio.play=(id,...a)=>{log.cues.push([n,id]);return sound(id,...a)};
 poseResponses.frame=(a,b)=>{
  const p=sample(a,b);
  if(t===b&&p)pose=[p.pose,p.key,b.dir];
  return p;
 };
 Math.random=()=>miss?.94:.19;
 if(!startCombat(false,t)||c.turn!=='player')throw Error('Initiative');
 attackTarget(false,t);
 const t0=10000,step=1000/hz;
 previous=t0;now=10;
 window.contactTick=()=>{
  pose=null;
  previous=t0+(n-1)*step;frame(t0+n*step);
  if(flee&&n>20&&!c.action&&c.turn==='player'&&t.escape&&!log.turn){
   log.turn=n;
   endTurn();
  }
  const a=c.action;
  if(flee){
   const step=yardDog.sample(t);
   log.steps.push([n,a?.kind==='npcMove'&&a.attacker===t,t.dir,...step]);
   log.bounds.push(yardDog.bounds(t));
  }
  if(a?.result)log.result=a.result;
  log.poses.push(pose);
  log.states.push([n,c.turn,c.ap,c.enemyAP,c.attacks,c.guard,a?.kind,a?.t,a?.wind,a?.contact,
   a?.result?.hit,a?.result?.damage,c.round,state.hp,player.x,player.y,player.dir,player.row,
   t.hp,t.x,t.y,t.dir,t.dead,t.movingPose,t.hostile,t.fleeSteps,!!t.escape,t.hitT]);
  n++;
 };
 renderScene16();
 const r=ctx.canvas.getBoundingClientRect(),view=window.mapperViewport?.stats()||{x:0,y:0};
 return [r.x+((t.x+player.x)*.5-view.x)*r.width/ctx.canvas.width,
    r.y+((t.y+player.y)*.5-view.y)*r.height/ctx.canvas.height];
}
boot(async ctx=>{
 const {site}=await studio(ctx),{assert,pass,file,p}=ctx;
 const [dirs='1',list='Hit,Hit2,Dodge,Back',baseline]=process.argv.slice(3);
 const prior=baseline?JSON.parse(fs.readFileSync(baseline)):null;
 const capture=process.env.CAPTURE==='1',report=[];
 const hz=25,flee=process.env.FLEE==='1';
 for(const d of [...dirs].map(Number))for(const route of list.split(',')){
  const {f}=await site('trail-dogs','city');
  const [left,top]=await f.evaluate(place,{d,hz,route,capture,flee});
  const parent=await p.locator('iframe').boundingBox(),{width,height}=p.viewportSize();
  const clip={x:Math.max(0,Math.min(width-768,Math.round(parent.x+left-384))),
   y:Math.max(0,Math.min(height-432,Math.round(parent.y+top-262))),width:768,height:432};
  const frames=flee?94:40;
  if(capture){
   fs.mkdirSync(file(route+d));
   for(let n=0;n<frames;n++){
    await f.evaluate(()=>contactTick());
    await p.screenshot({clip,path:file(route+d+'/'+String(n).padStart(4,'0')+'.png')});
   }
  }else await f.evaluate(count=>{for(let n=0;n<count;n++)contactTick()},frames);
  const log=await f.evaluate(()=>JSON.parse(JSON.stringify(contactReplay)));
  report.push(log);
  fs.writeFileSync(file('trail.json'),JSON.stringify(report)+'\n');
  const seq=[...new Set(log.poses.filter(Boolean).map(x=>x[0]+x[1]))];
  const hit=log.states.find(r=>r[9]);
  console.log(route,d,seq.join(' '),hit?.slice(6,12),log.states.at(-1).slice(18));
  assert(!log.result?.fumble);
  assert.equal(hit?.[10],route!=='Dodge');
  assert.equal(log.states.at(-1)[22],route==='Back');
  if(prior){
   const base=prior.find(x=>x.d===d&&x.route===route);
   for(const name of ['states','cues'])assert.deepEqual(log[name],base[name]);
   if(flee){
    assert.equal(log.turn,base.turn);
    assert.deepEqual(log.bounds,base.bounds);
    const run=log.steps.filter(x=>x[1]&&log.states[x[0]][23]);
    if(route==='Back')assert.equal(run.length,0);
    else{
     assert(run.length>=8);
     assert.equal(new Set(run.map(x=>x[4])).size,8);
     for(const [n,,,clip] of run){
      assert.equal(base.steps[n][3],'walk');
      assert.equal(clip,'run');
     }
    }
    for(const [n,active,,clip] of log.steps){
     if(active)assert.equal(clip,'run');
     else assert.deepEqual(log.steps[n],base.steps[n]);
    }
    pass('Road flight preserves position, turn and target bounds',run.length);
   }
   assert.deepEqual(seq,Array.from({length:route==='Back'?1:6},(_,i)=>route+i));
  }
 }
 pass('Trail contacts',report.length);
},entry);
