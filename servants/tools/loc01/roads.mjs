import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {noise,smooth,palette,print} from '../../mapper/environment/soil.mjs'

// The paired curbs and crossing corners are from the native NEWR2
// intersection. Each arm extends its own end section along the source axes.
const asphalt=['curb16','curb02','road01','road06','road05','curb13','curb16']
const cross=['curb16','curb11','road09','road07','road03','curb08','curb16']
export function junction(u,v){
  const side=u>=0&&u<7,main=v>=0&&v<7
  if(!side)return asphalt[v]
  if(!main)return cross[u]
  if(v===0||v===6)return cross[u]
  if(v===1||v===5)return [asphalt[v],v===1?'curb10':'curb14',...cross.slice(2,5),v===1?'curb01':'curb15',asphalt[v]][u]
  if(u<2||u>4)return asphalt[v]
  return u===4&&v===2?'road04':'road02'
}

export function streets(m,reg,d,metrics,kind){
  const seed=d.seed,[x,y]=metrics.origin,right=x+d.width,front=y+d.height
  const paved=['paved','crossroads'].includes(kind),fork=['crossroads','dirt'].includes(kind)
  const lane=front+3+Math.floor(noise(seed,d.width,d.height,6)*2)
  const side=right+3+Math.floor(noise(seed,d.height,d.width,8)*2)
  const wild=kind==='rock'||kind==='wood',pick=palette(reg)
  const drive=d.gates.filter(g=>g.from==='street').map(g=>({u:x+g.x,v:y+g.y,rear:g.y===0}))
  const lock=[],paint=[],zones={},routes=[],sight=[],road=[],paths=[],shoulders=[]
  const bounds=Object.keys(m.terrain).map(k=>k.split(',').map(Number))
  const lo=Math.min(...bounds.map(p=>p[0])),hi=Math.max(...bounds.map(p=>p[0]))
  const top=Math.min(...bounds.map(p=>p[1])),bottom=Math.max(...bounds.map(p=>p[1]))
  // Street support stays inside the original pad. Extend just the
  // printed ground, including road arms, for the camera beyond it.
  m.roadGrids=1
  m.streetBounds=[lo,top,hi,bottom]
  const margin=8
  for(let u=lo-margin;u<=hi+margin;u++)for(let v=top-margin;v<=bottom+margin;v++){
    if(u>=lo&&u<=hi&&v>=top&&v<=bottom)continue
    bounds.push([u,v])
    m.terrain[[u,v]]=pick('edg500'+Math.floor(noise(seed,u,v,213)*9))
  }
  const wave=u=>wild?Math.round(1.35*Math.sin((u-x)/5+noise(seed,0,0,8)*5)):0
  const laneAt=u=>lane+(paved?3:2+wave(u))
  function wear(u,v){
    if(onLane(u,v))return true
    if(fork&&!paved&&Math.abs(u-side-2)<=1)return true
    for(const a of drive){
      if(!a.rear&&v>=a.v&&v<=laneAt(u)&&u>=a.u&&u<=a.u+1)return true
      if(a.rear&&(v>=y-4&&v<=a.v&&u>=a.u&&u<=a.u+1||
        u>=a.u&&u<=x+d.width+3&&v>=y-4&&v<=y-3||
        u>=right+2&&u<=right+3&&v>=y-4&&v<=laneAt(u)))return true
    }
    return false
  }
  function onLane(u,v){return !paved&&Math.abs(v-laneAt(u))<=(wild?1:kind==='yard'?1:2)}
  const gate=drive.find(g=>!g.rear)
  for(const [u,v] of bounds){
    const k=String([u,v])
    const gap=Math.max(x-u,u-right+1,y-v,v-front+1)
    if(gap<=0){lock.push(k);zones[k]='keep';continue}
    const outside=u<lo||u>hi||v<top||v>bottom
    const tile=paved&&junction(fork?u-side:-1,v-lane)
    const mask=[[0,0],[1,0],[1,1],[0,1]].reduce((s,[i,j],bit)=>s+(wear(u+i,v+j)?1<<bit:0),0)
    if(tile||mask){
      if(tile)m.terrain[k]=pick(tile)
      else if(mask===15)m.terrain[k]=pick('edg400'+Math.floor(noise(seed,u,v,11)*6))
      else m.terrain[k]=print(m,pick,u,v,mask,seed)
      lock.push(k);zones[k]='clear'
      if(outside)continue
      if(tile||onLane(u,v)||fork&&v<lane&&u>=side&&u<=side+4)road.push(k)
      else paths.push(k)
    }else if(outside){lock.push(k);zones[k]='back'}
    else if(!paved&&(Math.abs(v-laneAt(u))<=(wild?3:5)||fork&&Math.abs(u-side-2)<=4)){
      // Wide, quieter dark margins separate worn stone from broken soil.
      m.terrain[k]=pick(['edg5006','edg5002','edg5004','edg5005'][Math.floor(noise(seed,u,v,3)*4)])
      lock.push(k);zones[k]='clear';shoulders.push(k)
    }else{
      paint.push(k)
      const edge=Math.min(u-lo,hi-u,v-top,bottom-v)
      const bare=smooth(seed,u,v,6,29)<(wild?.32:.46)
      if(edge<2||bare&&gap>5)zones[k]='clear'
      else if(gap<4||edge<4)zones[k]='sparse'
    }
  }
  const sc=W.compilePlay(m,reg)
  const point=(a,b)=>{
    const c=sc.at(W.project(m,a+.5,b+.5))
    assert(c,'Missing lane anchor')
    return pair(c)
  }
  const tracks=[]
  for(let u=lo+2;u<=hi-2;u++)tracks.push(point(u,laneAt(u)))
  routes.push(tracks)
  if(fork)routes.push([point(side+(paved?3:2),y-10),point(side+(paved?3:2),front+12)])
  const start=point(gate.u,laneAt(gate.u)),entry=metrics.proof.visits[0].out
  routes.push([start,m.spawn])
  sight.push([start,entry])
  const service=metrics.proof.links.find(l=>l.id==='unit-service')
  if(service)routes.push([point(right+2,laneAt(right+2)),point(right+2,y-4),point(drive.find(g=>g.rear).u,y-4),service.exterior])
  return {road,paths,shoulders,entry,start,side,lane,options:{lock,paint,zones,routes,sight,work:[entry]}}
}
