// Read-only. No observations or scores go to the location planner.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import * as W from '../../mapper/world.mjs'
import {pair,name,plan} from '../../mapper/environment/plan.mjs'
import {surveyCell} from '../../mapper/frontier/desert.mjs'
import {brief,ids,program,kit,scaffold,build,hash} from './stop.mjs'
import {setup,load,prepare,after} from '../env01/qualification/field.mjs'
import {neighbours,adjacent,tv,change,within} from '../env01/qualification/score.mjs'
import {clusterStudy,patches,clearings} from '../env01/qualification/spatial.mjs'

const [kitRoot,old,rawDir,out,...folders]=process.argv.slice(2)
assert(folders.length)
const set=await setup(kitRoot,old),ctx=kit(kitRoot),{reg}=set
const roles=load(join(rawDir,'roles.json'))
const result=[]
for(const [site,land,card,profile] of [['desert3','desert','courier','road'],['geckjunk','works','copper','yard']]){
  const raw=load(join(rawDir,site+'.json'))
  set.sites[site]=load(join(kitRoot,'survey/sites/survey-'+site+'.json')).maps[0]
  const base=prepare(set,[site,site,raw.center,land,card,profile],raw)
  const {core,cells,m}=base,paint=new Set(m.landscapeInput.paint)
  const cluster=clusterStudy(core)
  const sample=(pts,floor)=>({...neighbours(core,pts),all:adjacent(cells,floor),paint:adjacent(paint,floor),
    clearing:clearings(core,pts),pairs:cluster(pts),rim:patches(cells,paint,floor)})
  const reference=sample(raw.nature.map(([h])=>surveyCell(h)).filter(c=>core.has(String(c))),raw.floor)
  const report={site,family:raw.family,sha:raw.sha,center:raw.center,core:core.size,tiles:cells.size,paint:paint.size,reference,rows:[]}
  function measure(id,seed,map,shift,free,objects){
    const [du,dv]=shift
    const move=k=>{const [u,v]=k.split(',').map(Number);return String([u+du,v+dv])}
    const origin=W.project(m,0,0),target=W.project(map,du,dv)
    const points=objects.filter(o=>roles[name(reg,o.proto)]).map(o=>pair(W.hexAt(m,{
      x:o.x-target.x+origin.x,y:o.y-target.y+origin.y
    }))).filter(c=>core.has(String(c)))
    const floor=Object.fromEntries([...cells].map(k=>[k,name(reg,map.terrain[move(k)])]))
    assert(Object.values(floor).every(Boolean),'Incomplete comparison window')
    const values=sample(points,floor)
    const shared=new Set([...paint].filter(k=>free.has(move(k))))
    const common=tv(adjacent(shared,raw.floor),adjacent(shared,floor))
    const delta={density:change(reference.density,values.density),spacing:change(reference.spacing,values.spacing),
      all:tv(reference.all,values.all),paint:tv(reference.paint,values.paint)}
    const pass=Object.fromEntries(Object.entries(delta).map(([k,v])=>[k,within(v,['all','paint'].includes(k)?.1:10)]))
    report.rows.push({id,seed,shift,values,delta,pass,common,commonTiles:shared.size,commonEdges:adjacent(shared,floor).n})
    console.log(site,id,seed,values.n,JSON.stringify(delta))
  }
  // Also isolate the inherited composer on the actual held-out foundation.
  for(const seed of [brief.master,...brief.unseen]){
    const {map}=after(set,base,seed)
    measure('composer',seed,map,[0,0],paint,map.objects.slice(m.objects.length))
  }
  // Same full hex mask, units, cameras and editable reference addresses.
  // A translated unrelated landscape is a context proxy only. Preserve
  // protected differences. Report the editable intersection separately.
  const [u,v]=W.tileAt(m,base.center)
  for(const folder of folders)for(const id of ids){
    const {r,report,ok}=load(join(folder,id+'-receipt.json'))
    if(!ok)continue
    assert.equal(hash(readFileSync(join(folder,id+'.json'),'utf8')),report.sha256)
    const map=load(join(folder,id+'.json')).maps[0]
    const recipe=program(r.seed,id)
    const fixed=build(ctx,recipe,scaffold(ctx,recipe)).m
    const p=plan(fixed,reg,fixed.landscapeInput)
    const free=new Set([...p.tiles].filter(([,t])=>t.paint).map(([k])=>k))
    measure(id,r.seed,map,[40-u,50-v],free,map.objects)
  }
  result.push(report)
}
writeFileSync(out,JSON.stringify(result),{flag:'wx',mode:0o600})
