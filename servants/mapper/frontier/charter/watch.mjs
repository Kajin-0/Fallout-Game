// One bell is 360 minutes on the same clock as the pipeline. A walk
// between rooms spends part of the watch. It never starts a fresh one.
import {choose,alive,span} from './counter.mjs'
import {sync,announce,endLien} from '../almanac.mjs'
import {bankKey,signature} from './signatures.mjs'
import {winter,recordShift} from '../winter.mjs'
import {fallen} from './yard.mjs'
import {refreshDelegation} from '../continuity.mjs'

export const period=360
export const areas=['stones','heels','salver','washback','stretcher','sluice','millroom',
  'downpipe','ceramics','accumulator','knife','paygate','spans','governor']
export const officers={
  civil:['councilorMarsh','chamberMarsh'],chair:['proconsulExam'],brass:['deputyRook','chamberRook'],
  curve:['chamberCorvus','councilorCorvus'],tally:['auctionClerk'],seal:['registrar'],bonded:['alternateRegistrar'],
  posting:['innerGateGuard']
}
export const names={brass:'Castellano',chair:'Mercer',civil:'Marsh'}
export const elected=Object.keys(names)
export const attending=({s,d},id)=>!(id==='posting'&&d.posting)&&!d['seat-'+id]&&(!officers[id]||officers[id].every(q=>alive(s,q)))
export const quorum=x=>attending(x,'seal')||attending(x,'bonded')
export const hearing=x=>!!(x.f.stairs&&!x.f['v-cede']&&!x.f.withdrawn&&!x.f.quiet&&!x.f.aborted)
export const count=x=>elected.filter(id=>attending(x,id)&&x.f['vote-'+id]).length
export const lost=({r},id)=>r.sweeps[id]?.state==='lost'
export const free=x=>!fallen(x.v)&&!x.t.lindqvist_dead&&!x.d.rival&&!x.f['beatrice-held']&&!x.f['beatrice-fled']
export const broker=x=>!!(x.t.fullBroker&&x.f['made-cut']&&!x.f['guns-spent'])
export const crewOpen=x=>!x.e.trafficker&&!x.t.soldHands&&x.t.dornResolved!=='soldJora'
export const angry=x=>!!(x.e.wanted||x.f['blood-city']||x.t.killedGuard)
export const carrier=x=>!x.d.cassidy&&!x.f['road-ceded']&&!x.e.trafficker&&x.e.cass
export const current=x=>x.f.bells||0
export function till({s,e,f}){return e.bellAt==null?period:Math.max(0,e.bellAt+period*(1+(f.bells||0))-s.clockMin)}
export function quote(x){
  const {e,clock}=x
  const line=e.isolated?'Cut off.':e.dispatch?Object.keys(x.r.sweeps).length+' dispatched.':
    e.hold?'The stay holds, though the manual lever still works.':x.left+' before release.'
  return 'Day '+clock.day+' · '+line+'  '+(x.f.quiet?'The starter is dead.':
    current(x)?'Bell '+current(x)+' of 4. '+span(till(x))+' to the next change.':'Four changes, six hours apiece.')
}
export function end(x,path,label,set={},next,extra={}){
  const n=current(x)+1
  if(n>4||x.f.signed||x.f.quiet)return
  const minutes=till(x)
  return choose(label,{...set,bells:n,['took-'+n]:path,watching:true,...n===1&&{operation:path},
    ...n===3&&{through:true},...n===4&&{quiet:true}},next,
    {minutes,...extra,...n===1&&{quest:{id:'bell',state:'open'}},once:'bell-'+n})
}
export function teams(x){
  const {t,f,e,d}=x
  const g=['free','paid'].includes(f['g-leased'])&&!lost(x,'housing')&&!d['g-mina']&&!t.gecko_livestock_flag&&!t.gecko_livestock&&!f['g-cattle']&&
    t.gecko_leased_saved
  const m=t.modoc_leased_freed&&!lost(x,'creek')&&!d['m-oren']
  const r=f['bess-free']&&!lost(x,'mine')&&!d.halpern&&f['ore-lease']==='freed'
  return {gecko:!!g,modoc:!!m,redding:!!r,cells:!!e.delegation,guard:!!(f.exposed&&!d.posting&&!angry(x)),
    rookies:!!(f.truck==='rescued'&&!d.niles&&!angry(x)),
    link:!!(f['v-link']&&['city','gecko','modoc'].some(site=>e['mark-'+site]&&e['aid-'+site]&&!e['crew-sent-'+site]))}
}
export function support(x){
  const p=teams(x)
  return Object.entries({cells:p.cells,hands:p.gecko||p.modoc||p.redding,guard:p.guard,rookies:p.rookies,link:p.link})
    .filter(([id,on])=>on&&x.f['pledge-'+id]).map(([id])=>id)
}
export const localCrew=x=>Object.values(teams(x)).some(Boolean)
export const worker=x=>['gecko','modoc','redding'].some(id=>teams(x)[id])
export const lifeline=x=>!lost(x,'stacks')||!lost(x,'outer')||x.e.delegation
export function objection(x){
  const {t,f,r,s,d}=x
  const b=winter(r,t,s.clockMin)
  const power=!!(t.gecko_grow_rooms&&b.lots===4&&!f.dump)
  const grain=b.maize>0&&(b.booked===40||b.replacement||b.diverted)
  const keys=[teams(x).cells,teams(x).modoc,teams(x).gecko,teams(x).redding,!!(f['kitchen-keeper']&&!d.ladle&&!lost(x,'outer'))].filter(Boolean).length
  const carry=b.inTime&&!!f.reweighed&&!f.shorted
  const yieldLoad=!!f['bad-sack']&&keys>=2&&!f['trucks-kept']&&!f['borrowed-key']&&!f['watch-pay']&&!f.seized&&
    !t.modoc_forced&&!f['press-gang']&&crewOpen(x)&&!x.e.trafficker
  const fed=!!(power&&grain&&b.viable)
  return {b,fed,keys,carry,yieldLoad,ok:!!(fed&&f.trays&&carry&&yieldLoad&&free(x))}
}
export const danger=x=>!x.f['bridge-held']&&!x.f.converted&&!x.f.surrendered&&!x.e.isolated&&
  (free(x)?'Lindqvist':!x.d.voss&&!x.f['voss-gone']?bankKey:!x.d['watch-hire']?'the captain':'')
