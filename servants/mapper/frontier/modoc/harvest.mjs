// Record the first two tonnes as a portion of a consented cargo.
// Prices, commitments and receipts are distinct. No harvested Klamath
// tonnes are inferred from a conversation about next spring.
import {announce,DAY} from '../almanac.mjs'
import {freeOren} from './cups.mjs'

export function balance(t){
  const m=t.modoc_seed_corn
  const rehab=t.gecko_grow_rooms?1:0
  const corn=m==='send'?40:m==='split'?20:0
  const seed=m==='keep'?40:m==='split'?20:0
  const replacement=m==='split'&&t.modoc_freight==='cass'?20:0
  return {corn,seed,replacement,sowing:45*seed,projected:60+rehab+(corn+replacement)*.45,received:t.trial_tonnes||0}
}
export function settlementStatus(t){
  if(!t.modoc_seed_corn&&!t.gecko_reactor_outcome)return ''
  const b=balance(t)
  return 'Winter · '+b.projected+' of 90 days projected. '+b.corn+' t corn, '+b.replacement+' t replacement committed. '+
    b.sowing+' ha for spring. '+b.received+' t gross delivered in bond.'
}
export function modocFacts(r,session){
  const {api,visit:v}=session,f=v.flags,s=api.state,t=s.story,d=v.deaths
  const sold=t.dornResolved==='soldJora'
  const betrayed=!!(r.events.trafficker||t.soldHands||sold)
  const traveling=s.companion?.id==='jora'&&!s.companion.dead&&!s.companion.waitingZone
  const here=traveling&&v.here==='acres'
  f['m-della-here']=!!here
  f['m-unwelcome']=betrayed
  f['m-oren-safe']=freeOren(v)&&f['m-lease']==='hidden'
  f['m-truck']=!!(f['m-dark']&&!f['m-bridge'])
  f['m-beam']=f['m-truck']&&!f['m-lamp-out']
  f['m-proof']=!!r.events.receipt
  f['m-can-swear']=!!(!betrayed&&!d['m-lupe']&&!f['m-gun']&&!f['m-armed']&&f['m-eaten']&&
    f['m-creek']&&f['m-listened']&&r.sweeps?.creek?.state!=='lost')
  f['m-ready']=!!(f['m-can-swear']&&f['m-guest'])
  if(f['work-modoc']||v.seen['m-lupe']){
    t.lupe_witness_ready=f['m-ready']
    if(f['m-guest'])t.hattie_bunk=true
    if(f['m-paper'])t.della_personal=f['m-paper']
    if(f['m-dawn'])Object.assign(t,{
      modoc_raid:f['m-barn'],modoc_tap:f['m-survey'],modoc_creek:f['m-creek'],
      modoc_crew:['lights','bridge','post'].map(k=>f['m-'+k]||'missed'),
      modoc_leased_freed:f['m-lease']==='hidden',oren_status:d['m-oren']?'dead':f['m-caught']?'captured':f['m-lease']||'waiting'
    })
    if(f['m-voted'])Object.assign(t,{
      modoc_seed_corn:f['m-corn'],modoc_forced:!!f['m-armed'],modoc_result:f['m-vote'],modoc_roll:f['m-count'],
      modoc_freight:f['m-load']||'none',modoc_camp:!!f['m-camp'],modoc_spare_cup:!!f['m-cup']
    })
  }
  if(r.events.receipt)t.trial_tonnes=2
}
export function harvest(r,session,decision){
  const {api,visit:v}=session,s=api.state,f=v.flags,t=s.story,now=s.clockMin
  if(decision['m-dark'])announce(r,now,'Lamps out. Night orders set at the barn.')
  if(decision['m-dawn']){
    r.work.modoc=now
    r.events['mark-modoc']=true
    announce(r,now,'Survey die · Modoc seed shed. All twelve houses outside the line.')
  }
  if(decision['m-voted']){
    if(!f['m-armed']&&['send','split'].includes(f['m-corn'])){
      r.events.trial??=now
      announce(r,now,'One truck with two tonnes of the agreed corn. Ten days to the kitchen. No extra load.')
    }
    if(!f['m-armed']&&f['m-creek']&&f['m-oren-safe'])r.events['aid-modoc']=true
  }
  if(decision['m-lease']==='sold')t.brokerWrit=true
  if(decision['m-paper']==='leave')t.dellaLeft=true
  if((t.soldHands||t.dellaLeft)&&s.companion?.id==='jora'&&!s.companion.dead&&!s.companion.waitingZone){
    api.partWays?.()
    api.note('Della shoulders her rifle and takes the creek road alone.')
  }
  if(decision['m-dark']||decision['m-lamp-out']||decision['m-fight']||decision['m-dawn']||
    decision['m-lease']||decision['m-caught'])api.refresh()
  if(decision['m-guest'])announce(r,now,'A bed under Hattie Crane. A voice for the hearing, if she gets there.')
  if(decision['m-terms'])announce(r,now,'Two ways to cover a split. Pay for twenty more tonnes or ask the trappers to give up spring.')
  if(decision.artie)announce(r,now,'Artie marked the northern passes. They apply on your next departure.')
}
