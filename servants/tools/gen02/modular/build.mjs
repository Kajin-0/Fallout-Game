import {verifyNetwork} from '../../plan01/access.mjs'
import {version as network} from '../../plan01/network.mjs'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as P from '../../../mapper/project.mjs'
import {workSide} from '../../../mapper/survey/furniture.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {inspect,pad} from '../library.mjs'
import {planKey} from '../digest.mjs'
import {outline,seat} from './native.mjs'
import {draw,shell} from './courses.mjs'
import {rooms,furnish} from './furnish.mjs'

// Independent seat census on the reopened state. The logical barrier includes
// both the half-step header and the otherwise passable support underneath it.
export function verify(m,reg,d,origin=[38,38]){
  if(d.version===network)return verifyNetwork(m,reg,d,origin)
  const pos=p=>p.x+','+p.y
  const expected=new Set(),walls=new Set(),pins=new Set()
  const at=(i,j)=>pos(seat(m,origin,i,j))
  for(const {a,w,d:depth,gate} of d.bays){
    for(let x=a;x<a+w;x++)for(let y=0;y<depth;y++){
      expected.add(pos(seat(m,origin,2*x,2*y,true)))
      assert(m.terrain[[origin[0]+x,origin[1]+y]],'Missing substrate')
    }
    for(let i=2*a;i<2*(a+w);i++){
      for(const j of [0,2*depth]){
        walls.add(at(i,j-i%2))
        if(i%2&&!(j&&!a&&i===gate))pins.add(at(i,j))
      }
    }
    pins.add(at(2*a,1))
    for(let j=2;j<=2*depth;j++)walls.add(at(2*a,j))
    for(let j=0;j<=2*depth;j++)walls.add(at(2*(a+w),j))
  }
  for(const b of d.bays.slice(1))walls.delete(at(2*b.a,1))
  const course=m.objects.filter(o=>!o.fitting&&reg.get(o.proto).layer!=='roof')
  const caps=m.objects.filter(o=>reg.get(o.proto).layer==='roof')
  assert.equal(caps.length,expected.size)
  assert.deepEqual(new Set(caps.filter(o=>o.group==='unit').map(pos)),expected,'Cap drift')
  assert.deepEqual(new Set(course.map(pos)),walls,'Wall phase')
  assert.equal(course.length,walls.size+d.bays.filter((b,i)=>i&&b.d<d.bays[i-1].d).length)
  assert.deepEqual(new Set(m.survey.pins.map(h=>pos(W.hex(m,...h)))),pins,'Support drift')
  assert.equal(m.survey.pins.length,pins.size)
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
export function build(lib,d,input=pad(lib.ctx,d),origin=[38,38],reserve=null){
  const {reg}=lib.ctx
  const cursor=shell(lib,input,d,origin)
  // A typed parcel may require a clear shaft before the first fitting.
  // This hook receives an empty copy and returns clearance and view constraints.
  const booking=reserve?.(structuredClone(cursor.m))
  const log=furnish(lib,cursor,d,origin,booking?.keep,booking?.visible)
  const {m,lot,bill}=cursor
  const plan=planKey(m,reg),shape=outline(m,reg)
  assert(!lib.plans.includes(plan),'Existing wall plan')
  const project=P.create((d.version===network?'plan01-':'gen02-')+d.brief.toLowerCase()+'-'+d.seed,d.ref,m)
  if(d.version===network&&d.gates.some(g=>g.id==='service')){
    const door=project.maps[0].objects.find(o=>o.id==='unit-service')
    door.door.locked=true
    door.lock={key:'dispatch',scripted:true,hint:'Collect the delivery key inside.'}
    project.tokens.dispatch='Delivery key'
    project.maps[0].objects.find(o=>o.id==='unit-'+d.bays[0].role+'-0').action={verb:'Collect',apply:{once:'collect',tokens:{dispatch:1},note:'Collected the delivery key.'}}
  }
  const text=P.encode(project,reg)
  const root=P.decode(text,reg)
  assert.equal(P.encode(root,reg),text,'Reopen drift')
  const proof=verify(root.maps[0],reg,d,origin)
  return {root,text,lot,metrics:{...d,origin,plan,shape,knownOutline:lib.shapes.includes(shape),bill,log,proof}}
}
export {draw}
