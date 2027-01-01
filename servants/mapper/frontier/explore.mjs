// Walking is a layer on the existing road ledger. Freight and the direct
// marches retain their F04 time, watch credit, bargain and single deal.
// Only the campaign engine can advance time, charge money or change a map.
import {reserve,trackingInputs,validNotice,frequencyTest,encounterBand} from './detection.mjs'
import {ensure} from '../project.mjs'
import {object,integer} from '../content.mjs'
import * as R from './roads.mjs'
import {announce,sync,calendar} from './almanac.mjs'
import {hash,mix} from './author.mjs'
import {chart,xy,distance} from './country.mjs'
import {beforeMineRoad,fourTowns,obstacle,journey,locate,position,exposure,course,station} from './bearing.mjs'
import {findCut} from './saddles.mjs'
import {traffic} from './traffic.mjs'
import {checkLines,protection,jurisdiction,sightLine,localHazard} from './pickets.mjs'
import {ordinary,enabled,roadCard} from './range.mjs'
import {cause,selectionDraw} from './deck.mjs'

export const fogStep=16,fogCols=58,fogRows=38
export const discoverable=s=>!!s.map&&(!s.hidden||s.find)
export const radius=s=>s.radius??(s.find?24:35)
export const away=r=>!!(r.trip||r.survey?.camp)
export const underGlass=r=>away(r)&&!r.survey?.local&&R.currentCall(r)?.state!=='at'
const watch=420
const sigs=new WeakMap()
export function signature(routes){
  const table=chart(routes)
  if(!sigs.has(table)){
    const sites=Object.entries(routes.sites).map(([id,v])=>[id,v.x,v.y,v.map,v.radius,v.find,v.hidden])
    const links=routes.links.map(e=>[e.a,e.b,e.via,e.minutes,e.kind,e.pass])
    sigs.set(table,hash(JSON.stringify([table.spec,sites,links])))
  }
  return sigs.get(table)
}
// Unedited release charts only. No discovery, minute, fare or hook is
// awarded by an upgrade. A new bearing never inherits the old grade.
export const sevenRoads=1685354735
export const spurRoads=3348692246
export const hamletRoads=3327572118
// The southern roadheads add discoverable stops. No old leg, fare, terrain
// or site moved. Only this exact published plate can adopt an older survey.
export const southernRoads=2574143183
const editions=[beforeMineRoad,1089055584,1690424561,fourTowns,sevenRoads,spurRoads,hamletRoads,southernRoads]
// Discoveries without road edges add addresses, never new cheap terrain.
const industrial=revision=>editions.indexOf(revision)>=editions.indexOf(sevenRoads)
const knownStop=(routes,r,id)=>r.known[id]&&routes.sites[id]?.map
export function adoptSurvey(road,root){
  if(!road?.survey||!root.routes)return
  const sv=road.survey,current=signature(root.routes)
  const from=editions.indexOf(sv.plate),to=editions.indexOf(current)
  if(from<0||to<=from||!(to===1||root.edition===5))return
  if(from===0&&road.trip?.walk){
    ensure(object(road.trip.walk)&&road.trip.walk.pricedOn===undefined,'Invalid earlier bearing')
    road.trip.walk.pricedOn=sv.plate
  }
  if(industrial(current)&&!industrial(sv.plate)&&road.trip?.walk&&road.trip.walk.pricedOn===undefined)
    road.trip.walk.pricedOn=fourTowns
  sv.plate=current
}

