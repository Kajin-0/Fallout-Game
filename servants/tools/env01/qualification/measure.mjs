import {audit} from './audit.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {plan,key,pair,name} from '../../../mapper/environment/plan.mjs'
import {surveyCell} from '../../../mapper/frontier/desert.mjs'
import {load,digest,setup,prepare,before,after,save,briefs} from './field.mjs'
import {neighbours,adjacent,tv,change,within} from './score.mjs'

const [kit,old,folder,out]=process.argv.slice(2)
const data=id=>load(join(folder,id+'.json'))
const set=await setup(kit,old),{reg}=set
const roles=data('raw/roles')
// Descriptive loose-kit proxy only. Loose floor names do not identify native EDG.
const loose=new Set(('blackened-bunchgrass cactus coal-spall cobble-bank crop-ears dried-corn dry-plant '+
  'green-bush green-reeds grey-tree pale-split-stone pink-silage-corn pointed rock rock-cairn '+
  'salt-bush sludge-stones stones thin-sweetcorn thorn').split(' '))
const rows=[]
for(const [i,log] of data('manifest').entries()){
  const raw=data('raw/'+log.site),base=prepare(set,briefs[i],raw)
  const {core,cells,m}=base,p=plan(m,reg,m.landscapeInput),paint=new Set(m.landscapeInput.paint)
  assert.equal(digest(m),log.input)
  const points=raw.nature.map(([h])=>surveyCell(h)).filter(a=>core.has(String(a)))
  const survey=(pts,floor)=>({...neighbours(core,pts),all:adjacent(cells,floor),paint:adjacent(paint,floor)})
  const original=survey(points,raw.floor)
  const arms=[before,after].map((fn,j)=>{
    const root=j?data(log.name).root:data(log.name+'-before')
    assert.equal(digest(root),log.hashes[j])
    const next=fn(set,base)
    const replay=digest(save(next.map,reg))===log.hashes[j]&&digest(next.stats)===digest(log.stats[j])
    const {parts,checks}=audit(base,root,p,j,paint,reg)
    const map=root.maps[0]
    const marks=parts.filter(o=>j?roles[name(reg,o.proto)]:loose.has(o.proto))
    const pts=marks.map(o=>pair(W.hexAt(map,o))).filter(a=>core.has(String(a)))
    const floor=Object.fromEntries([...cells].map(k=>{
      const id=map.terrain[k]
      return [k,reg.get(id).survey?name(reg,id):'kit-'+id]
    }))
    const values=survey(pts,floor)
    const delta={density:change(original.density,values.density),spacing:change(original.spacing,values.spacing),
      all:tv(original.all,values.all),paint:tv(original.paint,values.paint)}
    return {replay,...checks,values,delta,outside:marks.length-pts.length,
      pass:{density:within(delta.density,10),spacing:within(delta.spacing,10),all:within(delta.all,.10),
        paint:within(delta.paint,.10)}}
  })
  const row={name:log.name,core:core.size,tiles:cells.size,paint:paint.size,anchors:m.objects.length,
    faces:p.faces.size,steps:base.path.length-1,original,before:arms[0],after:arms[1]}
  rows.push(row)
  const a=row.after
  console.log(log.name,original.n,row.before.values.n,a.values.n,a.edits.n,a.edits.failed.length,
    a.replay,a.forbidden.length,a.unsupported.length,a.graph,a.missing,a.lost,a.collision.length,a.delta)
  fs.writeFileSync(out,JSON.stringify(rows,null,2))
}
