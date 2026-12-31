'use strict'
const assert=require('node:assert/strict')
const {life,fixture,window}=require('./life_fixture.cjs')
const {stats,build}=require('./opportunity_fixture.cjs')
const {entries,places,inspect}=window.DistrictDetails
const counts={},lines=new Set(),links=[],variations=[]
let clues=0
for(const r of entries.values()){
  // The retained Look descriptions keep the native authoring frame.
  const z=r.zone==='stacksTenements'?{width:1672,height:941}:window.SERVANTS_ZONES[r.zone]
  const [w,h]=r.hit
  assert(z&&r.x>w/2&&r.x+w/2<z.width&&r.y>h/2&&r.y+h/2<z.height,r.detail)
  counts[r.kind]=(counts[r.kind]||0)+1
  assert(!lines.has(r.examine),r.detail);lines.add(r.examine)
  if(r.buildingId)assert(z.buildings.some(b=>b.id===r.buildingId))
  const setup=fixture({zone:r.zone})
  const near=setup.c
  assert(!inspect(fixture({zone:'elsewhere'}).c,r.detail))
  const [k,n,changed]=r.extra||[]
  function read(value){
    return inspect({...near,stat:key=>key===k?value:0,skill:key=>key===k?value:0},r.detail)
  }
  const before=JSON.stringify([setup.p.bag,setup.p.caps,setup.p.xpEarned,setup.p.clockMin])
  assert.equal(read(Math.abs(n)-Math.sign(n)),r.examine)
  if(r.extra){
    assert(stats[k]||k.length>2)
    assert(!lines.has(changed))
    if(r.clue==='*')assert(!near.book.sights?.[r.detail])
    assert.equal(read(Math.abs(n)),changed)
    assert.equal(read(Math.abs(n)),changed)
    lines.add(changed)
    variations.push([r.detail,k,n])
  }
  if(r.clue)clues++
  if(['*','+'].includes(r.clue)){
    const actions=[...life.rows.values()].filter(a=>a.sight===r.detail)
    assert.equal(actions.length,1,r.detail)
    const a=actions[0],t=build(a)
    delete t.c.book.sights
    assert(!t.can(a.id))
    t.c.book.sights=near.book.sights
    assert(t.can(a.id))
    const reload=fixture({raw:JSON.parse(JSON.stringify(t.p)),zone:t.zone})
    assert(reload.can(a.id))
    assert(reload.choose(a.id))
    assert(!reload.can(a.id))
    links.push([r.detail,a.id])
  }
  assert.equal(before,JSON.stringify([setup.p.bag,setup.p.caps,setup.p.xpEarned,setup.p.clockMin]))
}
for(const [tag,min] of Object.entries({furniture:30,machine:30,container:25,architecture:25,sign:20,remains:15,damage:15,quest:20,humor:20}))
  assert(counts[tag]>=min,tag)
assert.equal(places.size,13)
assert(entries.size>=200&&clues>=25&&links.length>=15&&variations.length>=40)
console.log('PASS Look',entries.size,counts,{clues,followups:links.length,changed:variations.length})
console.log(JSON.stringify({links,variations}))
const subjects=new Set(),speakers=new Set()
for(const a of life.rows.values())if(a.aside){
  const p=entries.get(a.sight)
  assert(!subjects.has(a.sight)&&p.conversation===a.who&&!p.clue)
  subjects.add(a.sight);speakers.add(a.who)
  const t=build(a)
  delete t.c.book.sights
  assert(!t.can(a.id))
  assert(!inspect({...t.c,zone:'elsewhere'},a.sight))
  assert(!t.can(a.id))
  assert(inspect({...t.c,zone:p.zone},a.sight))
  const re=fixture({raw:t.p,zone:t.zone})
  assert(re.can(a.id))
  assert(re.choose(a.id).success)
  assert.equal(re.p.caps,t.p.caps)
  assert.equal(re.p.xpEarned,t.p.xpEarned)
  assert(!re.can(a.id))
}
assert.equal(subjects.size,30)
console.log('PASS Scenery questions',subjects.size,'speakers',speakers.size)
