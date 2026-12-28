// Pure sampler, offline adapter and game-clock checks. No render dependencies.
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const R=require('../rig/rig02/runtime.js'),Q=require('../rig/rig02/route.js');
const {times}=require('../rig/rig02/matrix.cjs');
const {paired,rates}=require('../rig/rig02/yard02.cjs');
const {bundle}=require('../tools/build.cjs');
const {story,integrate}=require('../rig/rig02/sandbox.cjs');
const close=(a,b,eps=1e-6)=>assert.ok(Q.len(Q.sub(a,b))<eps,JSON.stringify({a,b}));

test('Rig 02 walks all six real hex offsets at 320 ms, with one shared 640 ms phase',()=>{
 const cell={x:579,y:671};
 for(const h of [96,148,214])for(let d=0;d<6;d++){
   const [x,y]=R.vectors[d];
   assert.equal(R.bearing(cell,{x:cell.x+x,y:cell.y+y}),d);
   const r=Q.plan([d,d,d,d],h,2);
   for(let i=0;i<=4;i++){
      const state=Q.state(r,320*i);
      close(state.pos,[x*i,y*i]);
      assert.equal(state.phase,i%2/2);
      assert.equal(state.q.side,i%2);
      assert.equal(state.q.mode,i===0?'s':i===4?'e':'w');
   }
   assert.equal(Q.state(r,1600).q.id,'i148'+d+d+'0');
   assert.equal(Q.state(r,-1).q.id,'i148220');
 }
 assert.throws(()=>R.bearing(cell,{x:579,y:631}),/hex/);
});

test('An inclusive flat interval keeps one physical boot loaded across each turn and stop',()=>{
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(const side of [0,1]){
    const r=Q.plan([a,a,b],148,a,side);
    const t=640;
    for(const offset of [-159.99,-80.001,-80,-1,-.00001,0,.00001,80,80.001,159.99]){
      const u=Q.cue(r,t+offset);
      assert.equal(u.side,side);
      assert.equal(u.kind,offset< -80?'heel':offset<=80?'flat':'toe');
      close(u.origin,r.path[2]);
    }
    const stop=Q.cue(r,r.duration+160);
    assert.equal(stop.kind,'toe');
    assert.equal(stop.side,1-side);
    close(stop.origin,r.path.at(-1));
    assert.equal(Q.cue(r,r.duration+160.001),null);
    assert.equal(Q.state(r,r.duration).q.mode,'e');
    assert.equal(Q.state(r,r.duration+320).q.mode,'i');
 }
});

test('The old E4–SE5 row seam obeys the original game clock and the 8–1 wrap',()=>{
 const r=Q.plan([1,1,1,2,2],148,1);
 const before=Q.state(r,959),after=Q.state(r,960);
 assert.equal(before.q.id,'w148110');
 assert.equal(after.q.id,'w148121');
 assert.equal(R.sample(before.q,10).id,'w148111');
 close(before.pos,[251.7375,0]);close(after.pos,[252,0]);
 assert.equal(Q.cue(r,959).side,1);assert.equal(Q.cue(r,960).side,1);
 assert.equal(Q.state(r,640).phase,0);
 assert.equal(Q.state(r,1280).phase,0);
 assert.equal(Q.cue(r,160).side,1);assert.equal(Q.cue(r,480).side,0);
 assert.equal(Q.cue(r,800).side,1);
});

test('Prebaked start, pickup, turn and gather samples stay on real 10 ms plates with bounded root offset',()=>{
 for(const h of [96,148,214])for(let d=0;d<6;d++){
   for(const mode of ['s','r','w','e']){
     for(const t of times(120,true).map(t=>t+160)){
       const q=R.clip(mode,h,d,d,0,t),s=R.sample(q,10);
       const n=Math.round(t/10);
       if(n===32){
         assert.equal(s.ms,0);
         assert.equal(s.mode,mode==='e'?'i':'w');
       }else{
         assert.equal(s.n,n);assert.equal(s.ms,n*10);
         assert.equal(s.mode,mode==='r'&&n>=6?'w':mode);
       }
       assert(Q.len([s.dx,s.dy])<=.538);
       if(mode==='e')close([s.dx,s.dy],[0,0]);
       assert.equal(s.id.length,7);
     }
   }
 }
 assert.equal(R.sample(R.clip('r',96,1,2,1,54.999),10).id,'r096121');
 assert.equal(R.sample(R.clip('r',96,1,2,1,55),10).id,'w096121');
});

