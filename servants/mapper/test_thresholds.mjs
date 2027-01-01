// Independent geometry checks. This module tests draw ordering, cutaway
// state and target visibility. Pixel checks run in the actual browser.
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as R from './render.mjs'
import {screens} from './crosschecks.mjs'
import {zoneFor} from './zone.mjs'
import {crossesOpening} from './spatial.mjs'

export function thresholds(){
  const roofCases=[],lines=[]
  const at=c=>[c.col,c.row].join(',')
  function eaves(z){
    const doors=[]
    const groups=new Set(z.roofCells.values())
    if(!groups.size)return
    // Reuse the queued surfaces, with no pixel copies needed in Node.
    const old={base:{},roofs:new Map([...groups].map(k=>[k,{}]))}
    const view=R.artwork(z,new Map(),old)
    const {mapper:m}=zoneFor(z,view)
    const title=z.map.id
    const room=c=>z.roofCells.get(W.address(z.map,c))
    function settle(c){
      const g=room(c)
      assert.equal(m.roomAt(c),g)
      assert.equal(R.roofAt(z,c).size,g?1:0)
      const list=[]
      view.enqueue(list,{},c,.3)
      assert.equal(list.filter(o=>o.y===Infinity).length,groups.size-(g?1:0))
      const hood=R.overhead(z,c)
      for(const k of groups){
        assert.equal(view.reveal.get(k),Number(k===g))
        assert.equal(view.behind.get(k),hood.has(k)?.98:0)
      }
    }
    for(const k of groups){
      const ways=z.cells.flatMap(b=>room(b)===k?b.near.filter(a=>!room(a)).map(a=>[a,b]):[])
      const yard=z.cells.find(c=>!room(c))
      if(!ways.length){
        const chair=z.cells.find(c=>room(c)===k)
        if(chair&&yard)ways.push([yard,chair])
      }
      for(const [a,b]of ways.slice(0,2)){
        settle(a)
        assert(m.hidden(b))
        const other=z.cells.find(c=>room(c)&&room(c)!==k)
        settle(b)
        assert(!m.hidden(b))
        if(other)assert(m.hidden(other),'leak from '+k)
        settle(a)
        assert(m.hidden(b))
        doors.push([k,at(a),at(b),'entry'])
      }
      // From an exterior hex behind the room only the small patch over
      // the shoulders softens. Targets in the room stay hidden.
      const rear=z.cells.find(c=>!room(c)&&R.overhead(z,c).has(k))
      if(rear){
        settle(rear)
        assert.equal(view.reveal.get(k),0)
        doors.push([k,at(rear),'','overhang'])
      }
    }
    if(doors.length)roofCases.push([title,doors])
  }
  let pairs=0,reads=0
  function verify(z,from,to){
    for(const side of ['shot','move','damage','sight','cover']){
      const expected=screens(z.layers[side],from,to),first=z.trace(from,to,side)
      assert.equal(!!first,!!expected.length,z.map.id+' '+side)
      if(first){
        assert(expected.some(f=>f.id===first.id))
        assert(first.t>=0&&first.t<=1)
        if(first.t>.0001){
          const u=first.t-.0001
          const before={x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u}
          assert.equal(screens(expected,from,before).length,0,'Nearer blocker '+z.map.id)
        }
        if(side==='cover'){
          const parts=new Map()
          for(const x of expected)parts.set(x.id,Math.max(parts.get(x.id)||0,x.flags.cover))
          const open=[...parts.values()].reduce((p,v)=>p*(1-v),1)
          assert(Math.abs(first.opacity-(1-open))<1e-6,z.map.id+' partial cover')
        }
      }
      reads++
    }
  }
  function shoot(z){
    // One sample of each available type on each map. Never shoot at a
    // collider's centre and call it an actor.
    const occupied=W.occupancy(z,z.map.actors)
    const chosen=new Set(),ends=new Set()
    for(const e of z.groundObjects){
      const walls=e.p.layer==='walls',flags=e.flags
      const type=e.o.door?.open?'opening':flags.shot&&flags.sight?(walls?'wall':'solid'):
        flags.cover&&!flags.shot&&!flags.sight?(walls?'screen':'cover'):null
      if(!type||chosen.has(type))continue
      const center={x:e.o.x+(e.dx||0)/2,y:e.o.y+(e.dy||0)/2}
      const around=z.cells.filter(c=>!occupied.has(c)&&Math.hypot(c.x-center.x,(c.y-center.y)*1.45)<248)
      const id=e.o.id
      search:for(const a of around)for(const b of around){
        const key=[at(a),at(b)].sort().join('/')
        if(ends.has(key)||Math.hypot(a.x-b.x,(a.y-b.y)*1.4)<113)continue
        if(type==='opening'){
          if(!crossesOpening(e,a,b)||z.trace(a,b,'move')||z.trace(a,b,'shot'))continue
        }else if(type==='wall'||type==='solid'){
          if(z.trace(a,b,'shot')?.id!==id||z.trace(b,a,'shot')?.id!==id)continue
        }else if(z.trace(a,b,'cover')?.id!==id||z.trace(a,b,'shot')||z.trace(a,b,'sight'))continue
        verify(z,a,b);verify(z,b,a)
        if(type==='opening'){
          const gap=W.changeDoor(z,id,false)
          verify(gap,a,b);verify(gap,b,a)
          for(const c of ['move','shot','damage','sight'])assert.equal(gap.trace(a,b,c)?.id,id,z.map.id+' '+id+' '+c)
          const reopened=W.changeDoor(gap,id,true)
          assert(!reopened.trace(a,b,'shot')&&!reopened.trace(a,b,'move'))
        }
        pairs++
        chosen.add(type);ends.add(key)
        lines.push([z.map.id,id,type,key])
        break search
      }
    }
  }
  return {eaves,shoot,report(){
    const entries=roofCases.flatMap(([,r])=>r)
    const counts=Object.fromEntries(Object.entries(Object.groupBy(lines,x=>x[2])).map(([k,v])=>[k,v.length]))
    console.log('Cutaway guards',roofCases.length,'scenes',entries.length,'samples',
      entries.filter(r=>r[3]==='overhang').length,'eaves')
    console.log('LOS and cover',pairs,'pairs',reads,'rays',counts)
    assert(entries.length>=200)
    assert(pairs>=200&&counts.wall>20&&counts.cover>20&&counts.opening>20)
    return {roofCases,lines}
  }}
}
