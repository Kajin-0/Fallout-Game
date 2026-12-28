// Only inspect committed dependencies. In particular, never require a
// person to stay alive after the event, or a loose exhibit to survive a
// purge. The collar impressions are independent from all proofs of fraud.
import {verifyShifts} from './later.mjs'
import {ensure} from '../../project.mjs'
import {integer} from '../../content.mjs'
import {bankKey} from './signatures.mjs'
import {pair} from './deeds.mjs'
import {costs,prestige} from './oath.mjs'

export function districtCase(v){
  return ['map-one','map-two','map-three','case','counterfoil'].every(id=>v?.tokens[id]===1)
}
export function verifyCourse(record){
  const r=record.road,e=r.events,t=record.state.story||{},v=record.field?.visit
  const f=v?.flags||{},k=v?.tokens||{}
  verifyShifts(v,record.state.clockMin)
  const surveys=k['map-one']===1&&k['map-two']===1&&k['map-three']===1
  const drums=!!f['yard-result']
  if(drums||f.delivery||e.yardClosed||f['yard-turn']!=null)ensure(surveys&&f['g-letter']&&f['m-dawn']&&f['ore-tap']&&
    Number.isSafeInteger(e.yardDue)&&e.yardDue>=r.filed,'Missing a survey return')
  ensure(!!e.yardClosed===drums,'Contradictory yard trial')
  if(drums)ensure(['endured','cut','missed'].includes(f['yard-result'])&&f['yard-turn']===4&&
    ['fen','ivy','paz'].every(name=>['aboard','dead','missing'].includes(f['yard-'+name])),'Unresolved yard roster')
  if(f['yard-turn']!=null&&!drums)ensure(v.here==='condemned'&&integer(f['yard-turn'],0,3),'Unattended trial')
  if(f.delivery||f['second-meeting'])ensure(drums,'Unrecorded delivery')
  if(f['second-meeting'])ensure(f['yard-result']!=='missed','Missed the freight shift')
  if(k.case||f['case-die']||r.known.vault)ensure(drums&&f.delivery&&f['work-reno']&&f['case-die']&&k.case===1,'Unknown case number')
  if(r.known.vault)ensure(f['clear-bank'],'Address still sealed')
  if(f['work-vault']||f['v-read']||k.counterfoil)ensure(r.known.vault&&r.work?.vault,'No shed mile')
  if(f.purging)ensure(f['v-read']&&!f.ejected&&!f['v-safe']&&!f['return-die']&&integer(f.air,1,21000),'Air test out of bounds')
  const a=f['cam-a'],b=f['cam-b'],taps=[a,b],has=k=>taps.includes(k)
  if(a||b)ensure(pair(a,b)&&f['v-read']&&v.rewards['v-pulled'],'Tampered work drum')
  ensure(!!f['v-cede']===has('cede')&&!!f['v-sign']===has('sign')&&!!f['v-link']===has('link')&&
    !!f['v-jam']===has('jam')&&!!f['v-destroy']===(has('blow')||has('jam')),'Contradictory drum settings')
  // The ledger stores the actor token, never the printed surname.
  // Post-signing deaths cannot erase a signature or select a new actor.
  const officer=id=>id===bankKey||id==='Lindqvist'
  if(f['v-sign']||t.v26_cosigner)ensure(officer(f['v-sign'])&&t.v26_cosigner===f['v-sign']&&k.command===1,'Unmatched roll signature')
  if(f['co-key']||t.voss_share)ensure(officer(f['co-key'])&&(f['co-key']===bankKey)===!!t.voss_share&&
    k.command===1&&(f.withdrawn||f.captured)&&f['took-3']==='D','Unmatched command slot')
  if(e.manual||t.manual_release)ensure((officer(e.manual)||e.manual==='the captain')&&e.manual===t.manual_release,'Unknown release operator')
  if(has('cede'))ensure(!f['pod-dead']&&(!e.lienEnded||f['free-pod']&&e.isolated&&e.lienEnded>=e.securedAt)&&e.hold&&(!e.dispatch||e.manual&&e.first>=r.work.vault),'No suspended lien')
  if(f['v-destroy'])ensure(r.relays?.uplink,'Live uplink')
  if(k.folio||t.v26_halvorsen_page)ensure(has('page')&&!has('jam')&&!f.ejected&&f.page,'Missing original punch')
  if(f['return-die']||t.v26_counterfoil||k.counterfoil)ensure(districtCase(v)&&t.v26_counterfoil&&f['return-die']&&
    f['v-read']&&(f.strapped||f.ejected)&&f['v-safe'],'Missing counterfoil')
  for(const town of ['klamath','den','hills','depot','navarro']){
    if(f['work-'+town])ensure(r.work[town]>=r.filed+4320&&v.rewards['work-'+town],'Lost service record')
  }
  if(f['k-in']||f['k-safe']||f['k-burn']||f['k-home']){
    ensure(f['work-klamath']&&f['k-in']&&!!f['k-over']===!!(f['k-burn']||f['k-home'])&&
      !!t.klamath_grain_recovered===!!f['k-safe']&&(!f['k-safe']||f['k-screw']&&r.events.northAt)&&
      (!f['k-burn']||!f['k-home']&&r.relays.klamath&&t.klamath_cache_blown),'Conflicting spring load')
  }
  if(f['den-open']||f['den-end'])ensure(f['work-den']&&f['den-way'],'No access to the warehouse')
  if(f['den-end'])ensure(f['den-open']&&['free','sold','empty'].includes(f['den-end'])&&
    f['den-end']===t.den_kellerman_resolved&&!!f['den-free']===(f['den-end']==='free')&&
    !!f['den-sale']===(f['den-end']==='sold')&&v.rewards['freight-yard'],'Conflicting crew delivery')
  if(f['den-sale']||f['den-sold-oren'])ensure(t.brokerWrit&&t.soldHands&&k.writ&&e.trafficker&&
    (!f['den-sold-oren']||f['m-lease']==='sold'),'Missing Den transfer')
  if(f['bh-clear']||f['bh-delivered'])ensure(f['work-hills']&&f['bh-clear']&&t.broken_hills_siege_broken&&
    (!f['bh-delivered']||!!t.broken_hills_split===!!f['bh-split']&&!!f['bh-split']===!!t.winter_camp_lost),'Invalid division of water')
  if(f['bh-met']||f['latch-road']||f['paid-latch']||t.latch_joined)ensure(f['bh-clear']&&f['bh-relieved']&&
    f['bh-met']&&f['bh-split']&&f['bh-delivered']&&!!f['latch-road']===!!t.latch_joined&&
    (!f['paid-latch']||f['latch-road']&&f['bh-gate-down']),'Early invitation')
  if(f['coast-tape']||t.navarro_lindqvist_disk||k.reel)ensure(f['coast-tape']&&t.navarro_lindqvist_disk&&
    f['nav-inside']&&v.rewards['nav-tape']&&f['nav-list']&&k['west-pad']&&f['work-navarro']&&
    (!t.navarro_after_ledger||t.v26_counterfoil&&!f['nav-code']),'Unidentified transfer reel')
  if(f['nav-contact']||e.navUntil!=null)ensure(['ncr','tower'].includes(f['nav-contact'])&&e.navAt>=r.work.navarro&&
    e.navAt<=record.state.clockMin&&e.navAt+20===e.navUntil&&v.rewards['nav-truce'],'Invalid armistice')
  if(k['black-box']||t.sad_triage_blackbox)ensure(k['black-box']&&t.sad_triage_blackbox&&
    f['sad-record']&&f['sad-lab']&&f['sad-lift']&&f['sad-inside']&&f['work-depot']&&f['sad-film']&&v.rewards['sad-film'],'No Depot footage')
  if(k['sad-brace']||t.reclamation_clamp)ensure(k['sad-brace']&&t.reclamation_clamp==='leg'&&
    f['sad-lab']&&f['work-depot']&&['exact','shaken'].includes(f['sad-fit']),'Unfitted clamp')
  if(f['made-cut']||t.fullBroker)ensure(t.fullBroker&&t.brokerWrit&&f['made-cut']&&v.rewards.made&&
    f['cut-due']&&(v.rewards['sell-dock']||v.rewards['sell-washer'])&&t.soldHands,'Unlicensed auction')
  if(f['lot-done'])ensure(v.journal.piano?.state==='done'&&!!f['people-out']!==!!f['dock-bill']&&
    (!f['caleb-sold']||f.flatbed!=='ramp'&&!f['caleb-free']),'Conflicting lot tickets')
  if(t.brokerHire)ensure(t.brokerBerthTaken&&f['broker-hire']===t.brokerHire&&
    (t.brokerHire==='almonds'||t.brokerHire==='souvenir'&&t.haleOutcome==='talked'&&f['corp-help']&&
      ['ash','held'].includes(f['nav-dossier'])),'Invalid extra berth')
  if(t.pitLocker)ensure(k['float-key']&&!f['pit-returned']&&f['caught-dice']&&Object.keys(t.pitLocker).length<=3&&
    Object.entries(t.pitLocker).every(([k,v])=>/^[a-z][A-Za-z0-9]*$/.test(k)&&k!=='constructor'&&integer(v,1,9999)),
    'Unaccounted pit check')
  checkBench(record)
  if(t.kess_lock)ensure(t.kess_strip&&t.kess_plane&&t.kess_stroke&&t.kessHeardTape,'Unplayed schedule')
  if(t.kess_drilled||f.signal)ensure(t.kess_drilled&&t.kess_bell&&t.kess_account==='stood'&&
    (!f.signal||f.warned&&f['open-lock']),'No second practice')
  if(f['paid-g-mort'])ensure(f['mort-shot']&&['wax','land'].includes(f['mort-save']),'Missing county deposit')
  if(f['paid-bex'])ensure(t.trix_strap&&f['strap-seen'],'Unmatched strap')
  if(f['paid-vern'])ensure(f['vern-wire']&&f['heel-out']&&f.published&&f.correction,'Unwalked survey')
  if(f['paid-buzzer'])ensure(f['porch-run']&&f['route-nine']&&
    (f['paid-buzzer']==='lost')===!!t.buzzer_away,'Wrong address')
  if(f['paid-sal']||f['paid-mc'])ensure(t.brokerBerthTaken&&(
    f['paid-sal']&&!f['paid-mc']&&f['wash-bill']&&f['broker-hire']==='almonds'||
    f['paid-mc']&&!f['paid-sal']&&f['kit-open']&&f['broker-hire']==='souvenir'),'Incompatible payrolls')
  if(f['route-nine'])ensure(f['brass-box']&&v.regions.letters?.visits,'No collection route')
}

