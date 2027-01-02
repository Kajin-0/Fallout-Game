import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {streams,sha,compact} from '../inputs.mjs'
import {axis,excavate,station} from './cut.mjs'
import {inspectLevel,installations} from './works.mjs'
import {flight,auditFlights} from './flight.mjs'
import {timber} from './bracing.mjs'
import {porter} from './stack.mjs'
import {lift} from './bank.mjs'

const sections=[
  ['drain','Dry sewer','drain'],
  ['tunnel','Utility tunnel','rock'],
  ['plant','Control bunker','works'],
  ['stack','Records vault','refuge'],
  ['reserve','Secured reserve','refuge']
]

function louvers(g,batch){
  const ref=batch.site('gecktunl')
  const {m,reg,proof}=g
  const at=o=>[o.x,o.y].join()
  const overlays=[]
  for(const [part,label,state]of [['DV1000','LUVERS1',12],['DV1019','LUVERS2',5]]){
    const walls=new Set(ref.objects.filter(o=>reg.get(o.proto).label===part).map(at))
    const item=ref.objects.find(o=>!o.solid&&!o.sight&&walls.has(at(o))&&reg.get(o.proto).label===label)
    assert(item,'Unverified tunnel mount')
    for(const e of proof.endpoints)if(e.state===state&&(e.at[0]+e.at[1])%5===0){
      const host=m.objects.find(o=>e.parts.includes(o.id)&&reg.get(o.proto).label===part)
      if(!host)continue
      const {x,y}=host,id='vent-'+overlays.length
      m.objects.push({id,x,y,proto:item.proto,solid:false,sight:false,wallMount:{id:host.id,dx:0,dy:0}})
      overlays.push({id,label,host:host.id,source:ref.id})
    }
  }
  proof.vents=overlays
}

// Each landing has a regular stair even when the car is in service.
// A protected floor checks the same condition on both forms of access.
export function service(ctx,spec,definition=sections,facility=false){
  const {seed}=spec,rng=streams(seed,'station/'),batch=ctx.batch()
  const plan={seed,origin:[46+rng.get('u')%7,46+rng.get('v')%6],
    a:[12+rng.get('width')%3,0],b:[0,-13-rng.get('depth')%2],bank:true}
  if(facility)plan.gallery=true
  const levels=definition.map(([id,title,family],i)=>excavate(ctx.reg,batch,plan,i+1,id,title,family))
  for(let i=1;i<levels.length;i++){
    const a=levels[i-1],b=levels[i]
    const id='run-'+i,h=pin(a.m,axis(a.rooms[i%2?'shaft':'haul'].center,[1,0]))
    const c=W.hex(a.m,...h)
    const p=pair(W.hexAt(b.m,{x:c.x-336,y:c.y+128}))
    flight(id,station(a,h,'descend',id),station(b,p,'ascend',id))
  }
  lift(levels.slice(2),batch)
  const flag='reserve-pass'
  for(const g of levels){
    for(const e of g.m.exits)if(e.to==='reserve'){
      e.when={flags:{[flag]:true}}
      e.denied='The red seal holds. Register at the bunker terminal.'
    }
    if(g.m.id==='tunnel')timber(g,batch)
    if(g.m.id==='drain')louvers(g,batch)
    const actions={
      drain:{blind:['case',{note:'Brushes and an empty sample jar. The outfall has been dry for years.'}],bend:['drum']},
      tunnel:{blind:['drum'],bend:['case']},
      plant:{blind:['panel',{set:{[flag]:true},note:'You register a shift on the terminal. The reserve seal changes to green.'}],west:['case']},
      stack:{blind:['gauge'],bend:['case']},
      reserve:{blind:['gauge',{note:'The last reading is still on the meter. The line remains sealed.'}],bend:['panel']}
    }
    if(facility&&g.rooms.stores)actions[g.m.id].stores=['case']
    installations(g,batch,actions[g.m.id])
    inspectLevel(g)
  }
  const generation=facility?'loc02/v2.8':'loc02/v2.6'
  const title=facility?'Station Twelve':'Service test'
  const root=X.create('loc02-station-'+seed,title+' · '+seed,levels[0].m)
  root.maps=levels.map(g=>g.m)
  root.location={version:2,generation,spec}
  root.hero.hour=spec.time==='night'?22:10
  const friend=porter(root,ctx.reg)
  const text=X.encode(root,ctx.reg),opened=X.decode(text,ctx.reg),report=X.audit(opened,ctx.reg)
  assert.equal(report.errors.length,0,report.errors.join('. '))
  assert(text===X.encode(opened,ctx.reg),'Changed underground project')
  const sha256=sha(text)
  return {text,spec,report,sha256,manifest:compact({generation,spec,sha256,inputs:batch.inputs(),
    seeds:rng.seeds,plan,porter:friend,flights:auditFlights(opened,ctx.reg),below:levels.map(g=>g.proof)})}
}
