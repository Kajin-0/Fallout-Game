'use strict'
const assert=require('node:assert/strict')
const {fixture,life}=require('./life_fixture.cjs')
const {address,build,standalone}=require('./opportunity_fixture.cjs')
const actors=new Set(),jobs=new Set(),answers=new Set()
for(const r of standalone().filter(r=>r.after)){
  const parent=life.rows.get(r.after)
  const t=build(parent)
  assert(!t.can(r.id))
  assert(t.choose(r.after)?.success)
  const comeback=p=>fixture({raw:JSON.parse(JSON.stringify(p)),zone:address(r.who)})
  const re=comeback(t.p)
  for(const alt of life.rows.values())if(alt.quest===parent.quest&&alt.id!==parent.id){
    re.c.q[parent.quest]=alt.id
    assert(!re.can(r.id),r.id+' after '+alt.id)
  }
  re.c.q[parent.quest]=parent.id
  re.engine.event('arrival')
  const sum=()=>JSON.stringify([re.p.bag,re.p.xpEarned,re.p.caps,re.p.clockMin,re.s.rep,re.c.q])
  const before=sum()
  assert.equal(re.choose(r.id)?.line,r.line,r.id)
  assert.equal(sum(),before)
  assert(!comeback(re.p).can(r.id))
  actors.add(r.who);jobs.add(parent.quest);answers.add(r.after)
}
assert.equal(answers.size,30)
console.log('PASS',answers.size,'specific endings of',jobs.size,'jobs,',actors.size,'speakers. Mutually exclusive variants, payment, return and reload.')
