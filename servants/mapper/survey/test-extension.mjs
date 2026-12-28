// Private installation check. No layouts, art or records travel with the test.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {edition} from './edition.mjs'
import {cameraFence} from './camera.mjs'
import {signature,hamletRoads,southernRoads,adoptSurvey} from '../frontier/explore.mjs'
import * as W from '../world.mjs'
import {destination} from '../zone.mjs'

const data=f=>JSON.parse(readFileSync(join(process.argv[2],f+'.json')))
const patch=data('survey/bound'), catalog=data('catalog')
const stock=data('charter-'+catalog.charterHash)
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(data('survey/pieces'))})
const root=edition(stock,reg,patch)
assert.equal(signature(stock.routes),hamletRoads)
assert.equal(signature(root.routes),southernRoads)
assert.deepEqual(root.routes.links,stock.routes.links)
assert(Object.keys(patch.stops).length>0)
const sites=Object.entries(root.routes.sites)
const report={trailheads:0,extensions:patch.added.length,exits:0,gated:0,
  scoped:0,reachable:0,unavailable:[],offscreen:[],badInputs:0}
for(const [id,s] of Object.entries(patch.stops)){
  assert(!stock.routes.sites[id])
  assert(s.hidden&&s.find)
  assert(!sites.some(([k,v])=>k!==id&&s.x===v.x&&s.y===v.y))
  const region=root.maps.filter(m=>m.site===id)
  assert(region.length>0&&region.every(m=>m.survey))
  assert(region.some(m=>m.id===s.map&&!m.inland))
  report.trailheads++
}
for(const [k,s] of Object.entries(stock.routes.sites))assert.deepEqual(root.routes.sites[k],s)
const r={survey:{plate:hamletRoads,seed:67},trip:{walk:{elapsed:72}}}
const old=structuredClone(r)
adoptSurvey(r,root)
old.survey.plate=southernRoads
assert.deepEqual(r,old)
adoptSurvey(r,root)
assert.deepEqual(r,old)
adoptSurvey(r,stock)
assert.deepEqual(r,old)
const untrusted={survey:{plate:44}}
adoptSurvey(untrusted,root)
assert.equal(untrusted.survey.plate,44)
const id=Object.keys(patch.stops)[0]
for(const bad of [{hidden:false},{find:false},{map:'missing'}]){
  assert.throws(()=>edition(stock,reg,{...patch,stops:{...patch.stops,[id]:{...patch.stops[id],...bad}}}),/trailhead/)
  report.badInputs++
}
const changed=new Set(patch.added.map(x=>x.id))
for(const m of root.maps)if(m.survey){
  for(const e of m.exits){
    const dest=root.maps.find(t=>t.id===e.to)
    assert(dest,e.to)
    if(changed.has(m.id)||changed.has(e.to)){
      assert.equal(dest.site,m.site)
      const back=dest.exits.find(t=>t.id===e.target)
      assert(back&&back.to===m.id&&back.target===e.id)
      assert(e.minutes>0)
    }
    if(e.when)report.gated++
    report.exits++
  }
  // Panning without the actor may stop before distant cupboards. Check
  // the actual use hex and the actor-aware Home view separately.
  const fence=cameraFence(m)
  if(!fence)continue
  const edge=m.objects.filter(o=>{
    if(!o.container&&!o.door)return false
    const p=fence(o.x,o.y,1200,700)
    return Math.abs(p.x-o.x)>490||Math.abs(p.y-o.y)>223
  })
  if(!edge.length)continue
  report.scoped+=edge.length
  let scene,held,path
  const copy=structuredClone(m)
  for(;;){
    scene=W.compile(copy,reg)
    held=W.occupancy(scene,copy.actors)
    path=W.paths(scene.start,{occupied:held})
    const doors=scene.entries.filter(e=>e.o.door&&!e.o.door.open&&!e.o.door.locked&&
      W.approach(scene,destination(e),scene.start,held,path))
    if(!doors.length)break
    for(const {o} of doors)o.door.open=true
  }
  for(const o of edge){
    const c=W.approach(scene,destination(scene.ids.get(o.id)),scene.start,held,path)
    if(!c){report.unavailable.push([m.id,o.id]);continue}
    report.reachable++
    for(const [w,h] of [[1200,700],[1672,820]]){
      const p=fence(c.x,c.y,w,h,c)
      if(Math.abs(p.x-o.x)>w/2-24||Math.abs(p.y-o.y+52)>h/2-24)
        report.offscreen.push([m.id,o.id,w,h])
    }
  }
}
console.log(JSON.stringify(report))
assert.deepEqual(report.offscreen,[])

