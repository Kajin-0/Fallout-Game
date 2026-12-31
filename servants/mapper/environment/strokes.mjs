// Floor addresses are signed U,V. Keep brush radii in floor intervals,
// independent of canvas zoom. Distance to the union of segments gives one
// continuous footprint, even at reversals and round joins.
import * as W from '../world.mjs'
import {area} from '../construction.mjs'
import {ensure} from '../project.mjs'
import {print,palette,noise,smooth} from './soil.mjs'
import {name} from './plan.mjs'

export const polygon=tool=>tool==='fill'||tool==='region'
export const line=tool=>tool==='path'||tool==='transition'
export function distance(points,u,v){
  let d=Infinity,side=0
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i],[c,f]=points[i+1]||points[i]
    const x=c-a,y=f-b,dx=u-a,dy=v-b
    const h=Math.max(0,Math.min(1,(x*dx+y*dy)/(x*x+y*y||1)))
    const r=Math.hypot(dx-h*x,dy-h*y)
    if(r<d){d=r;side=Math.sign(x*dy-y*dx)}
  }
  return {d,side}
}
export function selection(map,{tool,points,size=3}){
  ensure(Array.isArray(points)&&points.length>0&&points.length<=256&&points.every(p=>
    Array.isArray(p)&&p.length===2&&p.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<2048)),'Choose up to 256 floor points.')
  ensure(Number.isInteger(size)&&size>=1&&size<=10,'Radius must be 1–10.')
  if(polygon(tool)){
    ensure(points.length>=3,'Pick at least three corners.')
    return new Set(area(map,'polygon',points.map(p=>W.project(map,...p))).keys())
  }
  if(line(tool))ensure(new Set(points.map(String)).size>1,'Choose two different points.')
  const keys=new Set()
  for(const k of Object.keys(map.terrain)){
    if(distance(points,...k.split(',').map(Number)).d<=size)keys.add(k)
  }
  return keys
}

// A single decision per shared vertex drives both neighbors. The outer
// edge reads surviving soil. No rotation, new texture or off-mask writes.
export function paint(map,reg,p,{tool,points,size,material,seed}){
  const pick=palette(reg),bits=new Map(),before={...map.terrain}
  function rough(i,j){
    const k=i+','+j
    if(bits.has(k))return bits.get(k)
    const fixed=[[i,j],[i-1,j],[i,j-1],[i-1,j-1]].filter(a=>!p.tiles.get(String(a))?.paint)
      .map(a=>name(reg,before[a])).filter(a=>/^edg[45]/.test(a))
    const {d,side}=distance(points,i-.5,j-.5)
    let bit
    if(fixed.length)bit=fixed.filter(a=>a.startsWith('edg4')).length*2>=fixed.length
    else if(tool==='path'){
      // Rounded ends and a rough shoulder along both sides of the lane.
      bit=d>size*.52+(smooth(seed,i,j,3,97)-.5)*.36
    }else if(tool==='transition')bit=material==='rough'?side>0:side<0
    else if(material==='mixed')bit=.75*smooth(seed,i,j,4,83)+.25*noise(seed,i,j,32)>.5
    else bit=material==='rough'
    bits.set(k,bit)
    return +bit
  }
  const changed=new Set()
  for(const t of p.tiles.values())if(t.paint){
    const {u,v,k}=t,mask=+rough(u,v)+2*rough(u+1,v)+4*rough(u+1,v+1)+8*rough(u,v+1)
    const tile=print(map,pick,u,v,mask,seed)
    if(tile!==before[k]){map.terrain[k]=tile;changed.add(k)}
  }
  return changed
}
