import {refreshDelegation} from './continuity.mjs'
import {recordShift,winter} from './winter.mjs'
import {modocFacts,harvest} from './modoc/harvest.mjs'
// The campaign has one time source. A paid shift always ticks the
// district clock through ledger.apply BEFORE adjudication on its last day.
import {announce,DAY,outage,sync} from './almanac.mjs'

const among=(k,s)=>s.companion?.id===k&&!s.companion.dead&&!s.companion.downed&&!s.companion.waitingZone
const ports=['gecko','modoc','redding']
export function settlementFacts(app,session){
  const {api,visit:v}=session,s=api.state,f=v.flags,r=app.active.road
  modocFacts(r,session)
  refreshDelegation(r,s)
  if(session.root?.routes?.sites?.redding?.map){
    f['r-staged']=!!r.events.rations
    f['r-inbound']=!!r.events.trial&&!r.events.receipt
    f['r-swept']=r.sweeps?.mine?.state==='lost'
    if(f['r-bell']){
      s.story.redding_bell=f['r-bell']
      f['r-cold']=f['r-bell']==='dry'
    }
  }
  if(v.here!=='sector'&&['free','sold'].includes(f['g-leased']))f['g-departed']=true
  f['g-bedded']=f['g-title']==='empty'&&r.sweeps?.housing?.state!=='evacuated'
  f['g-mort-able']=among('g-mort',s)&&!v.deaths['g-mort']&&f['g-title']!=='empty'&&f['g-leased']!=='sold'
  f['g-medical']=!s.story?.marshAlienated&&!!(s.story?.act1Outcome==='reformist'||s.story?.tomaSaved)&&
    !Object.values(s.npcCombat||{}).some(a=>['drTroy','councilorMarsh','chamberMarsh','troy','marsh'].includes(a.id)&&a.dead)
  if(v.here==='white'&&f['work-gecko']&&!f['g-letter']&&
     !(f['g-stop']||f['g-warning-sent']||f['g-warn']||v.deaths['g-gull']||v.deaths['g-darius']||f['g-title']||f['g-diversion'])){
    session.alarm('survey-guns')
  }
  if(v.here==='sector'){
    const vent=f['g-reactor']==='vent'
    for(const k of ['g-vic','g-lip','g-mina']){
      const t=api.actor(k)
      if(!t||t.dead)continue
      if(vent){
        Object.assign(t,{dead:true,hp:0,loot:{},hostile:false,fallT:10,fallDone:true,death:'back',xpGiven:true})
        v.deaths[k]=true
        api.sync(t)
      }
    }
  }
  if(f['g-reactor']){
    const crew=['g-mina','g-lip','g-vic'].filter(id=>!v.deaths[id])
    const alive=f['g-reactor']!=='vent'&&crew.includes('g-mina')
    const paid=alive&&crew.length===3&&f['g-leased']==='paid'
    if(f['g-night']&&!paid&&!f['g-vacant']){
      f['g-staff']=false
      f['g-night']=false
      f['g-vacant']=true
      f['g-shift']='vacant'
      if(!f['g-sheets'])delete r.events['aid-gecko']
      announce(r,s.clockMin,'A worker is missing from Gecko’s night shift board. The grow lamps are dark until the committee finds a relief crew.')
    }
    const power=!f['g-out']&&f['g-staff']&&(!f['g-night']||paid)
    Object.assign(s.story,{
      gecko_survivors:crew.map(id=>id.slice(2)),gecko_stacks_cold:!!f['g-out'],
      gecko_mina:!alive?'lost':f['g-leased']||'inside',
      gecko_reactor_outcome:f['g-reactor'],gecko_leased_saved:alive&&crew.length===3&&f['g-leased']!=='sold',
      gecko_livestock_flag:!!f['g-cattle'],tap1_fried:!!f['tap-fried'],tap1:f['g-tap'],
      gecko_labor:f['g-leased']||'unsettled',gecko_shift:f['g-shift']||'vacant',
      gecko_grow_rooms:!!power&&!(session.root?.charter&&f.dump),gecko_restored:!!f['g-pact'],
      gecko_clinic_power:f['g-source']==='clinic',gecko_day_shift:f['g-shift']!=='taken'
    })
  }
  recordShift(r,s.story,s.clockMin)
  if(r.filed!=null&&v.here==='platform'){
    const b=winter(r,s.story,s.clockMin)
    f['r-nothing']=b.empty
    f['r-back']=b.interrupted&&!b.empty&&s.clockMin<b.end
    f['r-sack']=b.gross>0&&!b.empty&&s.clockMin<b.end
    f['r-loaded']=b.gross>2
    f['r-after']=s.clockMin>=b.end
  }
  // A late evacuation never resurrects a house already swept.
  if(r.sweeps?.housing)f['g-housing']=r.sweeps.housing.state
}
export function settle(app,session,e){
  const {api,visit:v}=session,s=api.state,t=s.story,f=e.set||{},r=app.active.road
  if(r.filed==null)return
  if(e.minutes||f['g-tap'])sync(r,s.clockMin)
  for(const k of [...ports,'school','pact']){
    if(f['work-'+k]&&r.work[k]==null){
      r.work[k]=s.clockMin
      announce(r,s.clockMin,'Work shift logged · '+k+' · '+e.minutes/DAY+' days spent.')
    }
  }
  if(f['g-diversion'])api.refresh()
  if(f['g-leased']==='sold'||f['m-lease']==='sold'){
    r.events.trafficker=true
    delete r.events.cass
    t.soldHands=true
    t.brokerWrit=true
    if(s.companion?.id==='kess')api.partyWitness?.('sale')
    announce(r,s.clockMin,'You sold the workers’ leases. Word rides south with the driver — and Cass cancels her travel pass.')
  }
  if(f['g-title'])t.gecko_housing=f['g-title']
  if(f['g-tap']==='spoof')outage(r,s.clockMin,'gecko')
  if(f['g-tap']==='stock'){
    r.events.stockUntil=s.clockMin+7*DAY
    announce(r,s.clockMin,'Gecko housing registered as 147 head of livestock — shielded from clearance sweeps for seven days.')
  }
  if(f['g-letter']){
    // Pressure releases the actual lock. The same geometry serves sight,
    // paths and later saves. The key still works on a hand-edited map.
    if(v.here==='sector'&&f['g-reactor']!=='vent'&&session.zone){
      const lock=session.map.objects.find(o=>o.door&&o.lock?.key==='g-key')
      if(lock&&!lock.door.open){
        const locked=lock.door.locked
        try{lock.door.locked=false;api.door(lock.id,true)}
        catch(e){lock.door.locked=locked;api.warn('Check the pressure door. '+e.message)}
      }
    }
    r.events['mark-gecko']=true
    announce(r,s.clockMin,'First survey stamp logged · Gecko turbine. The map shows four walls and no houses — look for the other dies in Modoc and Redding.')
  }
  harvest(r,session,f)
  settlementFacts(app,session)
}
