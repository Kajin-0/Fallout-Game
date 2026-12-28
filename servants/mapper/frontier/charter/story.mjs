import {startShift,nextShift,mention} from './later.mjs'
import {bargain} from './terms.mjs'
import {rack} from './palming.mjs'
import {rememberWork} from './handwork.mjs'
import {camp,tomorrow} from './fireside.mjs'
import {duties,personal} from './people.mjs'
import {fire,space,attendance,record,barred,roomFor} from './march.mjs'
import {again,markVisit} from './secondhand.mjs'
import {freight} from './cargo.mjs'
import {shafts,aquifer} from './water.mjs'
import {outfit,warehouse} from './yardage.mjs'
import {trapping,upper} from './trappers.mjs'
import {storm,coastal} from './storm.mjs'
import {arsenal,rangeTest} from './bone.mjs'
import {baths,collectionDay} from './steam.mjs'
import {betting,settlePool} from './pit.mjs'
import {blockBook,receipts} from './shark.mjs'
import {collection} from './collection.mjs'
import {aside} from './asides.mjs'
import {gates,order} from './gate.mjs'
import {bench,charges} from './oath.mjs'
import {updateWatch} from './watch.mjs'
import {portions} from './portion.mjs'
import {settlementScenes,consent,desk,kitchen,train} from './settle.mjs'
import {after as sequence} from './plates.mjs'
import {electricity} from './current.mjs'
import {basement,losses} from './under.mjs'
import {controller,orders,cutoffs,detailOrder} from './control.mjs'
import {admissions} from './admissions.mjs'
import {deeds,recordPapers,breathe} from './deeds.mjs'
import {escrow,finishNight} from './escrow.mjs'
import {streetlife} from './streetlife.mjs'
import {gold} from './gold.mjs'
import {yard,toll,summons,fallen} from './yard.mjs'
import {view,show,close} from './counter.mjs'
import {discover} from '../roads.mjs'
import {announce} from '../almanac.mjs'

// This table is shared by real campaign visits and isolated Mapper previews.
// No access to a console, route picker, character template or second wallet.
export const scenes={
  ...rack,...duties,...coastal,...rangeTest,...baths,...betting,...blockBook,...collection,...shafts,...outfit,...trapping,...gates,...bench,
  ...portions,...settlementScenes,
  ...electricity,...basement,...controller,...cutoffs,
  ...gold,...yard,...streetlife,...escrow,...admissions,...deeds,
  'r-haul':({f,e})=>close(f.weighed&&e.cass?'Cass’s caravan driver saves you a seat on the southbound trucks.':
    'Cassidy Caravans charges by weight. You can step onto the scale by the boarding ramp without buying a ticket.')
}
export function debt(x){
  const {s,t,e,r,api}=x
  if(!e.trafficker)announce(r,s.clockMin,'Word of the sale travels south fast—you’ve lost your seat on Cassidy’s trucks.')
  if(!t.soldHands&&s.companion?.id==='kess')api.partyWitness?.('sale')
  e.trafficker=true
  delete e.cass
  t.brokerWrit=true
  t.soldHands=true
  x.k.writ=1
}
function south(x,change){
  const {s,f,t,r,e,d,v,api,session}=x
  const now=s.clockMin
  if(change.weighed){
    if(!d.cassidy&&!e.trafficker&&!t.soldHands&&t.dornResolved!=='soldJora')e.cass=true
    discover(r,'reno',now,'Southbound freight route marked—New Reno at first light.')
  }
  if(change.leak)e.cutUntil=now+360
  if(change['ore-lease']==='sold')debt(x)
  if(change['g-letter'])discover(r,'klamath',now,'A parts order has been forwarded north to the trapper camp at Klamath.')
  if(change['m-dawn'])discover(r,'den',now,'An empty bread truck heads back toward the west end of the Den.')
  if(f['ore-lease'])t.redding_shift=f['ore-lease']
  if(f.truck)t.rookies=f.truck
  if(f['met-line'])t.lindqvist_line=true
  if(f.ladle)t.ladle=f.ladle
  if(fallen(v))t.lindqvist_dead=true
  if(f['second-meeting'])t.lindqvist_rail=f['second-meeting']
  f.cutting=!!(e.cutUntil&&now<=e.cutUntil&&!f.truck)
  if(f['yard-result']){
    t.rehearsal_names=Object.fromEntries(['fen','ivy','paz'].map(k=>[k,f['yard-'+k]]))
    if(session.map.site&&session.map.site!=='redding'){
      f['yard-departed']=true
      f['wash-present']=false
    }
  }
  if(d.ladle&&!v.tokens['yard-key']&&change['fetch-key']){
    v.tokens['yard-key']=1
    api.note('+1 Order key—opens both gates in the condemned yard.')
  }
  summons(x,change)
}

