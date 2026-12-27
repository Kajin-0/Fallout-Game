'use strict'
const {life,fixture}=require('./life_fixture.cjs')
const {standalone,build}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
// Exercise both handlers on staged prerequisites. Carry prior choices,
// story assignments, theft and purse. Separate travel tests use full saves.
let n=0
for(const r of standalone().filter(r=>r.accounts)){
  const [a,b]=r.accounts.map(k=>life.rows.get(k))
  const t=build(a), v=build(b)
  const keys=r.accounts
  t.p.caps=100
  if(r.id==='cageBreakfast')t.values.intelligence=1
  assert(t.choose(a.id)?.success,a.id)
  const old=t.c
  Object.assign(v.c.d,old.d)
  Object.assign(v.c.q,old.q)
  for(const k of Object.keys(a.set||{}))v.s[k]=old.s[k]
  if(old.book.pockets)v.c.book.pockets=old.book.pockets
  v.p.caps=t.p.caps
  assert(!v.can(r.id))
  assert(v.choose(b.id)?.success,b.id)
  const re=fixture({zone:build(r).zone,raw:JSON.parse(JSON.stringify(v.p))})
  assert(re.can(r.id),r.id)
  for(const id of keys){
    re.c.d[id]=0
    assert(!re.can(r.id),id)
    re.c.d[id]=-1
    assert(!re.can(r.id),id)
    re.c.d[id]=1
  }
  const effects=()=>JSON.stringify([re.s.heat,re.s.karma,re.s.rep,re.p.caps,re.p.clockMin])
  const before=effects()
  assert(re.choose(r.id)?.success)
  assert.notEqual(before,effects(),r.id)
  assert(!fixture({zone:re.c.zone,raw:re.p}).can(r.id))
  n++
}
assert.equal(n,15)
console.log('PASS',n,'paired histories with neither individual half sufficient and a persistent cost')
