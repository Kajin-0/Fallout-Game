// Cross-check the pilot with the actual district data and script anchors.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as X from './project.mjs'
import * as P from './frontier/apron.mjs'
globalThis.window=globalThis
await import('../data/zones.js')
await import('../data/npcs.js')
const reg=W.prototypes(JSON.parse(fs.readFileSync(process.argv[2]+'/catalog.json')))
const p=P.apronProject(reg)
const draft=P.pilotDraft(X.decode(X.encode(p,reg),reg),reg)
const {errors}=X.audit(p,reg)
assert.deepEqual(errors,[])
let edges=0,arrivals=0
for(const [i,m] of draft.entries()){
  const g=W.compile(m,reg),id=P.districts[i],z=SERVANTS_ZONES[id]
  assert.deepEqual([m.width,m.height,m.hexY],[z.width,z.height,z.gridYStart])
  assert(g.start&&g.cells.length>200)
  assert(!g.islands.length)
  P.clearance(g,z,i,SERVANTS_NPCS)
  for(const c of g.cells)for(const n of c.near){
    assert(n.near.includes(c)&&!g.trace(c,n,'move'))
    edges++
  }
  for(const area of Object.values(SERVANTS_ZONES))for(const e of area.exits||[])if(e.to===id){
    const [x,y]=e.spawn||z.start
    assert(g.cells.some(c=>Math.hypot(c.x-x,(c.y-y)*1.4)<46),e.id)
    arrivals++
  }
  if(i===1){
    for(const [key,room] of [['barracksServant','barracks'],['fieldClerk','field']]){
      const a=z.zoneActors.find(a=>a.id===key)
      assert.equal(g.roofCells.get(W.address(m,a)),room)
    }
  }
  console.log('PASS',id,g.cells.length,'connected hexes, work shifts, anchors and entrances')
}
assert(arrivals>=5&&edges>4000)
console.log('PASS',edges,'directed crossings and',arrivals,'incoming links')
const broken=structuredClone(p)
broken.maps[0].objects.find(o=>o.id==='chain').x++
assert.throws(()=>P.pilotDraft(broken,reg),/chain/)
assert.throws(()=>P.clearance({...W.compile(draft[1],reg),cells:[]},SERVANTS_ZONES.outerCourtyard,1,SERVANTS_NPCS),/approach/)
console.log('PASS moved plot contacts and blocked arrivals rejected')
