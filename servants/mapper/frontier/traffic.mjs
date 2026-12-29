// Schedules are functions of the campaign clock, chart and journey seed.
// No independent animation timer, drifting odometer or roll on F7.
import {hash} from './author.mjs'
import {chart,track,distance,between,trace} from './country.mjs'
import {announce} from './almanac.mjs'
import {position} from './bearing.mjs'
import {currentCall} from './roads.mjs'

const runs=[
  {id:'caravan',label:'Water caravan',other:'wells',lead:205,rest:95},
  {id:'inspection',label:'Acquisition patrol',other:'gecko',lead:328,rest:60}
]
const cache=new WeakMap()
function tracks(routes){
  const grid=chart(routes)
  if(!cache.has(grid)){
    const result=[]
    for(const run of runs){
      if(!routes.sites[run.other]?.map)continue
      const leg=routes.links.find(l=>l.a==='city'&&l.b===run.other||l.b==='city'&&l.a===run.other)
      if(!leg)continue
      const path=track(routes,leg)
      if(leg.a!=='city')path.reverse()
      let length=0
      const lanes=[]
      for(let i=1;i<path.length;i++){
        const p=path[i-1],q=path[i],n=distance(p,q)
        if(!n)continue
        lanes.push({p,q,start:length,end:length+n})
        length+=n
      }
      if(length)result.push({...run,minutes:leg.minutes,lanes,length})
    }
    cache.set(grid,result)
  }
  return cache.get(grid)
}
function motion(run,time,seed){
  const {minutes,rest,lead,length,lanes}=run
  const half=minutes+rest
  const phase=(time+2*half-rest-Math.min(minutes,lead+hash(run.id+'/'+seed)%49))%(2*half)
  const inbound=phase>=half,age=phase%half
  const parked=age>=minutes
  const fraction=parked?1:age/minutes
  const along=(inbound?1-fraction:fraction)*length
  const lane=lanes.find(p=>along<=p.end)||lanes.at(-1)
  const a=lane.p,b=lane.q
  return {at:between(a,b,(along-lane.start)/(lane.end-lane.start)),inbound,parked}
}
export function traffic(routes,r,now,player=position(routes,r)){
  if(r.filed==null||!r.survey)return []
  const all=[]
  for(const run of tracks(routes)){
    const {id,label}=run
    // An audit owns this patrol. A whistle followed by a refusal must
    // not retire the appointment before its watch falls due.
    if(id==='inspection'&&r.events.audit)continue
    if(r.events['passed-'+id]||r.trip?.calls?.some(c=>c.id===id)||r.survey.hooks.some(c=>c.id===id))continue
    const state=motion(run,now-r.filed,r.seed)
    const gap=distance(player,state.at)
    if(gap>58||!trace(chart(routes).cells,player,state.at))continue
    const hail=!!r.trip?.walk&&r.trip.done>0&&r.trip.done<r.trip.minutes&&gap<=24&&
      !state.parked&&!currentCall(r)
    all.push({id,label,...state,hail,gap})
  }
  return all
}
export function signal(root,r,s,id){
  const band=traffic(root.routes,r,s.clockMin).find(v=>v.id===id&&v.hail)
  if(!band||!root.encounters.some(c=>c.id===id))return false
  // Real encounters use the ordinary first-contact key and retire in
  // stops.mjs. A volunteered stop cannot erase a summons still to come.
  const now=s.clockMin
  r.trip.calls=[{id,due:r.trip.done,state:'warned',east:band.inbound,bypass:true,reason:false}]
  announce(r,now,band.label+' · They heard the whistle. The driver is pulling over.')
  return true
}
