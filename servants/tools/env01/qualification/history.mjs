// Read-only historical AFTER documents. Never approximate them with a current rebake.
// Reconstruct the same outdoor mask, then add later diagnostics to the early samples.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {name,pair,plan} from '../../../mapper/environment/plan.mjs'
import {briefs,digest,load,prepare,seed,setup} from './field.mjs'
import {adjacent,neighbours,tv} from './score.mjs'
import {clearings,clusterStudy,patches} from './spatial.mjs'
import {audit} from './audit.mjs'
import {historical,closeout} from './seeds.mjs'

const [kit,old,folder,out,...dirs]=process.argv.slice(2)
assert.equal(dirs.length,4,'Supply P26 through P29 in order')
const phases=dirs.map(dir=>({dir,logs:load(join(dir,'manifest.json')),rows:load(join(dir,'measure.json'))}))
const set=await setup(kit,old),{reg}=set
const inputs=load(join(folder,'manifest.json')),current=load(join(folder,'measure.json'))
const roles=load(join(folder,'raw','roles.json'))
assert.equal(new Set([seed,...historical,...closeout]).size,15)
assert.equal(inputs.length,briefs.length)
const result=[]
for(const [i,brief] of briefs.entries()){
  const log=inputs[i],id=log.name
  const base=prepare(set,brief,load(join(folder,'raw',brief[0]+'.json')))
  const {core,cells,m}=base,paint=new Set(m.landscapeInput.paint)
  const p=plan(m,reg,m.landscapeInput),cluster=clusterStudy(core)
  assert.equal(digest(m),log.input)
  assert.deepEqual(base.path,log.path)
  assert.equal(log.seed,seed)
  const sample={name:id,original:current[i].original}
  for(const [j,{dir,logs,rows}] of phases.entries()){
    const ref=rows[i],entry=logs[i],arm='P'+(26+j)
    assert.equal(ref.name,id)
    for(const k of ['name','site','seed','input','center','path','spots','waypoints'])
      assert.deepEqual(entry[k],log[k],arm+' '+id+' '+k)
    for(const k of ['core','paint','tiles','steps','anchors','faces'])assert.equal(ref[k],current[i][k])
    for(const [k,v] of Object.entries(ref.original))assert.deepEqual(v,sample.original[k])
    const doc=load(join(dir,'projects',id+'-after.json')),map=doc.maps[0]
    assert.equal(digest(doc),entry.hashes[1])
    assert.deepEqual(map.landscapeInput,m.landscapeInput)
    const {parts,checks}=audit(base,doc,p,true,paint,reg,false)
    for(const k of ['forbidden','unsupported','graph','missing','collision'])assert.deepEqual(checks[k],[])
    assert.equal(parts.length,ref.after.parts)
    const pts=parts.filter(o=>roles[name(reg,o.proto)]).map(o=>pair(W.hexAt(map,o))).filter(x=>core.has(String(x)))
    const floor=Object.fromEntries([...cells].map(k=>[k,name(reg,map.terrain[k])]))
    const values={...neighbours(core,pts),all:adjacent(cells,floor),paint:adjacent(paint,floor),
      clearing:clearings(core,pts),pairs:cluster(pts),rim:patches(cells,paint,floor)}
    for(const [k,v] of Object.entries(ref.after.values))assert.deepEqual(v,values[k],arm+' '+id+' '+k)
    for(const k of ['all','paint'])assert.equal(tv(sample.original[k],values[k]),ref.after.delta[k])
    sample[arm]={...ref.after,values,sha256:entry.hashes[1]}
  }
  assert.equal(sample.P29.sha256,log.hashes[0])
  assert.equal(sample.P29.sha256,log.hashes[1])
  assert.deepEqual(current[i].after.values,sample.P29.values)
  sample.P30={...current[i].after,sha256:log.hashes[1]}
  result.push(sample)
  console.log(id,'verified P26–29 and identical P30',log.hashes[1])
}
fs.writeFileSync(out,JSON.stringify(result),{flag:'wx'})
