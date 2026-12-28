// Only inspect committed dependencies. In particular, never require a
// person to stay alive after the event, or a loose exhibit to survive a
// purge. The collar impressions are independent from all proofs of fraud.
import {ensure} from '../../project.mjs'
import {integer} from '../../content.mjs'
import {pair} from './deeds.mjs'

export function districtCase(v){
  return ['map-one','map-two','map-three','case','counterfoil'].every(id=>v?.tokens[id]===1)
}
export function verifyCourse(record){
  const r=record.road,e=r.events,t=record.state.story||{},v=record.field?.visit
  const f=v?.flags||{},k=v?.tokens||{}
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
  if(has('cede'))ensure(!f['pod-dead']&&!e.lienEnded&&e.hold&&!e.dispatch,'No suspended lien')
  if(f['v-destroy'])ensure(r.relays?.uplink,'Live uplink')
  if(k.folio||t.v26_halvorsen_page)ensure(has('page')&&!has('jam')&&!f.ejected&&f.page,'Missing original punch')
  if(f['return-die']||t.v26_counterfoil||k.counterfoil)ensure(districtCase(v)&&t.v26_counterfoil&&f['return-die']&&
    f['v-read']&&(f.strapped||f.ejected)&&f['v-safe'],'Missing counterfoil')
  if(f['route-nine'])ensure(f['brass-box']&&v.regions.letters?.visits,'No collection route')
}
