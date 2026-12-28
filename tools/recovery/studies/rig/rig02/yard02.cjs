'use strict';
// Replay the release campaign clock and the patched clock on identical paths.
// No drawing in this harness. The browser audits separately decode the strips.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {yard}=require('../../tools/yard.cjs');
const {bundle}=require('../../tools/build.cjs');
const {source}=require('./embed.cjs'),{integrate}=require('./sandbox.cjs');
const R=require('./runtime.js'),Q=require('./route.js'),{save}=require('./matrix.cjs');
function patched(){
 const src=integrate(bundle());
 const body=name=>{
   const start=src.indexOf('function '+name+'('),end=src.indexOf('\n}',start);
   assert(start>=0&&end>start,name);
   return src.slice(start,end+2);
 };
 return new vm.Script([
  'const rigIndex={},rigArt={};',source('runtime.js'),source('adapter.js'),'const PumpRig=window.PumpRig;',
  ...['advance','navigate','moveCombat','setSize'].map(body)
 ].join('\n'));
}
let hooks;
const motion=new vm.Script(source('../../dist/motion.js'));
function setup(enable,h=148,hostile=false){
 const ctx=yard(26),{game:g,state:s,player:p,cells}=ctx;
 motion.runInContext(g);g.positionFoe=()=>{};
 if(enable)(hooks??=patched()).runInContext(g);
 if(!hostile)s.combat.foe.hp=0;
 g.setSize(h);
 const events=[];
 const nearest=(x,y)=>cells.find(v=>v.x===x&&v.y===y);
 const api=g.window.PumpRig;
 let t=0,clock=0,frames=0;
 const audio=vm.runInContext('audio',g);
 audio.play=(id,side)=>events.push({id,side,t,clock,phase:p.phase,xy:[p.x,p.y]});
 function tick(ms){
   const delta=Math.min(75,Math.max(0,ms));clock+=ms;t+=delta;frames++;
   api?.before(delta/1000);g.advance(delta/1000);g.battleTick(delta/1000);api?.after();
   return {t,clock,frames,cell:[p.cell.x,p.cell.y],position:[p.x,p.y],ap:s.combat.ap,
       moving:p.moving,phase:p.phase,heading:g.heading(p.dir,p.row),pose:g.poseFor(p,s.combat),
       combat:s.combat.active,q:api?.current()};
 }
 function click(x,y){
   const goal=nearest(x,y);assert(goal,'no such hex '+[x,y]);g.navigate(goal);
 }
 function path(){return Array.from(vm.runInContext('route',g))}
 function force(cells){
   g.given=cells;vm.runInContext('route=[...given]; player.moving=true; player.phase=0',g);
   api?.warm();
 }
 return {...ctx,nearest,tick,click,path,force,api,events};
}
module.exports={setup};
function paired(h=148,hostile=false){
 const left=setup(false,h,hostile),right=setup(true,h,hostile),samples=[];
 const circuits=[left,right],ok=v=>Math.abs(v)<.001;
 const issue=(x,y)=>circuits.forEach(api=>api.click(x,y));
 const order=()=>right.path().map(pt=>[pt.x,pt.y]);
 function tick(delta){
    const [{q:_,...v},{q,...r}]=circuits.map(api=>api.tick(delta));
    assert.deepEqual(r,v);
    const p=right.player;let expected;
    if(q.mode!=='i'&&q.mode!=='e'){
      const move=R.vectors[q.out];
      expected=Q.add([p.cell.x,p.cell.y],Q.mul(move,q.ms/320));
      assert.ok(r.moving);assert.ok(q.ms>=0&&q.ms<=320);
    }else{assert(!r.moving);expected=r.cell}
    const aim=Q.len(Q.sub(expected,r.position));assert(ok(aim),'root '+aim);
    const {start,end,...drawing}=q;
    const rec={...r,aim,drawing,hero:right.api.heroShift(),enemy:right.api.enemyShift()};
    assert(rec.hero===0);
    samples.push(rec);return rec;
 }
 function same(){
   assert.deepEqual(left.events,right.events);
   return right.events;
 }
 function stepBy(t,pattern){
    let n=0;
    while(t>1e-9){
       const dt=Math.min(t,pattern[n%pattern.length]);
       tick(dt);t-=Math.min(dt,75);n++;
    }
    return samples.at(-1);
 }
 function walk(pattern){
    let i=0;
    while(right.player.moving){assert(i<4000);tick(pattern[i%pattern.length]);i++}
    const done=samples.at(-1);
    stepBy(358,pattern);assert.equal(samples.at(-1).drawing.mode,'i');
    same();return done;
 }
 return {left,right,circuits,tick,stepBy,issue,walk,order,same,samples};
}
const rates={hz30:[1000/30],hz60:[1000/60],hz120:[1000/120],sparse:[33,16,120,17,9,64,180,23,16]};
function summary(tag,sim,steps,goal){
 const samples=sim.samples,events=sim.same(),stepsAt=events.filter(a=>a.id==='step');
 const ends=samples.filter((a,i)=>!a.moving&&(!i||samples[i-1].moving));
 const last=ends.at(-1);assert(last,tag);
 assert.equal(stepsAt.length,steps,tag);
 assert.deepEqual(stepsAt.map(v=>v.side),Array.from({length:steps},(_,i)=>i%2?'L':'R'));
 if(goal)assert.deepEqual(last.cell,goal,tag);
 const delay=last.t-steps*320;
 assert(delay>=-.01&&delay<=75.051,tag+' '+delay);
 const runs=samples.filter(x=>x.moving);
 const phase=Math.max(...runs.map(x=>Math.abs(Math.sin(Math.PI*(x.phase-x.t/640)))));
 assert(phase<.0005,tag+' '+phase);
 const max=k=>Math.max(...samples.map(k));
 const cue=stepsAt.map((e,i)=>e.t-160-i*320);
 assert(Math.min(...cue)>=-.02&&Math.max(...cue)<=75.1,tag+' '+cue);
 return {id:tag,frames:samples.length,steps,cell:last.cell,elapsed:last.t,wall:last.clock,expected:steps*320,delay,maxCueDelay:Math.max(...cue),
  rootResidual:max(x=>x.aim),phaseSine:phase,appearances:[...new Set(samples.map(v=>v.drawing.id))],events:stepsAt.map(e=>[e.t,e.side]),
  endDrawing:last.drawing.id,settled:samples.at(-1).drawing.id,ap:last.ap};
}
function stress(){
 const matrix=[],replans=[],hostiles=[],duels=[];
 for(const h of [96,148,214])for(const [rate,clock] of Object.entries(rates)){
    for(const count of [1,2,3,4,5,6]){
      const a=paired(h);a.issue(873,471);
      const list=a.order();assert.equal(list.length,6);
      const goal=list[count-1];a.issue(...goal);
      a.walk(clock);matrix.push(summary('stop/'+h+'/'+rate+'/'+count,a,count,goal));
    }
    const a=paired(h);
    const route=[0,1,2,3,4,5],pattern=Array.from({length:8},()=>route).flat();
    // Visit the same circuit repeatedly on genuine adjacent, unblocked cells.
    const paths=a.circuits.map(({cells})=>cells.map(start=>{
      let p=start;const path=[];
      for(const d of pattern){
        const [x,y]=R.vectors[d];
        p=p.near.find(v=>v.x===p.x+x&&v.y===p.y+y);
        if(!p)return null;path.push(p)
      }
      return {start,path};
    }).find(Boolean));
    for(const [i,api] of a.circuits.entries()){
      const {start,path}=paths[i];
      Object.assign(api.player,{cell:start,x:start.x,y:start.y});
      api.api?.reset();api.force(path);
    }
    a.walk(clock);matrix.push(summary('circuit/'+h+'/'+rate,a,pattern.length,[paths[0].start.x,paths[0].start.y]));
    for(const tags of [[0,3,0,3,0,3,0,3],[0,1,0,5,0,1]]){
       const b=paired(h);
       for(const api of b.circuits){
         let p=api.player.cell;
         api.force(tags.map(d=>{
           p=p.near.find(n=>n.x===p.x+R.vectors[d][0]&&n.y===p.y+R.vectors[d][1]);
           assert(p);return p;
         }));
       }
       const goal=b.order().at(-1);
       b.walk(clock);matrix.push(summary((tags[1]===3?'reverse/':'zig/')+h+'/'+rate,b,tags.length,goal));
    }
    // The real encounter. Command movement, spend an AP, pass the turn
    // and verify the actor stays on the same point while the foe closes.
    const b=paired(h,true);
    b.issue(873,471);b.walk(clock);b.issue(789,631);
    const interruption=b.walk(clock);
    assert.deepEqual(interruption.cell,[789,551]);assert(interruption.combat);
    const charge=interruption.ap;
    b.issue(747,591);const spent=b.walk(clock);assert.equal(spent.ap,charge-1);
    b.circuits.forEach(api=>api.game.endTurn());
    let n=0;const combat=[];
    do{assert(++n<1200);combat.push(b.tick(clock[(n-1)%clock.length]))}
    while(b.right.state.combat.turn!=='player'||b.right.state.combat.action);
    b.same();
    const q=combat.at(-1);
    assert.equal(q.ap,charge);assert.equal(q.pose,0);assert.equal(q.drawing.mode,'i');
    const foe=b.right.state.combat.foe;
    const gap=b.right.game.facing()*b.right.game.duelOffset();
    const steps=b.right.events.filter(e=>e.id==='step').map(e=>e.side).join('');
    assert.equal(steps,'RLRLRLRLR');
    const drift=Math.max(...combat.map(v=>Q.len(Q.sub(v.position,spent.position))+Math.abs(v.hero)));
    assert(drift<.0001);assert(Math.abs(q.enemy-2*gap)<.001);
    hostiles.push({h,rate,steps,ap:[charge,spent.ap,q.ap],end:q.cell,heading:q.heading,stance:q.drawing.id,
      interrupted:interruption.drawing.id,unshiftedX:foe.x,enemyScreenX:foe.x+q.enemy,heroDrift:drift,previousSplitPx:Math.abs(gap),closeSpacingDelta:Math.abs(q.enemy-2*gap)});
    // Moving out of a duel must also preserve the planted origin.
    b.issue(705,631);const departure=b.walk(clock);
    duels.push({h,rate,ap:departure.ap,cell:departure.cell,heroShift:departure.hero,scorpionShift:departure.enemy});
 }
 const instants=[.0001,4.999,5,5.001,40,79.999,80,80.001,159.999,160,160.001,245,310,319.999,320,320.001,520,639.999,640,640.001,959,960,1237,1600.001];
 for(const t of instants)for(const kind of ['stop','detour']){
    const a=paired(148);a.issue(873,471);
    const active=a.stepBy(t,rates.hz60);
    const first=a.order()[0];
    a.issue(...(kind==='stop'?first:[579,671]));
    assert.deepEqual(a.order()[0],first);
    const goal=a.order().at(-1);
    const count=Math.round((active.t-active.drawing.ms)/320)+a.order().length;
    a.walk(rates.hz60);
    replans.push({...summary(kind+'@'+t,a,count,goal),t,active:active.drawing.id,committed:first});
 }
 return {matrix,replans,hostiles,duels};
}
module.exports={setup,paired,stress,rates};
if(require.main===module){
 const cases=stress();
 if(process.argv[2])save(process.argv[2],'field-routes',cases);
 console.log(Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,v.length])));
}
