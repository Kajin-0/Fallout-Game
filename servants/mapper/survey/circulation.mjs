// Trace reachable passages in waves. A closed leaf may join two components
// only after an interaction hex on the near side is reachable. Never solve
// an actual story lock here. List those separately for scenario tests.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../world.mjs'
import {destination} from '../zone.mjs'
const read=k=>JSON.parse(readFileSync(join(process.argv[2],k+'.json')))
const patch=read('survey/bound'),catalog=read('catalog')
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(read('survey/pieces'))})
const cases=[],gated=[],errors=[]
const key=c=>[c.col,c.row].join()
for(const m of [...patch.pages,...patch.added]){
  const row={id:m.id,waves:[],doors:0,locks:[],exits:[],posts:[],targets:[],cutoffs:[]}
  cases.push(row)
  const start=performance.now()
  let scene,busy,foot
  for(;;){
    scene=W.compile(m,reg)
    busy=W.occupancy(scene,m.actors)
    foot=W.paths(scene.start,{occupied:busy})
    const step=scene.entries.filter(e=>e.o.door&&!e.o.door.open&&!e.o.door.locked&&
      W.approach(scene,destination(e),scene.start,busy,foot))
    row.waves.push([foot.prev.size,step.length])
    if(!step.length)break
    for(const {o} of step)o.door.open=true
    row.doors+=step.length
  }
  for(const e of scene.entries)if(e.o.door?.locked)row.locks.push(e.o.id)
  for(const e of m.exits){
    const c=scene.byHex.get(String(e.cell))
    if(!foot.prev.has(c))row.cutoffs.push('exit '+e.id)
    else row.exits.push([e.id,foot.cost.get(c)])
  }
  for(const a of m.actors){
    const c=W.approach(scene,a,scene.start,busy,foot)
    if(!c)row.cutoffs.push('actor '+a.id)
    else row.posts.push([a.id,key(c)])
  }
  for(const e of scene.groundObjects){
    const {o}=e
    if(!o.action&&!o.counter&&!o.detail&&!o.landmark&&!m.survey.readings?.includes(o.id)&&
        !((o.container||o.examine)&&!o.id.startsWith('survey-')))continue
    const c=W.approach(scene,destination(e),scene.start,busy,foot)
    if(!c)row.cutoffs.push('use '+o.id)
    else row.targets.push([o.id,key(c)])
  }
  if(row.cutoffs.length)(row.locks.length?gated:errors).push([m.id,row.cutoffs])
  row.ms=Math.round(performance.now()-start)
}
console.log(JSON.stringify({cases,gated,errors}))
assert.equal(errors.length,0,'Check the blocked, ungated paths in this audit')
