import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {uses,restricted} from '../../../mapper/loc02/programs.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {measure} from '../../gen02/modular/native.mjs'
import {pad} from '../../gen02/library.mjs'
import {fabric} from '../../plan01/access.mjs'
import {build} from '../../gen02/modular/build.mjs'
import {design,formFor} from './program.mjs'
import {contract,wholeFloor,checkJoins} from './contracts.mjs'
import {compact,sha} from '../inputs.mjs'

const libraries=new WeakMap()
export const source='49b525e4c62a5dec0acc5bac9a1c7233afbb0780232b6d52e86160ff888fd781'
export function supports(ctx){
  if(!libraries.has(ctx)){
    assert(ctx.library,'Install the pinned P10 registry and projects for architectural requests')
    libraries.set(ctx,measure(ctx.kit,ctx.library))
  }
  return libraries.get(ctx)
}
export const datum=[38,38]
// Work in a compact sandbox on the same native datum. Keep the apron in
// the proof but paste only the occupied floor print at the destination.
export function block(lib,d){
  const m=pad(lib.ctx,d)
  for(const k of Object.keys(m.terrain)){
    const [x,y]=k.split(',').map((n,i)=>Number(n)-datum[i])
    if(x< -4||x>d.width+3||y< -4||y>d.height+6)delete m.terrain[k]
  }
  m.spawn=pin(m,[35,35])
  return m
}

function assemble(lib,d,reservation){
  let plan=contract(d)
  let extra
  const reserve=m=>{
    fabric(m,lib.ctx.reg,d,datum)
    checkJoins(m,lib.ctx.reg,{d,origin:datum,contacts:plan})
    if(reservation){
      extra=reservation(m,d,datum)
      plan=contract(d,[{room:extra.room,cells:extra.cells,fixture:extra.main.id}])
      return {keep:extra.keep,visible:extra.visible}
    }
  }
  const {root,metrics}=build(lib,d,block(lib,d),datum,reserve)
  const {reg}=lib.ctx
  const m=root.maps[0],{proof,log}=metrics
  const object=id=>m.objects.find(o=>o.id===id)
  const visits=proof.visits.map((v,i)=>{
    const role=d.bays[i].role
    return {...v,role,restricted:restricted[d.program]===role}
  })
  const fittings=m.objects.filter(o=>o.fitting).map((o,i)=>({id:o.id,face:proof.faces[i]}))
  const links=plan.ports.map(p=>{
    const id='unit-'+p.id,o=object(id)
    const gate=proof.links.find(e=>e.id===id)
    if(['delivery','staff'].includes(p.access)){
      root.tokens.dispatch=restricted[d.program]?'Duty key':'Delivery key'
      o.door.locked=true
      o.lock={key:'dispatch',scripted:true,hint:'Check in at the front desk for authorization.'}
    }
    return {...p,id,a:gate.a,b:gate.b,mouth:gate.h,exterior:gate.exterior}
  })
  const station=object(visits[0].id)
  if(root.tokens.dispatch){
    station.action={verb:'Sign in',apply:{once:'collect',tokens:{dispatch:1},note:'Signed the register and collected the key.'}}
  }else station.action={verb:'Inspect',apply:{note:station.examine}}
  for(const v of visits.slice(1)){
    const o=object(v.id)
    o.action??={verb:'Check',apply:{note:o.examine}}
  }
  if(extra){
    const {objects,pins}=extra
    m.objects.push(...objects)
    m.survey.pins.push(...pins)
  }
  const unit={id:'unit',origin:datum,d,contacts:plan,visits,links,fittings,
    locks:links.filter(p=>object(p.id).lock).map(p=>p.id),mounts:log.filter(o=>o.mount),
    parts:metrics.bill}
  const check=wholeFloor(m,reg,[unit])
  assert(!check.islands,'Disconnected open floor')
  return {root,unit,extra,check}
}

// Exhaust only the declared binary contacts of this lot. No orientation,
// function, requested seed or mask family is changed to force a success.
export function parcel(lib,program,seed,{form=formFor(program,seed),limit=16,reservation}={}){
  assert(Number.isInteger(limit)&&limit>0&&limit<=16)
  const attempts=[]
  for(let i=0;i<limit;i++){
    try{
      const d=design(program,form,seed,i)
      return {...assemble(lib,d,reservation),attempts}
    }catch(e){
      if(!(e instanceof assert.AssertionError)&&!e.message.startsWith('No companion space'))throw e
      const reason=e.message.split('\n')[0]
      if(/^Missing donor|^Missing native|^Unwitnessed join/.test(reason))throw e
      attempts.push({i,reason})
    }
  }
  throw Object.assign(Error('No legal '+form+' for '+program+' after '+limit+' partitions. '+attempts.at(-1).reason),{attempts})
}
export function standalone(ctx,spec){
  const {purpose,seed,time}=spec
  const {root,unit,check,attempts}=parcel(supports(ctx),purpose,seed)
  const generation='loc02/v2.3'
  root.id='loc02-'+purpose+'-'+seed
  root.title=uses[purpose][0]+' · '+seed
  root.hero.hour=time==='night'?22:10
  root.maps[0].lighting=true
  root.location={version:2,generation,spec}
  const text=X.encode(root,ctx.reg),sha256=sha(text),opened=X.decode(text,ctx.reg)
  assert(text===X.encode(opened,ctx.reg),'Parcel reopen drift')
  const report=X.audit(opened,ctx.reg)
  assert.equal(report.errors.length,0,report.errors.join('. '))
  const x=unit.origin
  const bounds=[x[0]-3,x[1]-3,x[0]+unit.d.width+2,x[1]+unit.d.height+4]
  return {text,report,spec,sha256,manifest:compact({generation,spec,bounds,unit,check,attempts,
    inputs:{...ctx.inputs,architecture:source},sha256})}
}
