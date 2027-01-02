import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {noise} from '../../../mapper/environment/soil.mjs'
import {parcel} from '../architecture/parcel.mjs'
import {install,formOf} from '../architecture/neighborhood.mjs'
import {fencing,installFence} from '../interiors/pen.mjs'
import {dressRooms} from '../interiors/rooms.mjs'
import {network} from '../people/seats.mjs'
import {reservations} from '../people/shifts.mjs'
import {currentShift} from '../../../mapper/rotations.mjs'
import {waypoints} from './junction.mjs'
import {face,clearRun} from './square.mjs'
import {exchange} from './freight.mjs'

function strongpoint({frame,reg,library,batch,tokens,conditions}){
  const {m,nodes,bounds:[l,t,r,b],rng}=frame
  const unit=parcel(library,'guard-post',rng.get('enclosed'))
  const form=formOf('magazine',unit.unit)
  const seed=rng.get('cordon')
  const width=form.width+4,height=form.height+5
  const check=frame.plots.find(p=>p.id==='papers')
  const avoid=new Set(m.objects.map(o=>W.address(m,o)))
  // Make a summed area table over rights of way, footings and shoulders.
  // A single central latch faces an unobstructed inspection apron.
  const bad=new Map()
  const count=(i,j)=>bad.get(i+100*j)||0
  for(let x=l;x<=r;x++)for(let y=t;y<=b;y++){
    const g=nodes.get(String([x,y]))
    const taken=!g||g.keep||g.lot||g.lane||g.edge<2||g.exclude||g.contaminated||avoid.has(g.k)
    bad.set(x+100*y,Number(!!taken)+count(x-1,y)+count(x,y-1)-count(x-1,y-1))
  }
  const sites=[]
  for(let i=l+2;i<=r-width-2;i++)for(let j=t+2;j<=b-height-4;j++){
    const e=i+width+1,f=j+height+3
    if(count(e,f)-count(e,j-2)-count(i-2,f)+count(i-2,j-2))continue
    const k=2+Math.floor(noise(seed,i,j,33)*(width-4))
    const rank=Math.hypot(i+k-check.apron[0],j+height+1-check.apron[1])+noise(seed,i,j,3)*4
    sites.push({i,j,k,rank})
  }
  const pick=sites.sort((a,b)=>a.rank-b.rank)[0]
  assert(pick,'No complete fortified compound on the outer street')
  const {i,j,k}=pick
  for(let x=i-1;x<=i+width+1;x++)for(let y=j-1;y<=j+height+3;y++)nodes.get(String([x,y])).keep=true
  const key='garrison-pass'
  tokens[key]='Inspection pass'
  const gate=installFence(m,fencing(reg,batch),[i,j],width,height,k,'palisade',key)
  gate.lock=key
  const leaf=m.objects.find(o=>o.id===gate.id)
  leaf.label='Garrison gate'
  leaf.lock.hint='No pass. Check in at the duty office.'
  dressRooms(unit,reg,batch,conditions)
  const plot={id:'magazine',origin:[i+3,j+3],form,rect:[i,j,i+width,j+height]}
  const annex=install(m,plot,unit,reg,tokens)
  return {compound:{unit:annex.unit,gate,plot,candidates:sites.length}}
}

function assignWatch(sc,d,reg,labor){
  const m=sc.map,ward=labor.wards.find(a=>a.id===m.id)
  const {gate}=d.yard.works.compound
  const [x,y]=gate.origin
  const fit=waypoints(sc,d)
  const post=fit(pin(m,[x+gate.k+1,y+gate.height+1]))
  const workers=m.actors.filter(a=>a.workPlan)
  const relief=workers.filter(a=>a.workPlan.post==='papers-watch')
  const patrol=[post,fit(pin(m,[x+1,y+gate.height+1])),fit(pin(m,[x+gate.width-2,y+gate.height+1]))]
  assert.equal(relief.length,2)
  for(const a of relief){
    const j=ward.jobs.find(j=>j.id===a.id)
    j.position=post
    j.patrol=a.patrol=patrol
    for(const r of a.shifts)if(r.kind==='work')r.cell=post
    // Both initial hours have one active watch. The other member still
    // reports to a distinct bed or meal, never a duplicate at the gate.
    const first=currentShift(a,sc.hour*60)
    const {x,y}=W.hex(m,...(first.cell||patrol[0]))
    Object.assign(a,{x,y})
  }
  ward.coverage={...reservations(workers),...network(m,reg,workers,d)}
  return {post,patrol,guards:relief.map(a=>a.id)}
}

export const mercer={
  title:'Fort Mercer',profile:'high_saddle',bounds:[15,18,85,82],
  history:'Supply raids drove arms and ammunition behind a new wire cordon. The old office handles passes.',
  work:'watch',resource:'water',
  wards:[{id:'fort',name:'The garrison',position:[0,0],uses:['papers','bunks','canteen']}],
  purpose:{papers:'sheriff',bunks:'tenement',canteen:'saloon'},
  journeys:[{role:'public',stops:['papers','bunks','canteen']}],
  conditions:{technology:'grid',maintenance:'kept',security:'fortified',scarcity:'plentiful'},
  staff:[
    ['papers','Duty officer','intake',null,'Helen','F','watch'],
    ['papers','Day guard','watch',null,'Preston','M'],
    ['papers','Night guard','watch','relief','Felicia','F'],
    ['canteen','Cook','kitchen',null,'Lyman','M']
  ],
  square:strongpoint,
  walk:'Try the perimeter without a pass. Check in at the duty office. Inspect the magazine and check the night relief.',
  setup({ctx,root,manifest,ward}){
    const {m,d,sc}=ward('fort')
    const {unit,gate}=d.yard.works.compound
    const intake=face(sc,d,'papers','intake')
    exchange(intake.o,{id:'on-list',verb:'Sign in',outgoing:gate.lock,
      note:'The duty officer stamps your pass. Report to the guardhouse inside the wire.'})
    const [desk,magazine]=unit.visits
    const counter=m.objects.find(o=>o.id===desk.id)
    const last=m.objects.find(o=>o.id===magazine.id)
    assert(counter.action?.apply?.tokens?.['magazine-key']&&magazine.restricted)
    counter.action.apply.note='Stamp and signature match. Take the cabinet key and check the stores.'
    exchange(last,{id:'examined',verb:'Inspect stores',flags:{checked:true},
      note:'Both rows of rifles are here. The empty slings belong to the two gate guards.'})
    const watch=assignWatch({...sc,hour:root.hero.hour},d,ctx.reg,manifest.labor)
    const road=clearRun(sc,intake.visit.out,gate.apron,[watch.post])
    const extended=W.compilePlay({...m,objects:m.objects.map(o=>o===sc.ids.get(gate.id).o?
      {...o,door:{open:true}}:o)},ctx.reg)
    const aisle=clearRun(extended,gate.apron,desk.out,[watch.post])
    assert(aisle.filter(h=>String(h)===String(gate.mouth)).length===1)
    return {watch,desk,magazine,gate,road,aisle}
  }
}
