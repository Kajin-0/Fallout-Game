// The chamber owns the verdict. The common scales witness the first
// crossing, once, even for somebody carrying a v21 post-Auction record.
import {reconcileHandoff} from './continuity.mjs'
import {refreshChanges,recordChanges} from './amendments.mjs'
import {docket,announce} from './almanac.mjs'
import {apply} from '../ledger.mjs'

export const rulings={
  reformist:['Marsh','Reformist bond','Two plainclothes fixers'],
  charter:['The estate','Article IV release','Guild title hunters'],
  citizenExam:['Mercer','Courtesy badge','A watch officer'],
  mainframe:['Vault 8','Local exemption','Technical recovery crew'],
  scandal:['The witness detail','Indictment stub','A frightened creditor'],
  ncr:['Castellano','Republic escort badge','City militia'],
  forged:['The back room','Backdated release','A city investigator'],
  gate:['Sneed','Tunnel map','Acquisition Rangers'],
  bell:['The Bell','Blackout countersign','Stark’s night patrol'],
  chiefServant:['Halvorsen','Inner pass','A Council witness'],
  outlaw:['Nobody','Smuggler’s directions','City and Den hunters'],
  indentured:['Corrections','Tracking collar','Work-gang escort']
}
const lines={
  voluntary:'I walked out of my own town and left my key on the table. Figured somebody would hear me leave.',
  raided:'Raiders hit our camp right after we’d packed the tents down.',
  slaver:'Slavers traded me through three towns before Vault City bought my contract.',
  outsideBorn:'Born outside the walls. My mother had to take in my hand-me-down sleeves twice.',
  expelled:'My own people threw me out — I even held the door for the man who locked it behind me.',
  dontRemember:'Blue vault cloth tumbling in a wash tub. That’s as far back as I remember.'
}
const plain=['I left home quiet. Left my key on the table.','Bad men jumped us when our tents were down.',
  'Slavers sold me three times before here.','Born outside. Ma stitched my big sleeves short.',
  'My town kicked me out and slammed the door.','Just blue clothes spinning in water. Can’t remember past that.']
