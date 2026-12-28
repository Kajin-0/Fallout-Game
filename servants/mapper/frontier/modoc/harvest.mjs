// Record the first two tonnes as a portion of a consented cargo.
// Prices, commitments and receipts are distinct. No harvested Klamath
// tonnes are inferred from a conversation about next spring.
import {announce,DAY} from '../almanac.mjs'
import {freeOren} from './cups.mjs'

export {balance} from '../winter.mjs'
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
  if(decision['m-dark'])announce(r,now,'Lamps doused. Night defense orders are set at the dry barn.')
  if(decision['m-dawn']){
    r.work.modoc=now
    r.events['mark-modoc']=true
    announce(r,now,'Survey stamp logged: Modoc seed barn mapped with all twelve houses outside the fire line.')
  }
  if(decision['m-voted']){
    if(!f['m-armed']&&['send','split'].includes(f['m-corn'])){
      r.events.cornAt??=now
      if(r.events.trial==null)announce(r,now,'First Modoc truck rolling north with two tonnes of the agreed corn — ten days to Redding’s kitchen, no extra load.')
      r.events.trial??=now
    }
    if(!f['m-armed']&&f['m-creek']&&f['m-oren-safe'])r.events['aid-modoc']=true
  }
  if(decision['m-paper']==='leave')t.dellaLeft=true
  if((t.soldHands||t.dellaLeft)&&s.companion?.id==='jora'&&!s.companion.dead&&!s.companion.waitingZone){
    api.partWays?.()
    api.note('Della shoulders her rifle and strikes out alone down the creek road.')
  }
  if(decision['m-dark']||decision['m-lamp-out']||decision['m-fight']||decision['m-dawn']||
    decision['m-lease']||decision['m-caught'])api.refresh()
  if(decision['m-guest'])announce(r,now,'Hattie Crane signed your bunk list — she’ll vouch for you at the hearing, if she makes it there.')
  if(decision['m-terms'])announce(r,now,'Two ways to cover a split harvest: pay $1,500 for Cassidy’s twenty tonnes, or ask Klamath’s trappers to give up their spring surplus.')
  if(decision.artie)announce(r,now,'Artie marked the northern mountain shortcuts on your map — travel times drop on your next departure.')
}
