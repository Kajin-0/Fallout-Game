import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as P from '../../../mapper/project.mjs'
import {workSide} from '../../../mapper/survey/furniture.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {inspect,pad} from '../library.mjs'
import {planKey} from '../digest.mjs'
import {outline} from './native.mjs'
import {draw,shell} from './courses.mjs'
import {rooms,furnish} from './furnish.mjs'

export function verify(m,reg,d){
  const proof=inspect(m,reg)
  assert(!proof.shared.length&&proof.rooms===d.bays.length,'Contacts or partition')
  const closed=W.compilePlay(m,reg),path=rooms(closed,d)
  const entry=proof.links.find(l=>l.exterior)
  assert(entry&&!entry.overhead,'Overhanging entrance')
  const fittings=m.objects.filter(o=>o.fitting)
  const visits=path.map(({door,from,to,cells},k)=>{
    const id='unit-'+d.bays[k].role+'-0',index=fittings.findIndex(o=>o.id===id)
    const o=fittings[index],onward=path[k+1]?.from||to
    const choices=cells.filter(c=>workSide(o,c)&&roofAt(closed,c).has('unit')&&
      !W.blocker(closed.layers.interact,c,o,id))
    let work,companion
    for(const face of choices.sort((a,b)=>b.y-a.y||b.near.length-a.near.length)){
      const travel=new Set([...W.route(to,face),...W.route(face,onward),to,onward])
      companion=face.near.find(a=>!travel.has(a))
      if(companion){work=pair(face);proof.faces[index]=work;break}
    }
    assert(companion,'Companion clearance')
    for(const c of [to,onward]){
      leg(closed,pair(c),work,new Set([companion]))
      leg(closed,work,pair(c),new Set([companion]))
    }
    return {id,door:door.id,out:k?pair(from):entry.exterior,in:pair(to),work,companion:pair(companion),free:cells.length}
  })
  return {...proof,visits}
}
export function build(lib,d,input=pad(lib.ctx,d),origin=[38,38]){
  const {reg}=lib.ctx
  const cursor=shell(lib,input,d,origin)
  const log=furnish(lib,cursor,d,origin)
  const {m,lot,bill}=cursor
  const plan=planKey(m,reg),shape=outline(m,reg)
  assert(!lib.plans.includes(plan),'Existing wall plan')
  const text=P.encode(P.create('gen02-'+d.brief+'-'+d.seed,d.ref,m),reg)
  const root=P.decode(text,reg)
  assert.equal(P.encode(root,reg),text,'Reopen drift')
  const proof=verify(root.maps[0],reg,d)
  return {root,text,lot,metrics:{...d,origin,plan,shape,knownOutline:lib.shapes.includes(shape),bill,log,proof}}
}
export {draw}
