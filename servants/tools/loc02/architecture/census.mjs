/** Development census. Projects, renders and detailed measurements are private.
 * No reference dimensions are fed back into design selection. */
import assert from 'node:assert/strict'
import {dirname,join} from 'node:path'
import {readFileSync} from 'node:fs'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {partition,sides} from '../../gen02/scan.mjs'
import {catalog} from '../../gen02/cli.mjs'
import {purposes} from '../../../mapper/loc02/programs.mjs'
import {sha} from '../inputs.mjs'
import {supports,standalone} from './parcel.mjs'

export function mask(points){
  assert(points.length)
  const versions=[]
  for(const x of [-1,1])for(const y of [-1,1])for(const swap of [false,true]){
    const v=points.map(([a,b])=>swap?[b*x,a*y]:[a*x,b*y])
    const l=Math.min(...v.map(c=>c[0])),t=Math.min(...v.map(c=>c[1]))
    versions.push([...new Set(v.map(([a,b])=>[a-l,b-t].join()))].sort().join('/'))
  }
  return sha(versions.sort()[0]).slice(0,20)
}
// Canonical rooted graph. Keep the exterior as root and ignore repeated
// doors to the same room. Only permute equal root-distance / degree classes.
export function graph(root,neighbors){
  const layers=new Map([[root,0]])
  for(const [u,d]of layers)for(const v of neighbors[u])if(!layers.has(v))layers.set(v,d+1)
  assert.equal(layers.size,neighbors.length,'Isolated partition')
  const tag=i=>layers.get(i)*64+neighbors[i].size
  const order=[...layers.keys()].sort((a,b)=>tag(a)-tag(b))
  const twins=(u,v)=>order.every(n=>n===u||n===v||neighbors[u].has(n)===neighbors[v].has(n))
  let best
  const visit=(chosen,rest)=>{
    if(!rest.length){
      const s=chosen.map((v,i)=>chosen.slice(i+1).map(w=>Number(neighbors[v].has(w))).join('')).join('/')
      if(best===undefined||best>s)best=s
      return
    }
    const tried=[]
    for(const n of rest){
      if(tag(n)!==tag(rest[0]))break
      if(tried.some(j=>twins(j,n)))continue
      tried.push(n)
      visit([...chosen,n],rest.filter(j=>j!==n))
    }
  }
  visit([],order)
  return best
}
export function signature(m,reg,purpose){
  const sc=W.compilePlay(m,reg)
  const {labels,sizes}=partition(sc)
  const ns=sizes.map(()=>new Set())
  const leaves=m.objects.filter(o=>o.door)
  for(const o of leaves){
    const ends=[...sides(sc,labels,o).keys()]
    assert.equal(ends.length,2,'Mismatched door witnesses')
    const [a,b]=ends
    ns[a].add(b);ns[b].add(a)
  }
  const net=graph(labels.get(sc.start),ns)
  const roof=m.objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>W.tileAt(m,o))
  const walls=m.objects.filter(o=>reg.get(o.proto).layer==='walls')
  const bare=walls.map(o=>W.unproject(m,o).map(v=>Math.round(2*v)))
  const shape=roof.length?'r-'+mask(roof):'w-'+mask(bare)
  const layout=sha([shape,net]).slice(0,20)
  return {shape,layout,net,program:sha([layout,purpose]).slice(0,20),purpose,
    roof:roof.length,walls:walls.length,doors:leaves.length,regions:sizes.length-1,
    fittings:m.objects.filter(o=>o.fitting).length}
}
export function earlier(ctx){
  const lib=supports(ctx),records=catalog(ctx.library)
  return records.map(d=>{
    const path=join(dirname(ctx.library),'projects',d.key+'.json')
    const data=readFileSync(path,'utf8')
    const {maps:[m]}=X.decode(data,lib.ctx.reg)
    assert.equal(sha(data),d.sha)
    const sig=signature(m,ctx.reg,d.role)
    assert.equal(sig.regions,d.proof.rooms)
    return {family:'gen02',ref:d.ref,key:d.key,...sig}
  })
}
export function* proposals(){
  for(const [i,purpose] of purposes.entries())for(let n=0;n<20;n++)
    yield {version:2,recipe:'parcel/build',purpose,seed:280100+100*i+n,time:'day'}
}
export function qualify(ctx,spec){
  const start=performance.now()
  let result
  try{result=standalone(ctx,spec)}catch(e){
    if(!e.attempts)throw e
    return {row:{...spec,accepted:false,attempts:e.attempts,ms:Math.round(performance.now()-start)}}
  }
  const ms=Math.round(performance.now()-start)
  const {text,manifest:{unit:u,check,attempts},sha256}=result
  const reopened=X.decode(text,ctx.reg)
  const sig=signature(reopened.maps[0],ctx.reg,spec.purpose)
  return {row:{...sig,seed:spec.seed,form:u.d.form,accepted:true,attempts,ms,sha256,
    staff:check.restricted,locks:u.locks.length,contacts:check.contacts,joins:check.hardware[0],
    warnings:result.report.warnings.length},result}
}
