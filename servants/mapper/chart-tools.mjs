// The chart is edited in survey units. One completed stroke is a history
// entry even when a pointer crosses hundreds of cells.
import {point,center,tile,step,cols,landTypes,distance,country,invalidate} from './frontier/country.mjs'
import {ensure} from './project.mjs'

export function draft(routes){
  const copy=structuredClone(routes)
  copy.country??=country()
  return copy
}
export function brush(a,b,r=0){
  const spots=new Set()
  const n=Math.max(1,Math.ceil(distance(a,b)/(step/2)))
  for(let i=0;i<=n;i++){
    const index=tile([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])
    const base=center(index)
    for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
      if(point([base[0]+j*step,base[1]+k*step]))spots.add(index+j+k*cols)
    }
  }
  return spots
}
export function paint(routes,keys,type){
  ensure(!type||Object.hasOwn(landTypes,type),'Unknown brush')
  const tiles=routes.country.tiles??={}
  for(const i of keys){
    ensure(point(center(i)),'Outside the survey')
    if(type)tiles[i]=type
    else delete tiles[i]
  }
  if(!Object.keys(tiles).length)delete routes.country.tiles
  invalidate(routes)
}
export function nearest(points,p,limit=Infinity){
  let best=-1
  for(const [i,q] of points.entries()){
    const d=distance(q,p)
    if(d<limit){best=i;limit=d}
  }
  return best
}
export function segment(points,p){
  let slot=-1,range=Infinity
  points.forEach(([x,y],i)=>{
    const [u,v]=points[(i+1)%points.length],dx=u-x,dy=v-y
    const f=Math.min(1,Math.max(0,((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy||1)))
    const d=distance([x+f*dx,y+f*dy],p)
    if(d<range){range=d;slot=i}
  })
  return slot
}
export function draftLog(routes){
  let sheet=draft(routes)
  const past=[],future=[]
  return {
    get routes(){return sheet},
    get actions(){return [past.length,future.length]},
    change(write){
      const next=structuredClone(sheet)
      write(next)
      if(JSON.stringify(sheet)===JSON.stringify(next))return false
      past.push(sheet)
      while(past.length>40)past.shift()
      future.length=0
      sheet=next
      return true
    },
    step(redo){
      const [from,to]=redo?[future,past]:[past,future]
      if(from.length){to.push(sheet);sheet=from.pop()}
    }
  }
}
