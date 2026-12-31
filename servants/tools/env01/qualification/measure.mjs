import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {plan,key,pair,name} from '../../../mapper/environment/plan.mjs'
import {palette} from '../../../mapper/environment/soil.mjs'
import {checkGraph} from '../../../mapper/environment/compose.mjs'
import {accepts} from '../../../mapper/environment/edit.mjs'
import {surveyCell} from '../../../mapper/frontier/desert.mjs'
import {load,digest,setup,prepare,before,after,save,briefs} from './field.mjs'
import {neighbours,adjacent,tv,change,within} from './score.mjs'

const [kit,old,folder,out]=process.argv.slice(2)
const data=id=>load(join(folder,id+'.json'))
const set=await setup(kit,old),{reg}=set
const roles=data('raw/roles'),pick=palette(reg)
// Descriptive loose-kit proxy only. Loose floor names do not identify native EDG.
const loose=new Set(('blackened-bunchgrass cactus coal-spall cobble-bank crop-ears dried-corn dry-plant '+
  'green-bush green-reeds grey-tree pale-split-stone pink-silage-corn pointed rock rock-cairn '+
  'salt-bush sludge-stones stones thin-sweetcorn thorn').split(' '))
function edit(root,parts,tiles){
  const m=root.maps[0],all=digest(root)
  const failed=[]
  function trial(id,map){
    try{
      const doc={...root,maps:[map]}
      const opened=X.decode(X.encode(doc,reg),reg)
      assert.equal(digest(opened),digest(doc))
    }catch(err){failed.push([id,err.message])}
  }
  for(const o of parts)trial(o.id,{...m,objects:m.objects.filter(a=>a.id!==o.id)})
  for(const k of tiles){
    const id=m.terrain[k]===pick('edg5001')?pick('edg5000'):pick('edg5001')
    trial(k,{...m,terrain:{...m.terrain,[k]:id}})
  }
  assert.equal(digest(root),all)
  return {n:parts.length+tiles.size,failed}
}

function audit(base,root,p,modern,paint){
  const {m}=base,map=root.maps[0],scene=W.compilePlay(map,reg)
  for(const k of ['spawn','actors','exits','survey'])assert.deepEqual(map[k],m[k])
  assert.deepEqual(Object.keys(map.terrain),Object.keys(m.terrain))
  const parts=map.objects.filter(o=>!p.sc.ids.has(o.id))
  assert.deepEqual(map.objects.filter(o=>p.sc.ids.has(o.id)),m.objects)
  const forbidden=[],unsupported=[],collision=[],missing=[]
  const fresh=new Set(parts.map(o=>o.id))
  const changed=Object.keys(map.terrain).filter(k=>map.terrain[k]!==m.terrain[k])
  for(const k of changed)if(!paint.has(k))forbidden.push('floor '+k)
  for(const o of parts){
    const c=W.hexAt(map,o)
    const contacts=[c,...o.multiHex?W.neighbors(map,c):[]]
    if(contacts.some(a=>!p.cells.get(key(a))?.legal))forbidden.push(o.id)
    if(modern&&!accepts(map,reg,o,o.prefab))unsupported.push(o.id)
  }
  const graph=[]
  try{checkGraph(p,scene,m.landscapeInput)}catch(e){graph.push(e.message)}
  const path=base.path.map(pt=>scene.byHex.get(String(pt)))
  for(const [i,c] of path.entries())if(!c||i&&!path[i-1]?.near.includes(c))missing.push(i)
  // Compare both cells and directed transitions to the common bare shell.
  // A changed edge must be accounted for by a specific new move mask.
  let lost=0,cut=0
  const solid=scene.layers.move.filter(f=>fresh.has(f.id))
  for(const [k,c] of p.sc.byHex){
    const a=scene.byHex.get(k)
    if(!a){
      lost++
      if(p.cells.get(k).protected)forbidden.push('walk '+k)
      if(!W.blocker(solid,c))collision.push('cell '+k)
    }else for(const b of c.near){
      const d=scene.byHex.get(key(b))
      if(d&&!a.near.includes(d)){
        cut++
        if(!W.blocker(solid,c,b))collision.push('edge '+k+' '+key(b))
      }
    }
  }
  for(const [k,c] of scene.byHex){
    const a=p.sc.byHex.get(k)
    if(!a)collision.push('gained '+k)
    else for(const d of c.near)if(!a.near.some(t=>key(t)===key(d)))collision.push('gain edge '+k+' '+key(d))
  }
  return {parts,checks:{changed:changed.length,forbidden,unsupported,graph,missing,lost,cut,collision,
    groups:new Set(parts.map(o=>o.bundle).filter(Boolean)).size,parts:parts.length,
    edits:modern?edit(root,parts,paint):null}}
}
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
    const {parts,checks}=audit(base,root,p,j,paint)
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
