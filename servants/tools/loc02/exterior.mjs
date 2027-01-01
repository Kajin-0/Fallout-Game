// Match priors.py and the P06 core denominator. Keep floor squares, actor
// hexes and center-pitch distances separate. No pair edge correction here.
import * as W from '../../mapper/world.mjs'
import {key,name} from '../../mapper/environment/plan.mjs'
const dist=(c,d)=>Math.hypot((c.x-d.x)/84,(c.y-d.y)*Math.sqrt(.75)/32)
const number=x=>Number.isFinite(x)?+x.toFixed(4):null
const median=a=>{
  const v=a.slice().sort((a,b)=>a-b),k=v.length>>1
  return v.length%2?v[k]:(v[k]+v[k-1])/2
}
export const nature=a=>/^(tree|tre1000|weed(0[1-479]|14|2[456])$|bush|maryj|tum1000|corn\d+$|cab[12]$|cac[12]000$|rock|drock|roks|mbrocks|modrock|slimeis)/.test(a)
export const family=a=>/^(edg|cav)\d/.test(a)?a.slice(0,4):a.replace(/\d+$/,'')
function erode(cells,neighbors,n){
  let use=new Set(cells)
  for(let i=0;i<n;i++)use=new Set([...use].filter(k=>neighbors.get(k).every(j=>use.has(j))))
  return use
}
export function exterior(sc){
  const {map,reg}=sc
  if(map.indoor)return {core:0,outdoor:0}
  const walk=new Set(sc.cells.map(key)),all=new Map(),near=new Map(),outside=new Set(),eligible=new Set()
  const exits=new Set(map.exits.flatMap(e=>[e.cell,...e.cells||[]]).map(String))
  for(const c of [...sc.allCells,...sc.denied]){
    const k=key(c)
    all.set(k,c);near.set(k,W.neighbors(map,c).map(key))
    if(exits.has(k)||!map.terrain[W.address(map,c)])continue
    eligible.add(k)
    if(!sc.roofCells.has(W.roomAddress(map,c))&&!/^(carpet|encl|enfl|tepflr|cav|shipflr|shore(08|09|10))/.test(
      name(reg,map.terrain[W.address(map,c)])))outside.add(k)
  }
  const field=new Set([...outside].filter(k=>walk.has(k)))
  const interior=erode(eligible,near,2)
  const core=new Set([...outside].filter(k=>interior.has(k)&&(field.has(k)||
    !sc.byHex.has(k)&&near.get(k).some(j=>field.has(j)))))
  const naturals=map.objects.filter(o=>nature(name(reg,o.proto))&&core.has(key(W.hexAt(map,o))))
  const sites=[...new Set(naturals.map(o=>key(W.hexAt(map,o))))].map(k=>all.get(k))
  let clear=core.size,same=0,pairs=0
  const tiles=new Set()
  for(const k of core){
    const c=all.get(k)
    if(sites.some(p=>dist(c,p)<=4.01))clear--
    tiles.add(W.address(map,c))
  }
  const material=k=>family(name(reg,map.terrain[k]))
  for(const k of tiles){
    const [x,y]=k.split(',').map(Number)
    for(const d of [[x+1,y],[x,y+1]].map(String))if(tiles.has(d)){
      pairs++
      if(material(k)===material(d))same++
    }
  }
  const counts={near1:0,near3:0,near6:0},closest=[]
  for(const a of sites){
    let best=Infinity
    for(const b of sites)if(a!==b){
      const d=dist(a,b)
      best=Math.min(best,d)
      if(d<=1.01)counts.near1++
      if(d<=3.01)counts.near3++
      if(d<=6.01)counts.near6++
    }
    closest.push(best)
  }
  const deep=erode(field,near,3).size
  return {outdoor:field.size,core:core.size,pins:naturals.length,distinct:sites.length,
    naturalDensity:number(100*naturals.length/core.size),natureGap:number(median(closest)),
    deep,open3:number(deep/field.size),clear4:number(clear/core.size),
    pairs,sameSoil:number(same/pairs),
    ...Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,sites.length>1?number(v/sites.length):null]))}
}
