'use strict';
// Run after combat.cjs. The frame endpoints must match the held guard.
const assert=require('node:assert/strict'),path=require('node:path');
const {read,regions}=require('../exposures.cjs');
const guard=require('./guard.cjs');
const {project}=require('./raster.cjs');
const out=path.resolve(process.argv[2]||'walk7/profileCombat');
async function check(dir,start){
  const frame=i=>read(path.join(out,String(i).padStart(4,'0')+'.png'));
  const idle=await frame(start+26);
  const anchor=guard(dir,0);
  const contacts=[];
  let pixelError=0;
  for(let f=0;f<10;f++){
    const current=await frame(start+f);
    assert(current.w===448&&current.h===336);
    if(f===0||f===9)assert(current.data.equals(idle.data),'return to guard');
    const [box,...rest]=regions(current,150);
    assert(box&&rest.length===0);
    for(let i=0;i<current.label.length;i++)if(current.data[4*i+3]>=150)assert(current.label[i]===box.id,'Loose armor');
    const rig=guard(dir,f);
    for(let s of [-1,1]){
      const leg=rig.leg(s);
      const ankle=leg.ankle(0,0,0);
      assert.deepEqual(ankle,anchor.leg(s).ankle(0,0,0));
      assert(Math.hypot(...leg.shin(0,51,0).map((x,i)=>x-ankle[i]))<1e-6,'leg length');
    }
    const [x,y]=project(rig.arm(dir).hand(0,19,0));
    contacts.push(x);
    // Gameplay FX use the enemy center minus the impact inset.
    const target=[(.63-.04)*222,273-.42*222];
    if(f===5){
      pixelError=Math.hypot(x-target[0],y-target[1]);
      assert(pixelError<=.5,'contact misses the spark');
      const X=Math.floor(224+dir*target[0]),Y=Math.floor(target[1]);
      assert(current.data[(Y*448+X)*4+3]>100,'no knuckle at contact');
    }
  }
  assert.equal(contacts.indexOf(Math.max(...contacts)),5);
  console.log({dir,poses:11,contact:start+5,modelErrorPx:pixelError});
}
(async()=>{await check(1,48);await check(-1,162)})().catch(e=>{console.error(e);process.exitCode=1});
