'use strict'
const {life,fixture}=require('./life_fixture.cjs')
const {standalone,build}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
const pairs=new Set(),people=new Set()
for(const r of standalone().filter(r=>r.fromPerson)){
  const parent=life.rows.get(r.fromPerson), target=build(r)
  const pair=[parent.who,r.who].sort().join('/')
  assert(!pairs.has(pair),pair)
  pairs.add(pair); people.add(parent.who); people.add(r.who)
  const from=build(parent)
  assert(!from.can(r.id))
  from.engine.event('approach',parent.who)
  assert(from.choose(parent.id)?.success,parent.id)
  if(r.id==='northBoot')from.api.work(1440)
  const next=fixture({zone:target.zone,raw:JSON.parse(JSON.stringify(from.p))})
  const key=next.c.d[parent.id]
  next.c.d[parent.id]=-1
  assert(!next.can(r.id),'failed handoff '+parent.id)
  next.c.d[parent.id]=key
  assert(next.can(r.id),r.id+' unavailable on actual history')
  next.engine.event('approach',r.who)
  assert(next.choose(r.id)?.line.length>20,r.id)
  assert(!fixture({zone:target.zone,raw:next.p}).can(r.id))
}
assert.equal(pairs.size,25)
console.log('PASS',pairs.size,'distinct two-person relationships across',people.size,'speaker IDs after an actual first reply and load')
