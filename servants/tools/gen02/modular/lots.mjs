// Compose independent studies on one empty pad. Refuse shared forecourts,
// eaves or overwritten reservations. Leave the input and all proposals intact.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as P from '../../../mapper/project.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {partition} from '../scan.mjs'
import {outline} from '../../plan01/study.mjs'
import {build} from './build.mjs'

export function street(lib,pad,requests){
  const {reg}=lib.ctx,field=structuredClone(pad),keys=new Set(),walk=[],doors=[]
  let count=1,previous=null
  const tokens={}
  for(const [i,{d,origin}] of requests.entries()){
    const {root,lot,metrics}=build(lib,d,pad,origin)
    if(d.rows){
      const mask=outline(d)
      assert(mask!==previous,'Repeated adjacent plan')
      previous=mask
    }
    const m=root.maps[0],prefix='lot'+i+'-'
    const token=prefix+'dispatch'
    if(root.tokens?.dispatch)tokens[token]=root.tokens.dispatch
    for(const k of lot){
      assert(!keys.has(k),'Intersecting lots')
      keys.add(k)
      field.terrain[k]=m.terrain[k]
    }
    for(const part of m.objects){
      const o={...part,id:prefix+part.id}
      if(o.lock?.key==='dispatch')o.lock={...o.lock,key:token}
      if(o.action?.apply?.tokens?.dispatch)o.action={...o.action,apply:{...o.action.apply,once:prefix+'collect',tokens:{[token]:1}}}
      if(o.group)o.group=prefix+o.group
      if(o.door)doors.push(o.id)
      field.objects.push(o)
    }
    field.survey.pins.push(...m.survey.pins)
    walk.push({spawn:m.spawn,visits:metrics.proof.visits})
    count+=d.bays.length+(d.court?1:0)
  }
  const plan=requests.some(q=>q.d.rows)
  if(plan)field.spawn=walk[0].spawn
  const project=P.create(plan?'plan01-street':'gen02-street','Adjacent lots',field)
  Object.assign(project.tokens,tokens)
  const text=P.encode(project,reg)
  const reopened=P.decode(text,reg)
  let sc=W.compilePlay(reopened.maps[0],reg)
  assert.equal(partition(sc).sizes.length,count,'Connected when closed')
  for(const {spawn} of walk)leg(sc,field.spawn,spawn)
  for(const id of doors){
    const door=sc.ids.get(id).o.door
    if(door.locked){
      assert.throws(()=>W.changeDoor(sc,id,true),/Locked/)
      door.locked=false // Authorized traversal on the decoded test copy.
    }
    sc=W.changeDoor(sc,id,true)
  }
  assert(!sc.islands.length,'Street obstruction')
  for(const {visits} of walk)for(const {work} of visits){
    leg(sc,field.spawn,work)
    leg(sc,work,field.spawn)
  }
  return text
}
