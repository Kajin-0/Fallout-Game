'use strict'
const assert=require('node:assert/strict')
const {life,fixture}=require('./life_fixture.cjs')
const {build}=require('./opportunity_fixture.cjs')
for(const id of ['toolBond','chalkPeace','callBack']){
  const make=()=>build(life.rows.get(id))
  const opponent=t=>Object.values(t.p.npcCombat)[0]
  for(const change of [
    t=>{opponent(t).dead=true},t=>{opponent(t).hp--},t=>{opponent(t).witnessedCrime=2},
    t=>{opponent(t).assaulted=true},t=>{opponent(t).reported=1},
    t=>{opponent(t).alerts={other:1}},t=>{t.s.caughtBy={[opponent(t).id]:true}},
    t=>{t.s.vcWantedMurder=true},t=>{t.p.combat={active:true}},
    t=>{opponent(t).faction='stacks';t.s.factionHostile={stacks:true}},
    t=>{t.c.book.challenges={}},t=>{t.c.zone=opponent(t).zoneId}
  ]){
    const t=make()
    assert(t.can(id))
    change(t)
    assert(!t.choose(id),id+' '+change)
  }
  const t=make(),a=opponent(t)
  const neighbor={id:'other',hostile:true,watch:true,hp:20}
  t.p.npcCombat[a.zoneId+':other']={...neighbor}
  if(id!=='callBack'){
    const k=Object.keys(t.c.book.challenges)[0]
    t.c.book.challenges[k]='leaving'
    a.hostile=a.watch=false
    t.engine.event('read')
    t.engine.event('arrival','unrelated')
    assert(!a.hostile&&!t.can(id))
    t.engine.event('arrival',a.zoneId)
    assert(a.hostile&&a.watch)
    const unappeased=fixture({zone:a.zoneId,raw:JSON.parse(JSON.stringify(t.p))})
    assert(opponent(unappeased).hostile&&!unappeased.can(id))
  }
  assert(t.choose(id))
  assert(!a.hostile&&!a.watch&&!t.choose(id))
  t.engine.event('arrival',a.zoneId)
  assert(!a.hostile)
  assert.deepEqual(t.p.npcCombat[a.zoneId+':other'],neighbor)
}
const n=build(life.rows.get('pinch'),{roll:100})
Object.assign(n.c.d,{countKnuckles:1,testPipe:1})
assert(n.can('whitePaint'))
assert(!n.choose('pinch').success&&!n.can('whitePaint'))
assert(n.choose('runSoap')&&n.can('whitePaint'))
n.s.caughtBy.barracksServant=true
assert(!n.can('runSoap')&&!n.can('whitePaint'))
console.log('PASS three quarrels, 36 reasons for refusal, unpaid return, unrelated watch, no second laundry pardon')
