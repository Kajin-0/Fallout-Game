'use strict';
const {fixture,life}=require('./life_fixture.cjs');
const assert=require('node:assert/strict');
const fine={stats:{strength:8,agility:9,perception:7,intelligence:8,endurance:7,charisma:8},
  skills:{barter:55,meleeWeapons:53,sneak:58,firstAid:40,throwing:47,energyWeapons:34,traps:45,
          doctor:40,science:50,repair:39,smallGuns:54,gambling:42}};
function tryOne(t,k) {
  assert(t.choose(k)?.success,'offer '+k);
  const snapshot=JSON.stringify(t.p);
  assert.equal(t.choose(k),null,'spent '+k);
  assert.equal(JSON.stringify(t.p),snapshot,'repeated '+k);
}
const methods=['wade','line','glow','fuse'];
for(const [index,setting] of methods.entries()) {
  const t=fixture(fine);
  t.p.bag.spear=1;
  tryOne(t,index%2?'saltLine':'ragCount');
  tryOne(t,index%2?'glass':'lung');
  tryOne(t,['rollGrate','shim','feet','feet'][index]);
  tryOne(t,setting);
  assert.equal(t.s.manifoldStatus,index<2?'mapped':'sabotaged');
  assert.equal(t.p.xpEarned,170);
  for (const k of methods) assert(!t.can(k));
  const old=structuredClone(t.p);delete old.story.districtLife;
  const replay=fixture({...fine,raw:old});
  for (const k of methods) assert(!replay.can(k));
}
for(const [k,amount] of [['ration',0],['clerkPay',17],['hold',0]]){
  const t=fixture(k==='hold'?{stats:{intelligence:1}}:fine);
  assert(!t.can(k));
  Object.assign(t.s,{returnGauge:true,conduitOpened:true});
  tryOne(t,k);assert.equal(t.p.caps,15+amount);
  assert.deepEqual(Object.keys(t.p.annexStock),[]);
  assert(t.s.annexArmoryOpen);
  for(const a of ['ration','clerkPay','hold'])assert(!t.can(a));
  const re=fixture({raw:t.p,zone:k==='ration'?'stacksTenements':'outerCourtyard'});
  re.p.clockMin+=600;
  re.engine.event('arrival');
  const once=JSON.stringify(re.p);
  re.engine.event('arrival');assert.equal(JSON.stringify(re.p),once);
  assert.deepEqual(Object.values(re.c.book.due),[-1]);
  if(k==='hold')tryOne(re,'cross');
}
const payroll=fixture(fine);
Object.assign(payroll.s,{returnGauge:true,conduitOpened:true});payroll.p.annexStock={ammo:1};
assert(!payroll.can('clerkPay'));
for(const k of ['filers','ghostSeal','pegSeal','buyDie']) {
  const t=fixture(fine);
  t.p.caps=25;t.p.bag.raidLedger=1;t.s.raidLedgerCopied=true;t.c.q.bed='hem';
  tryOne(t,'readAloud');tryOne(t,k);
  assert.equal(!!t.p.bag.notarySeal,k==='buyDie');
  assert.equal(!!t.s.sealDelivered,k!=='buyDie');
  for (const a of ['filers','ghostSeal','pegSeal','buyDie'])assert(!t.can(a));
}
const botch=fixture({...fine,roll:99});
botch.s.raidLedgerCopied=true;
assert(!botch.choose('ghostSeal').success&&!botch.can('ghostSeal'));
assert(!botch.s.sealDelivered);
console.log('PASS drain access, collar settings, old collar, all work redirects and deadlines, one seal or impression');

for(const [k,end] of [['triage','delivered'],['loadCold','dispenser'],['warranty','trial']]){
  const t=fixture(fine);
  tryOne(t,'watchIce');t.p.bag.autoDocMeds=1;t.s.chemDilemma='smuggled';t.s.courtyardAutoDocFixed=true;
  tryOne(t,k);assert.equal(t.s.chemDilemma,end);
  assert(!t.p.bag.autoDocMeds);
  for(const o of ['triage','loadCold','warranty'])assert(!t.can(o));
}
for (const [i,k] of ['surety','ward','double','roller','yellow'].entries()){
  const t=fixture(k==='double'?{stats:{intelligence:1}}:fine);
  t.s.metLin=true;t.p.caps=42;
  if(k==='roller')tryOne(t,'bootknife');
  if(k==='double')tryOne(t,'dummy');
  if(k==='surety')tryOne(t,'kin');
  tryOne(t,k);assert(t.s.joraFreed);
  const restored=fixture({...fine,raw:t.p});
  assert(!restored.can('ward'));
  if(k==='surety')tryOne(restored,'secondFee');
  else if(i===1||i===3)tryOne(restored,'splitPot');
  else tryOne(restored,'backstop');
  assert.equal(restored.s.dornResolved,'withdrawn');
  assert(!restored.can('splitPot'));
}
const sold=fixture(fine);sold.s.dornResolved='soldJora';
assert(!sold.can('yellow')&&!sold.can('dummy'));
const felled=fixture({...fine,dead:['prisonerJora']});
assert(!felled.can('yellow')&&!felled.can('bootknife'));
const seen=fixture({skills:{energyWeapons:45}});
assert(!seen.can('yellow'));
seen.s.barkusDistracted=true;
assert(seen.can('yellow'));
console.log('PASS clinic case consumed once, five releases, three peaceful warrant endings, guard attention, sold and dead exclusions');
