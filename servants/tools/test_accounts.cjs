'use strict'
const assert=require('node:assert/strict')
const {life,fixture}=require('./life_fixture.cjs')
const {build}=require('./opportunity_fixture.cjs')
const restore=(t,zone=t.zone,dead=[])=>fixture({raw:JSON.parse(JSON.stringify(t.p)),zone,stats:t.values,skills:t.skills,traits:t.traits,dead})
const events=new Set(), crime={}, terms={}, errors=[]
function run(r,failure=false){
  const t=build(r,failure?{roll:100}:{})
  assert(t.can(r.id),'precondition')
  const {p}=t, before=p.caps
  if(r.cost){
    p.caps=r.cost-1;assert(!t.can(r.id),'empty purse');p.caps=before
  }
  if(r.take){
    for(const [k,v] of Object.entries(r.take)){
      const qty=p.bag[k];p.bag[k]=v-1
      assert(!t.can(r.id),'missing item');p.bag[k]=qty
    }
  }
  const beforeBag={...p.bag}
  const result=t.choose(r.id)
  assert.equal(result.success,!failure)
  const e=result.effect
  assert.equal(p.caps,before+(e.caps||0)-(e.cost||0))
  for(const [k,v] of Object.entries(e.take||{}))assert.equal(p.bag[k]||0,beforeBag[k]-v)
  assert(!t.choose(r.id))
  assert(!restore(t).can(r.id))
  if(!failure){
    if(r.crime)crime[r.crime]=1+(crime[r.crime]||0)
    if(r.bargain)terms[r.bargain]=1+(terms[r.bargain]||0)
  }
  if(!e.later)return
  const k=e.later, event=life.news.get(k)
  assert(event&&event.after>0)
  assert(!life.rows.has(k),'Collision with action '+k)
  assert.equal(t.c.book.due[k],p.clockMin+event.after)
  const where=event.where||t.zone
  const u=restore(t,where)
  u.api.work(event.after-1);u.engine.event('arrival')
  assert(!u.c.d[k],'too soon')
  u.api.work(1)
  if(event.return){
    u.engine.event('clock');u.engine.journal()
    assert(!u.c.d[k],'reload, wait and reading are not a return')
  }
  if(event.where){
    const wrong=restore(u,where==='outerCourtyard'?'processingGate':'outerCourtyard')
    wrong.engine.event('arrival');assert(!wrong.c.d[k],'wrong district')
  }
  const v=restore(u,where)
  v.engine.event(event.return?'arrival':'clock')
  assert.equal(v.c.d[k],1,'not delivered '+k)
  assert.equal(v.c.book.due[k],-1)
  const w=restore(v,where), snapshot=JSON.stringify(w.p)
  w.engine.event('arrival');w.engine.event('clock');w.engine.journal()
  assert(!w.notes.length,'duplicate note or award')
  assert.equal(JSON.stringify(w.p),snapshot,'world changed twice')
  events.add(k)
}
for(const r of life.rows.values())if(r.crime||r.bargain||r.later||r.fail?.later){
  try{
    run(r)
    if(r.fail?.later)run(r,true)
  }catch(err){errors.push(r.id+' '+err.message.split('\n').slice(0,2).join(' '))}
}
if(errors.length)throw Error(errors.join(', '))
for(const x of life.news.keys())assert(events.has(x),x)
const black=build(life.rows.get('deadSeal'))
assert(black.choose('deadSeal').success&&black.choose('receiptAsh'))
const no=restore(black,'outerCourtyard')
no.api.work(161)
no.engine.event('arrival')
assert(!no.c.d.secondPlate&&no.c.book.due.secondPlate===-1,'debt survives settlement')
const sold=build(life.rows.get('washDose'))
assert(sold.choose('washDose'))
const silent=restore(sold,'outerCourtyard',['caravanScout'])
silent.api.work(130);silent.engine.event('arrival')
assert(!silent.c.d.lampOut&&silent.c.book.due.lampOut===-1,'dead informer')
console.log('PASS delayed',events.size,'including return vs wait, expiry, replay, settled dues and absent witnesses')
console.log('crime',crime,'negotiated',terms)
