// All timestamps are minutes since character creation. The ledger stores
// decisions and interruptions, never a second stockpile or a second clock.
import {DAY} from './almanac.mjs'

const opening=80*DAY, closing=opening+90*DAY, haul=10*DAY
const quarters=[30,50,70,85]
const tidy=v=>Math.round(v*1000)/1000
const loads=tonnes=>tonnes/2
const yields=tonnes=>tonnes*9*DAY/20 // 10% lost once. Two dry tonnes per day.
const count=mask=>quarters.filter((_,i)=>mask&(1<<i)).length
export function balance(t){
  const m=t.modoc_seed_corn
  const corn=m==='send'?40:m==='split'?20:0
  const seed=m==='keep'?40:m==='split'?20:0
  const booked=t.modoc_forced?0:corn
  const replacement=booked===20&&t.modoc_freight==='cass'?20:0
  return {corn,booked,seed,replacement,sowing:45*seed,received:t.trial_tonnes||0,
    projected:60+(t.gecko_grow_rooms?1:0)+yields(booked+replacement)/DAY}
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
  if(t.modoc_freight==='cass')e.bondedAt??=now
}

function rotation(r,b){
  const e=r.events
  if(e.trial==null||!b.booked)return []
  const trucks=Array.from({length:10},(_,truck)=>({truck,available:r.filed+opening+haul,trips:0}))
  const trips=[]
  function put(truck,at,source){
    const due=at+haul
    trips.push({truck:truck.truck,turn:++truck.trips,at,due,source})
    truck.available=Math.max(truck.available,due)
  }
  put(trucks[0],e.trial,'trial')
  // Even an early dry-season trial spends its first-rotation fuel.
  trucks[0].available=Math.max(trucks[0].available,r.filed+opening+2*haul)
  for(const [n,date,source] of [[loads(b.booked)-1,e.trial,'corn'],[loads(b.replacement),e.bondedAt,'valley']]){
    if(date==null)continue
    for(let k=0;k<n;k++){
      const free=trucks.filter(t=>t.trips<4).sort((a,b)=>a.available-b.available||a.trips-b.trips||a.truck-b.truck)[0]
      if(!free)break
      put(free,Math.max(date,free.available),source)
    }
  }
  return trips
}

// Walk arrivals in physical order. A delayed truck can restart service,
// but can never make up a missed supper. Report exposure, never deaths.
export function winter(r,t,now){
  const b=balance(t),start=r.filed+opening,end=r.filed+closing
  const trips=rotation(r,b),arrived=trips.filter(m=>m.due<=now),gross=arrived.length*2
  const lots=crop(r,end),packed=crop(r,now)
  const stock=trips.map(m=>[m.due,yields(2)])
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
  return {...b,trips,start,end,firstGap,gross,net:tidy(gross*.9),committed:trips.length*2,late:trips.filter(m=>m.due>=end).length,
    mature:count(packed),lots:count(lots),projected:tidy(90-short/DAY),short:tidy(short/DAY),missed:tidy(lost/DAY),
    inTime:r.events.trial!=null&&r.events.trial+haul<start&&!!r.events.receipt,
    empty:now>=start&&now<end&&now>=throughNow,interrupted:now>=firstGap&&firstGap<end}
}

export function supplyLines(r,t,now){
  if(r.filed==null||(!t.modoc_seed_corn&&!t.gecko_reactor_outcome&&now<r.filed+opening))return []
  const b=winter(r,t,now)
  const clock=now<b.start?'Winter in '+Math.ceil((b.start-now)/DAY)+' d':now>=b.end?'After winter':'Winter day '+(Math.floor((now-b.start)/DAY)+1)
  const show=v=>Number(v.toFixed(2))
  const rows=[clock+' · '+show(b.projected)+' of 90 days covered',
    'Routine stores 60 days. '+show(b.short)+' days short on present orders. '+show(b.missed)+' already missed.',
    (b.seed?b.seed+' t kept · '+b.sowing+' ha for spring. ':t.modoc_seed_corn?'No bins for spring. ':'Seed vote open. ')+
      (b.booked?b.booked+' t corn pledged.':t.modoc_forced&&b.corn?'Seized · no driver signed.':'No corn pledged.'),
    'Delivered '+b.gross+' / '+b.committed+' t gross · '+b.net+' t usable.']
  if(b.trips.length){
    const next=Math.min(...b.trips.filter(m=>m.due>now).map(m=>m.due))
    rows.push((b.gross?(b.inTime?'Trial in bond before winter.':'Trial late.'):'Trial on the road.')+
      (Number.isFinite(next)?' Next '+2*b.trips.filter(x=>x.due===next).length+' t due on road day '+(1+Math.floor((next-r.filed)/DAY))+'.':''))
  }
  if(t.modoc_freight==='trappers')rows.push('Klamath hasn’t agreed. Nothing on the trucks.')
  if(b.replacement)rows.push('Valley backhaul included · 20 t.')
  if(b.late)rows.push(b.late*2+' t too late for winter.')
  rows.push('Grow rooms · '+b.mature+' of '+b.lots+' expected lots stored. Four feed one day.')
  return rows
}
