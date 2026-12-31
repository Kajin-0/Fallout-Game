import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {key} from '../../../mapper/environment/plan.mjs'
import {palette} from '../../../mapper/environment/soil.mjs'
import {checkGraph} from '../../../mapper/environment/compose.mjs'
import {accepts} from '../../../mapper/environment/edit.mjs'
import {digest} from './field.mjs'
function edit(root,parts,tiles,reg){
  const pick=palette(reg)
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

export function audit(base,root,p,modern,paint,reg,edits=modern){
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
    edits:edits?edit(root,parts,paint,reg):null}}
}
