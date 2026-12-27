'use strict'
// Act I normally creates the log in dialogs.js. These commissions should
// precede that entry and then yield to it without setting a false meeting.
const assert=require('node:assert/strict')
const {life,fixture}=require('./life_fixture.cjs')
const {build}=require('./opportunity_fixture.cjs')
const ordinary={
  cleanCloth:c=>c.s.metToma=true,
  shortSheet:c=>c.d.pillow=1,
  hotCuffs:c=>c.s.returnGauge=true,
  looseChange:c=>c.d.hoist=1,
  schoolSlates:c=>c.s.metMarta=true,
  sleeper:c=>c.s.metPell=true,
  lastRound:c=>c.s.kessIntroDone=true,
  peachStone:c=>c.met.prisonerJora={count:1,at:c.p.clockMin},
  stoolPigeon:c=>c.s.joraFreed=true,
  inkFreeze:c=>c.s.chemDilemma='smuggled',
  boardBill:c=>c.s.metMarsh=true,
  dustPan:c=>c.s.murderStage=1,
  ghostPay:c=>c.s.metHalden=true,
  redSaddle:c=>c.s.waybillFound=true,
  thirdFall:c=>c.s.pitRank=1
}
const jobs=[...life.rows.values()].filter(r=>r.lead)
assert.equal(jobs.length,15)
assert.equal(new Set(jobs.map(r=>r.lead)).size,15)
for(const {id,lead} of jobs){
  const r=life.rows.get(id)
  const t=build(r)
  const inspect=t=>t.engine.journal().filter(e=>e.title===lead)
  const before=JSON.stringify(t.c.met)
  assert(!inspect(t).length,id)
  const xp=t.p.xpEarned,cash=t.p.caps
  assert(t.choose(id).success)
  const record=inspect(t)
  assert.equal(record.length,1,id)
  assert(!record[0].done&&!record[0].failed&&record[0].note.length>=35,id)
  assert.equal(JSON.stringify(t.c.met),before)
  assert.equal(t.p.xpEarned,xp)
  assert.equal(t.p.caps,cash-(r.cost||0))
  const fresh=fixture({raw:t.p,zone:t.zone})
  assert.deepEqual(record,inspect(fresh),id)
  assert(!fresh.can(id))
  ordinary[id](fresh.c)
  // After the native trigger, a native journal may take over the name.
  assert(!inspect(fresh).some(row=>row.note===record[0].note),id)
  const reverse=build(r)
  ordinary[id](reverse.c)
  assert(!reverse.can(id),id)
  const late=build(r)
  late.s.act1Outcome='bell'
  assert(!late.can(id))
}
console.log('PASS',jobs.length,'alternative commissions before the normal start, both orders, journal handoff, expiry and reload')
