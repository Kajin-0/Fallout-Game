// Run with a privately prepared M01 kit. No actor movement or campaign grants.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {clearance} from '../frontier/apron.mjs'
import {serviceWard} from './intake.mjs'
import {leafStep} from '../render.mjs'

globalThis.window=globalThis
await import('../../data/npcs.js')
await import('../../data/zones.js')
const kit=process.argv[2]
const read=name=>JSON.parse(readFileSync(join(kit,name)))
const reg=W.prototypes(read('catalog.json'))
const stock=read(readdirSync(kit).find(k=>/^charter-.*\.json$/.test(k)))
const affected=[]
for(const original of stock.maps){
  const source=JSON.stringify(original)
  const m=serviceWard(original,reg)
  assert.equal(JSON.stringify(original),source)
  if(m===original)continue
  affected.push(m.district)
  W.validate(m,reg)
  const scene=W.compile(m,reg)
  const binding=map=>map.objects.filter(o=>o.counter||o.detail)
    .map(o=>[o.counter||o.detail,o.id]).sort()
  assert.deepEqual(binding(m),binding(original))
  assert.deepEqual(m.exits,original.exits)
  assert.deepEqual(m.actors,original.actors)
  for(const c of [...m.actors,...m.exits.map(e=>W.hex(m,...e.cell))])
    assert(scene.cells.includes(scene.at(c)),m.id+' clearance '+c.x+','+c.y)
  if(m.district==='processingGate')clearance(scene,SERVANTS_ZONES.processingGate,0,SERVANTS_NPCS)
}
assert.deepEqual(affected.sort(),['processingAnnex','processingGate','stacksTenements'])
assert(!SERVANTS_NPCS.stations.some(a=>a.skin==='Vault'))
assert.equal(SERVANTS_ZONES.outerCourtyard.zoneActors.find(a=>a.id==='fieldClerk').skin,'Peasant')
for(const [start,goal] of [[0,7],[7,0],[3,0],[4,7]]){
  const transition={now:12,start,goal,leaf:{rate:10}}
  for(let i=0;i<=Math.abs(goal-start);i++){
    const expected=start+Math.sign(goal-start)*i
    for(const ms of [0,99])assert.equal(leafStep(transition,12+100*i+ms),expected)
  }
  assert.equal(leafStep(transition,2000),goal)
}
console.log('Ward geometry, bindings, approaches, cast and reversible door timing passed')

// On a door toggle compare every node, including islands behind other
// closed doors, with an independent full load of that exact map state.
const catalog=read('catalog.json')
const survey=W.prototypes({...catalog,pieces:[...catalog.pieces,...read('survey/pieces.json')]})
const tile=c=>c.col+','+c.row
for(const map of read('survey/bound.json').pages){
  if(!['outerCourtyard','vcDowntown','vcCouncil','vcVault8'].includes(map.district))continue
  // Independent source-index oracle. Y increases in rows of 200
  // while rendered X reverses the source columns.
  for(let tile=0;tile<40000;tile++){
    const x=tile%200,y=Math.floor(tile/200),east=199-x
    const i=Math.floor(east/2)
    const pin={x:411+126*i+84*(east%2)+42*y,y:3584+32*(y-i)}
    assert.equal(W.roomAddress(map,pin),[99-Math.floor(x/2),Math.floor(y/2)].join())
  }
  let current=W.compile(map,survey),checked=0
  for(const o of map.objects){
    if(!o.door)continue
    if(o.door.locked){
      assert.throws(()=>W.changeDoor(current,o.id,true),/Locked/)
      continue
    }
    for(const open of [!o.door.open,o.door.open]){
      const before=current
      current=W.changeDoor(current,o.id,open)
      const full=W.compile(map,survey)
      assert.deepEqual(current.cells.map(tile),full.cells.map(tile))
      assert.equal(current.byHex.size,full.byHex.size)
      for(const [k,c] of current.byHex){
        if(before.byHex.has(k))assert.equal(c,before.byHex.get(k))
        assert.deepEqual(c.near.map(tile),full.byHex.get(k).near.map(tile))
      }
      for(const channel of ['shot','move','sight','interact']){
        const shape=s=>s.layers[channel].filter(f=>f.id===o.id).map(f=>f.poly)
        assert.deepEqual(shape(current),shape(full))
      }
      checked++
    }
  }
  assert(checked>0)
  console.log(map.district,checked,'toggle graphs identical to full load')
}