const dead=(s,id,z='processingGate')=>!!s.npcCombat?.[z+':'+id]?.dead
const destination=s=>s.act1Outcome==='indentured'?'chain':'scales'
const knownOrigin=s=>s.origin&&s.origin!=='unverified'
export function ruling(s){
  const [who,paper,tail]=rulings[s.act1Outcome]
  return {tail,who,paper}
}
export function createAppeal(app){
  const live=()=>app.live
  const story=()=>live().state.story
  const book=()=>app.active.road
  const back=()=>live().hide()
  // A pending crossing belongs to one district instance. Loading a different
  // record must never dispatch the previous character or run an old reply.
  let pending
  function eligible(owner){
    return owner===live()&&app.active&&!app.field&&book().filed==null&&!!story()?.act1Outcome
  }
  async function leave(line){
    const id=destination(story())
    // A cold restart during loading resumes the decision, not the bid.
    app.checkpoint()
    app.auto()
    try{
      await app.enter(id,'city')
      if(line)app.flash(line)
    }catch(error){
      // enter restores the pre-crossing snapshot in a fresh engine on failure.
      const owner=live()
      if(!eligible(owner))return app.flash(error.message)
      owner.show('South road','Crossing interrupted','Your ruling stands. The crossing could not be loaded.',
        [['Try again.',()=>{if(eligible(owner)){back();offer(line)}}],['Stay here for now.',back]])
    }
  }
  function offer(line){
    if(!eligible(live()))return false
    pending={owner:live(),line}
    continueJourney()
    return true
  }
  function continueJourney(){
    if(!pending)return
    const {owner,line}=pending
    if(!eligible(owner)){pending=null;return}
    const s=story()
    if(s.imprisoned||app.slotsOpen()||!app.free())return
    pending=null
    if(knownOrigin(s)||s.declinedLaundryQuestion)return leave(line)
    app.prepareRoad(destination(s))
    let answered=false
    const reply=key=>()=>{
      if(answered||!eligible(owner))return
      answered=true
      if(key)s.origin=key
      else s.declinedLaundryQuestion=true
      back()
      offer(line)
    }
    const opts=Object.keys(lines).map((key,i)=>[
      owner.stat('intelligence')<4?plain[i]:lines[key],reply(key)])
    const silence=reply()
    owner.show('Laundry detail','“Where did you come from?”',
      'A laundry woman picks the lot number off your bag. “Two years I washed this for you. Never thought to ask.”',
      [...opts,['Let her keep working.',silence]],'ensemble',silence)
  }
  function townActions(){
    if(app.field?.map.id!=='scales'||app.locked()||!book().events.crossed)return ''
    return '<button class="northAction" id="returnCity">Walk back to the Courtyard</button>'
  }
  function bindTown(act){
    const entry=document.getElementById('returnCity')
    if(entry)entry.onclick=()=>act(()=>app.home('outerCourtyard'))
  }
  return {offer,continueJourney,townActions,bindTown}
}
export function leavesCity(session,r){
  const {visit:v,api}=session,s=api.state,h=s.story,id=h.act1Outcome
  const alive=person=>!dead(s,person)&&!(s.companion?.id===person&&s.companion.dead)
  const take=key=>r.events[key]=true
  if(r.filed!=null||!id)return
  if(v.here==='chain'){
    if(id!=='indentured'||v.rewards['work-cart'])return
    delete h.plazaCalled
    apply(session,{once:'work-cart',tokens:{chain:1},quest:{id:'work-detail',state:'open'},note:'The cart wheel drags hard. Inspect the axle to see how to break the chain.'})
    const trix=s.companion?.id==='bex'
    Object.assign(v.flags,{'hand-pin':!!(trix&&!s.companion.dead&&!s.companion.downed&&!s.companion.waitingZone),
      'hand-hiss':!!(h.conduitOpened&&alive('fitter')&&!h.chiefServant),
      'chain-active':true})
    return
  }
  if(v.here!=='scales'||id==='indentured'&&!v.flags['chain-free'])return
  delete h.plazaCalled
  const {tail,paper,who}=ruling(h)
  take('crossed')
  r.events.tail=tail
  r.events.bond=paper
  r.events.sponsor=who
  take('rider')
  if(id==='gate'){
    r.events.bounty=500
    if(!s.bag.tunnelMap)s.bag.tunnelMap=1
  }
  if(['ncr','citizenExam','chiefServant'].includes(id))take('authority')
  if(id==='forged')take('audit')
  if(id==='chiefServant')take('kellerman')
  if(id==='mainframe')take('sub-admin')
  if(id==='bell'&&alive('walker21')){take('scout');take('bell-guide')}
  if(h.raidLedgerDelivered&&h.sealDelivered&&alive('cook'))take('petition')
  if(id==='indentured'){
    const count=rearPair.concat('pen-grit').filter(k=>!v.deaths[k]&&v.flags['chain-workers']).length
    r.events.releaseCount=count
    if(count)take('aid-city')
    if(v.flags['chain-method']==='trade')take('gave-grit')
    announce(r,s.clockMin,count?'At the turnout, '+count+' of the freed sewer crew slip down into the culvert — they know a back way to Vault City.':
      'Nobody else from the work gang made it to the turnout with you.')
  }
  if(h.origin==='raided')take('ranger-sign')
  if(h.originPayoffUsed?.autoDocMemory)take('memory')
  if(h.chiefServant)take('informer')
  if(h.metCass)take('met-cass')
  if(h.ardenVaultLogRead)take('registry')
  if(dead(s,'chamberCorvus','vcCouncil')||dead(s,'auctionClerk','vcCouncil')||dead(s,'chamberCorvus','vcCouncilChamber')||dead(s,'auctionClerk','vcCouncilChamber')){
    take('wanted')
    take('blood')
    r.events.report=1
  }
  if(h.dornResolved==='soldJora')take('sold')
  if(id==='indentured'&&v.tokens.chain)delete v.tokens.chain
  const tokens={cylinder:1,['pass-'+id.toLowerCase()]:1}
  apply(session,{once:'pipe-receipt',tokens,caps:id==='ncr'?18:0,quest:{id:'early-grave',state:'open'},
    note:'You pocket the five-socket brass cylinder — three arrows point north and west. Examine Fitch’s folding table or slip past it to the road.'})
  // Local rights and credentials don't confer a District identity.
  docket(r,s)
  reconcileHandoff(r,s,v)
  announce(r,s.clockMin,who+' · '+paper)
  if(r.events.blood)announce(r,s.clockMin,'Blood spilled on the Council floor. Vault City’s alarm followed you out.')
  v.flags['road-signature']=id==='chiefServant'?'council':'estate'
}
const rearPair=['pen-buck','pen-sedge']
export function appealEffect(app,session,e){
  const r=app.active.road
  const f=e.set||{},now=session.api.state.clockMin
  if(f['fitch-dead']){
    r.events.fitch='dead'
    if(session.visit.journal['early-grave']?.state==='open')apply(session,{quest:{id:'early-grave',ending:'dead',state:'done'}})
    announce(r,now,'With Fitch dead, he can’t file any new death certificates — though his original claim still stands.')
  }else if(f['fitch-left']){
    r.events.fitch=f['fitch-left']
    if(f['fitch-cup'])r.events.cup=true
    announce(r,now,'Keep the brass plate safe. Look for survey cradles to stamp it in Gecko, Modoc, and Redding.')
  }
  if(f['fitch-copy']){
    const first=!r.events.signature
    r.events.signature=session.visit.flags['road-signature']||'estate'
    if(first)announce(r,now,'Vault City’s death wire went out before Fitch checked the scales, and his confirmation is dated tomorrow. Both impressions fit your plate.')
  }
  refreshChanges(session)
  recordChanges(r,session,f)
  // The cart can only be freed once. Count the living at the scales,
  // after any intervening combat. A dressing reaches the rear pair only.
  if(f['chain-method']==='blind'||f['rear-tended']){
    for(const id of rearPair){
      const t=session.api.actor?.(id)
      if(!t||t.dead)continue
      t.hp=f['rear-tended']?Math.min(t.maxHP,t.hp+8):Math.max(1,t.hp-12)
      session.api.sync(t)
    }
  }
}
