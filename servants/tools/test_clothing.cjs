'use strict'
const assert=require('node:assert/strict')
const {build,standalone}=require('./opportunity_fixture.cjs')
const wear=standalone().filter(x=>x.worn)
assert.equal(new Set(wear.map(r=>r.who)).size,30)
const arms=['suit','jacket','leather','metal','combat','power']
const seen={}
for(const r of wear){
  const t=build(r)
  const {p}=t
  for(const k of arms.slice(1))p.bag[k]=1
  for(const k of arms){
    p.armor=k==='suit'?null:k
    assert.equal(t.can(r.id),k===r.worn,r.id+' in '+k)
  }
  seen[r.worn]=(seen[r.worn]||0)+1
  p.armor=r.worn==='suit'?null:r.worn
  const pack=JSON.stringify(p.bag)
  if(r.id==='cutRivet'){
    p.npcCombat={}
    assert(!t.can(r.id))
    p.npcCombat={'vcSpittoon:dornBounty':{dead:true}}
  }
  assert(t.choose(r.id).success)
  if(r.id==='barCode'){
    assert(!t.c.d.fall)
    p.bag.shot=1
    assert(t.can('redRag'))
    delete p.bag.shot
  }
  assert.equal(JSON.stringify(p.bag),pack)
  assert(!t.can(r.id))
}
console.log('PASS',wear.length,'speakers ×',arms.length,'equipped controls, all alternatives in bag',seen)
