#!/usr/bin/env node
// Measured use and repeatability over actual regional content. All five inputs
// are in [0,1]. This triage tool never changes an approval or the live art.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as W from './world.mjs'
import {compose} from './frontier/world.mjs'
import {documents,registry,validate} from './project.mjs'
import {visitMaterials} from './edit-index.mjs'

export const weights={usage:.30,prominence:.25,defects:.20,structure:.15,reuse:.10}
const fixed=x=>+x.toFixed(5)
const clamp=x=>Math.min(1,Math.max(0,x))
function risk(p){
  const tags={
    'edge-cleanup':.33,'component':.18,'check-fringe':.08,'no-cast-shadow':.08,
    'baked-shadow':.08,'check-jambs':.19,'join-edges':.08,'door-clearance':.13,
    'fine-fragments':.24,'variant-in-old-sheet':.25,'roof-seams':.09,'mount-on-wall':.07
  }
  const base={A:0,B:.14,C:.45}[p.grade]
  return clamp((base??.14)+p.review.reduce((n,s)=>n+(tags[s]||0),0))
}
export function priority(root,base,measurements={}){
  validate(root,base)
  const reg=registry(base,root),ledger=new Map(),maps=documents(root)
  visitMaterials(root,reg,(id,where,slot)=>{
    // Avoid double counting a floor's relationship with a foundation or
    // an assembly definition. Count a fitted leaf in either door state.
    if(!['tile','leaf','object'].includes(slot))return
    const p=reg.get(id),o=where.obj
    if(p.legacyIssue)return
    if(!ledger.has(id))ledger.set(id,{p,uses:0,alternateTiles:0,places:new Set(),extent:0,landmarks:0,mechanical:0,solid:0})
    const line=ledger.get(id)
    line.uses++;line.places.add(where.map)
    if(where.flag)line.alternateTiles++
    const w=p.width,h=p.height||p.width*p.pixels[1]/p.pixels[0]
    line.extent+=w*h*(o?.scale??1)**2
    if(o?.landmark||o?.lamp)line.landmarks++
    if(o?.container||o?.action||o?.door||o?.lock)line.mechanical++
    if(o?.channels?.move??o?.solid??!!p.foot.length)line.solid++
  },{library:false})
  const max=Math.max(1,...[...ledger.values()].map(a=>a.uses))
  const rows=[]
  for(const v of ledger.values()){
    const {p,uses,places,landmarks,mechanical,extent,solid}=v
    const observed=measurements[p.id]
    if(observed!=null&&(!Number.isFinite(observed)||observed<0||observed>1))throw Error('Expected 0..1 score for '+p.id)
    const scores={
      usage:Math.log1p(uses)/Math.log1p(max),
      prominence:.78*clamp(Math.sqrt(extent/uses)/230)+.22*clamp((landmarks+mechanical*.5)/uses),
      defects:observed??risk(p),
      structure:p.layer==='walls'?1:p.layer==='roof'?.83:p.layer==='terrain'?.55:
        Math.max(.1,.72*solid/uses,.92*mechanical/uses),
      reuse:places.size/maps.length
    }
    const total=Object.entries(weights).reduce((n,[k,w])=>n+w*scores[k],0)
    rows.push({id:p.id,layer:p.layer,score:fixed(total),uses,alternateTiles:v.alternateTiles,maps:places.size,
      ...Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,fixed(v)])),
      observed:observed!=null,signals:p.review.filter(t=>t!=='local-only').join('|')})
  }
  return rows.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0))
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2)
  const [kit,n='75',custom]=args.filter(v=>v!=='--f05')
  if(!kit||!/^\d+$/.test(n)||+n>2000)throw Error('Use priority.mjs KIT [COUNT] [observations.json] [--f05]')
  const read=path=>JSON.parse(readFileSync(path,'utf8'))
  const reg=W.prototypes(read(resolve(kit,'catalog.json')))
  const root=compose(read(new URL('./dry-wells.json',import.meta.url)),reg)
  if(args.includes('--f05')){
    const {settlements}=await import('./frontier/districts/settlements.mjs')
    settlements(root,reg)
  }
  const ranked=priority(root,reg,custom?read(custom):{}).slice(0,+n)
  const keys=Object.keys(ranked[0]||{})
  console.log(keys.join(','))
  for(const v of ranked)console.log(keys.map(k=>v[k]).join(','))
}
