// Compose independent studies on one empty pad. Refuse shared forecourts,
// eaves or overwritten reservations. Leave the input and all proposals intact.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as P from '../../../mapper/project.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {partition} from '../scan.mjs'
import {build} from './build.mjs'

export function street(lib,pad,requests){
  const {reg}=lib.ctx,field=structuredClone(pad),keys=new Set(),walk=[],doors=[]
  let count=1
  for(const [i,{d,origin}] of requests.entries()){
    const {root,lot,metrics}=build(lib,d,pad,origin)
    const m=root.maps[0],prefix='lot'+i+'-'
    for(const k of lot){
      assert(!keys.has(k),'Intersecting lots')
      keys.add(k)
      field.terrain[k]=m.terrain[k]
    }
    for(const part of m.objects){
      const o={...part,id:prefix+part.id}
      if(o.group)o.group=prefix+o.group
      if(o.door)doors.push(o.id)
      field.objects.push(o)
    }
    field.survey.pins.push(...m.survey.pins)
    walk.push({spawn:m.spawn,visits:metrics.proof.visits})
    count+=d.bays.length
  }
  const text=P.encode(P.create('gen02-street','Adjacent lots',field),reg)
  const reopened=P.decode(text,reg)
  let sc=W.compilePlay(reopened.maps[0],reg)
  assert.equal(partition(sc).sizes.length,count,'Connected when closed')
  for(const {spawn} of walk)leg(sc,field.spawn,spawn)
  for(const id of doors)sc=W.changeDoor(sc,id,true)
  assert(!sc.islands.length,'Street obstruction')
  for(const {visits} of walk)for(const {work} of visits){
    leg(sc,field.spawn,work)
    leg(sc,work,field.spawn)
  }
  return text
}
