'use strict';
// Exercise the real shot dispatcher without art, a clock or a saved game.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const file=path.join(__dirname,'../../engine/modules.js');
const engine=fs.readFileSync(file,'utf8');
const body=engine.slice(engine.indexOf('const pulseFlight='),engine.indexOf('\nconst goods ='));
const toward=engine.match(/function toward\(dx,dy\)\{[^}]+\}/)[0];
const owner={},player={x:0,y:0},yk32Art={},sounds=[];
const cells=Array.from({length:6},(_,d)=>Array.from({length:6},(_,i)=>[i,d,16,8]));
const box={
 yk32Art,yk32Pack:{cells},player,goods:{pulsePistol:{weapon:{energy:'electrical'}}},
 state:owner,audio:{enabled:true,play:n=>sounds.push(n)},
 setTimeout(fn,ms){assert.equal(ms,177);fn()},
 armorSize:66,energyShotLife2274:()=>0,
 targetAimPoint:(target,high)=>[target.x,target.y-(high?44:34)],
 maleMotion:{guardMuzzle:()=>[2,-41]},
};
vm.runInNewContext(toward+'\n'+body,box);
let tests=0;
for(const material of ['metal','plastic','glass','wood','cement',null]){
 box.yk32Impact(owner,material&&{material});
}
assert.deepEqual(sounds,['yk32Metal','yk32Metal','yk32Metal','yk32Wood','yk32Stone','yk32Flesh']);
assert.match(engine,/mode.weapon==='pulsePistol'&&hit.hit\)yk32Impact\(owner\)/);
assert.match(engine,/a\.weapon==='pulsePistol'&&hit.hit\)yk32Impact\(owner\)/);
const dirs=[[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]];
for(const npc of [false,true])for(const high of [false,true])for(const reduced of [false,true])
for(const dist of [1,10])for(const [d,[dx,dy]]of dirs.entries()){
 const target={x:dx*dist,y:dy*dist};
 const attacker={x:-target.x,y:-target.y};
 const weapon='pulsePistol';
 const a={kind:npc?'npcShoot':'pistol',mode:{weapon},weapon,contact:true,
  target,high,attacker,muzzlePt:[2,-41],wind:.32};
 box.reduced=reduced;
 function sample(age,mode){
   const painted=[],pools=[];
   let depth=0;
   box.ctx={
    save(){depth++},restore(){depth--},fillRect(){},lineTo(){},moveTo(){},beginPath(){},stroke(){},
    createRadialGradient(x,y,r,u,v,z){assert(z>0);pools.push([x,y]);return {addColorStop(){}}},
    drawImage(im,...args){assert.equal(im,yk32Art);assert(args.every(Number.isFinite));painted.push(args)}
   };
   a.wall=mode==='wall'?{x:target.x*.5,y:target.y*.5}:null;
   a.result={hit:mode==='hit'};
   a.t=a.wind+age;
   box.flash18(a);
   assert.equal(depth,0);
   if(age<0||age>=.26){assert.equal(painted.length,0);return}
   assert.equal(painted.length,1);
   const [i,row,,,x,y,w,h]=painted[0];
   assert.equal(row,d);
   const phase=age/.26;
   assert(i<=phase*6+1e-10&&i+1>=phase*6-1e-10);
   if(phase>=.68){
    assert.equal(pools.length,mode==='miss'?2:3);
    const end=a.wall||(npc?player:target);
    assert.equal(x+w/2,end.x);
    if(!npc)assert(Math.abs(y+h/2-(end.y-(high?44:34)-(mode==='miss'?66*.38:0)))<1e-7);
   }
   return [i,x,y];
 }
 for(const mode of ['hit','miss','wall']){
   sample(-.01,mode);sample(.27,mode);
   for(const fps of [25,30,60,120]){
    const seq=new Set();
    for(let f=0;f/fps<.26;f++)seq.add(sample(f/fps,mode)[0]);
    assert.equal(seq.size,6);
    tests++;
   }
   const prior=sample(.183,mode);
   sample(.044,mode);
   assert.deepEqual(sample(.183,mode),prior);
 }
}
console.log('PASS YK32 timelines',tests);
// An NPC can engage another NPC on a different bearing from the player.
const mark={x:84,y:0},attacker={x:0,y:0};
box.player={x:-84,y:0};
const npc={kind:'npcShoot',attacker,mark,weapon:'pulsePistol',wind:.32,
 contact:true,t:.52,result:{hit:true}};
const observed=[];
box.ctx.drawImage=(im,i,d,xw,yh,x,y,w,h)=>observed.push([d,x+w/2,y+h/2]);
box.flash18(npc);
npc.result={blocked:true};
box.flash18(npc);
npc.result={fumble:true};
box.flash18(npc);
assert.deepEqual(observed,[[1,84,-34]]);
