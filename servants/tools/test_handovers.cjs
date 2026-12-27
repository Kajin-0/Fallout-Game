'use strict'
const {life,window,fixture}=require('./life_fixture.cjs')
const {pairs,find}=window.DistrictUses
const assert=require('node:assert/strict')
const cases=()=>[...pairs.values()].map(r=>{
  const t=fixture({zone:r.zone})
  const {s,p,c}=t
  p.bag[r.item]=1
  if(r.id==='wrongCell')s.raidLedgerCopied=true
  if(r.id==='seatDie')s.raidLedgerCopied=s.raidLedgerDelivered=s.stampLifted=true
  if(r.id==='carbonHeir')s.patronCharterFound=true
  if(r.id==='lotCold')s.chemDilemma='smuggled'
  if(r.id==='badInk')s.skeevDeal='badPass'
  if(r.id==='clinicMark'||r.id==='clockSlip'){s.murderStage=1;p.bag.probateBadge=1}
  if(r.id==='wetTins')s.metBram=true
  if(r.id==='strikeBond')s.citizenshipPassed=true
  return {id:r.id,who:r.who,zone:r.zone,item:r.item,ask:r.ask,story:s,bag:p.bag}
})
if(require.main===module){
  const keys=new Set()
  for(const item of cases()){
    const {id,who,zone,story,bag}=item
    assert(!keys.has(id));keys.add(id)
    const t=fixture({zone})
    Object.assign(t.s,story)
    t.p.bag=bag
    const c=t.engine.current()
    const present=a=>find(c,who,item.item,a)
    const r=present()
    assert.equal(r?.id,id)
    assert(!find(c,'nowhere',item.item))
    assert(!find({...c,zone:'other'},who,item.item))
    assert(!present({dead:true})&&!present({hostile:true})&&!present({shaken:true}))
    t.s.imprisoned=true
    assert(!present())
    t.s.imprisoned=false
    delete bag[item.item]
    assert(!present())
    assert(!life.choose(c,r))
    bag[item.item]=1
    assert(life.choose(c,r).success)
    assert(!present())
    assert.equal(bag[item.item]||0,r.take?0:1)
    const saved=fixture({raw:JSON.parse(JSON.stringify(t.p)),zone})
    assert(!find(saved.c,who,item.item))
    assert(!life.choose(saved.c,r))
  }
  assert.equal(keys.size,30)
  console.log('PASS',keys.size,'item uses. Negative location, wrong person, dead, hostile, shaken, imprisoned, absent, stale and repeated actions.')
}
module.exports={cases}
