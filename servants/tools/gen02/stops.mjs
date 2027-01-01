// Opt-in demonstration. No navigation cuts, floor edits or trigger changes.
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {lattice} from '../../mapper/survey/grid.mjs'
import {audit} from './edges.mjs'
import {pathToFileURL} from 'node:url'

// Erode the actual street mask by a screen rectangle. Use the rim of the
// rejected region as a six-neighbour barrier for the existing flood fill.
// Leave room for approach extensions and test the result against the target views.
export function stops(map,halfX,halfY){
  assert(map.roadGrids===1&&map.streetBounds&&map.survey&&!map.survey.source&&
    !map.survey.scroll?.length&&halfX>0&&halfY>0,'Expected an unguided detached street')
  const floor=lattice(map,[]).floor
  const valid=new Map(),rim=new Map()
  const [l,t,r,b]=map.streetBounds
  for(const [key,pair] of floor){
    const {x,y}=W.hex(map,...pair)
    if([-halfX,halfX].every(dx=>[-halfY,halfY].every(dy=>{
      const [u,v]=W.tileAt(map,{x:x+dx,y:y+dy})
      return u>=l&&u<=r&&v>=t&&v<=b
    })))valid.set(key,pair)
  }
  assert(valid.size,'No camera room')
  for(const [i,j] of valid.values()){
    const h=i+(j&1)
    for(const k of [[i-1,j],[i+1,j],[h-1,j-1],[h,j-1],[h-1,j+1],[h,j+1]])
      if(!valid.has(String(k)))rim.set(String(k),k)
  }
  return [...rim.values()]
}

export function example(root,reg){
  assert(!root.m01&&!root.charter&&!root.edition)
  const copy=structuredClone(root)
  for(const map of copy.maps){
    const graph=()=>W.compilePlay(map,reg).allCells.map(c=>[c.col,c.row,c.near.length])
    const before=graph()
    map.survey.scroll=stops(map,312,180)
    assert.deepEqual(graph(),before)
  }
  return copy
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  audit(...process.argv.slice(2,6),example)
