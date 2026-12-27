'use strict';
const {fixture}=require('./life_fixture.cjs');
const assert=require('node:assert/strict');
const fine={stats:{luck:8,charisma:7,perception:8,intelligence:7},skills:{doctor:40,repair:50,lockpick:50,bigGuns:45,science:50,energyWeapons:40,outdoorsman:40}};
function spend(t,k) {
  assert(t.choose(k)?.success,k);
  const once=JSON.stringify(t.p);
  assert.equal(t.choose(k),null,k);
  assert.equal(once,JSON.stringify(t.p));
}
for(const [i,form] of ['brassFace','badNumber','slideRule'].entries()){
  const t=fixture(i===1?{stats:{intelligence:1}}:fine);
  assert(!t.can('felt'));spend(t,form);
  assert.equal(t.p.bag.patronCharter,1);assert.equal(t.p.xpEarned,80);
  for(const other of ['brassFace','badNumber','slideRule'])assert(!t.can(other));
  const u=fixture({...fine,raw:t.p});
  for(const step of ['felt','askedFirst','pegMatch','secondBed'])spend(u,step);
  spend(u,['ownName','hisName','withdraw'][i]);
  assert(!u.can('ownName')&&!u.can('withdraw'));
  if(form==='slideRule'){
    for(const bad of ['heat','chiefServant','marshAlienated']) {
      const v=fixture({...fine,raw:u.p});v.s[bad]=8;assert(!v.can('callIt'));
    }
    const v=fixture({...fine,raw:u.p,dead:['vcCouncilChamber:chamberMarsh']});
    assert(!v.can('callIt'));spend(u,'callIt');
  }
  assert(!u.can('wardPardon'));
  u.s.murderStage=1;u.p.bag.probateBadge=1;u.s.murderClues={};
  spend(u,['wrist','doorTeeth','spoon'][i]);assert(!u.can('wardPardon'));
  spend(u,['spoon','wrist','doorTeeth'][i]);assert(u.can('wardPardon')&&u.can('corroborate'));
  if(i!==1)assert(!u.can('tab'));
  spend(u,i?'wardPardon':'corroborate');
  assert.equal(u.s.murderStage,2);
  assert.equal(u.s.murderOutcome,i?'blackmailed':'exposed');
  for(const k of ['wardPardon','corroborate','spoon','wrist','doorTeeth','tab'])assert(!u.can(k));
}
const late=fixture({...fine,roll:100});
assert(!late.choose('slideRule').success);assert(!late.can('slideRule'));
assert(!late.s.patronCharterFound && late.can('brassFace'));
const shame=fixture({stats:{charisma:2}});shame.s.murderStage=1;
spend(shame,'swallow');spend(shame,'tab');assert(shame.can('wardPardon'));
for(const step of ['straps','echo','dryGully']){
  const t=fixture({...fine,...(step==='echo'?{stats:{intelligence:1,perception:7}}:{})});
  assert(!t.can('dryGully'));
  spend(t,'witnessLine');spend(t,step);
  assert.equal(t.s.haleOutcome,'talked');
  assert(t.s.relaySilenced);assert.equal(t.p.bag.enclaveHolodisk,1);
  assert.equal(t.p.xpEarned,105);assert(!t.can('squelch'));
  spend(t,'redact');
  assert(t.s.bosRecognized);assert.equal(t.p.caps,15);
}
const off=fixture({...fine,dead:['vcPerimeterRidge:haleEnclave']});
assert(!off.can('straps'));spend(off,'squelch');
assert(!off.p.bag.enclaveHolodisk && !off.can('redact'));
console.log('PASS drawer, objections, sponsorship, leads, two settlements, failure, death, ridge talks and selective intelligence');
