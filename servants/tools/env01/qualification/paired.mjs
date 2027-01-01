import {historical,closeout} from './seeds.mjs'
// Retain the P26 original windows and the actual saved AFTER, including
// aborted field strokes. No reference contacts or score data enter compose.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {plan,pair,name} from '../../../mapper/environment/plan.mjs'
import {surveyCell} from '../../../mapper/frontier/desert.mjs'
import {briefs,seed,setup,load,digest,save,prepare,after} from './field.mjs'
import {neighbours,adjacent,tv,change,within} from './score.mjs'
import {legs} from './legs.mjs'
import {clusterStudy,patches,clearings} from './spatial.mjs'
import {audit} from './audit.mjs'

const [kit,old,folder,prior,mode='check']=process.argv.slice(2)
assert(['check','preview','holdout','fresh'].includes(mode))
const write=(id,x)=>fs.writeFileSync(join(folder,id+'.json'),JSON.stringify(x))
const read=id=>load(join(folder,'raw',id+'.json'))
const roles=read('roles')
const set=await setup(kit,old),{reg}=set
const logs=load(join(prior,'manifest.json')),reference=load(join(prior,'measure.json'))
const rows=[],manifest=[]
const secondary=mode==='holdout'||mode==='fresh'
const seeds=mode==='fresh'?closeout:secondary?historical:[seed]
for(const [i,brief] of briefs.entries()){
  const log=logs[i],raw=read(brief[0]),id=log.name
  const base=prepare(set,brief,raw)
  const {core,cells,m,path}=base
  const p=plan(m,reg,m.landscapeInput),paint=new Set(m.landscapeInput.paint)
  assert.equal(log.seed,seed)
  assert.equal(digest(m),log.input)
  assert.deepEqual(log.path,path)
  const fixed=new Set([...cells].filter(k=>!paint.has(k)))
  for(const k of fixed)assert.equal(name(reg,m.terrain[k]),raw.floor[k])
  const cluster=clusterStudy(core)
  const survey=(pts,floor)=>({...neighbours(core,pts),all:adjacent(cells,floor),paint:adjacent(paint,floor),
    clearing:clearings(core,pts),pairs:cluster(pts),rim:patches(cells,paint,floor)})
  const frozen=({clearing,...v})=>v
  const original=survey(raw.nature.map(([h])=>surveyCell(h)).filter(x=>core.has(String(x))),raw.floor)
  assert.equal(original.clearing.count/core.size,original.open)
  assert.deepEqual(frozen(original),frozen(reference[i].original))
  const priorRoot=load(join(prior,'projects',id+'-after.json'))
  assert.equal(digest(priorRoot),log.hashes[1])
  function measure(doc,edits){
    const {parts,checks}=audit(base,doc,p,true,paint,reg,edits)
    for(const key of ['forbidden','unsupported','missing','collision','graph'])assert.deepEqual(checks[key],[],id+' '+key)
    if(edits)assert.deepEqual(checks.edits.failed,[])
    const map=doc.maps[0]
    const marks=parts.filter(o=>roles[name(reg,o.proto)])
    const pts=marks.map(o=>pair(W.hexAt(map,o))).filter(x=>core.has(String(x)))
    const floor=Object.fromEntries([...cells].map(k=>[k,name(reg,map.terrain[k])]))
    const values=survey(pts,floor)
    assert.equal(values.clearing.count/core.size,values.open)
    const delta={density:change(original.density,values.density),spacing:change(original.spacing,values.spacing),
      all:tv(original.all,values.all),paint:tv(original.paint,values.paint)}
    delta.rim=tv(original.rim,values.rim)
    const designs=map.landscape.groups.map(g=>g.design)
    const shapes=map.landscape.groups.map(g=>{
      const a=g.objects[0]
      return g.design+g.objects.map(o=>[o.x-a.x,o.y-a.y].join()).sort().join('/')
    })
    return {...checks,values,delta,outside:marks.length-pts.length,distinct:new Set(designs).size,
      repeated:shapes.length-new Set(shapes).size,
      pass:{density:within(delta.density,10),spacing:within(delta.spacing,10),all:within(delta.all,.10),paint:within(delta.paint,.10)}}
  }
  const previous=measure(priorRoot,false)
  assert.deepEqual(frozen(previous.values),frozen(reference[i].after.values))
  assert.deepEqual(priorRoot.maps[0].landscapeInput.paint,m.landscapeInput.paint)
  assert.deepEqual(priorRoot.maps[0].landscapeInput.routes,m.landscapeInput.routes)
  const priorGraph=W.compilePlay(priorRoot.maps[0],reg)
  for(const s of seeds){
    const result=after(set,base,s),doc=save(result.map,reg)
    const next=measure(doc,mode==='check')
    if(mode!=='preview'){
      const again=after(set,base,s)
      assert.equal(digest(again),digest(result))
      const restored=after(set,{...base,m:doc.maps[0]},s)
      assert.equal(digest(save(restored.map,reg)),digest(doc),'reapplication '+id)
      next.replay=true
    }
    const waypoints=legs(path,[priorGraph,W.compilePlay(doc.maps[0],reg)])
    const spots=waypoints.map(c=>{const {x,y}=W.hex(m,...c);return [x,y]})
    if(s===seed)assert.deepEqual(waypoints,log.waypoints)
    const trial={...log,waypoints,spots,seed:s,hashes:[digest(priorRoot),digest(doc)],stats:[log.stats[1],result.stats]}
    rows.push({name:id,seed:s,core:core.size,tiles:cells.size,paint:paint.size,fixed:fixed.size,
      fixedEdges:adjacent(fixed,raw.floor).n,anchors:m.objects.length,faces:p.faces.size,
      steps:path.length-1,original,before:previous,after:next,hashes:trial.hashes})
    console.log(id,s,original.n,previous.values.n,next.values.n,'NN',next.values.spacing?.toFixed(2),
      'TVD',next.delta.all?.toFixed(3),next.delta.paint?.toFixed(3),'repeat',next.repeated)
    if(!secondary){
      manifest.push(trial)
      write(id+'-before',priorRoot)
      write(id,{root:doc,log:trial})
    }
  }
}
if(!secondary)write('manifest',manifest)
write(mode==='check'?'measure':mode,rows)
