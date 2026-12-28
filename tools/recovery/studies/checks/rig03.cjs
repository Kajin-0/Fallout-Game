'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {exposure03,bearing03,facing03}=require('../rig/rig03/walk.js');
const {integrate}=require('../rig/rig03/build.cjs');
const {story}=require('../rig/rig02/sandbox.cjs');
const sound=require('../rig/rig02/sound.cjs');
const {setup}=require('../rig/rig02/yard02.cjs');
const {bundle}=require('../tools/build.cjs');
test('Rig 03 input, order and physical scale are pinned',()=>{
 const base=path.join(__dirname,'../rig/rig03/input');
 const buf=fs.readFileSync(path.join(base,'Male_t51b_walk_trans.png'));
 assert.equal(buf.length,4163577);
 assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),'54c4cb931bb48c8e9e3193ee4cf2bad627c99e41e74128e38949a28cd17a9716');
 assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20),buf[24],buf[25]],[2048,2048,8,6]);
 const proposals=require('../rig/rig03/input/offsets.json');
 assert.equal(proposals.scale,202/317);assert.equal(proposals.frames.length,48);
 assert.deepEqual(proposals.headings,['NE','E','SE','SW','W','NW']);
 const keys=require('../rig/rig03/poses.json');
 assert.deepEqual(Object.keys(keys),['1','2','3','4','5','6','7','8']);
 assert.equal(new Set(Object.values(keys).map(v=>JSON.stringify(v))).size,8)
});
test('Rig 03 holds each drawing 80 ms at all eight boundaries and on wrap',()=>{
 for(let i=0;i<8;i++){
    const t=i/8;
    assert.equal(exposure03(t),i+1);
    assert.equal(exposure03(t+1e-7),i+1);
    assert.equal(exposure03(t+1/8-1e-7),i+1);
    assert.equal(exposure03(t+1/8-Number.EPSILON),1+(i+1)%8)
 }
 for(const hz of [30,50,60,120]){
    const digits=[];let phase=0;
    for(let i=0;i<hz*16;i++){
       const pose=exposure03(phase);phase=(phase+1000/(hz*640))%1;
       if(digits.at(-1)!==pose)digits.push(pose)
    }
    assert.deepEqual(digits,Array.from({length:200},(_,i)=>1+i%8))
 }
});
test('Rig 03 takes the cut at the cell and keeps the current edge through a replan',()=>{
 const a={x:0,y:0},b={x:42,y:-40},c={x:126,y:-40};
 const p={...a,cell:a,moving:true,dir:1,row:-1,step:1};
 assert.equal(facing03(p,[b,c]),0);
 Object.assign(p,{x:12,y:-11,dir:-1});
 assert.equal(bearing03(p,[b,c]),5);assert.equal(facing03(p,[b,c]),0);
 Object.assign(p,b);
 assert.equal(facing03(p,[b,c]),1);
 p.cell=b;
 const before=JSON.stringify(p);
 assert.equal(facing03(p,[c]),1);
 assert.equal(JSON.stringify(p),before);
 p.moving=false;
 assert.equal(facing03(p,[]),5)
});
const stock=sound(story(bundle())),page=integrate(stock);
function func(source,n){
 const a=source.indexOf('function '+n+'('),b=source.indexOf('\n}',a);
 assert(a>0&&b>a,n);
 return source.slice(a,b+2)
}
test('Rig 03 keeps Pump 07 gameplay functions, cue flow and sandbox text',()=>{
 for(const n of ['navigate','advance','battleTick','moveCombat','setSize','arrive']){
   assert.equal(func(page,n),func(stock,n))
 }
 assert.match(page,/Mrs\. Mendia/);assert.match(page,/Carbons/);
 assert.doesNotMatch(page,/exposure-desk|Desk03|PumpRig\.choose|Blue 13/);
 assert.match(integrate(stock,true),/Desk03/);
 assert.match(page,/await Promise.all\(\[warmDirections\(\),PumpRig.prime\(\)\]\)/)
});
test('Rig 03 and release agree on ordered steps, interruption, AP and combat clock',()=>{
 for(const h of [96,148,214])for(const hz of [30,60,120]){
   const a=setup(false,h,true),b=setup(false,h,true);
   const changed=['navigate','advance','battleTick','moveCombat','poseFor'].map(n=>func(page,n)).join('\n');
   new vm.Script(exposure03.toString()+'\n'+changed).runInContext(b.game);
   const advance=()=>{
     const {pose:x,...A}=a.tick(1000/hz),{pose:y,...B}=b.tick(1000/hz);
     assert.deepEqual(A,B);
     if(A.moving)assert.equal(y,exposure03(A.phase));
     else assert.equal(x,y)
   };
   const walk=(x,y)=>{
     a.click(x,y);b.click(x,y);
     let i=0;
     while(a.player.moving){advance();assert(++i<500)}
     assert.deepEqual(a.events,b.events)
   };
   walk(873,471);walk(789,631);
   assert.equal(b.state.combat.ap,10);assert.deepEqual([b.player.cell.x,b.player.cell.y],[789,551]);
   walk(747,591);assert.equal(b.state.combat.ap,9);
   a.game.endTurn();b.game.endTurn();
   let i=0;do{advance();assert(++i<1000)}while(a.state.combat.turn!=='player'||a.state.combat.action);
   assert.equal(b.state.combat.ap,10);assert.deepEqual(a.events,b.events);
   assert.equal(b.events.filter(e=>e.id==='step').map(e=>e.side).join(''),'RLRLRLRLR')
 }
});
