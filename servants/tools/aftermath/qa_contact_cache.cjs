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
