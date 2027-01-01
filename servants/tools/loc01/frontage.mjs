import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {components} from '../plan01/access.mjs'
import {projectedJoins} from '../plan01/joins.mjs'
import {seat} from '../gen02/modular/native.mjs'
import {standing} from './fixtures.mjs'
import {inside,role} from '../plan01/network.mjs'

// Keep complete straight runs. JAW is gridded. JCW includes broken
// slats and a sill. REDMENT JAS2 and MODMAIN JCS3 are boarded repairs.
export function outerCourse(m,reg,d,origin,upkeep){
  const lookup=new Map([...reg.values()].filter(p=>p.survey).map(p=>[p.label,p]))
  const parts=new Map(m.objects.filter(o=>reg.get(o.proto).layer==='walls').map(o=>[[o.x,o.y].join(),o]))
  const windows=[]
  for(const [i,b] of d.bays.entries()){
    const starts=[['JAW1000','JAS2'],['JCW1000','JCS3']]
    for(const [first,series] of starts){
      const front=series==='JCS3'
      for(let x=b.a;x<b.a+b.w;x++){
        const pos=t=>{
          const u=2*x+t-Number(front),y=front?b.b+b.d:b.b
          const p=seat(m,origin,u,2*y-(u&1))
          return parts.get([p.x,p.y].join())
        }
        if(reg.get(pos(0)?.proto)?.label!==first)continue
        const record={bay:b.role,first,finish:front?'damaged':'gridded'}
        windows.push(record)
        if(upkeep==='kept'||(upkeep==='patched'&&front))continue
        // JCS3 begins on the wide register, one seat earlier than JCW.
        const cells=Array.from({length:front?5:4},(_,j)=>pos(j-Number(front)))
        const names=cells.map(o=>reg.get(o?.proto)?.label)
        const expected=front?['JCS1000','JCW1000','JCW1001','JCW1002','JCW1003']:
          ['JAW1000','JAW1001','JAW1002','JAS1000']
        if(names.some((v,k)=>v!==expected[k])){record.constraint='return or jamb';continue}
        const replacement=cells.map((o,j)=>lookup.get(j===4?'JCS1000':series+'00'+j))
        for(const [j,p] of replacement.entries()){
          const o=cells[j],original=reg.get(o.proto)
          assert(p?.layer==='walls'&&o.solid&&!o.door&&p.width*p.pivot[0]===original.width*original.pivot[0],
            'Unsupported window register')
          o.proto=p.id
        }
        record.finish='boarded'
      }
    }
  }
  const joins=projectedJoins(m,reg,d,origin)
  // MODMAIN RUF4000 over JCD1002 with the RUF3001 return over
  // JCD1003. This is a shallow wall-supported eave, no free span.
  const g=d.gates.find(g=>g.id==='entry')
  const awning=[]
  if(upkeep!=='vacant')for(const [offset,name] of [[0,'RUF4000'],[1,'RUF3001']]){
    const i=g.x+offset
    assert(g.axis==='H'&&inside(role(d,i,g.y-1))&&role(d,i,g.y)==='street','No eave bearing')
    const p=lookup.get(name),xy=seat(m,origin,i*2,g.y*2,true)
    assert(p?.layer==='roof'&&reg.get(parts.get([xy.x,xy.y-5].join())?.proto)?.label==='JCD100'+(2+offset),'Unsupported canopy')
    m.objects.push({...xy,id:'porch-cap-'+offset,proto:p.id,group:'porch',solid:false,sight:false})
    awning.push(name)
  }
  return {windows,joins,awning}
}
export function frontage(m,reg,d,origin,proof,upkeep){
  const {windows,joins,awning}=outerCourse(m,reg,d,origin,upkeep)
  m.lighting=true
  const lamps=[]
  if(upkeep!=='vacant'){
    const sc=W.compilePlay(m,reg),rooms=components(sc,d)
    const keep=new Set([...proof.faces,...proof.visits.flatMap(v=>[v.companion,v.work,v.out,v.in])].map(String))
    for(const [i,r] of rooms.entries()){
      if(i&&upkeep==='patched')continue
      if(i&&['stock','sleep','parts'].includes(d.bays[i].role))continue
      const fixture=standing(m,reg,r.cells,keep,'light-room-'+i,d.seed,'FLAMP7')
      lamps.push(fixture.id)
    }
  }
  return {windows,joins,awning,lamps}
}