test('Cache accounts for in-flight bitmaps, shares decodes and closes LRU evictions',async t=>{
 const image=()=>({closed:false,close(){this.closed=true}});
 const old=globalThis.createImageBitmap;
 t.after(()=>{if(old)globalThis.createImageBitmap=old;else delete globalThis.createImageBitmap});
 let n=0;
 globalThis.createImageBitmap=async blob=>{assert.equal(blob.type,'image/webp');n++;return image()};
 const s={w:4,h:4,cols:1,b:[[0,0,4,4]],dt:10,m:[[]]};
 const lib=R.library({a:s,b:s,c:s},{a:'AA==',b:'AA==',c:'AA=='},128);
 const p=lib.load('a');assert.equal(p,lib.load('a'));const q=lib.load('b');
 const refused=lib.load('c');
 const [a,b,none]=await Promise.all([p,q,refused]);
 assert.equal(none,null);assert.equal(n,2);
 assert.equal(lib.get('a'),a);
 await lib.load('c');
 assert(b.closed&&!a.closed);
 assert.equal(lib.get('b'),undefined);
 assert.equal(lib.stats.peak,128);
 assert.equal(lib.stats.used,128);
 assert.equal(lib.stats.evicted,1);
 assert.equal(await lib.load('missing'),null);
 assert.deepEqual(lib.stats.absent,['missing']);
});

test('Walking and rerouting use the simulation’s committed cell, including sparse display ticks',()=>{
 for(const at of [159.999,320.001,959,960.001]){
   const sim=paired(148);sim.issue(873,471);
   sim.stepBy(at,rates.hz60);
   const first=sim.order()[0];
   sim.issue(579,671);assert.deepEqual(sim.order()[0],first);
   const end=sim.walk(rates.sparse);
   assert.deepEqual(end.cell,[579,671]);
   assert.equal(end.ap,0);
   assert.equal(sim.samples.at(-1).drawing.mode,'i');
   assert.equal(Math.max(...sim.samples.map(x=>x.hero)),0);
   sim.same();
 }
});

test('Rapid clicks resume the loaded foot, then reset to the neutral start when it has gathered',()=>{
 for(const [age,mode] of [[10,'w'],[50,'w'],[60,'r'],[120,'r'],[210,'r'],[220,'s'],[380,'s']]){
   const sim=paired(214);sim.issue(621,631);
   const stopped=sim.stepBy(320+age,[10]);
   assert(!stopped.moving);
   sim.issue(663,591);const q=sim.tick(1).drawing;
   assert.equal(q.mode,mode);
   assert.equal(q.side,mode==='s'?0:1);
   sim.walk(rates.hz60);sim.same();
 }
});

test('Station names and hooks are confined to an in-memory copy of v9',()=>{
 const base=bundle(),sha=x=>createHash('sha256').update(x).digest('hex');
 assert.equal(sha(base),'34f42cb0d72cb6ab3131b8326e10987a5ae9204ed4818224463b6a4ef9f5c060');
 const copy=integrate(story(base));
 assert(!/\b(?:Kit|Vale|Mara|Voss)\b/.test(copy));
 for(const part of ['Talk to Mrs. Mendia','Carbons','duplicate','Mendia boot shop','PumpRig','v9 · armor action']){
    assert(copy.includes(part),part);assert(!base.includes(part),part);
 }
 assert.equal(sha(base),sha(bundle()));
});

test('A legacy player action returns to relaxed neutral on its final game bearing',()=>{
  const s=paired(214,true),clock=rates.hz60;
  s.issue(873,471);s.walk(clock);s.issue(789,631);s.walk(clock);
  s.issue(747,591);s.walk(clock);
  s.circuits.forEach(api=>api.game.endTurn());
  let frame;
  do{frame=s.tick(clock[0]);assert(frame.t<12000)}while(s.right.state.combat.turn!=='player'||s.right.state.combat.action);
  assert.equal(frame.drawing.id,'i148330');
  s.circuits.forEach(api=>api.game.attackTarget());
  const action=s.tick(clock[0]);
  assert(action.pose>=9);
  do{frame=s.tick(clock[0]);assert(frame.t<14000)}while(s.right.state.combat.action);
  assert.equal(frame.heading,1);
  assert.equal(frame.drawing.id,'i148110');
  assert.equal(frame.ap,7);
  s.same();
});

