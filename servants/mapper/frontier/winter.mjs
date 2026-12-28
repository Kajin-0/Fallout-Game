// All timestamps are minutes since character creation. The ledger stores
// decisions and interruptions, never a second stockpile or a second clock.
import {DAY} from './almanac.mjs'

const opening=80*DAY, closing=opening+90*DAY, haul=10*DAY
const quarters=[30,50,70,85]
const tidy=v=>Math.round(v*1000)/1000
const supplied=(trip)=>trip.source==='spring'?0:trip.gross*(trip.source==='klamath'?.8:.9)
const sum=(trips,read)=>tidy(trips.reduce((n,trip)=>n+read(trip),0))
export const winterNeed=3000*90*2000
export const dailyRation=600*2000+2400*1750
export const ordinaryKcal=150000*3000*.8
export const roomPower={bus:600,delivered:600*.85,peak:2500*.16+60,day:2500*.16*16+60*24}
const count=mask=>quarters.filter((_,i)=>mask&(1<<i)).length
export function balance(t){
  const m=t.modoc_seed_corn
  const corn=m==='send'?40:m==='split'?20:0
  const seed=m==='keep'?40:m==='split'?20:0
  const booked=t.modoc_forced?0:corn
  const replacement=booked===20&&t.modoc_freight==='cass'?20:0
  const maize=t.klamath_grain_recovered?27.5:0
  const diverted=!!(maize&&booked===20&&t.modoc_freight==='trappers'&&t.klamath_spring_diverted)
  const spring=maize&&!diverted?18:0
  const dry=(booked+replacement)*.9+maize*.8-spring
  return {corn,booked,seed,replacement,maize,spring,diverted,sowing:45*seed,received:t.trial_tonnes||0,
    projected:60+(t.gecko_grow_rooms?1:0)+dry/2}
}

// The staggered rooms already contain planted beds. Finishing one lot
// takes an uninterrupted last thirty days. A power cut spoils unfinished
// lots without erasing crates the kitchen has already put into storage.
function crop(r,until){
  const e=r.events,start=e.growSince
  return quarters.reduce((mask,d,i)=>{
    const due=r.filed+opening+d*DAY
    return due<=until&&start!=null&&start<=due-30*DAY?mask|(1<<i):mask
  },e.cured||0)
}
export function recordShift(r,t,now){
  if(r.filed==null)return
  const e=r.events
  if(t.gecko_grow_rooms)e.growSince??=now
  else if(e.growSince!=null){
    e.cured=crop(r,now)
    delete e.growSince
  }
  // Earlier expeditions only recorded the purchase, not its minute.
  // Respect it, with no backdated arrivals or additional charge.
  if(t.klamath_grain_recovered){
    e.northAt??=now
    if(e.trial==null){
      e.trial=e.northAt
      e.northTrial=true
    }
  }
  if(t.klamath_spring_diverted)e.splitAt??=now
  if(t.modoc_freight==='cass')e.bondedAt??=now
}

function rotation(r,b){
  const e=r.events
  if(e.trial==null||(!b.booked&&!b.maize))return []
  const trucks=Array.from({length:10},(_,truck)=>({truck,available:r.filed+opening+haul,trips:0}))
  const trips=[]
  function put(truck,at,source,gross=2){
    const due=at+haul
    trips.push({truck:truck.truck,turn:++truck.trips,at,due,source,gross})
    truck.available=Math.max(truck.available,due)
  }
  const first=e.northTrial?'klamath':'corn'
  put(trucks[0],e.trial,first)
  // The trial is part of the contract and uses one slot in rotation one.
  trucks[0].available=Math.max(trucks[0].available,r.filed+opening+2*haul)
  // Charge the spring grain to the same fleet even when no part goes
  // into the winter pool. Do not turn a late promise into early grain.
  const orders=[
    [b.booked-(first==='corn'?2:0),e.cornAt??e.trial,'corn'],
    [b.replacement,e.bondedAt,'valley'],
    [b.maize-(first==='klamath'?2:0),e.northAt,'klamath']
  ].filter(([n,date])=>n>0&&date!=null).sort((a,b)=>a[1]-b[1])
  for(const [n,date,source] of orders){
    for(let left=n;left>0;left-=2){
      const free=trucks.filter(t=>t.trips<4).sort((a,b)=>a.available-b.available||a.trips-b.trips||a.truck-b.truck)[0]
      if(!free)break
      put(free,Math.max(date,free.available),source,Math.min(left,2))
    }
  }
  return trips
}

// Split the load list for accounting only, never add a trip or count a
// half-full truck twice. A load already at the trappers cannot be pledged.
function consignments(trips,b,e){
  const stock=[]
  let release=5
  for(const trip of trips){
    if(trip.source!=='klamath'){stock.push(trip);continue}
    const first=Math.min(trip.gross,release)
    if(first)stock.push({...trip,gross:first})
    if(first<trip.gross){
      const sent=b.diverted&&e.splitAt<=trip.at
      stock.push({...trip,gross:trip.gross-first,source:sent?'klamath':'spring'})
    }
    release-=first
  }
  return stock
}

