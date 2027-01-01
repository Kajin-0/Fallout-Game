// Compare circulation networks independently of floor colors and props.
// Here the core belongs to the stop itself. Never mix it with reference masks.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import * as W from '../../mapper/world.mjs'
import {key,name,plan,pair} from '../../mapper/environment/plan.mjs'
import {load} from '../env01/qualification/field.mjs'
import {neighbours} from '../env01/qualification/score.mjs'
import {clearings} from '../env01/qualification/spatial.mjs'
import {program,kit,scaffold,build,hash,ids} from './stop.mjs'

const [path,raw,...folders]=process.argv.slice(2)
const ctx=kit(path),roles=load(join(raw,'roles.json'))
const overlap=(a,b)=>[...a].filter(x=>b.has(x)).length/new Set([...a,...b]).size
for(const folder of folders){
  const rows=[],streets=new Map()
  for(const id of ids){
    const rec=load(join(folder,id+'-receipt.json'))
    if(!rec.ok)continue
    const {r,stats,report}=rec,recipe=program(r.seed,id)
    assert.deepEqual(recipe,r)
    const txt=readFileSync(join(folder,id+'.json'),'utf8')
    assert.equal(hash(txt),report.sha256)
    const map=JSON.parse(txt).maps[0]
    const frame=scaffold(ctx,r),shell=build(ctx,r,frame)
    const p=plan(shell.m,ctx.reg,shell.m.landscapeInput)
    const core=new Set([...p.cells.values()].filter(c=>c.core).map(c=>c.k))
    const contacts=map.objects.filter(o=>roles[name(ctx.reg,o.proto)])
      .map(o=>W.hexAt(map,o)).filter(c=>core.has(key(c))).map(pair)
    const [through,...branches]=map.landscapeInput.routes
    const trunk=new Set(through.map(String))
    const branch=new Set(branches.flat().map(String).filter(h=>!trunk.has(h)))
    streets.set(id,branch)
    const scene=W.compilePlay(map,ctx.reg)
    const stop=h=>scene.byHex.get(String(h))
    const {bay,receive,plot}=report.access.visits
    const occupied=new Set(frame.people.map(stop))
    const distance=(a,b)=>W.route(stop(a.pt),stop(b.pt),{occupied}).length
    const patterns=map.landscape.groups.map(g=>{
      const first=g.objects[0]
      return g.design+g.objects.map(o=>[o.x-first.x,o.y-first.y].join()).sort().join('/')
    })
    rows.push({seed:r.seed,id,kind:r.kind,sha256:report.sha256,door:r.door,stock:r.bay,plot:r.plot,
      truckToDoor:distance(bay,receive),truckToPlot:distance(bay,plot),branchHexes:branch.size,
      core:core.size,...neighbours(core,contacts),largest:clearings(core,contacts).largest,
      designs:new Set(map.landscape.groups.map(g=>g.design)).size,repeats:patterns.length-new Set(patterns).size,
      groups:stats.groups,members:stats.parts,veto:stats.veto,blocked:report.checks.lost})
  }
  for(const row of rows){
    row.overlap=Object.fromEntries([...streets].filter(([id])=>id!==row.id).map(([id,set])=>[id,overlap(streets.get(row.id),set)]))
    console.log(JSON.stringify(row))
  }
}
