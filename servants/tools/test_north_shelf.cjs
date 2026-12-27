'use strict'
const {fixture}=require('./life_fixture.cjs')
const assert=require('node:assert/strict')
const skills={barter:30,traps:42,sneak:40,lockpick:35,speech:42,firstAid:35,science:40,gambling:40}
const stats={strength:7,agility:8,perception:7,intelligence:7}
const make=o=>fixture({skills,stats,...o})
for(const id of ['sinkFast','dropSound','floatLatch','leadToe']){
  const t=make({zone:'vcOverflowCistern'})
  t.p.bag.spear=1;t.s.bexCisternAlly=true
  assert(!t.can(id))
  assert(t.choose('faint'))
  if(id==='sinkFast')assert(t.choose('blindToe'))
  const before=t.p.caps
  assert(t.choose(id),id)
  const r=make({zone:'maintenanceTunnels',raw:t.p})
  assert(r.s.tapeOnly&&r.s.connarLastStandLooted&&!r.s.cisternCleared)
  assert(!r.can('leadToe')&&!r.can('floatLatch'))
  assert.equal(r.p.bag.connarHolotape,1)
  assert.equal(r.p.bag.spear,id==='leadToe'?undefined:1)
  assert(!r.p.bag.ammo&&!r.p.bag.bookGuns&&r.p.caps===before)
  r.api.work(90)
  r.engine.event('arrival');r.engine.event('arrival')
  assert.equal(r.notes.filter(x=>/sails along/.test(x)).length,1)
}
const r=make({zone:'vcOverflowCistern',roll:100})
assert(r.choose('poacher'))
assert(!r.choose('floatLatch').success&&!r.s.connarLastStandLooted)
assert(!make({raw:r.p}).can('floatLatch'))
const all=make({dead:['cisternScorp1','cisternScorp2','cisternScorp3']})
assert(!all.can('poacher'))
const b=make({stats:{perception:3}})
assert(!b.can('wireLeft')&&b.choose('deadWind')&&b.choose('wireLeft')&&b.choose('needle'))
assert(b.s.relaySilenced&&!b.can('squelch')&&b.p.bag.enclaveHolodisk===1)
const h=make({zone:'vcSpittoon'})
assert(!h.can('softWear')&&h.choose('evens'))
h.p.bag.whiskey=1
assert(h.choose('softWear')&&!h.can('spread')&&!h.p.bag.whiskey)
const l=make({roll:100,zone:'vcSpittoon'})
l.p.caps=3
assert(l.choose('woodenFoot')&&!l.can('spread'))
l.p.caps++
assert(!l.choose('spread').success&&l.p.caps===0&&!l.c.q.soles)
assert(l.choose('heel')&&!l.can('holdUp'))
assert(l.choose('knotTally')&&!l.choose('hidePurse').success&&!l.s.redCaught)
assert(l.choose('till')&&!l.can('nines')&&l.s.redCaught)
console.log('PASS four tape routes without other loot, failure, cleared brood, backup relay, footwear stake and cup')
