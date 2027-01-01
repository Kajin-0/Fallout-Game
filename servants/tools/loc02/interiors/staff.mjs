import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {bearing,register} from '../../../mapper/loc02/working.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {lockerWall} from '../../gen02/modular/furnish.mjs'
import {partition} from '../../gen02/scan.mjs'

const same=(a,b)=>String(a)===String(b)
const path=(start,end,...busy)=>!busy.includes(start)&&!busy.includes(end)&&
  W.route(start,end,{occupied:new Set(busy)})
const at=(sc,h)=>sc.byHex.get(String(h))

function room(sc,labels,u,v){
  const face=at(sc,v.work),peer=at(sc,v.companion),key=labels.get(face)
  const ports=u.links.filter(p=>[p.from,p.to].includes(v.role)).map(
    p=>[at(sc,p.a),at(sc,p.b)].find(c=>labels.get(c)===key))
  assert(face&&peer&&face.near.includes(peer)&&ports.length&&ports.every(Boolean),'Missing contact for '+v.id)
  const target=bearing(sc,v.id)
  assert(target.approach.some(h=>same(h,v.work)),'Station unreachable from '+v.id)
  return {ports,face,peer,approach:target.approach}
}
function usable({face,peer,ports},staff){
  return staff&&staff!==face&&staff!==peer&&ports.every(p=>
    path(p,face,peer,staff)&&path(face,p,peer,staff)&&path(p,staff,peer,face)&&path(staff,p,peer,face))
}

// Standing behind a counter is preferable. A heavy tool can have just one
// signed active face. Keep a separate queue position with access to that
// face when it is free. Never count two simultaneous users of one side.
export function workSeats(sc,units,reserved=[]){
  const {labels}=partition(sc)
  const taken=new Set(reserved.map(String))
  const keep=h=>taken.add(String(h))
  for(const u of units){
    for(const v of u.visits){keep(v.work);keep(v.companion)}
    for(const l of u.links){keep(l.a);keep(l.b);keep(l.mouth)}
    for(const f of u.fittings)keep(f.face)
  }
  for(const u of units)for(const v of u.visits){
    const initial=room(sc,labels,u,v),o=sc.ids.get(v.id).o
    const doors=u.links.map(p=>sc.ids.get(p.id).o)
    const direct=new Set(initial.approach.map(h=>at(sc,h)))
    const free=c=>c&&roofAt(sc,c).has(u.id)&&!taken.has(String(pair(c)))&&
      doors.every(d=>W.hexDistance(c,d)>1)
    // A valid single-visitor pairing can cut a second approach when two
    // people stand there. Try alternative seats before refusing the lot.
    outer:for(const face of new Set([initial.face,...direct])){
      if(labels.get(face)!==labels.get(initial.face)||initial.ports.includes(face)||!roofAt(sc,face).has(u.id))continue
      const candidates=new Set([face])
      for(const p of candidates)if(W.hexDistance(p,face)<=4)
        for(const c of p.near)candidates.add(c)
      const cost=c=>(direct.has(c)?0:10)+W.hexDistance(c,o)*2+W.hexDistance(c,face)-c.near.length*.2+
        (c.y>o.y?.4:0)
      const list=[...candidates].filter(free).sort((a,b)=>cost(a)-cost(b))
      for(const peer of new Set([initial.peer,...face.near])){
        if(!face.near.includes(peer)||peer!==initial.peer&&!free(peer))continue
        const r={...initial,face,peer}
        const staff=list.find(c=>usable(r,c)&&path(c,face,peer)&&path(face,c,peer))
        if(!staff)continue
        v.work=pair(face);v.companion=pair(peer);v.staff=pair(staff)
        v.shared=!direct.has(staff)
        keep(v.work);keep(v.companion);keep(v.staff)
        break outer
      }
    }
    assert(v.staff,'No clear staff approach for '+v.id)
  }
  return [...taken].map(v=>v.split(',').map(Number))
}

export function workProof(sc,units){
  const {labels}=partition(sc),wall=lockerWall(sc),sites=[],mounts=[]
  const used=new Set()
  for(const u of units){
    for(const v of u.visits){
      const r=room(sc,labels,u,v),staff=at(sc,v.staff)
      assert(usable(r,staff)&&path(staff,r.face,r.peer)&&path(r.face,staff,r.peer),'Blocked staff route '+v.id)
      assert.equal(!r.approach.some(h=>same(h,v.staff)),v.shared)
      for(const h of [v.work,v.companion,v.staff]){
        assert(!used.has(String(h)),'Shared pad '+h)
        used.add(String(h))
      }
      sites.push({id:v.id,role:v.role,desk:v.work,staff:v.staff,companion:v.companion,
        mode:v.shared?'queue':'second face',paths:r.ports.length*4})
    }
    for(const p of u.mounts){
      const r=bearing(sc,p.id),{o}=sc.ids.get(p.id),front=at(sc,p.face)
      assert(r.art==='LOCKER6'&&r.solid.length===1&&r.approach.length===1&&
        same(r.approach[0],p.face)&&front.x===o.x-42&&front.y===o.y+32,'Locker handle blocked')
      const free=(dx,dy)=>at(sc,pair(W.hexAt(sc.map,{x:o.x+dx,y:o.y+dy})))
      assert(free(-84,0)&&(p.mount==='right wall'?wall(o):free(42,-32)&&free(84,0)),'Locker back or shoulder')
      mounts.push({id:p.id,mount:p.mount,handle:p.face})
    }
  }
  const fittings=register(sc)
  for(const f of fittings)assert(f.approach.length&&f.solid.every(h=>!at(sc,h)),'Lost fitting '+f.id)
  return {sites,mounts,fittings}
}
