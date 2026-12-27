'use strict'
const {fixture,life}=require('./life_fixture.cjs')
const {build,standalone,address}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
const seen=new Set()
function resume(t,who,skills={}){
  return fixture({raw:JSON.parse(JSON.stringify(t.p)),zone:address(who),skills})
}
for(const r of standalone().filter(r=>r.failed)){
  const key=r.failed,check=life.rows.get(key)
  assert(check.roll&&!seen.has(key),key)
  seen.add(key)
  assert(!build(check).can(r.id))
  for(const hit of [true,false]){
    const attempt=build(check,{roll:hit?1:100})
    attempt.p.caps=90
    if(key==='fuse')attempt.c.bag.smallCell=1
    if(key==='coldCut')attempt.s.griggsPacified=true
    const effect=attempt.choose(key)
    assert.equal(effect.success,hit,key)
    const t=resume(attempt,r.who)
    assert.equal(t.can(r.id),!hit,r.id+' after '+key)
    if(hit)continue
    const before=t.p.clockMin,cash=t.p.caps
    assert(t.choose(r.id).success)
    assert.equal(t.p.clockMin-before,r.minutes||0,r.id)
    assert.equal(cash-t.p.caps,(r.cost||0)-(r.caps||0))
    assert.equal(t.c.d[key],-1)
    const re=resume(t,r.who)
    assert.equal(re.c.d[r.id],1)
    assert.equal(re.c.d[key],-1)
    if(r.quest)assert.equal(re.c.q[r.quest],r.id)
    assert(!re.choose(r.id)&&!re.choose(key))
    if(key==='pinch'){
      assert(re.s.caughtBy.barracksServant)
      assert.match(re.engine.journal().find(j=>j.title==='The second bed').note,/mattresses/)
    }
    if(key==='slideRule')assert(re.s.jammed.drawer09&&re.p.bag.patronCharter===1)
    if(key==='kinPay')assert(re.s.burned.kinPay&&re.s.bountyWaybill&&!re.p.bag.reddingWaybill)
    if(key==='floatLatch')assert(re.s.tapeOnly&&re.p.bag.connarHolotape===1)
    if(key==='ringThrow')assert(resume(re,'tunnelLurker',{traps:35}).choose('loosen').success)
    if(key==='backShelf')assert(resume(re,'rinse').choose('loanReturn').success)
    if(key==='slowThrow'){
      const stacks=resume(re,'stServant2')
      stacks.p.clockMin=stacks.c.book.due.cradle
      stacks.engine.event('arrival')
      assert.match(stacks.notes[0],/family has got through/)
      stacks.engine.event('arrival')
      assert.equal(stacks.notes.length,1)
    }
  }
}
const late=build(life.rows.get('bareFeet'))
late.p.clockMin=late.c.book.due.cradle-40
assert(!late.can('bareFeet'))
const end=build(life.rows.get('backStitch'))
end.p.clockMin=2640-180
assert(!end.can('backStitch'))
assert.equal(seen.size,25)
console.log('PASS',seen.size,'choices after distinct failed checks. Success controls, costs, replay, retained damage, deadlines and referrals.')