export function reconcile(session,r,change={}){
  if(!session?.root.charter||r.filed==null)return
  const x=view(session,r)
  toll(r,x.s,x.v,n=>x.api.time(n))
  for(const town of ['klamath','den','hills','depot','navarro'])if(change['work-'+town]&&r.work[town]==null){
    r.work[town]=x.s.clockMin
    announce(r,x.s.clockMin,'Three days spent · '+town)
  }
  upper(x,change)
  warehouse(x,change,debt)
  aquifer(x,change)
  south(x,change)
  finishNight(x,change)
  recordPapers(x,change)
  storm(x,change)
  arsenal(x,change)
  receipts(x,change,debt)
  settlePool(x,change)
  collectionDay(x,change)
  losses(x,change)
  orders(x,change)
  detailOrder(x,change)
  consent(x,change)
  order(x,change)
  charges(x,change)
  updateWatch(x,change)
  attendance(x,change)
  personal(x,change)
  tomorrow(x,change)
  markVisit(x)
  aside(x,change)
}
export function bind(session,r){
  if(!session.root.charter)return
  const {applied,entered,charges,visit:v,api}=session
  session.sideLine=(source,line,node,shut)=>{
    const offer=freight(session,source,line,node,shut)
    const more=again(session,source,offer||line,node,shut)||offer
    const sale=bargain(session,source,more||line,node,shut)||more
    return (!node&&mention(session,source,sale||line,shut))||sale
  }
  session.room=(id)=>roomFor(api.state,id)&&!barred(api.state,id)
  session.enlisted=id=>{
    if(v.dismissed)delete v.dismissed[id]
    record(api.state.story,id)
    reconcile(session,r)
  }
  session.wagon=()=>camp(view(session,r),()=>{
    if(api.canRest())reconcile(session,r)
    fire(api,session.map.id)
  })
  session.chamberTime=breathe(session,r)
  session.charterLine=(id,key,source)=>{
    if(v.flags.signed)return sequence(view(session,r),key)
    if(v.flags.quiet){
      const reuse={'heels-at-auction-lectern':desk,'seat-tally':desk,'salver-meal':kitchen,'stones-gate':train}[id]
      if(reuse){
        const line=reuse(view(session,r),key)
        if(line)return line
      }
    }
    return space(api.state,show(session,r,scenes,id,key,source),source)
  }
  session.shift=()=>{if(nextShift(session))rememberWork(session)}
  session.entered=()=>{
    entered?.()
    nextShift(session)
    rememberWork(session)
    reconcile(session,r)
  }
  session.applied=effect=>{
    applied?.(effect)
    startShift(session,effect)
    if(effect.once?.startsWith('job-'))rememberWork(session)
    reconcile(session,r,effect.set)
  }
  session.charges=reports=>{
    const result=charges?.(reports)
    if(v.here==='platform'&&reports?.some(a=>a.assaulted)&&!v.flags['line-gone']){
      const f=v.flags
      f['line-attack']=true
      f['kitchen-keeper']=false
      f['ivy-off']=!v.deaths.spoons
      if(reports.some(a=>a.dead&&a.assaulted)&&!f['line-murder']){
        f['line-murder']=true
        r.events.wanted=true
        api.note('Someone saw your face—a murder warrant just went up at the Redding depot.')
      }
    }
    return result
  }
}
