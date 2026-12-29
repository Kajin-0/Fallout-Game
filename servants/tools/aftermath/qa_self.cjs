'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {field}=require('../coverage/field.cjs'),{encounter}=require('../coverage/qa_incoming.cjs');
const events=[
 ['live','laserRifle','Chopped'],['live','plasmaPistol','Crispyfall'],
 ['live','plasmaRifle','Meltdown'],['live','pulseRifle','ElectricAsh'],
 ['live','flamer','Burnout'],['live','smg10','Ripped'],['overkill','smg10','Explode'],
 ['crit',null,'Chunk'],['ordinary',null],['survive',null],['live','pulsePistol','ElectricFall',.28]
];
const cast='VaultFemale,PrimitiveFemale,LongHairJacket,PrimitiveMale,Vault13Female';
field(async({page,args,save,still})=>{
 const [prior,bodies=cast,ids='0123456789']=args;
 const old=prior==='base'?null:JSON.parse(fs.readFileSync(prior));
 const hz=Number(process.env.HZ||25),capture=process.env.CAPTURE==='1',rows=[];
 await page.evaluate(encounter);
 for(const actor of (old?bodies:'Vault').split(',')){
  if(old&&args[3]==='dossier')await page.evaluate(async skin=>{
   restart();hide();
   state.profile={...state.profile,sex:'female',name:'Thirteen'};
   await castMotion.beginClaimant();
   if(castMotion.current()!==skin)throw Error('Incorrect field bank');
  },actor);
  else if(old)await page.evaluate(async skin=>{
   restart();hide();
   await castMotion.select(skin,'');
  },actor);
  for(const k of (ids==='pulse'?[10]:Array.from(ids,Number)))for(const d of Array.from(process.env.DIRS??String(k%6),Number)){
   const [mode,weapon,key,damageRoll]=events[k];
   const spec={skin:'Vault',hz,d,mode,capture};
   if(weapon)spec.weapon=weapon;
   if(damageRoll!=null)spec.damageRoll=damageRoll;
   await page.evaluate(s=>firingLine(s),spec);
   const n=Math.ceil(hz*(mode==='survive'?.85:weapon==='smg10'?4.6:2.6));
   if(capture)for(let j=0;j<n;j++)still(actor+'-'+k+'-'+d,j,await page.evaluate(()=>sampleVolley()));
   else await page.evaluate(len=>{for(let i=0;i<len;i++)sampleVolley()},n);
   const out=await page.evaluate(()=>endVolley());
   const {poses,rules:q}=out,seen=[...new Set(poses.map(v=>String(v[2]).split(':')[0]))];
   rows.push({...out,actor,k,d});save('traces.json',rows);
   console.log(actor,k,d,mode,weapon,q.roll.damage,seen.join(' '));
   if(mode!=='survive'){
    assert.equal(q.final[0],0);assert.equal(q.final[5],'down');assert.equal(q.retry[3],false);
   }else assert(q.final[0]>0);
   if(!old)continue;
   const before=old.find(x=>x.d===d&&x.k===k);
   assert.deepEqual(q,before.rules);
   assert(poses.every(p=>p[1]===d&&p[6]===actor));
   if(key)assert.equal(seen.at(-1),'body/'+key);
  }
 }
 console.log('pass',rows.length,'defeat and retry pairs');
}).catch(e=>{console.error(e);process.exitCode=1});