export function manual(x){
  const {r,e,s,t,f,api}=x
  const id=danger(x)
  if(!id||e.dispatch||!f.reader)return
  // The holder can break a stay, not recall one. Cession has no
  // ordinary lien deadline left, but the emergency handle is live.
  delete e.hold
  e.first=s.clockMin
  e.manual=id
  sync(r,s.clockMin)
  // The local first unit remains launched. The lien prevents an
  // automatic follow-up without a tenant. A mere stay cannot do so.
  if(f['v-cede'])e.hold=true
  t.manual_release=id
  api.note('Emergency lever pulled by '+signature(id)+' — black smoke is already rising from the Stacks.')
}
function isolate(x){
  const {e,s,r,t,f}=x
  sync(r,s.clockMin)
  e.isolated=true
  e.securedAt=s.clockMin
  t.works_stopped=true
  t.isolation=f.stop
  if(f.dump){
    t.gecko_grow_rooms=false
    recordShift(r,t,s.clockMin)
  }
}
export function assemble(x){
  const {v,f,t,d,e,s}=x
  if(!f['return-die'])return
  refreshDelegation(x.r,s)
  if(d.rival)f['beatrice-dead']=true
  if(!free(x)&&f['beatrice-dead'])t.lindqvist_dead=true
  for(const id of Object.keys(officers))f['in-'+id]=attending(x,id)
  f['in-bonded']=!f['in-seal']&&attending(x,'bonded')
  if(t.act1Outcome==='scandal'||t.halvorsenArrested)f.custody=true
  f['in-curve']&&=!f.custody
  f['in-posting']&&=f.oath!=='stark'&&!f.exposed
  f['in-brace']=!f.passed
  f['salma-here']=!f.oath&&!f['salma-lost']&&!t.salmaDead&&!t.salmaSold&&!lost(x,'stacks')
  f['at-dial']=free(x)&&!f.converted
  if(areas.includes(v.here))f.runs=true
  f['village-help']=worker(x)
  f['pass-cut']=!!f.diverted
  f['post-key']=!!f['command-post']
}
function results(x,change){
  const {f,r,t,e,s,api}=x
  const now=s.clockMin
  sync(r,now)
  if(change.bells===1)e.bellAt=now-period
  if(change.bells){
    e['end-'+change.bells]=now
    announce(r,now,'Watch '+f.bells+' · '+(f.stop||f['took-'+f.bells]))
    t.last_watch=f.bells
    t.operation=f.operation
  }
  if(change['floor-closed']){
    // Recount living seats as the roll is closed. A later casualty
    // cannot vacate an earlier decision or take back the witness's price.
    f.majority=count(x)>=2
    t.won_floor=!!(f.majority&&f.oath)
    if(t.won_floor&&quorum(x)&&!e.dispatch){
      f.stayed=true
      e.hold=true
      e.stayAt=now
      api.note('No reinforcements are coming — the watchmen have stepped back from the wheel.')
    }else if(!t.won_floor&&danger(x))manual(x)
    if(t.won_floor&&e.dispatch)api.note('Your claim stands, but the trucks already on the road won’t turn back unless you stop them yourself.')
  }
  if(change['expose-lever']||change.diverted&&!f['bridge-held']||change['floor-closed']&&t.won_floor&&!f['bridge-held'])manual(x)
  if(change.coils||change.quiet)isolate(x)
  if(change.converted)t.ration_agreement=true
  if(change['free-pod']){
    endLien(r,now)
    t.maren_holt_outcome='removed'
    t.maren_care=true
    t.maren_alive=true
  }
  if(change['bad-arm']){
    s.crippled='arm'
    t.starter_burn=true
    api.note('Your arm won’t lift.')
  }
}
export function updateWatch(x,change){
  if(!x.f['return-die'])return
  assemble(x)
  results(x,change)
  if(x.e.dispatch&&!x.f['burn-seen']){
    x.f['burn-seen']=true
    if(x.f['in-curve']&&!x.f.flipped)x.api.note('Halvorsen adds one last line: “Stacks housing — put the whole block on the sweep list.” Word heads west before the ink dries.')
  }
}
