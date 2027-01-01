// P17. The source floor, rendered roof and movement hex have different picks.
// Fields are hex distances through the floor footprint, not movement costs.
import {stops} from '../survey/furniture.mjs'
import * as W from '../world.mjs'
import {ensure} from '../project.mjs'

export const key=p=>p.col+','+p.row
export const pair=p=>[p.col,p.row]
export const name=(reg,id)=>reg.get(id)?.tags?.[2]||''
export const dirt=a=>/^edg[1-7s]\d{3}$/.test(a)
export const street=a=>/^(road|curb|crbm)/.test(a)
export const water=a=>/^shore(08|09|10)$/.test(a)
export function detached(m){
  return m?.survey&&m.spatial&&!m.survey.source&&!m.district&&!m.indoor&&
    !m.survey.level&&!m.elevation
}
export function field(cells,from){
  const dist=new Map(),queue=[]
  for(const k of from)if(cells.has(k)&&!dist.has(k)){queue.push(k);dist.set(k,0)}
  for(let i=0;i<queue.length;i++){
    const k=queue[i]
    for(const n of cells.get(k).adj)if(cells.has(n)&&!dist.has(n)){
      queue.push(n);dist.set(n,dist.get(k)+1)
    }
  }
  return k=>dist.get(k)??Infinity
}
export function trace(m,[a,b]){
  const p=W.hex(m,...a),q=W.hex(m,...b)
  const n=Math.ceil(Math.max(Math.abs(q.x-p.x)/42,Math.abs(q.y-p.y)/16,1))
  ensure(n<=1024,'Sight corridor outside draft.')
  return Array.from({length:n+1},(_,i)=>key(W.hexAt(m,{x:p.x+(q.x-p.x)*i/n,y:p.y+(q.y-p.y)*i/n})))
}
export function plan(m,reg,opts={}){
  ensure(detached(m),'Use a detached ground-level survey draft.')
  const sc=W.compilePlay(m,reg)
  ensure(sc.start,'Choose a reachable start first.')
  const cells=new Map(),tiles=new Map(),reserved=new Set(),features=new Set(),faces=new Map()
  const interior=new Set(opts.interior||[]),locked=new Set([...(opts.lock||[]),...(opts.brushLocks||[])])
  const voids=new Set(m.survey.pins.map(String)),sea=new Set((m.survey.water||[]).map(String))
  const edge=new Set(),roads=new Set(),wet=new Set(),route=new Set(),works=new Set(),rays=new Set()
  const roof=new Set(sc.roofs.map(e=>W.roomAddress(m,e.o)))
  const edit=new Set(opts.paint||[])
  for(const [k,id] of Object.entries(m.terrain)){
    const [u,v]=k.split(',').map(Number),a=name(reg,id)
    const zone=opts.zones?.[k]||'auto'
    ensure(['auto','keep','inside','clear','sparse','grove','wear','back'].includes(zone),'Unknown region '+zone)
    if(zone==='inside')interior.add(k)
    if(zone==='keep')locked.add(k)
    tiles.set(k,{k,u,v,a,zone,paint:edit.has(k)&&dirt(a),cells:[]})
  }
  const add=(target,c)=>target.add(String(c))
  for(const c of [m.spawn,...(m.exits||[]).flatMap(e=>[e.cell,...e.cells||[]]),...opts.keep||[],...opts.crossings||[]])if(c)add(reserved,c)
  const people=(m.actors||[]).flatMap(a=>[pair(W.hexAt(m,a)),...a.cell?[a.cell]:[]])
  for(const cell of people)add(works,cell)
  for(const c of opts.work||[])add(works,c)
  for(const o of m.objects){
    const c=W.hexAt(m,o),at=W.address(m,o),p=reg.get(o.proto)
    locked.add(at)
    if(o.fitting)for(const h of stops(o)){
      reserved.add(String(h))
      locked.add(W.address(m,W.hex(m,...h)))
    }
    if(p.layer==='walls'||p.layer==='roof')features.add(key(c))
    if(o.door||o.action||o.container||o.examine||o.counter){
      works.add(key(c))
      const face=W.approach(sc,o)
      if(face){faces.set(o.id,pair(face));works.add(key(face))}
    }
    reserved.add(key(c))
  }
  for(const [list,kind] of [[sc.cells,'play'],[sc.denied,'block'],[sc.islands,'back']]){
    for(const c of list){
      const addr=W.address(m,c),t=tiles.get(addr),k=key(c),a=t?.a||''
      const type=!t?'void':water(a)||sea.has(k)?'water':roof.has(W.roomAddress(m,c))?'roof':
        interior.has(addr)||/^(capb|cav|aft|brn|bld|ment)/.test(a)?'inside':
        voids.has(k)||t.zone==='back'?'back':kind
      const p={...c,near:undefined,k,addr,type,adj:W.neighbors(m,c).map(key)}
      cells.set(k,p)
      if(t)t.cells.push(p)
      if(street(a))roads.add(k)
      if(type==='water'||a.startsWith('shore'))wet.add(k)
      if(type==='back'||type==='void'||type==='water')edge.add(k)
    }
  }
  for(const c of cells.values())if(c.adj.some(k=>!cells.has(k)))edge.add(c.k)
  const paths=[]
  for(const path of opts.routes||[]){
    const track=[]
    let prev
    for(const v of path){
      const c=sc.byHex.get(String(v))
      ensure(c&&cells.get(key(c))?.type==='play','Route waypoint is outside playable ground. '+m.id+' '+v+' ('+(c?cells.get(key(c))?.type:'solid')+')')
      const leg=prev?W.route(prev,c):[c]
      ensure(leg,'Route crosses disconnected ground.')
      for(const h of leg){route.add(key(h));track.push(pair(h))}
      prev=c
    }
    paths.push(track)
  }
  for(const dest of [...(m.exits||[]).flatMap(e=>[e.cell,...e.cells||[]]),...faces.values(),...people]){
    const c=sc.byHex.get(String(dest))
    if(!c)continue
    for(const h of W.route(sc.start,c)||[])route.add(key(h))
  }
  for(const line of opts.sight||[]){
    ensure(line.length===2&&line.every(c=>cells.has(String(c))),'Sight endpoints must be on the draft.')
    for(const k of trace(m,line))rays.add(k)
  }
  const distance={}
  for(const [id,s] of Object.entries({edge,roads,wet,route,reserved,works,rays,features}))distance[id]=field(cells,s)
  for(const c of cells.values()){
    const k=c.k,t=tiles.get(c.addr)
    for(const [id,f] of Object.entries(distance))c[id]=f(k)
    c.protected=c.reserved<=1||c.works<=2||c.rays<=1||c.route<=1
    c.core=c.type==='play'&&c.edge>=2
    c.legal=c.type==='play'&&!c.protected&&!locked.has(c.addr)&&t.zone!=='clear'&&!t.a.startsWith('road')
    if(t&&(!['play','back'].includes(c.type)||c.reserved<=1||c.works<=2||c.rays<=1))t.paint=false
  }
  for(const t of tiles.values()){
    t.paint=t.paint&&!locked.has(t.k)&&t.cells.some(c=>c.type==='play')&&!roof.has(t.k)
    const min=id=>Math.min(...t.cells.map(c=>c[id]))
    t.route=min('route');t.road=min('roads');t.building=min('features')
    t.legal=t.cells.some(c=>c.legal)
    t.core=t.cells.some(c=>c.core)
  }
  return {sc,cells,tiles,paths,route,faces,locked,distance}
}