// Walk arrivals in physical order. A delayed truck can restart service,
// but can never make up a missed supper. Report exposure, never deaths.
export function winter(r,t,now){
  const b=balance(t),start=r.filed+opening,end=r.filed+closing
  const trips=rotation(r,b),cargo=consignments(trips,b,r.events)
  const arrived=cargo.filter(m=>m.due<=now),gross=sum(arrived,m=>m.gross)
  const lots=crop(r,end),packed=crop(r,now)
  const stock=cargo.filter(m=>m.source!=='spring').map(m=>[m.due,supplied(m)*DAY/2])
  quarters.forEach((day,i)=>{if(lots&(1<<i))stock.push([start+day*DAY,DAY/4])})
  let through=start+60*DAY,throughNow=through,firstGap=end,miss=0,lost=0
  for(const [due,amount] of stock.sort((a,b)=>a[0]-b[0])){
    if(due>=end)break
    if(due>through){
      firstGap=Math.min(firstGap,through)
      miss+=due-through
      lost+=Math.max(0,Math.min(due,now)-through)
      through=due
    }
    through+=amount
    if(due<=now)throughNow=through
  }
  firstGap=Math.min(firstGap,through)
  lost+=Math.max(0,Math.min(now,end)-through)
  const short=miss+Math.max(0,end-through)
  const restock=sum(cargo.filter(m=>m.source==='spring'),m=>m.gross*.8)
  const kcal=ordinaryKcal+Math.round(stock.filter(([due])=>due<end).reduce((n,[,q])=>n+q*6000000/DAY,0))
  // Test every arrival against the date the previous stock runs out.
  // A harvest after that gap cannot retrospectively qualify the bargain.
  let leanUntil=start+60*DAY/.9,leanGap=false
  for(const [due,amount] of stock){
    if(due>=end)break
    if(due>leanUntil+.001)leanGap=true
    leanUntil+=amount/.9
  }
  const viable=!leanGap&&leanUntil+.001>=end&&kcal>=dailyRation*90
  return {...b,trips,start,end,firstGap,gross,net:sum(arrived,supplied),springCarried:restock,
    kcal,deficit:winterNeed-kcal,viable,
    committed:sum(trips,m=>m.gross),late:trips.filter(m=>m.due>=end).length,lateGross:sum(trips.filter(m=>m.due>=end),m=>m.gross),
    mature:count(packed),lots:count(lots),projected:tidy(90-short/DAY),short:tidy(short/DAY),missed:tidy(lost/DAY),
    inTime:r.events.trial!=null&&r.events.trial+haul<start&&!!r.events.receipt,
    empty:now>=start&&now<end&&now>=throughNow,interrupted:now>=firstGap&&firstGap<end}
}

export function supplyLines(r,t,now){
  if(r.filed==null||(!t.modoc_seed_corn&&!t.klamath_grain_recovered&&!t.gecko_reactor_outcome&&now<r.filed+opening))return []
  const b=winter(r,t,now)
  const clock=now<b.start?'Winter in '+Math.ceil((b.start-now)/DAY)+' d':now>=b.end?'After winter':'Winter day '+(Math.floor((now-b.start)/DAY)+1)
  const show=v=>Number(v.toFixed(2))
  const rows=[clock+' · '+show(b.projected)+' of 90 days covered',
    'Base stores cover 60 days. '+show(b.short)+' days short on current orders ('+show(b.missed)+' already missed).',
    (b.seed?b.seed+' t seed corn kept ('+b.sowing+' ha for spring). ':t.modoc_seed_corn?'No seed corn saved for spring. ':'Modoc seed vote still open. ')+
      (b.booked?b.booked+' t corn pledged for winter.':t.modoc_forced&&b.corn?'Grain seized — no driver signed to haul it.':'No corn pledged.'),
    'Delivered: '+b.gross+' of '+b.committed+' t gross ('+b.net+' t usable).']
  if(b.trips.length){
    const next=Math.min(...b.trips.filter(m=>m.due>now).map(m=>m.due))
    rows.push((b.gross?(b.inTime?'Trial load arrived in bond before winter.':'Trial load arrived late.'):'Trial grain load on the road.')+
      (Number.isFinite(next)?' Next '+sum(b.trips.filter(x=>x.due===next),x=>x.gross)+' t due on road day '+(1+Math.floor((next-r.filed)/DAY))+'.':''))
  }
  if(b.maize)rows.push('Klamath grain · '+b.maize+' t gross ('+b.springCarried+' t usable held for the trappers). '+b.deficit/1000000+' million kcal short at full issue.')
  if(t.modoc_freight==='trappers'&&!b.diverted)rows.push('Klamath hasn’t agreed to divert the spring grain — nothing loaded on the trucks.')
  if(b.replacement)rows.push('Cass’s valley backhaul included · 20 t replacement grain.')
  if(b.late)rows.push(b.lateGross+' t scheduled to arrive too late for winter.')
  rows.push('Gecko grow rooms · '+b.mature+' of '+b.lots+' harvest lots stored (four lots feed the city one day).')
  return rows
}
