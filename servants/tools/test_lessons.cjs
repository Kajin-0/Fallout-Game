'use strict'
const {life,fixture}=require('./life_fixture.cjs')
const {standalone,build}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
const list=standalone().filter(r=>r.lesson), taught=new Set()
let cases=0
for(const r of list){
  const {skill,limit}=r.lesson
  assert(!taught.has(skill))
  taught.add(skill)
  const unreadable=build(r)
  unreadable.api.practice=()=>undefined
  assert(!unreadable.can(r.id)&&!unreadable.choose(r.id))
  for(const floor of [0,limit-8,limit-1,limit,limit+8]){
    const t=build(r)
    const profile=t.p.profile
    profile.skills[skill]=floor
    profile.skillPoints=15
    profile.unarmed=skill==='unarmed'?floor:47
    t.p.caps=20
    if(floor>=limit){
      const old=JSON.stringify(t.p)
      assert(!t.choose(r.id))
      assert.equal(JSON.stringify(t.p),old)
    }else{
      const p=t.p
      assert(t.can(r.id))
      if(r.cost){
        p.caps=r.cost-1
        assert(!t.can(r.id))
        p.caps=20
      }
      const xp=p.xpEarned,clock=p.clockMin
      assert(t.choose(r.id).success)
      assert.equal(p.clockMin-clock,r.minutes)
      assert.equal(p.caps,20-r.cost)
      assert.equal(profile.skills[skill],Math.min(limit,floor+5))
      assert.equal(profile.unarmed,skill==='unarmed'?profile.skills.unarmed:47)
      assert.equal(profile.skillPoints,15)
      assert.equal(p.xpEarned,xp)
      const re=fixture({zone:t.zone,raw:JSON.parse(JSON.stringify(p))})
      assert(!re.choose(r.id))
    }
    cases++
  }
}
assert.equal(taught.size,18)
console.log('PASS',taught.size,'skills',cases,'cases. Cost, novice ceiling, time, points, unarmed and repeat.')
