// Supplementary diagnostics. The paired P26/P27 scorer stays unchanged.
import {separation,family} from './score.mjs'

import {face} from '../../../mapper/environment/faces.mjs'
import {dirt} from '../../../mapper/environment/plan.mjs'

export const radii=[2,4,8]
function pairs(points){
  const counts=radii.map(()=>0)
  for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
    const d=separation(points[i],points[j])
    for(let k=0;k<radii.length;k++)if(d<=radii[k]+1e-9)counts[k]++
  }
  return counts
}

// Fixed-size uniform sample without replacement on the same core. Every
// eligible unordered pair has inclusion probability C(n,2) / C(N,2).
export function clusterStudy(core){
  const available=pairs([...core].map(k=>k.split(',').map(Number)))
  const N=core.size
  return points=>{
    const n=points.length,total=n*(n-1)/2
    return pairs(points).map((count,i)=>{
      const expected=N<2?0:available[i]*n*(n-1)/(N*(N-1))
      return {radius:radii[i],count,total,expected,relative:expected?count/expected:null}
    })
  }
}

// Four-connected patches. The diagnostic at the rim counts pairs with
// exactly one paintable endpoint inside the original scored footprint.
export function patches(cells,paint,floor){
  const free=new Set(paint),sizes=[]
  const hist={}
  let n=0,opposed=0,soilEdges=0
  for(const from of cells){
    const [u,v]=from.split(',').map(Number)
    for(const [d,[axis,to]] of [['U',String([u+1,v])],['V',String([u,v+1])]].entries()){
      if(!cells.has(to))continue
      if((paint.has(from)||paint.has(to))&&dirt(floor[from])&&dirt(floor[to])){
        soilEdges++
        if(face(floor[from],d)*face(floor[to],d^2)<0)opposed++
      }
      if(paint.has(from)===paint.has(to))continue
      const k=axis+'/'+family(floor[from])+'/'+family(floor[to])
      hist[k]=(hist[k]||0)+1
      n++
    }
    if(!free.delete(from))continue
    const queue=[from]
    for(const k of queue){
      const [x,y]=k.split(',').map(Number)
      for(const at of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].map(String))
        if(family(floor[from])===family(floor[at]||'')&&free.delete(at))queue.push(at)
    }
    sizes.push(queue.length)
  }
  return {n,opposed,soilEdges,hist,components:sizes.length,single:sizes.filter(x=>x===1).length,
    largest:sizes.reduce((a,b)=>Math.max(a,b),0)}
}

// Split the historical >4 statistic into connected components on the
// same finite, odd-row core. No flood through a masked or missing cell.
export function clearings(core,points){
  const free=new Set()
  for(const k of core){
    const xy=k.split(',').map(Number)
    if(!points.some(q=>separation(xy,q)<=4))free.add(k)
  }
  const sizes=[],count=free.size
  for(const k of free){
    const queue=[k]
    free.delete(k)
    for(const at of queue){
      const [x,y]=at.split(',').map(Number),d=x+(y&1)
      for(const v of [[x-1,y],[x+1,y],[d-1,y-1],[d,y-1],[d-1,y+1],[d,y+1]]){
        const key=v.join()
        if(free.delete(key))queue.push(key)
      }
    }
    sizes.push(queue.length)
  }
  return {count,sizes:sizes.sort((a,b)=>b-a),largest:sizes[0]||0}
}
