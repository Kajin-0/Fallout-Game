// Test perception inputs, physical investigation, loss and the local
// consequences separately from the browser attack and theft tests.
import assert from 'node:assert/strict'
import {neighbors,validReports} from './social.mjs'
import {load} from './civic_driver.mjs'
import {localState,initialState} from './session.mjs'
import {residents} from './residents.mjs'
import * as W from './world.mjs'
const {root,reg}=load()
const map=root.maps.find(m=>m.id==='yard')
const scene=W.compile(map,reg)
function fixture(){
  const visit=initialState(root,'yard'),area=localState(visit)
  const list=map.actors.map(a=>({...a,cell:scene.at(a),isNpc:true,hp:a.hp??30}))
  const actor=id=>list.find(t=>t.id===id)
  const speech=[]
  const player={...scene.start,cell:scene.start}
  const mapper={scene,trace:scene.trace,hidden:()=>false,actors:()=>list}
  let k=0
  const api={state:{clockMin:550},actor,player,sync(){},battle:()=>false,free:()=>true,live:()=>true,
    note(){},say:(t,s)=>speech.push([t.id,s]),karma:n=>k+=n,road:()=>[],fight(){throw Error('False alarm')},
    distance:(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.32)/84,facing:()=>2}
  const s={api,root,visit,area,zone:{mapper},map,telemetry:{enters:[]},options:{},triggers(){},installShops(){},seenDeaths(){}}
  Object.assign(s,residents(s),neighbors(s))
  s.initRoster()
  return {s,api,area,visit,speech,karma:()=>k,watch:actor('dw-brass'),clerk:actor('dw-latch'),friend:actor('dw-pail')}
}
{
  const {s,api,area,visit,speech,watch,karma}=fixture()
  const from=watch.cell
  const to=scene.at(W.hex(map,27,26))
  s.observe(watch,{direct:false,visible:[],seen:[],heard:true,loud:true,where:to})
  assert(!area.reports[watch.id].account)
  assert.match(s.account(watch),/Heard/)
  let last=from,n=0
  for(let i=0;i<210&&area.reports[watch.id].alarm;i++){
    s.advance(.05)
    if(last!==watch.cell){assert(last.near.includes(watch.cell));last=watch.cell;n++}
  }
  assert(n>0&&!area.reports[watch.id].alarm&&!watch.hostile)
  assert(api.distance(watch,to)<=1.6)
  assert.equal(karma(),0);assert(!Object.keys(visit.standing).length)
  assert.equal(speech.at(-1)[0],watch.id)
  console.log('PASS hears, investigates on legal edges and clears without blame',n)
}
{
  const {s,api,area,visit,clerk,friend,karma}=fixture()
  friend.dead=true;friend.hp=0
  visit.deaths[friend.id]=true
  const origin=clerk.cell
  const blind=scene.cells.find(c=>api.distance(clerk,c)<5&&scene.trace(origin,c,'sight'))
  assert(blind)
  Object.assign(friend,{x:blind.x,y:blind.y,cell:blind})
  s.watches(()=>true)
  assert.equal(s.account(clerk),'')
  const at=origin.near[0]
  Object.assign(friend,{x:at.x,y:at.y,cell:at})
  s.watches(()=>true)
  assert.equal(area.reports[clerk.id].lost,friend.id)
  assert.match(s.account(clerk),/set a place/)
  assert.match(s.closing(clerk),/13:10/)
  api.state.clockMin+=240
  assert(!s.closing(clerk)&&!s.opinion(clerk))
  assert.equal(karma(),0);assert(!Object.keys(visit.standing).length)
  assert(validReports(area.reports,map,api.state.clockMin))
  console.log('PASS discovering a body changes service and speech without identifying the killer')
}
{
  const {s,area,api,clerk,friend,visit,karma}=fixture()
  const side=friend.faction
  s.remember()
  const event={direct:false,visible:[friend],seen:[friend],heard:true,loud:true,where:friend}
  s.observe(clerk,event)
  assert(s.charges([friend]))
  assert.equal(karma(),-5);assert.equal(visit.standing[side],-1)
  const lower=s.opinion(clerk)
  assert(lower<0)
  friend.dead=true
  for(let i=0;i<3;i++){
    s.observe(clerk,event);s.charges([friend])
  }
  assert.equal(karma(),-25);assert.equal(visit.standing[side],-3)
  assert(s.opinion(clerk)<lower)
  assert(s.closing(clerk));assert.match(s.account(clerk),/kill/)
  const m=area.reports
  assert(validReports(m,map,api.state.clockMin))
  for(const bad of [{account:{id:'bogus',kind:'killing',at:1}},{lost:clerk.id},{shut:800},
     {alarm:{x:0,y:-22,at:45}},{account:{id:friend.id,kind:'pocket',at:2,sent:'other'}}]){
    assert(!validReports({[clerk.id]:bad},map,api.state.clockMin))
  }
  s.rollback()
  assert(!s.closing(clerk)&&!s.account(clerk))
  assert.deepEqual(visit.standing,{})
  console.log('PASS party harm, escalation, deduplication, personal opinion, invalid accounts and encounter reset')
}
