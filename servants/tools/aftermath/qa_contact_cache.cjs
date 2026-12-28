'use strict';
// Hold decode order fixed for the charred fall shared by two weapon
// classes. The real combat test covers the asynchronous browser path.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const code=fs.readFileSync(path.join(__dirname,'../coverage/field.js'),'utf8');
async function replay(first,last){
 const order=[];
 const goods=Object.fromEntries([['flamer','fire'],['plasmaRifle','plasma'],['laserRifle','laser']]
  .map(([id,energy])=>[id,{weapon:{capacity:1,energy}}]));
 const create=vm.runInNewContext(code+'\nfieldClips',{
  goods,Appearance:{clean:()=>''},
  loadImage:async(_,src)=>{order.push(src);return {naturalWidth:8,naturalHeight:8}}
 });
 const plates=Object.fromEntries(['Crispyfall','Meltdown','Chopped','Burnout']
  .map(src=>[src,{src,size:[8,8],ending:true}]));
 const api=create({endings:{Combat:plates}});
 async function contact(weapon,damage){
  const t={isNpc:true,skin:'Combat',hp:1};
  await api.cover({weapon},[t]);
  t.hp=0;t.dead=true;
  api.covered(t,weapon,{hit:true,damage},1);
  return t.terminalPose;
 }
 assert.equal(await contact(first,18),'Crispyfall');
 assert.equal(await contact('laserRifle',28),'Chopped');
 assert.equal(await contact(last,17),'Crispyfall');
 assert.equal(await contact(last,12),undefined);
 assert.equal(await contact(last,48),last==='flamer'?'Burnout':'Meltdown');
 assert.equal(order.filter(x=>x==='Crispyfall').length,1);
 // A genuinely old page must still leave the three-entry cache.
 await contact(first,48);
 const severe=first==='flamer'?'Burnout':'Meltdown';
 assert.equal(order.filter(x=>x===severe).length,2);
 console.log(first,'through laser to',last,'retained shared landing, evicted cold page');
}
(async()=>{
 await replay('plasmaRifle','flamer');
 await replay('flamer','plasmaRifle');
})().catch(e=>{console.error(e);process.exitCode=1});

// The caravan worker can use a registered chest wound while its critical
// fragment is native. The load promise must include the asynchronous page,
// even when no second strip needs loading. Game attacks never await it.
async function readiness(){
 const weapon={capacity:12},t={skin:'Vault13Female',hp:1,isNpc:true};
 let release,done=false;
 const create=vm.runInNewContext(code+'\nfieldClips',{
  window:{},humanFrames:{},goods:{pistol:{weapon}},Appearance:{clean:()=>''},reduced:false,hasTrait21:()=>true,
  unarmed:()=>false,maleMotion:{shotOutcome:()=>null},
  loadImage:()=>new Promise(resolve=>{release=()=>resolve({naturalWidth:8,naturalHeight:8})})
 });
 const bank={Chest:{src:'chest',size:[8,8],ending:true}};
 const api=create({endings:{Vault13Female:bank}});
 const pending=Promise.resolve(api.prime(t,'pistol')).then(()=>{done=true});
 assert.equal(typeof release,'function');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(done,false,'The priming result settled before the chest plate');
 release();
 await pending;
 t.dead=true;t.hp=0;
 api.finish(t,{kind:'pistol',contact:true,mode:{weapon:'pistol'},result:{hit:true,damage:12}},1,'defeat');
 assert.equal(t.terminalPose,'Chest');
 console.log('Delayed sole wound page ready, unchanged contact');
}
readiness().catch(e=>{console.error(e);process.exitCode=1});
