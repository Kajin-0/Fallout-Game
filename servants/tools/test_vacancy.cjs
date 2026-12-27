'use strict'
const assert=require('node:assert/strict')
const {life,fixture}=require('./life_fixture.cjs')
const {build,standalone}=require('./opportunity_fixture.cjs')
const cases={
  countAgain:t=>t.s.audited&&t.p.xpEarned===10,
  dryWatch:t=>t.c.q.bed==='dryWatch'&&/warm room/.test(t.engine.journal().find(j=>/second bed/i.test(j.title)).note),
  mourningWax:t=>t.s.sealDelivered&&!t.p.bag.notarySeal&&!t.s.stampLifted&&t.s.heat>0,
  singleFile:t=>t.s.manifoldStatus==='mapped',
  threeKnocks:t=>t.s.bellRelayReported&&t.s.heat>0,
  nightWindow:t=>t.s.chemDilemma==='dispenser'&&!t.p.bag.autoDocMeds,
  lostCourier:t=>t.s.runnerVouches&&t.s.annexArmoryOpen&&!Object.keys(t.p.annexStock).length,
  lastCarrier:t=>t.s.relaySilenced&&!t.p.bag.enclaveHolodisk&&!t.s.bosRecognized,
  sealedAffair:t=>t.s.murderOutcome==='pouch'&&t.s.rookBriefed&&t.s.heat>=2,
  makeWeight:t=>t.c.q.freight==='crew'&&t.engine.journal().find(j=>/Thirty pounds/.test(j.title)).done
}
const subjects=new Set()
for(const r of standalone().filter(r=>r.lost)){
  const t=build(r),[id,z]=r.lost
  subjects.add(id)
  const lost=t.p.npcCombat[z+':'+id]
  lost.dead=false
  assert(!t.can(r.id),r.id+' principal present')
  lost.dead=true
  t.s.act1Outcome='gate'
  assert(!t.can(r.id),r.id+' after leaving')
  delete t.s.act1Outcome
  const prev=t.p.clockMin, caps=t.p.caps
  if(r.id==='makeWeight'){
    delete t.c.q.freight
    t.engine.event('approach',r.who)
    assert.equal(t.c.q.freight,'missed')
  }
  assert(t.choose(r.id).success)
  assert.equal(t.p.clockMin,prev+(r.minutes||0))
  assert.equal(t.p.caps,caps-(r.cost||0))
  const restored=fixture({raw:JSON.parse(JSON.stringify(t.p)),zone:t.zone})
  assert(restored.c.dead(id,z))
  assert(cases[r.id](restored),r.id)
  assert(!restored.choose(r.id))
  if(r.quest)for(const item of life.rows.values())if(item.quest===r.quest)assert(!restored.can(item.id))
}
assert.equal(subjects.size,10)
const sleep=build(life.rows.get('windowSleep'))
sleep.choose('windowSleep')
assert.match(sleep.choose('frontDoor').line,/boy/)
console.log('PASS',subjects.size,'death alternatives, living, closed, reload with intact death and settlement. Supper after the watch.')
