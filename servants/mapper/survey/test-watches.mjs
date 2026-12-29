import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {edition} from './edition.mjs'
import {staffPosts,workStep,watch} from '../frontier/districts/duty.mjs'
import {cityEdges,sections} from '../borders.mjs'

globalThis.window=globalThis
await import('../../data/npcs.js')
await import('../../data/zones.js')
const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'), stock=read('charter-'+kit.charterHash), patch=read('survey/bound')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const towns=edition(stock,reg,patch).maps
assert.deepEqual([359,360,719,720,959,960,1199,1200,1440].map(watch),[3,0,0,1,1,2,2,3,3])
const gaps=[]
for(const m of towns.filter(m=>['stacksTenements','outerCourtyard','vcDowntown','vcCouncil','vcVault8','vcMaintenance'].includes(m.district))){
  const s=W.compile(structuredClone(m),reg)
  const z={id:m.district,zoneActors:m.actors.map(p=>({...p,id:p.script}))}
  const gates=new Map(m.exits.map(e=>[towns.find(k=>k.id===e.to).district,s.at(W.hex(m,...e.cell))]))
  const exits=sections(s,cityEdges(m,[...gates.keys()].map(to=>({to})),gates))
  const edge=c=>exits.some(e=>e.hexes.some(([x,y])=>x===c.x&&y===c.y))
  staffPosts(z,{s,m})
  const staff=z.zoneActors.filter(t=>t.duty)
  assert.equal(staff.length,['stacksTenements','outerCourtyard'].includes(z.id)?3:1,z.id)
  const all=W.occupancy(s,z.zoneActors)
  const access=W.paths(s.start,{occupied:all})
  for(const e of exits)assert(e.tiles.some(c=>access.prev.has(c)),e.id)
  for(const a of staff){
    if(a.fieldSpec){
      assert.equal(a.fieldSpec.xp,0)
      assert.deepEqual(a.fieldSpec.loot,{})
    }
    const live={actors:()=>z.zoneActors,scene:s}
    const start=s.at(a)
    if(edge(start))gaps.push([a.id,'exit'])
    assert(!W.blocker(s.solids,a))
    // A person occupying the next station cannot be walked through.
    const [x,y]=a.duty.points[a.duty.shifts[0][1]]
    a._job={shift:0,index:1}
    assert.equal(workStep(a,live,480,{x,y},edge),null)
    assert.deepEqual([a.x,a.y],[start.x,start.y])
    let n=0
    for(const hour of [7,12,16,21,7]){
      a._job=null
      const path=a.duty.shifts[watch(hour*60)]
      for(const i of path){
        const [x,y]=a.duty.points[i]
        for(let k=0;k<15;k++){
          const to=workStep(a,live,hour*60,null,edge)
          if(!to)break
          const c=s.at({x:to[0],y:to[1]})
          assert(!edge(c)&&!s.trace(a,c,'move'))
          Object.assign(a,{x:c.x,y:c.y})
          n++
        }
        if(a.x!==x||a.y!==y){
          gaps.push([a.id,hour,[a.x,a.y],[x,y],edge({x,y})])
          break
        }
      }
    }
    console.log(a.id,n,'clear steps')
  }
}
assert.deepEqual(gaps,[])
