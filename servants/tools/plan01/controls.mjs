import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../mapper/world.mjs'
import {measure} from '../gen02/modular/native.mjs'
import {build,draw} from '../gen02/modular/build.mjs'
import {partition,sides} from '../gen02/scan.mjs'

export function census(m,reg){
  const sc=W.compilePlay(m,reg),{labels,sizes}=partition(sc)
  const street=labels.get(sc.start),edges=[],degree=sizes.map(()=>new Set())
  for(const door of m.objects.filter(o=>o.door)){
    const ends=[...sides(sc,labels,door).keys()]
    assert.equal(ends.length,2)
    const [a,b]=ends
    degree[a].add(b)
    degree[b].add(a)
    edges.push(ends)
  }
  const internal=degree.filter((_,i)=>i!==street)
  return {street,rooms:internal.length,edges,degree:internal.map(d=>d.size),
    branch:internal.some(d=>d.size>=3),internalBranch:internal.some(d=>d.size-d.has(street)>=3)}
}

const [kit,library,legacy]=process.argv.slice(2)
const file=join(library,'manifest.json'),lib=measure(kit,file),reg=lib.ctx.reg
const p10=[],p15=[]
for(const r of JSON.parse(read(file)).manifest){
  if(!r.accepted||!r.proof.rooms)continue
  const m=JSON.parse(read(join(library,'projects',r.key+'.json'))).maps[0]
  const a=census(m,reg)
  assert.equal(a.rooms,r.proof.rooms)
  p10.push({ref:r.ref,key:r.key,...a})
}
for(const brief of ['home','shop','workshop','compound'])for(const seed of [271501,271502,271509]){
  const id=brief+'-'+seed
  const {text,root}=build(lib,draw(brief,seed))
  assert.deepEqual(JSON.parse(text),JSON.parse(read(join(legacy,id,'project.json'))),'Replay failed '+id)
  const m=root.maps[0],a=census(m,reg)
  assert(!a.branch&&a.edges.length===a.rooms&&a.degree.filter(x=>x===1).length===1)
  p15.push({id,...a,caps:m.objects.filter(o=>reg.get(o.proto).layer==='roof').length,
    fits:m.objects.filter(o=>o.fitting).length})
}
console.log(JSON.stringify({p10,p15}))