test('A later viewer route recovers after older in-flight decodes fill the entire bitmap pool',async t=>{
 const old=globalThis.createImageBitmap;
 t.after(()=>{if(old)globalThis.createImageBitmap=old;else delete globalThis.createImageBitmap});
 const later=[];
 globalThis.createImageBitmap=()=>new Promise(resolve=>later.push(()=>resolve({close(){}})));
 const s={w:4,h:4,cols:1,b:[[0,0,4,4]],dt:10,m:[[]]};
 const lib=R.library({a:s,b:s,c:s,d:s},{a:'AA==',b:'AA==',c:'AA==',d:'AA=='},128);
 let current=0;
 const oldRoute=lib.prepareRoute(['a','b'],()=>current===0);
 const next=lib.prepareRoute(['c','b'],()=>current===1);
 current=1;
 assert.equal(lib.stats.deferred,1);
 later.splice(0).forEach(resolve=>resolve());
 await oldRoute;
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(later.length,1);
 later[0]();await next;
 assert(lib.get('b')&&lib.get('c'));
 assert.equal(lib.stats.peak,128);
 assert.equal(lib.stats.evicted,1);
 assert.deepEqual(lib.stats.failed,[]);
});

test('Only the two built-in turn signals receive the private trim, after the effects bank',()=>{
 const handoffSound=require('../rig/rig02/sound.cjs');
 const src=bundle(),copy=handoffSound.trim(src);
 assert.equal(copy.replace(/if\(id==='turn'\|\|id==='ready'\)\{\s*const trim=[\s\S]*?\}else source.connect\(this.mix\);/,'source.connect(this.mix);'),src);
 assert(copy.includes('trim.gain.value=1.5'));
 assert(copy.includes('if (this.bank?.play(this, id, action)) return;'));
 assert.throws(()=>handoffSound('other version'),/connection changed/);
});


test('The private player passes the embedded score unchanged to Web Audio through the user gesture gate',()=>{
 const handoffSound=require('../rig/rig02/sound.cjs');
 const original=bundle(),copy=handoffSound(original);
 const data=src=>src.match(/window\.LAST_DRAW_MUSIC="data:audio\/mpeg;base64,([^"]+)"/)[1];
 assert.equal(data(copy)===data(original),true);
 assert(copy.includes("if (url.startsWith('data:audio/mpeg;base64,') && Uint8Array.fromBase64)"));
 assert(copy.includes("if (window.LAST_DRAW_MUSIC && !this.triedMusic)"));
 assert(copy.includes('const buffer=await c.decodeAudioData(data);'));
 assert(copy.includes('const response=await fetch(url);'));
});

test('Unexpected hostile stop requests six pickups on the landed side before the next input',()=>{
  const s=paired(214,true),clock=rates.hz60;
  s.issue(873,471);s.walk(clock);
  const lib=s.right.api.lib,requested=[];
  for(let d=0;d<6;d++)for(const mode of ['w','r'])lib.index['armor/'+R.key(mode,214,3,d,0)]={};
  lib.load=id=>{requested.push(id);return Promise.resolve(null)};
  s.issue(789,631);
  let q;
  s.stepBy(485,clock);
  assert(s.right.player.moving);
  assert(!s.right.state.combat.active);
  for(let d=0;d<6;d++)assert(requested.includes('armor/'+R.key('r',214,3,d,0)),'Pickups must be requested before arrival');
  do{q=s.tick(clock[0]);assert(q.t<5500)}while(q.moving);
  assert(q.combat);assert.deepEqual(q.cell,[789,551]);
  assert.equal(q.drawing.id,'e148330');
  assert(requested.includes('armor/r214330'),'Missing prefetch armor/r214330');
  for(let d=0;d<6;d++)for(const mode of ['w','r']){
    const key='armor/'+R.key(mode,214,3,d,0);
    assert(requested.includes(key),'Missing prefetch '+key);
  }
  s.stepBy(98,clock);
  s.issue(747,591);
  q=s.tick(10);
  assert.equal(q.drawing.id,'r214330');assert.equal(q.ap,9);
  s.same();
});
