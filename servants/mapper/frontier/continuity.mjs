// Revision 15, Act I handoff and companion loyalties. A pledge can lapse.
// Already issued orders and unrelated rescue crews keep their own history.
const members=[['cook','martaHeardTape'],['walker21','kessHeardTape'],['fitter','pellHeardTape']]
export function refreshDelegation(road,state){
  if(road.filed==null)return
  const e=road.events,s=state.story
  if(state.companion?.id==='kess'&&state.companion.dead)e.roxyLost=true
  const willing=!(s.chiefServant||s.dornResolved==='soldJora'||s.soldHands||e.trafficker||e.roxyLost)
  const available=willing&&members.every(([id,tape])=>s[tape]&&!state.npcCombat?.['processingGate:'+id]?.dead)
  if(available){
    e.delegation=true
    if(!e['crew-sent-city'])e['aid-city']=true
  }else if(e.delegation){
    delete e.delegation
    if(!e.releaseCount&&e['hand-0']!=='free'&&e['hand-1']!=='free')delete e['aid-city']
  }
}

// Old saves may have been paid without receiving the credential.
// Only the two delivered consignments qualify. Never replay the payment.
export function reconcileHandoff(road,state,visit){
  if(road.filed==null)return
  const s=state.story,f=visit?.flags
  if(f?.['g-leased']==='sold'||f?.['m-lease']==='sold'||s.gecko_labor==='sold'){
    s.brokerWrit=true
    s.soldHands=true
    road.events.trafficker=true
    delete road.events.cass
    if(visit?.tokens)visit.tokens.writ=1
  }
  // Reserve the one inspection for the Vault 26 quartermaster bots.
  if(s.waterChipsFound&&!road.events.relicInspected)road.events.relic=true
  refreshDelegation(road,state)
}

// Reserved for the scripted quartermaster interaction. No destination or
// dialogue is unlocked here, and the chip stays in the player's inventory.
export function redeemInspection(road,state,site){
  const e=road.events
  if(site!=='vault'||road.at!==site||road.trip||!e.relic||e.relicInspected||
    !state.story.waterChipsFound||!state.bag?.waterChipRelic)return false
  e.relicInspected=true
  return true
}