function mark(fog,p,extra=0){
  const x=Math.floor(p[0]/fogStep),y=Math.floor(p[1]/fogStep)
  for(let j=Math.max(0,y-2-extra);j<=Math.min(fogRows-1,y+2+extra);j++){
    for(let i=Math.max(0,x-2-extra);i<=Math.min(fogCols-1,x+2+extra);i++){
      const dx=Math.abs(x-i),dy=Math.abs(y-j),k=i+j*fogCols
      const a=Math.max(0,dx-extra)**2+Math.max(0,dy-extra)**2
      if(!dx&&!dy)fog[k]='2'
      else if(a<=5&&fog[k]==='0')fog[k]='1'
    }
  }
}
export function chartParty(routes,r){
  if(r.survey)return r.survey
  ensure(r.filed!=null,'Leave the city before opening a survey.')
  const fog=Array(fogCols*fogRows).fill('0')
  const seen={}
  for(const id of Object.keys(r.visits)){
    if(!routes.sites[id]?.map)continue
    seen[id]=true;mark(fog,xy(routes.sites[id]))
  }
  // A migration knows only the visited stations and the actual position
  // on the paid leg. Never award observations for a guessed previous path.
  mark(fog,position(routes,r))
  return r.survey={version:1,plate:signature(routes),fog:fog.join(''),seen,walked:0,hooks:[]}
}
export function checkSurvey(record,root){
  const {road:r,state:s}=record,routes=root.routes,sv=r.survey,t=r.trip
  if(sv===undefined){
    ensure(!t?.walk&&!record.field?.visit?.here?.startsWith('outcrop-'),'Missing survey')
    return
  }
  ensure(object(sv)&&r.filed!=null&&sv.version===1&&sv.plate===signature(routes),
    'The saved survey uses a different chart. Open its original project.')
  ensure(typeof sv.fog==='string'&&sv.fog.length===fogCols*fogRows&&!/[^012]/.test(sv.fog)&&
    object(sv.seen)&&Object.entries(sv.seen).every(([id,x])=>x===true&&routes.sites[id]?.map&&r.known[id])&&
    integer(sv.walked,0,s.clockMin-r.filed),'Invalid discovery record')
  ensure(Array.isArray(sv.hooks)&&sv.hooks.length<=6&&new Set(sv.hooks.map(c=>c.id)).size===sv.hooks.length&&
    sv.hooks.every((c,i)=>roadCard(root,c)&&validNotice(r,c)&&!r.events['passed-'+c.id]&&
      integer(c.due,(i?sv.hooks[i-1].due:sv.walked)+1,sv.walked+20160)&&
      c.state==='ahead'&&['reason','east','bypass'].every(k=>typeof c[k]==='boolean')),'Unknown pending road call')
  ensure(sv.localMile===undefined||integer(sv.localMile,0,sv.walked),'Invalid watch')
  checkLines(sv,r,s.clockMin)
  ensure((sv.cuts===undefined||integer(sv.cuts,1,3))&&
    (t?.walk?.cuts===undefined||integer(t.walk.cuts,1,3)&&(t.walk.cuts&sv.cuts)===t.walk.cuts),'Unknown mountain trail')
  if(sv.beacon!==undefined)ensure(typeof sv.beacon==='string'&&sv.seen[sv.beacon]===true,'Unknown signal')
  if(sv.camp!==undefined)ensure(!obstacle(routes,sv.camp),'Invalid position away from town')
  if(sv.local!==undefined)ensure(away(r)&&!R.currentCall(r)&&record.location==='field'&&
    record.field?.visit.here===sv.local&&sv.local===patch(routes,position(routes,r)),'Wrong camp for these coordinates')
  if(!t)return
  if(!t.walk){
    const left=t.minutes-(t.mode==='foot'?t.done:0)
    ensure(!sv.camp&&t.calls.length+sv.hooks.length<=6&&sv.hooks.every(c=>
      c.due>sv.walked+left&&!t.calls.some(a=>a.id===c.id)),'Invalid departure debt')
    return
  }
  if(t.walk.pricedOn!==undefined)ensure((t.walk.pricedOn===beforeMineRoad&&
    editions.indexOf(sv.plate)>0||t.walk.pricedOn===fourTowns&&industrial(sv.plate)),'Invalid departure chart')
  ensure(integer(t.walk.pathfinder??0,0,R.pathfinder(s)),'Invalid walking rate')
  const {goal,origin}=t.walk
  ensure(typeof t.to==='string'&&object(t.walk),'Invalid overland destination')
  ensure(t.mode==='foot'&&t.fare===0&&t.from===r.at&&t.id===r.serial&&t.walk.version===1&&
    !obstacle(routes,goal)&&!obstacle(routes,origin)&&integer(t.began,r.filed,s.clockMin)&&
    integer(t.minutes,1,250000)&&integer(t.done,0,Math.min(t.minutes,s.clockMin-t.began,sv.walked))&&
    distance(origin,sv.camp||xy(routes.sites[r.at]))<1e-8&&
    (t.to===''||knownStop(routes,r,t.to)&&distance(goal,xy(routes.sites[t.to]))<1e-8)&&
    Array.isArray(t.calls)&&t.calls.length<=1&&t.calls.every(c=>integer(c.due,0,t.done)&&
    ['warned','at','past'].includes(c.state)),'Invalid cross-country leg')
  journey(routes,t)
}
export function patch(routes,p){
  const c=chart(routes).at(p)
  ensure(c?.rate,'No safe ground')
  return 'outcrop-'+c.id+'-'+Math.floor(p[0]/40)+'-'+Math.floor(p[1]/40)
}
export function preview(routes,r,s,goal,stop=''){
  ensure(!R.currentCall(r),'Settle the interruption first.')
  ensure(!r.trip||r.trip.mode==='foot','The driver has your ticket. Stop at the next post.')
  const origin=position(routes,r)
  const error=obstacle(routes,goal)
  ensure(!error,error)
  ensure(!stop||knownStop(routes,r,stop)&&distance(goal,xy(routes.sites[stop]))<1e-8,'Unknown destination')
  ensure(distance(goal,origin)>1e-6,'You are here.')
  const path=course(routes,origin,goal,s.clockMin,r.survey?.cuts,R.pathfinder(s))
  ensure(path,'No crossing. Try the near bank.')
  const cell=chart(routes).at(goal)
  return {goal,origin,path,cell,stop,minutes:path.minutes,arrival:s.clockMin+path.minutes,
    expires:calendar(r,s.clockMin)?.left<=path.minutes&&!r.events.dispatch}
}
export function halt(routes,r){
  const t=r.trip,sv=r.survey
  ensure(t?.mode==='foot'&&!R.currentCall(r),'This leg cannot be abandoned here.')
  sv.camp=position(routes,r)
  // Minute debt follows a diversion. Short hops, pausing and changing
  // bearings cannot discard, repeat or inspect the next scheduled visit.
  for(const c of t.calls)if(c.state==='ahead')sv.hooks.push({...c,due:sv.walked+c.due-t.done})
  sv.hooks.sort((a,b)=>a.due-b.due)
  delete r.trip
}
export function launchWalk(routes,r,s,goal,stop=''){
  const q=preview(routes,r,s,goal,stop)
  const sv=chartParty(routes,r)
  if(r.trip)halt(routes,r)
  delete sv.local
  delete sv.beacon
  const t=r.trip={id:r.serial,walk:{version:1,origin:q.origin,goal:[...goal]},began:s.clockMin,
    from:r.at,to:stop,done:0,mode:'foot',fare:0,minutes:q.minutes,calls:[]}
  // Cost and geometry stay fixed until the next deliberate bearing.
  if(sv.cuts)t.walk.cuts=sv.cuts
  if(R.pathfinder(s))t.walk.pathfinder=R.pathfinder(s)
  return t
}
export function ticket(routes,r,s,to,mode,deal,standing){
  const sv=chartParty(routes,r)
  ensure(!sv.camp,'Reach a post before joining the line.')
  const t=R.book(routes,r,s,to,mode,(q,ledger,state)=>{
    if(!sv.hooks.length)return deal(q,ledger,state)
    // Never squeeze several owed calls into the last minutes of a short diversion.
    return sv.hooks.filter(c=>c.due<=sv.walked+q.minutes)
      .map(c=>({...c,due:Math.min(c.due-sv.walked,q.minutes-1)}))
  },standing)
  // A compromised gunner counts the seats. The four-place bench
  // fills earlier when there is a second sleeper or refugees on the road.
  if(mode==='freight'&&s.story?.countSeats&&!s.story.fullTruck){
    const {train={},latch_joined,buzzer_joined}=s.story
    const seated=id=>!train.gone?.[id]&&!train.rooms?.[id]
    const riders=Object.keys(train.reserve||{}).filter(seated)
    if(s.companion&&!s.companion.waitingZone&&!s.companion.dead)riders.push(s.companion.id)
    if(riders.includes('souvenir')&&
      (riders.length+1+(latch_joined&&seated('latch')?2:0)+(buzzer_joined&&seated('buzzer')?1:0)>4||
       Object.values(r.sweeps||{}).some(k=>k.state==='evacuated'))){
      s.story.fullTruck=true
    }
  }
  sv.hooks.splice(0,t.calls.length)
  delete sv.beacon
  return t
}
// The same seven-hour stretch has the same draw whether traversed as one
// march or dozens of clicks. Time and the ground underfoot choose the pool.
export function watchCall(root,r,s,p,skills,standing={},luck){
  const sv=r.survey,cell=chart(root.routes).at(p)
  const rng=mix(hash('mile/'+r.seed+'/'+sv.walked))
  const first=cause(r,s),badge=R.status(s,r)
  const favor=R.watchCredit(r.at,'','foot',standing)
  const chance=Math.max(2,Math.min(85,exposure(cell,s.clockMin)+protection(r,cell)+
    (badge==='Wanted'?14:0)+(r.events.rations?5:0)-(r.events.scout?12:0)-favor))
  const roll=rng()
  const deck=root.encounters||[]
  let card=first&&deck.find(c=>c.id===first)
  if(sv.hooks.some(c=>c.id===first))card=null
  const certain=!!card
  // The cooldown belongs to the walk, not the click. Old mid-walk saves
  // without mileage keep their original ceiling until the next departure.
  const later=enabled(root)&&(r.trip.localSeen||sv.localMile!==undefined)
  if(enabled(root)&&!card&&(sv.hooks.length||
    later&&(sv.localMile===undefined||sv.walked-sv.localMile<2*watch)||
    sv.walked-(r.events.rangeMile??-watch)<watch))return
  if(!card&&frequencyTest(s,chance,roll)){
    let weight=0
    const pool=[]
    const kind=cell.road?.edge.kind||cell.area?.kind||cell.kind
    const local=sv.lines?.[jurisdiction(cell)]&&localHazard(cell)
    const bands=traffic(root.routes,r,s.clockMin,p)
    if(!later)for(const c of deck){
      if(r.events['passed-'+c.id]||sv.hooks.some(v=>v.id===c.id)||c.id!==local&&!c.kinds.includes(kind))continue
      if(c.cross&&(!c.cross.includes(cell.id)||c.period&&c.period!==(encounterBand(s.clockMin)==='night'?'night':'sun')))continue
      if(c.near&&distance(p,xy(root.routes.sites[c.near]))>c.radius)continue
      // The two scheduled crews can't also show up across the range.
      if((c.id==='caravan'||c.id==='inspection')&&!bands.some(v=>v.id===c.id&&v.gap<=24))continue
      if(c.id==='poster'&&(r.events.packsQuiet||badge!=='Wanted')||c.id==='survey'&&(!r.events.survey||r.events.bid))continue
      if(c.id==='flour'&&cell.area?.id!=='rail')continue
      const bias=c.id===local?3:c.id==='inspection'&&cell.area?.id==='apron'?4:c.id==='caravan'&&cell.road?3:1
      weight+=c.weight*bias
      pool.push([c,weight])
    }
    const draw=selectionDraw(s,weight,rng(),luck)
    card=pool.find(([,end])=>end>draw)?.[0]
    if(enabled(root)&&(!local||card?.id!==local)){
      const stop=ordinary(r,kind,0,cell.id,!!card,'foot',skills,s.sneak,s,root,0,cell.road?.edge,()=>cell)
      if(stop){
        delete r.events.scout
        return {...stop,state:'warned',due:r.trip.done}
      }
    }
  }
  const badgeHere=sv.lines?.[jurisdiction(cell)]?.duty
  const escorted=!!badgeHere&&card?.id===localHazard(cell)
  if(!escorted&&card?.danger&&!r.events.scout&&skills<40&&!s.sneak)rng()
  delete r.events.scout
  if(card)return reserve({id:card.id,state:'warned',due:r.trip.done,east:rng()<.5,reason:certain},
    r.seed+'/mile/'+sv.walked,trackingInputs(s,skills),escorted,()=>cell)
}
export function advance(root,r,s,minutes,tick,skill=0,standing,pauseAtSight=false,luck){
  ensure(r.trip&&integer(minutes,0,250000),'No active bearing')
  const {routes}=root
  const t=r.trip,sv=chartParty(routes,r)
  if(R.currentCall(r))return []
  const extra=s.perks?.includes('scout')?1:0
  const path=journey(routes,t),fog=sv.fog.split(''),found=[],grid=chart(routes)
  let remaining=Math.min(minutes,t.minutes-t.done)
  const candidates=Object.entries(routes.sites).filter(([id,site])=>!sv.seen[id]&&(discoverable(site)||knownStop(routes,r,id)))
  if(remaining>0)delete sv.local
  while(remaining>0){
    let n=remaining
    if(t.walk)n=Math.min(n,watch-sv.walked%watch,(sv.hooks[0]?.due??Infinity)-sv.walked)
    else n=Math.min(n,(t.calls.find(c=>c.state==='ahead')?.due??Infinity)-t.done)
    ensure(n>0,'Unsettled road appointment')
    // Step to a genuine change of knowledge at its paid minute. Crossing
    // this line in a large jump or one-minute increments gives the same log.
    const notices=[]
    let boundary='',cut
    for(let step=1;step<=n;step++){
      const p=locate(path,t.done+step)
      for(const [id,site] of candidates){
        if(!sv.seen[id]&&distance(p,xy(site))<=radius(site)+extra*fogStep){
          notices.push([id,site])
        }
      }
      if(t.walk){
        cut=findCut(grid,p,sv.cuts)
        const id=jurisdiction(grid.at(p))
        if(id&&!sv.lines?.[id])boundary=id
      }
      if(notices.length||boundary||cut){n=step;break}
    }
    const start=t.done
    const paid=t.walk?R.travelTime(t,s,n,tick):R.advance(r,s,n,tick)
    if(t.walk)sync(r,s.clockMin)
    for(let i=1;i<=paid;i++)mark(fog,locate(path,start+i),extra)
    if(t.mode==='foot')sv.walked+=paid
    if(paid<n||s.hp<=0)break
    remaining-=paid
    if(cut){
      sv.cuts=(sv.cuts||0)|cut.bit
      announce(r,s.clockMin,cut.title+' · '+cut.clue+' Faster crossing from your next route.')
    }
    if(boundary)sightLine(r,boundary,s.clockMin)
    for(const [id,site] of notices){
      sv.seen[id]=true
      if(!r.known[id]){found.push(id);sv.beacon=id}
      R.discover(r,id,s.clockMin,'Sighted '+site.title+' · '+station(xy(site))+'.')
    }
    if(t.walk){
      let call
      if(sv.hooks[0]?.due===sv.walked)call={...sv.hooks.shift(),state:'warned',due:t.done}
      else if(sv.walked%watch===0)call=watchCall(root,r,s,position(routes,r),skill,standing,luck)
      if(call){
        if(!call.reason&&enabled(root)){t.localSeen=true;sv.localMile=sv.walked}
        t.calls=[call]
      }
    }
    if(t.walk&&!t.to&&t.done===t.minutes){
      // A click on the exact coordinates of an unknown landmark can land
      // there after discovery. A near miss remains a real final approach.
      t.to=Object.keys(sv.seen).find(id=>distance(xy(routes.sites[id]),t.walk.goal)<1e-8)||''
    }
    if(R.currentCall(r)||pauseAtSight&&t.walk&&(found.length||boundary||cut))break
  }
  sv.fog=fog.join('')
  return found
}
export function arrive(routes,r,now){
  const t=r.trip
  ensure(t&&t.done===t.minutes&&!R.currentCall(r),'Finish the approach first.')
  delete r.survey.local
  if(t.to){
    if(t.mode==='freight')for(const c of r.survey.hooks)c.due-=t.minutes
    delete r.survey.localMile
    delete r.survey.camp
    r.survey.seen[t.to]=true
    delete r.survey.beacon
    if(r.events.inlandReport&&!routes.sites[t.to].find){
      r.reports??={}
      r.reports[t.to]=r.events.inlandReport
      delete r.events.inlandReport
      announce(r,now,'A dispatch rider beat you to '+routes.sites[t.to].title+'. The local watch now has Vault City’s warrant.')
    }
    R.land(r,now,t.to,routes.sites[t.to].title)
    return t.to
  }
  r.survey.camp=position(routes,r)
  delete r.trip
  return ''
}