// Validate what was committed, not who happens to be alive at load time.
// A vacancy after signing does not clear the price. A stored pledge on
// its own is not a sworn order.
export const seats=['brass','chair','civil']
const procedure=['A','B','C','D']
// The original Charter release serialized the full pledge, not a key.
// Accept only that same witness's exact earlier receipt (768e467). The
// signed record, place check, loss and living-witness checks stay intact.
const priorCost=Object.freeze({
  lupe:'The Crane farm and nine years under a borrowed name.',
  stark:'His command. The Core watch could go to paid men.',
  bex:'Safe passage at the Gate.',
  jora:'Her family’s names go to Acquisition.',
  kess:'One safe house, including its address.',
  'g-mort':'The county reopens a fraud case.',
  salma:'Her borrowed ration card and bunk.'
})
export function checkBench(record){
  const r=record.road,e=r.events,t=record.state.story||{},v=record.field?.visit
  const f=v?.flags||{},k=v?.tokens||{}
  const n=f.bells||0
  ensure(integer(n,0,4)&&!!f.watching===!!n,'Invalid watch')
  if(n){
    ensure(districtCase(v)&&f['return-die']&&Number.isSafeInteger(e.bellAt)&&e.bellAt>=r.work.vault&&f.operation===f['took-1']&&
      v.journal.bell,'Unregistered watch')
    let when=e.bellAt
    for(let i=1;i<=n;i++){
      const closed=e['end-'+i]
      ensure(procedure.includes(f['took-'+i])&&Number.isSafeInteger(closed)&&closed>=when&&closed>=e.bellAt+360*i&&
        closed<=record.state.clockMin&&v.rewards['bell-'+i],'Invalid hour of relief')
      when=closed
    }
  }
  for(let i=n+1;i<=4;i++)ensure(!f['took-'+i]&&!e['end-'+i],'Premature bell')
  if(f.oath||k['birth-key']||t.oath_officer){
    ensure(n>=2&&districtCase(v)&&f.oath&&['registrar','alternate'].includes(f.officer)&&k['birth-key']===1&&
      f.reader&&f.stairs&&!f['no-witness']&&!f.withdrawn&&!f['v-cede']&&['A','D'].includes(f.operation)&&
      f.oath===t.witness&&f.officer===t.oath_officer&&Object.hasOwn(costs,f.oath)&&
      costs[f.oath][1]===f.matched&&(costs[f.oath][2]===t.witness_cost||
        Object.hasOwn(priorCost,f.oath)&&priorCost[f.oath]===t.witness_cost),'Unmatched testimony')
    if(f.oath==='lupe')ensure(v.seen['m-lupe']&&t.crane_claim_lost,'Unmet witness')
    if(f.oath==='ada')ensure(v.seen.ada&&t.clinic_water_lost,'No cup')
    if(f.oath==='salma')ensure(v.seen['wash-count']&&t.salma_dispossessed,'No laundry service')
    if(f.oath==='stark')ensure(v.seen.posting&&t.stark_relieved,'No guard testimony')
    ensure(!!f.title===!!k.civic&&(!f.title||['lot','thirteen','chosen'].includes(f.title)&&!!t.tenant_tag),'Missing tenant tag')
  }else ensure(!k.civic&&!t.tenant_tag,'Unsworn tag')
  if(f.pledged)ensure(prestige(f.oath)&&seats.includes(f.pledged),'No public commitment')
  for(const id of seats){
    if(f['vote-'+id]==='pledge')ensure(f.pledged===id,'Multiple pledges')
    if(f['filed-'+id])ensure(f['filed-'+id]===f['vote-'+id],'Unfiled proof')
  }
  if(f['floor-closed']||t.won_floor||f.majority||f.stayed){
    ensure(n>=3&&f['floor-closed']&&f.stairs&&!!t.won_floor===!!(f.oath&&f.majority),'Vote outside hearing')
    if(f.majority)ensure(seats.filter(q=>!!f['vote-'+q]).length>=2,'Insufficient seats')
    if(f.stayed)ensure(t.won_floor&&e.stayAt===e['end-3']&&(!e.first||e.first>=e.stayAt),'Incorrect stay')
  }
  ensure(!!f.quiet===(n===4),'Unsettled mechanism')
  if(f.quiet)ensure(e.isolated&&e.securedAt===e['end-4']&&typeof f.stop==='string'&&t.works_stopped,'No master disconnect')
  if(f.signed||f.settlement||e.signedAt){
    const q=v.journal.bell,code=f.settlement
    ensure(f.signed&&v.rewards.settlement&&code===t.settlement&&f.quiet&&
      ['open','shadow','bell','annex','chief'].includes(code)&&q.ending===code&&q.state==='done'&&
      e.signedAt>=e.securedAt&&e.signedAt<=record.state.clockMin&&
      !Object.values(r.sweeps).some(w=>w.state==='launched'),'Unsigned articles')
    if(f['v-cede'])ensure(code==='shadow','Surrender is final')
    if(f['last-pump'])ensure(code==='bell','The crew took the mill')
    if(code==='open')ensure(t.won_floor&&k.civic&&f.volume&&f['exposed-books'],'No title to publish')
    if(code==='shadow')ensure(f.route&&!f['exposed-books'],'No relay')
    if(code==='annex')ensure(f.border&&f['train-called']&&f['clean-totals'],'No transfer')
    if(code==='chief')ensure(!f.wrecked&&(f.captured||f.withdrawn||k.command&&f['v-sign']||
      f['borrowed-key']&&f['trucks-kept']&&f['watch-pay']),'No command key')
    if(code==='bell')ensure(f.scrapped&&f.sacrifice&&f['last-pump'],'No seizure')
  }
}
