// Minutes in the Servants clock are the only elapsed time. The regional
// ledger only remembers appointments and decisions on that clock.
import {ensure} from '../project.mjs'
export const DAY=1440
export const interruptions={gecko:3,klamath:4,den:3,uplink:4}
export const charges={gecko:4,modoc:4,redding:3.5,rehearsal:.5,reno:4,vault:4}
export const blocks=[
  ['stacks','The Stacks','city'],
  ['outer','Outer Courtyard','city'],
  ['housing','Gecko housing','gecko'],
  ['creek','Modoc creek','modoc'],
  ['mine','Occupied mine row','redding']
]
const dates=[
  [30,'survey','Vault City customs crews are setting border posts along the freight roads.'],
  [45,'rations','Short rations hit the Vault City Stacks. Heat is cut, and the Criers have doubled their rounds.'],
  [50,'vents','All three supply depots vented at dawn. NCR Senate observers have arrived at the border.'],
  [55,'gate','The freight convoy has halted two miles short of town. Vault City’s Inner Gate has sealed shut.']
]
export const hour=n=>[Math.floor(n/60)%24,n%60].map(x=>String(x).padStart(2,'0')).join(':')
export function span(t){
  const hm=[Math.floor(t/60)+' hr']
  if(t%60)hm.push(t%60+' min')
  return hm.join(' ')
}
export function announce(r,now,line){
  r.history.push({at:now,line})
  if(r.history.length>100)r.history.shift()
}
export function docket(r,s){
  if(r.filed!=null)return false
  ensure(s.story?.act1Outcome,'No Auction ruling.')
  const base=s.story.act1Outcome==='scandal'?55:60
  Object.assign(r,{filed:s.clockMin,base,deadline:base,relays:{},work:{},sweeps:{},orders:{},serial:0})
  r.events.claim=true
  Object.assign(r.known,{city:true,gecko:true,modoc:true})
  announce(r,r.filed,'Vault City’s telegraph wire has gone out — you’ve been reported dead. '+base+' days to appear before the border vote.')
  return true
}
export function calendar(r,now){
  if(r.filed==null)return null
  const elapsed=now-r.filed
  const due=r.filed+r.deadline*DAY
  return {elapsed,day:Math.floor(elapsed/DAY)+1,due,left:Math.max(0,due-now),
    late:Math.max(0,now-due),base:r.filed+r.base*DAY,
    relays:4-Object.keys(r.relays).length}
}
export function watch(r,now){
  const c=calendar(r,now)
  if(!c)return 'Before the wire'
  return 'Road day '+c.day+' · '+hour(now)+' · '+
    (r.events.isolated?'Depots isolated':r.events.hold?'Appeal held':c.left?span(c.left)+' left':span(c.late)+' overdue')
}
export function bulletin(r,now){
  if(r.filed==null)return ''
  const e=r.events,c=calendar(r,now)
  return (e.dispatch?'Clearance under way':e.bid?'Truck custody assigned':e.gate?'Inner Gate locked':e.vents?'Depots venting':e.rations?'Rations cut':e.survey?'Survey in progress':'Appeal open')+
    ' · '+c.relays+' live relays'
}
const sent=r=>Object.values(r.sweeps).length
// Build only the next due action. On a week-long trip a single call must
// process warnings, assignments, dispatches and local responses in order.
function next(r){
  const events=r.events,list=[]
  for(const [day,id,line] of dates)if(!events[id])list.push({t:r.filed+day*DAY,id,line})
  if(events.trial&&!events.receipt)list.push({t:events.trial+10*DAY,id:'receipt',line:'Vault City’s kitchen scales logged two tonnes from the first grain load. The receipt ticket is held in bond.'})
  if(!events.bid)list.push({t:r.filed+r.base*DAY,id:'bid',line:'The border vote is in. Freight companies have taken provisional custody of the supply trucks.'})
  if(!events.isolated&&!events.hold){
    const index=sent(r),target=blocks[index]
    if(target){
      const start=events.first??r.filed+r.deadline*DAY
      const t=Math.max(start,start+(index-(events.lienEnded?1:0))*DAY)
      list.push({t:Math.max(t,events.lienEnded||0),id:'launch',target})
    }
  }
  // A standing crew gets six hours for a local response. A later order
  // cannot recover a lost block. Each pledge protects a single place.
  for(const [id,label] of blocks){
    const sweep=r.sweeps[id]
    if(sweep?.state==='launched')list.push({t:sweep.at+DAY/4,id:'sweep',block:id,label,sweep})
  }
  return list.sort((a,b)=>a.t-b.t)[0]
}
export function sync(r,now){
  if(r.filed==null)return []
  const news=[]
  for(let k=0;k<20;k++){
    const item=next(r)
    if(!item||item.t>now)return news
    const {id,t,target,block,sweep,label}=item
    let line=item.line
    if(id==='launch'){
      r.events.dispatch=true
      r.events.first??=t
      const [name,place,town]=target
      // A town never warned by the player can muster one evacuation,
      // provided its own crew is still present.
      if(!r.visits[town]&&!r.events['leaderless-'+town]&&!r.events['rallied-'+town]&&!r.orders[name]){
        r.events['rallied-'+town]=true
        r.orders[name]='evacuated'
      }
      r.sweeps[name]={state:'launched',at:t}
      line='Flamer clearance unit dispatched to '+place+'. Six hours left to evacuate or defend the block.'
    }else if(id==='sweep'){
      if(block==='housing'&&t<r.events.stockUntil&&!r.orders[block]){
        r.orders[block]='defended'
        announce(r,t,'Scanners count 147 head of livestock at Gecko housing and zero residents. The flamer unit turns back.')
      }
      sweep.state=r.orders[block]||'lost'
      line=label+' · '+(sweep.state==='lost'?'the occupied block burned.':sweep.state+'.')
    }else r.events[id]=true
    announce(r,t,line)
    news.push(line)
  }
  throw Error('Invalid dispatch queue.')
}
export function outage(r,now,key){
  ensure(Object.hasOwn(interruptions,key)&&r.filed!=null,'No matching relay')
  sync(r,now)
  if(r.relays[key])return 0
  const days=r.events.dispatch||r.events.hold||r.events.isolated?0:
    Math.min(12+r.base-r.deadline,interruptions[key])
  r.relays[key]={at:now,days}
  r.deadline+=days
  announce(r,now,'Relay knocked offline · '+key+'. '+(days?'The insurance recheck buys '+days+' extra days before clearance.':'No further delay gained.'))
  return days
}
export function endLien(r,now){
  sync(r,now)
  r.events.lienEnded??=now
  return sync(r,now)
}
export function work(r,key,minutes){
  if(r.work[key]!=null)return 0
  const cost=minutes??charges[key]*DAY
  ensure(Number.isSafeInteger(cost)&&cost>0&&cost<=DAY*4,'Invalid job length')
  return cost
}
export function commitWork(r,now,key,tick,minutes){
  const cost=work(r,key,minutes)
  if(!cost)return 0
  tick(cost)
  sync(r,now+cost)
  r.work[key]=now+cost
  return cost
}
export function checkCalendar(r,s){
  if(r.filed==null){
    ensure(!r.trip&&!r.deadline&&!r.events.claim,'Travel begins at the wire')
    return
  }
  const time=t=>Number.isInteger(t)&&t>=r.filed&&t<=s.clockMin
  const dict=v=>v&&typeof v==='object'&&!Array.isArray(v)
  ensure(Number.isInteger(r.filed)&&r.filed>=0&&time(r.filed)&&s.story?.act1Outcome&&r.events.claim===true&&
    r.base===(s.story.act1Outcome==='scandal'?55:60)&&Number.isInteger(r.serial)&&r.serial>=0&&
    [r.relays,r.work,r.sweeps,r.orders].every(dict),'Invalid claim and appeal')
  let d=r.base
  for(const [key,v] of Object.entries(r.relays)){
    ensure(Object.hasOwn(interruptions,key)&&time(v?.at)&&Number.isInteger(v.days)&&v.days>=0&&v.days<=interruptions[key],'Unknown outage')
    d+=v.days
  }
  ensure(r.deadline===d&&d<=r.base+12&&Object.values(r.work).every(time),'Invalid deadline or job')
  const order=blocks.map(([id])=>id)
  ensure(Object.entries(r.orders).every(([k,v])=>order.includes(k)&&['evacuated','defended'].includes(v)),'Invalid evacuation')
  ensure(Object.entries(r.sweeps).every(([k,v])=>order.slice(0,sent(r)).includes(k)&&time(v?.at)&&
    ['launched','evacuated','defended','lost'].includes(v.state)),'Invalid sweep')
  ensure(!!r.events.dispatch===(sent(r)>0)&&(!sent(r)||r.events.first===r.sweeps.stacks.at),'Invalid release')
  for(let i=0;i<sent(r);i++){
    const k=order[i],w=r.sweeps[k]
    ensure(!i||w.at>=r.sweeps[order[i-1]].at,'Dispatches out of order')
    const pending=w.at+DAY/4>s.clockMin
    ensure(pending?w.state==='launched':w.state===(r.orders[k]||'lost'),'Invalid sweep result')
  }
  for(const [days,key] of dates)ensure((s.clockMin>=r.filed+days*DAY)===!!r.events[key],'Incorrect survey date')
  ensure(!r.events.stockUntil||time(r.events.stockUntil-7*DAY),'Invalid livestock protection')
  ensure(!r.events.trial||time(r.events.trial),'Invalid first load')
  for(const k of ['bondedAt','growSince','northAt','cornAt','splitAt'])ensure(r.events[k]===undefined||time(r.events[k]),'Invalid winter order')
  if(r.events.northAt!=null)ensure(r.events.trial<=r.events.northAt&&s.story.klamath_grain_recovered,'Missing grain contract')
  if(r.events.northTrial)ensure(r.events.northAt===r.events.trial&&r.events.trial!=null,'Invalid first shipment')
  if(r.events.splitAt!=null)ensure(s.story.klamath_spring_diverted&&s.story.modoc_seed_corn==='split'&&
    s.story.modoc_freight==='trappers'&&r.events.northAt<=r.events.splitAt,'Conflicting backhaul')
  if(r.events.bondedAt!=null)ensure(r.events.trial!=null&&r.events.bondedAt>=r.events.trial&&s.story.modoc_freight==='cass','Missing backhaul')
  const lots=r.events.cured
  if(lots!=null)ensure(Number.isInteger(lots)&&lots>=0&&lots<=15&&[30,50,70,85].every((d,i)=>
    !(lots&(1<<i))||r.filed+(80+d)*DAY<=s.clockMin),'Early grow room delivery')
  ensure(!r.events.receipt||r.events.trial&&r.events.trial+10*DAY<=s.clockMin,'Early freight receipt')
  ensure(!(next(r)?.t<=s.clockMin),'Regional clock is behind')
}
