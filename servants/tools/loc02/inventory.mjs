// Source survey/control audit. Prints measurements only. Run outside gameplay.
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {capabilities,specification} from '../../mapper/location-spec.mjs'
const [kit,folder,controls]=process.argv.slice(2)
const read=(...f)=>JSON.parse(readFileSync(join(...f)))
const base=read(kit,'catalog.json'),survey=read(kit,'survey/pieces.json')
const registry=W.prototypes({...base,pieces:[...base.pieces,...survey]})
const count=(a,key)=>Object.fromEntries(Object.entries(Object.groupBy(a,key)).map(([k,v])=>[k,v.length]))
const stats={pieces:base.pieces.length,survey:survey.length,coats:survey.filter(a=>a.extra).length,
  layers:count(survey,a=>a.layer),v1:capabilities.length,binding:{},projects:[],islands:[]}
const inc=(k,n=1)=>{stats.binding[k]=(stats.binding[k]||0)+n}
for(const dir of readdirSync(folder).sort()){
  const record=read(folder,dir,'build.json')
  for(const item of record.projects){
    const doc=read(folder,dir,item.file)
    if(dir.startsWith('site-')){
      assert.deepEqual(doc,read(controls,dir.slice(5)+'-day-271501.json'))
    }
    const actions=[]
    for(const map of doc.maps){
      for(const o of map.objects){
        for(const k of ['door','lamp','action','container','fitting','station','entrySide','group','bounds'])
          if(o[k])inc(k)
        if(o.action)actions.push(typeof o.action==='string'?o.action:o.action.kind??'descriptor')
      }
      inc('actors',(map.actors||[]).length)
      inc('exits',(map.exits||[]).length)
      if(item.warnings){
        const scene=W.compile(X.unlocked(map),X.registry(registry,doc))
        for(const c of scene.islands){
          const near=map.objects.filter(o=>W.hexDistance(c,o)<3).map(o=>o.id)
          stats.islands.push({id:map.id,address:[c.col,c.row],degree:c.near.length,near,
            roof:scene.roofCells.get(W.address(map,c))||null})
        }
      }
    }
    stats.projects.push({dir,id:doc.id,objects:doc.maps.reduce((s,m)=>s+m.objects.length,0),actions:count(actions,k=>k)})
  }
}
for(const recipe of ['city/mine','native/inn','town/mine','highway/stores'])
  assert.throws(()=>specification({version:1,recipe,seed:271101}))
assert.throws(()=>specification({version:1,recipe:'site/rock',seed:271101,population:38}))
console.log(JSON.stringify(stats,null,2))
