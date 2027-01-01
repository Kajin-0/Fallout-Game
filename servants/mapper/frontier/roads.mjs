import {encounterBand} from './detection.mjs'
import {durationRisk} from './range.mjs'
// Original route sketch. Coordinates are survey-paper units, not map hexes.
// Day fractions are integral minutes, even with the earned reductions.
import {country,checkCountry} from './country.mjs'
import {integer,object,text} from '../content.mjs'
import {ensure,page} from '../project.mjs'
import {validId} from '../world.mjs'
import {announce,DAY,sync,checkCalendar,calendar} from './almanac.mjs'
export const terrain={
  pipeline:{name:'Service trench',risk:32,seat:8},
  flats:{name:'Saline flats',risk:27,seat:7},
  ruts:{name:'Freight ruts',risk:31,seat:9},
  range:{name:'Cattle road',risk:36,seat:9},
  ridge:{name:'High country',risk:48,seat:14},
  highway:{name:'Old blacktop',risk:29,seat:10},
  alkali:{name:'Dry wash',risk:44,seat:11},
  coast:{name:'Pass and ferry',risk:52,seat:14}
}
export function geography(){
  const sites={}
  const post=(id,title,x,y,hint,map=null,hidden=false)=>sites[id]={title,x,y,hint,map,hidden}
  post('city','Vault City',704,263,'Common scales on the pipeline and the road back to the Courtyard.')
  post('gecko','Gecko',785,128,'Follow the water main north to Gecko’s reactor town — a work shift is waiting to get paid.')
  post('modoc','Modoc',456,163,'Take the creek road west to Modoc — twelve farms and a dry grain barn facing winter.')
  post('wells','Dry Wells',556,316,'The old southern pump yard — look for the blue water tower.','yard')
  post('redding','Redding',228,306,'Railhead and mining town. The Republic is buying up every ton of freight that moves.')
  post('den','The Den',231,147,'Rough trading town running freight, slaves, and smuggled flour.')
  post('klamath','Klamath',181,59,'Trapper town up on the northern mountain trail.')
  post('reno','New Reno',494,466,'Casino lights, crime families, and the Escrow road.')
  post('hills','Broken Hills',726,538,'Mining town at the southern split in the freight line.')
  post('depot','Army Depot',387,388,'Pre-war Army Depot behind an active sentry perimeter.',null,true)
  post('vault','Vault 26',329,516,'Buried behind an old pre-war freight shed.',null,true)
  post('navarro','Navarro',86,457,'Coastal route leading toward the western military base.',null,true)
  const links=[]
  function edge(a,b,days,kind,pass,via){
    links.push({a,b,minutes:Math.round(days*DAY),kind,pass,via})
  }
  edge('city','gecko',1,'pipeline','sneed',[[721,223],[756,194],[760,159]])
  edge('city','modoc',1.5,'flats','artie',[[637,235],[599,192],[516,189]])
  // The two-spur alignment adds a quarter-day to the direct cattle road.
  edge('city','wells',.625,'ruts','artie',[[673,291],[624,297]])
  edge('wells','modoc',1.125,'ruts','artie',[[508,300],[503,243],[462,198]])
  edge('modoc','den',1.5,'range','artie',[[395,177],[336,137],[280,142]])
  edge('den','klamath',2,'ridge','artie',[[188,123],[209,98]])
  edge('modoc','redding',2,'range','artie',[[399,224],[335,245],[296,293]])
  edge('den','redding',2,'alkali','artie',[[249,189],[225,227]])
  edge('redding','reno',2.5,'highway','cass',[[296,347],[348,404],[422,446]])
  edge('reno','city',3,'highway','cass',[[575,420],[625,363],[686,332]])
  edge('reno','vault',1.5,'ridge','cass',[[416,490],[387,478],[369,510]])
  edge('reno','depot',1.5,'ridge','cass',[[454,451],[432,410]])
  edge('reno','hills',2,'alkali','cass',[[538,498],[648,505]])
  edge('hills','city',2,'alkali','cass',[[750,487],[749,409],[713,361]])
  edge('redding','navarro',2.5,'coast','ferry',[[147,353],[131,409]])
  return {sites,links,country:country()}
}
export function validateRoutes(root){
  const {sites,links}=root.routes
  ensure(object(sites)&&sites.city&&Array.isArray(links)&&links.length<=160,'Missing road atlas')
  const point=([x,y])=>integer(x,24,896)&&integer(y,24,576)
  for(const [id,s] of Object.entries(sites)){
    ensure(validId(id)&&text(s?.title,40)&&point([s.x,s.y])&&text(s.hint,170)&&
      (s.map===null||page(root,s.map))&&typeof s.hidden==='boolean'&&
      (s.side===undefined||['above','below'].includes(s.side))&&
      (s.find===undefined||typeof s.find==='boolean'&&(!s.find||s.map)),'Invalid destination '+id)
  }
  const used=new Set()
  for(const l of links){
    const key=[l.a,l.b].sort().join('/')
    ensure(sites[l.a]&&sites[l.b]&&l.a!==l.b&&!used.has(key)&&Object.hasOwn(terrain,l.kind)&&
      ['artie','sneed','cass','ferry',''].includes(l.pass)&&integer(l.minutes,60,20160)&&
      Array.isArray(l.via)&&l.via.length<=24&&l.via.every(p=>Array.isArray(p)&&p.length===2&&point(p)),'Invalid road '+key)
    used.add(key)
  }
  checkCountry(root.routes,terrain)
}
export function links(routes,from){
  return routes.links.filter(l=>l.a===from||l.b===from).map(l=>l.a===from?l:{...l,a:from,b:l.a,via:[...l.via].reverse()})
}
export function line(routes,leg){
  const at=id=>[routes.sites[id].x,routes.sites[id].y]
  return [at(leg.a),...leg.via,at(leg.b)]
}
export function status(s,r){
  const f=s.story||{}
  if(f.vcLockdown||f.vcWantedMurder||f.heat>=8||['gate','bell','outlaw','indentured'].includes(f.act1Outcome)||r.events.wanted)return 'Wanted'
  if(r.events.claim)return 'Marked Dead'
  return f.passRevoked||f.heat>=4?'Flagged':'Clean'
}
export function timeFor(edge,passes={}){
  const factor=!passes[edge.pass==='ferry'?'cass':edge.pass]?1:
    edge.pass==='artie' ? .65 : edge.pass==='ferry' ? .6 : .5
  return Math.round(edge.minutes*factor)
}
export function passes(s,r){
  const f=s.story||{}
  return {sneed:!!(!f.chiefServant&&f.manifoldStatus!=='sabotaged'&&
      (f.act1Outcome==='gate'||f.manifoldStatus==='mapped'&&f.conduitReported||r.events.sneed)),
    artie:!!r.events.artie,cass:!!r.events.cass}
}
// Help with watches follows this particular road. Read the existing
// settlement ledger at confirmation. A paid ticket keeps the quoted risk.
const station={wells:'families',gecko:'gecko',modoc:'modoc',redding:'redding'}
export function watchCredit(from,to,mode,standing={}){
  const marks=[...new Set([station[from],station[to],mode==='freight'?'freight':'crews'].filter(Boolean))]
  const value=marks.reduce((n,k)=>{
    const score=standing[k]||0
    return n+Math.sign(score)*(Math.abs(score)>=10?7:Math.abs(score)>=4?4:0)
  },0)
  return Math.min(12,Math.max(-12,value))
}
export function pathfinder(s){
  return Math.min(2,s.perks?.filter(id=>id==='pathfinder').length||0)
}
export function quote(routes,r,s,destination,mode='foot',standing){
  const edge=links(routes,r.at).find(l=>l.b===destination)
  ensure(edge&&['foot','freight'].includes(mode),'No direct road')
  const factor=terrain[edge.kind],scheduled=timeFor(edge,passes(s,r)),freight=mode==='freight'
  const minutes=freight?scheduled:Math.ceil(scheduled*(1-pathfinder(s)/4))
  const night=encounterBand(s.clockMin)==='night'
  const fare=freight?Math.ceil(factor.seat*minutes/DAY):0
  const pursued=status(s,r)==='Wanted'
  const local=r.reports?.[destination]||0
  const credit=watchCredit(r.at,destination,mode,standing)
  const risk=Math.max(9,Math.min(91,factor.risk+durationRisk(routes,edge.kind,minutes)+(night?9:0)+
    (pursued?17:0)+(r.events.rations?6:0)+(local?10:0)-(freight?17:0)-(r.events.scout?15:0)-credit))
  return {from:r.at,to:destination,mode,minutes,fare,risk,credit,night,kind:edge.kind,pass:scheduled<edge.minutes?edge.pass:'',
    arrival:s.clockMin+minutes,expires:calendar(r,s.clockMin)?.left<=minutes&&!r.events.dispatch}
}
export function discover(r,id,now,line){
  if(r.known[id])return false
  r.known[id]=true
  if(line)announce(r,now,line)
  return true
}
export function inspect(r,record,routes){
  ensure(object(r.known)&&routes.sites[r.at]&&Object.entries(r.known).every(([k,v])=>routes.sites[k]&&v===true)&&
    Object.entries(r.visits).every(([k,v])=>routes.sites[k]&&integer(v,1,100000)),'Unknown stop')
  ensure(r.history.length<=100&&r.history.every(h=>text(h?.line,490)&&integer(h.at,0,record.state.clockMin)),'Invalid road notes')
  ensure(Object.values(r.events).every(v=>typeof v==='boolean'||integer(v,-10000000,10000000)||text(v,100)),'Invalid road marker')
  const hp=r.events.fitterHp
  ensure((hp==null||integer(hp,1,19)&&r.events['hand-2']==='free')&&
    [0,1,2].every(i=>r.events['hand-'+i]==null||['free','dead','bound','left'].includes(r.events['hand-'+i])),
    'Invalid road crew')
  checkCalendar(r,record.state)
  const t=r.trip
  if(t)ensure(integer(t.partialTicks??0,0,599),'Invalid interrupted journey')
  if(!t||t.walk)return // checkSurvey validates free walking paths
  const edge=links(routes,r.at).find(l=>l.b===t.to)
  ensure(t.from===r.at&&r.known[t.to]&&routes.sites[t.to]?.map&&edge&&['foot','freight'].includes(t.mode)&&
    integer(t.risk,9,91)&&(t.credit==null||integer(t.credit,-12,12))&&
    integer(t.minutes,1,edge.minutes)&&integer(t.done,0,t.minutes)&&integer(t.began,r.filed,record.state.clockMin-t.done)&&
    t.id===r.serial&&t.kind===edge.kind&&Array.isArray(t.calls)&&t.calls.length<=6&&
    t.calls.every(c=>integer(c.due,1,t.minutes-1)&&validId(c.id)&&
      ['ahead','warned','at','past'].includes(c.state)),'Invalid trip')
}
// A ticket is debited at confirmation. Calls are dealt just once, even on
// reload or when the party spends a night off the road.
export function book(routes,r,s,to,mode,deal=()=>[],standing){
  ensure(r.filed!=null&&!r.trip&&r.known[to]&&routes.sites[to]?.map,'No journey available')
  const q=quote(routes,r,s,to,mode,standing)
  ensure(s.caps>=q.fare,'Short of caps. Walking is free.')
  const t={...q,id:r.serial+1,began:s.clockMin,done:0}
  t.calls=deal(t,r,s)
  r.trip=t
  r.serial=t.id
  s.caps-=q.fare
  delete r.events.scout
  announce(r,s.clockMin,(t.fare?'Paid $'+t.fare+' for a seat':'On foot')+' to '+routes.sites[to].title+'.')
  return t
}
export const currentCall=r=>r.trip?.calls.find(c=>c.state==='at'||c.state==='warned')
// A paid leg owns any partial minute. Leave the booked call and fare
// in place when an event stops time in the middle of a proposed stride.
export function travelTime(t,s,n,tick){
  const stamp=()=>s.clockMin*600+(s.clockTick||0)
  const start=stamp(),carry=t.partialTicks||0
  tick((n*600-carry)/600)
  const elapsed=Math.min(n*600,Math.max(0,stamp()-start)+carry)
  if(elapsed%600)t.partialTicks=elapsed%600
  else delete t.partialTicks
  const paid=Math.floor(elapsed/600)
  t.done+=paid
  return paid
}
export function advance(r,s,minutes,tick){
  ensure(r.trip&&integer(minutes,0,20160),'Invalid road advance')
  const t=r.trip
  if(currentCall(r))return 0
  const next=t.calls.find(c=>c.state==='ahead')
  let n=Math.min(minutes,(next?.due??t.minutes)-t.done)
  if(n>0){
    n=travelTime(t,s,n,tick)
    sync(r,s.clockMin)
  }
  if(!(s.hp<=0)&&next&&next.due===t.done)next.state='warned'
  return n
}
export function land(r,now,to,title){
  const t=r.trip
  ensure(t.to===to&&t.done===t.minutes&&!currentCall(r),'The journey is not over')
  r.at=to
  r.visits[to]=(r.visits[to]||0)+1
  r.known[to]=true
  delete r.trip
  announce(r,now,'Reached '+title+'.')
}
