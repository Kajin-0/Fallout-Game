// The P10 registry pins content, including native invisible stops on furnishings.
// Distinguish square roof seats from the phase of the supporting hexes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {catalog} from '../cli.mjs'
import {context} from '../library.mjs'
import {planKey} from '../digest.mjs'
import {hash} from '../../gen01/stop.mjs'

export const held=new Set(['sfchina','sfdock','klatrap','gecksetl','vctycocl'])
export function seat(m,[u,v],i,j,cap=false){
  assert([i,j,u,v].every(Number.isInteger)&&(!cap||!(i%2||j%2)),'Off phase')
  const p=W.project(m,u+i/2,v+j/2)
  if(!cap){
    p.x+=21*(i&1)
    p.y+=16*(i&1)-5
    const h=W.hexAt(m,p)
    assert(h&&h.x===p.x&&h.y===p.y,'Missing native contact')
  }
  return p
}
export function outline(m,reg){
  const a=m.objects.filter(o=>reg.get(o.proto).layer==='roof')
  const x=Math.min(...a.map(o=>o.x)),y=Math.min(...a.map(o=>o.y))
  return hash(a.map(o=>[o.x-x,o.y-y].join()).sort()).slice(0,16)
}
export function measure(kit,file,validation=false){
  assert.equal(hash(readFileSync(file,'utf8')),
    '49b525e4c62a5dec0acc5bac9a1c7233afbb0780232b6d52e86160ff888fd781','Unsupported P10 revision')
  const ctx=context(kit),{reg}=ctx,records=catalog(file)
  const parts=new Map(),plans=[],shapes=[],samples=[],joins=new Map()
  assert.equal(records.length,99,'Expected P10')
  for(const d of records){
    const text=readFileSync(join(dirname(file),'projects',d.key+'.json'),'utf8')
    assert.equal(hash(text),d.sha,'Edited source')
    const m=JSON.parse(text).maps[0],key=planKey(m,reg)
    assert.equal(d.plan,key)
    plans.push(key)
    shapes.push(outline(m,reg))
    if(held.has(d.site)!==validation)continue
    const grid=new Map(),sample={ref:d.ref,key:d.key,walls:0,doors:0,caps:0,fittings:0,pins:m.survey.pins.length,labels:[]}
    samples.push(sample)
    const record=(name,o,i,j)=>{
      if(!parts.has(name))parts.set(name,[])
      parts.get(name).push({source:d.key,ref:d.ref,part:o.id||name,i,j,o})
      sample.labels.push(name)
    }
    for(const o of m.objects){
      const p=reg.get(o.proto),cap=p.layer==='roof'
      const [i,j]=W.unproject(m,o).map(v=>Math.round((v-38)*2))
      if(!o.fitting){
        const pos=seat(m,[38,38],i,j,cap)
        assert(o.x===pos.x&&o.y===pos.y,'Unmeasured register')
      }
      const name=o.door?o.proto:p.label
      record(name,o,i,j)
      if(cap){
        const proto=m.terrain[[38+i/2,38+j/2]]
        record(reg.get(proto).label,{proto},i,j)
      }else if(!o.fitting){
        if(!grid.has(String([i,j])))grid.set(String([i,j]),[])
        grid.get(String([i,j])).push(name)
      }
      sample[o.fitting?'fittings':cap?'caps':o.door?'doors':'walls']++
    }
    for(const h of m.survey.pins){
      const p=W.hex(m,...h),[i,j]=W.unproject(m,p).map(v=>Math.round((v-38)*2))
      const q=seat(m,[38,38],i,j)
      if(p.x===q.x&&p.y===q.y)grid.set(String([i,j]),[...(grid.get(String([i,j]))||[]),'#'])
    }
    for(const [pos,list] of grid){
      const [i,j]=pos.split(',').map(Number)
      for(const [x,y] of [[1,-1],[1,1],[1,0],[0,1],[0,0]]){
        for(const a of list)for(const b of grid.get(String([i+x,j+y]))||[]){
          if(!x&&!y&&a===b)continue
          const k=[a,b,x,y].join('/')
          if(!joins.has(k))joins.set(k,{a,b,x,y,example:d.key,i,j,n:0})
          joins.get(k).n++
        }
      }
    }
  }
  return {ctx,parts,plans,shapes,samples,joins}
}
