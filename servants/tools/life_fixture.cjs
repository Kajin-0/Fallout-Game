'use strict';
// Pure rule fixtures. The browser suite separately checks the player paths.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const window={};
for (const [,src] of read('index.html').matchAll(/<script src="(data\/[^"]+)"/g)) {
  if (src!=='data/dialogs.js') vm.runInNewContext(read(src),{window},{filename:src});
}
const life=window.DistrictLife;
function fixture({raw,zone='processingGate',stats={},skills={},roll=1,dead=[],traits=[]}={}) {
  const p=structuredClone(raw||window.SERVANTS_START_LOADOUT), s=p.story;
  const notes=[];
  const api={
    zone:()=>zone,player:()=>p,stat:k=>stats[k]??5,low:()=>(stats.intelligence??5)<4,
    practice:k=>p.profile?.skills?.[k]??skills[k]??20,
    trait:key=>traits.includes(key),skill:k=>skills[k]??20,
    dead:(k,z=zone)=>dead.includes(k)||dead.includes(z+':'+k)||!!p.npcCombat?.[z+':'+k]?.dead,
    cell:(k,v)=>{s.solidarity[k]=(s.solidarity[k]||0)+v;api.standing('stacks',Math.sign(v));},
    heat:n=>s.heat=Math.min(10,Math.max(0,s.heat+n)),
    work:n=>{const day=Math.floor(p.clockMin/1440);p.clockMin+=n;s.day=Math.min(3,s.day+Math.floor(p.clockMin/1440)-day);},
    award:(n,line)=>{p.xpEarned+=n;notes.push(line);},
    standing:(k,v)=>s.rep[k]=Math.max(-10,Math.min(10,(s.rep[k]||0)+v)),
    karma:n=>s.karma+=n,roll:(k,mod=0)=>({ok:roll<=Math.min(95,Math.max(5,api.skill(k)+mod))}),
    consume:(k,n)=>{p.bag[k]-=n;if(!p.bag[k])delete p.bag[k];},
    note:msg=>notes.push(msg),refresh:()=>{},sound:k=>notes.push(k)
  };
  const engine=life.bind(api), c=engine.current();
  return {api,notes,c,p,s,engine,choose:k=>life.choose(c,life.rows.get(k)),can:k=>life.eligible(c,life.rows.get(k))};
}
module.exports={read,life,fixture,window};
