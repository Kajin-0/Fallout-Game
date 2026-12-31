// Run against an installed private kit. Redirect stdout to a private JSONL.
// Two independent tests per seed: a supported panel and a deliberate veto.
import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {groups,prepare,place,trialPoint} from './environment/library.mjs'
import {random} from './environment/shapes.mjs'

const read=n=>JSON.parse(fs.readFileSync(join(process.argv[2],n+'.json')))
const catalog=read('catalog')
catalog.pieces.push(...read('survey/pieces'))
const reg=W.prototypes(catalog),roll=random(227416)
function cell(map,p){const {col,row}=W.hexAt(map,p);return [col,row]}
function stats(map,parts,scene){
  let equal=0,pairs=0
  for(const [addr,id] of Object.entries(map.terrain)){
    const [u,v]=addr.split(',').map(Number)
    for(const k of [[u+1,v],[u,v+1]]){
      if(!map.terrain[k])continue
      pairs++;equal+=Number(id===map.terrain[k])
    }
  }
  return {equal,pairs,reachable:scene.cells.length,islands:scene.islands.length,
    blocks:parts.filter(o=>scene.ids.get(o.id).flags.move).length,
    sight:parts.filter(o=>scene.ids.get(o.id).flags.sight).length}
}
let failures=0,count=0
for(const d of groups){
  const m=read('survey/sites/survey-'+d.site).maps.find(a=>a.elevation===d.level)
  const make=prepare(reg,d.id,m)
  for(let k=0;k<24;k++){
    const seed=roll(65536)*65536+roll(65536),row={id:d.id,seed}
    try{
      const draft=make.bed(seed),plan=make.generate(seed)
      assert.deepEqual(plan,make.generate(seed))
      const point=trialPoint(reg,draft,make,plan)
      const pin=plan.objects[roll(plan.objects.length)]
      const hit=cell(draft,{x:point.x+pin.x,y:point.y+pin.y})
      const mode=['keep','route','spawn','exit','occupied','off-grid'][k%6]
      row.veto=mode
      const bad=structuredClone(draft)
      if(mode==='spawn')bad.spawn=hit
      if(mode==='exit')bad.exits=[{id:'protected',cell:hit}]
      if(mode==='occupied')bad.objects.push({...pin,id:'prior',x:point.x+pin.x,y:point.y+pin.y})
      const old=JSON.stringify(bad)
      try{
        place(bad,reg,plan,mode==='off-grid'?{x:0,y:0}:point,{[mode]:[hit]})
      }catch(e){row.refused=e.message}
      assert(row.refused,'Unsafe placement accepted')
      assert.equal(old,JSON.stringify(bad))
      const before=W.compilePlay(draft,reg)
      const {objects,tiles}=place(draft,reg,plan,point)
      const serialized=X.encode(draft,reg),restored=X.decode(serialized,reg)
      assert.equal(X.encode(restored,reg),serialized)
      const again=make.bed(seed)
      place(again,reg,make.generate(seed),point)
      assert.equal(X.encode(again,reg),serialized)
      const scene=W.compilePlay(restored,reg)
      assert(scene.start)
      const connected=new Set(scene.cells)
      assert(!before.cells.some(c=>{
        const p=scene.byHex.get([c.col,c.row].join())
        return p&&!connected.has(p)
      }))
      const pins=objects.map((o,i)=>{
        const e=scene.ids.get(o.id),a=W.describePlacement(o,reg,draft)
        assert.equal(a.solid,e.solid)
        assert.equal(a.sight,e.sight)
        assert.deepEqual(a.rect,e.rect)
        return [(o.x-point.x-84)/84-(o.y-point.y+5)/64,(o.y-point.y+5)/32,plan.evidence[i].art]
      })
      Object.assign(row,{pins,tiles:tiles.length,prior:before.cells.length,...stats(restored,objects,scene)})
    }catch(e){
      failures++
      row.error=e.message.slice(0,180)
    }
    console.log(JSON.stringify(row))
    count++
  }
}
console.error({count,failures})
if(failures)process.exitCode=1
