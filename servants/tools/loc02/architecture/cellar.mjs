import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {draw,shell} from '../../gen02/modular/courses.mjs'
import {pad} from '../../gen02/library.mjs'
import {seats,floor,half} from '../../vert01/workshop.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {leg} from '../../gen01/settlement/native.mjs'

// Approaches can be physically clear while a counter covers the mouth or
// an upright shelf runs through the ladder rails. Keep the actual projected
// fixture visible. No new movement, shot or light mask is introduced.
export function lineOfWork(m,reg,fixture){
  const {rect:a}=W.describePlacement(fixture,reg,m)
  return o=>{
    const {rect:b}=W.describePlacement(o,reg,m)
    return a.x+a.w+6<=b.x||b.x+b.w+6<=a.x||a.y+a.h+6<=b.y||b.y+b.h+6<=a.y
  }
}

// This is a joint reservation on blank courses. Furnishing either room first
// can leave one usable but displaced ladder. Work, landing and party pads are
// distinct on both levels. The second room cannot open onto the hidden apron.
export function below(lib,seed,method='ladder'){
  assert(['ladder','stairs'].includes(method))
  const {reg}=lib.ctx
  const lower=draw('shop',seed)
  const stair=method==='stairs',dx=stair?-336:0,dy=stair?128:0
  return (m,d,at)=>{
    const top={m,reg,d,at,keep:new Set()}
    const bay=d.bays[0]
    const n=m.objects.length,p=m.survey.pins.length
    const origin=[at[0]+bay.a,at[1]+bay.b]
    const bottom={...shell(lib,pad(lib.ctx,lower),lower,origin),d:lower,reg,at:origin,keep:new Set()}
    const candidates=new Map()
    for(const b of seats(bottom,0,stair?'ascend':'up','return-fixture'))
      candidates.set([b.c.x-dx,b.c.y-dy].join(),b)
    const a=seats(top,0,stair?'descend':'down','cellar-fixture',candidates).next().value
    assert(a,'No common shaft with two free party landings')
    top.main=a.install()
    bottom.main=candidates.get([a.c.x,a.c.y].join()).install()
    bottom.visible=lineOfWork(bottom.m,reg,bottom.m.objects.at(-1))
    const visible=lineOfWork(m,reg,m.objects.at(-1))
    return {visible,keep:top.keep,objects:m.objects.slice(n),pins:m.survey.pins.slice(p),
      main:top.main,bottom,cells:[W.tileAt(m,a.c).map((x,i)=>x-at[i])],room:bay.role}
  }
}

export function translation(src,dest,uv){
  const a=W.project(src,0,0),b=W.project(dest,...uv),dx=b.x-a.x,dy=b.y-a.y
  const point=t=>({x:t.x+dx,y:t.y+dy})
  const hex=h=>{
    const p=point(W.hex(src,...h))
    const c=W.hexAt(dest,p)
    assert(c.x===p.x&&c.y===p.y,'Translation changed hex phase')
    return pair(c)
  }
  return {point,hex,tile:h=>h.map((v,i)=>v+uv[i]),dx,dy}
}
export function travelSeat(seat,t,prefix=''){
  return {...seat,id:prefix+seat.id,anchor:t.hex(seat.anchor),work:t.hex(seat.work),landing:t.hex(seat.landing),
    partner:t.hex(seat.partner),supports:seat.supports.map(t.hex)}
}
export function basement(lib,extra,t,top,id='cellar'){
  const {reg}=lib.ctx
  const b=floor(lib,extra.bottom,true)
  const m=b.m,main=travelSeat(b.main,t)
  m.id=id;m.title='Under the bar'
  for(const o of m.objects){
    Object.assign(o,t.point(o))
    if(o.id==='unit-stock-0'){
      delete o.action
      o.label='Cooper’s stores'
      o.examine='Bottle crates stacked to the lintel.'
    }
    if(o.id==='unit-trade-0'){
      o.label='Card table'
      o.examine='The felt has been cut and patched.'
      o.action={verb:'Inspect ',apply:{note:'A scored patch in the table marks the dealer’s seat.'}}
    }
  }
  m.terrain=Object.fromEntries(Object.entries(m.terrain).map(([k,v])=>[t.tile(k.split(',').map(Number)).join(),v]))
  m.survey.pins=m.survey.pins.map(t.hex)
  m.spawn=main.landing
  const bottom={m,main}
  top.m.floorRole='surface'
  for(const [a,z] of [[top,bottom],[bottom,top]]){
    const link=half(a,z,'main')
    link.id=link.target='shaft-'+id
    a.m.exits.push(link)
  }
  const scene=W.compilePlay(m,reg)
  const proof={map:m.id,main,upper:top.main,links:b.proof.links.filter(l=>m.objects.find(o=>o.id===l.id)?.door)
      .map(l=>({id:l.id,a:t.hex(l.a),b:t.hex(l.b),mouth:t.hex(l.h)})),
    fittings:m.objects.filter(o=>o.fitting).map((o,i)=>({id:o.id,face:t.hex(b.proof.faces[i])}))}
  leg(scene,main.landing,main.work,new Set([scene.byHex.get(String(main.partner))]))
  const table=proof.fittings.find(o=>o.id==='unit-trade-0')
  for(const [a,b] of [[main.landing,table.face],[table.face,main.work]])leg(scene,a,b)
  return {m,proof}
}
