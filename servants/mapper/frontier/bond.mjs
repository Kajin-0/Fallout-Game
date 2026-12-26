// The chamber owns the verdict. The common scales witness the first
// crossing, once, even for somebody carrying a v21 post-Auction record.
import {refreshChanges,recordChanges} from './amendments.mjs'
import {docket,announce} from './almanac.mjs'
import {apply} from '../ledger.mjs'

export const rulings={
  reformist:['Marsh','Reformist bond','Two plainclothes fixers',
    'Marsh buys your time for six hundred caps. You get the bond, still warm from her pocket. The collar stays on.','Follow the water main.'],
  charter:['The estate','Article IV release','Guild title hunters',
    'Swanson crosses out the price. He blows the ink dry on your release and bills the estate for his time. A courier beats you to the south gate.','Follow the southern feeder.'],
  citizenExam:['Mercer','Courtesy badge','A watch officer',
    'A guard salutes you. A woman in the queue asks what you told them about her. You don’t know her name.','Show the badge on the service road.'],
  mainframe:['Vault 8','Local exemption','Technical recovery crew',
    'A brass plate drops into the change tray. On 88.4 a voice asks SUB-ADMINISTRATOR 13 to phone home. Nobody will say whose home.','Cut across the scrub.'],
  scandal:['The witness detail','Indictment stub','A frightened creditor',
    'Halvorsen goes home under guard for Guthrie’s murder. The other half of the detail takes you to the main. A bank in Reno has called in five days early.','Walk between the witnesses.'],
  ncr:['Castellano','Republic escort badge','City militia',
    'The deputy gives you a badge and eighteen caps in wages. Militia count the heads aboard the westbound wagon twice.','Ride to the weigh station.'],
  forged:['The back room','Backdated release','A mobile audit',
    'Your manumission predates your sale. The gate sergeant laughs and waves you through anyway. An auditor tears off the carbon.','Take the Modoc trail.'],
  gate:['Sneed','Tunnel map','Acquisition Rangers',
    'The tunnel smells of lye. On the other side you see a price on your head. Five hundred. The chalk on the map rubs off on your hands.','Climb out beside the main.'],
  bell:['The Bell','Blackout countersign','Stark’s night patrol',
    'The lights fail. Hands pull you across the yard in the dark. Someone passes the countersign back the wrong way, just to confuse the pursuit.','Follow the blackout northeast.'],
  chiefServant:['Halvorsen','Inner pass','A Council witness',
    'Lindner hands you a pass and the frequency of a man called Kellerman. Nobody from the cookfire meets your eye.','Take the supervisor’s walk.'],
  outlaw:['Nobody','Smuggler’s directions','City and Den hunters',
    'A smuggler lends you a drawing on the back of a cigarette packet. He wants it back when you’re done with it. The city is already selling your description.','Take the southern bypass.'],
  indentured:['Corrections','Tracking collar','Work-gang escort',
    'Four hundred caps change hands. The last clerk threads a chain through the cart axle and asks which of you knows how to grease a bearing.','Walk with the cart.']
}
const lines={
  voluntary:'I put my key on the table. I figured they’d hear me leave.',
  raided:'They waited till we had the tent down.',
  slaver:'I knew the price of me three towns running.',
  outsideBorn:'My mother took in the sleeves. Twice.',
  expelled:'I held the door for the man who shut it on me.',
  dontRemember:'Blue going round in a washer. That’s as far as I get.'
}
const plain=['I shut it soft. Didn’t want to wake them.','Men came when our tent was down.',
  'They paid for me three times.','Born outside. Ma made the sleeves fit.',
  'They shut the door on me.','Blue clothes. Can’t see back past that.']
const dead=(s,id,z='processingGate')=>!!s.npcCombat?.[z+':'+id]?.dead
const knownOrigin=s=>s.origin&&s.origin!=='unverified'
export function ruling(s){
  const [who,paper,tail,body,road]=rulings[s.act1Outcome]
  return {body,road,tail,who,paper}
}
export function createAppeal(app){
  const live=()=>app.live
  const story=()=>live().state.story
  const book=()=>app.active.road
  const back=()=>live().hide()
  async function leave(){
    back()
    if(!app.free()||app.field||!story().act1Outcome||story().imprisoned)return
    try{
      const pen=story().act1Outcome==='indentured'
      await app.enter(pen?'chain':'scales','city')
      app.flash(pen?'Corrections detail · Inspect the cart. L opens the field log.':
        'At the scales · The wire has gone through. Read the south board or take the gallery.')
    }catch(e){app.flash(e.message)}
  }
  function offer(){
    if(app.field||!story().act1Outcome)return false
    const s=story(),ticket=ruling(s)
    if(book().filed!=null){back();app.road();return true}
    app.prepareRoad(s.act1Outcome==='indentured'?'chain':'scales')
    const carry=()=>{
      if(knownOrigin(s))return leave()
      const opts=Object.keys(lines).map((key,i)=>[
        live().stat('intelligence')<4?plain[i]:lines[key],()=>{
          s.origin=key
          leave()
        }])
      live().show('Estate cabin  /  final count','What do you remember?',
        'A woman unpicks the estate number from your laundry bag. “Funny. I washed this every week for two years. I never did ask where you came from.”',
        [...opts,['Let her keep working.',leave],['I need a minute.',back]])
    }
    live().show('Estate cabin  /  Lot 09',ticket.paper,ticket.body+
      '\n\nEvery road out passes the pipe scales. There’s a brass roller sewn into the laundry bag. It clicks when you shake it.',
      [[ticket.road,carry],['Stay a moment. I’ll leave with F2.',back]])
    return true
  }
  function townActions(){
    if(app.field?.map.id!=='scales'||app.locked()||!book().events.crossed)return ''
    return '<button class="northAction" id="returnCity">Walk back to the Courtyard</button>'
  }
  function bindTown(act){
    const entry=document.getElementById('returnCity')
    if(entry)entry.onclick=()=>act(()=>app.home('outerCourtyard'))
  }
  return {offer,townActions,bindTown}
}
function prepared(c,story,s){
  return !dead(s,c[0])&&!story.chiefServant&&!!story[c[1]]
}
export function leavesCity(session,r){
  const {visit:v,api}=session,s=api.state,h=s.story,id=h.act1Outcome
  const alive=person=>!dead(s,person)&&!(s.companion?.id===person&&s.companion.dead)
  const take=key=>r.events[key]=true
  if(r.filed!=null||!id)return
  if(v.here==='chain'){
    if(id!=='indentured'||v.rewards['work-cart'])return
    apply(session,{once:'work-cart',tokens:{chain:1},quest:{id:'work-detail',state:'open'},note:'The wheel drags. See what’s holding it.'})
    const trix=s.companion?.id==='bex'
    Object.assign(v.flags,{'hand-pin':!!(trix&&!s.companion.dead&&!s.companion.downed&&!s.companion.waitingZone),
      'hand-hiss':!!(h.conduitOpened&&alive('fitter')&&!h.chiefServant),
      'chain-active':true})
    return
  }
  if(v.here!=='scales'||id==='indentured'&&!v.flags['chain-free'])return
  const {body,tail,paper,who}=ruling(h)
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
  if([['cook','martaHeardTape'],['walker21','kessHeardTape'],['fitter','pellHeardTape']].every(c=>prepared(c,h,s)))take('delegation')
  if(id==='indentured'){
    const count=rearPair.concat('pen-grit').filter(k=>!v.deaths[k]&&v.flags['chain-workers']).length
    r.events.releaseCount=count
    if(count)take('aid-city')
    if(v.flags['chain-method']==='trade')take('gave-grit')
    announce(r,s.clockMin,count?'At the turnout, '+count+' of the sewer crew slip down into the culvert. They know a way back.':
      'Nobody from the detail reaches the turnout with you.')
  }
  if(r.events.delegation)take('aid-city')
  if(h.origin==='raided')take('ranger-sign')
  if(h.originPayoffUsed?.autoDocMemory)take('memory')
  if(h.chiefServant)take('informer')
  if(h.metCass)take('met-cass')
  if(h.ardenVaultLogRead)take('registry')
  if(h.waterChipsFound)take('relic')
  if(dead(s,'chamberCorvus','vcCouncilChamber')||dead(s,'auctionClerk','vcCouncilChamber')){
    take('wanted')
    take('blood')
    r.events.report=1
  }
  if(h.dornResolved==='soldJora')take('sold')
  if(id==='indentured'&&v.tokens.chain)delete v.tokens.chain
  const tokens={cylinder:1,['pass-'+id.toLowerCase()]:1}
  apply(session,{once:'pipe-receipt',tokens,caps:id==='ncr'?18:0,quest:{id:'early-grave',state:'open'},
    note:'Five sockets in the brass cylinder. Three arrows. Look at the folding table or get past it to the road.'})
  // Local rights and credentials don't confer a District identity.
  docket(r,s)
  announce(r,s.clockMin,who+' · '+body)
  announce(r,s.clockMin,'Following you · '+tail+'. The carrier answers to your collar plate.')
  if(knownOrigin(h))announce(r,s.clockMin,'At the cabin · '+lines[h.origin])
  if(r.events.blood)announce(r,s.clockMin,'Blood on the Council floor. The alarm followed you out.')
  v.flags['road-signature']=id==='chiefServant'?'council':'estate'
}
const rearPair=['pen-buck','pen-sedge']
export function appealEffect(app,session,e){
  const r=app.active.road
  const f=e.set||{},now=session.api.state.clockMin
  if(f['fitch-dead']){
    r.events.fitch='dead'
    if(session.visit.journal['early-grave']?.state==='open')apply(session,{quest:{id:'early-grave',ending:'dead',state:'done'}})
    announce(r,now,'No more amendments from Fitch. The original claim stands.')
  }else if(f['fitch-left']){
    r.events.fitch=f['fitch-left']
    if(f['fitch-cup'])r.events.cup=true
    announce(r,now,'Keep the plate. Find a survey cradle in Gecko, Modoc or Redding.')
  }
  if(f['fitch-copy']){
    const first=!r.events.signature
    r.events.signature=session.visit.flags['road-signature']||'estate'
    if(first)announce(r,now,'The claim went out before the inspection. Confirmation dated tomorrow. Both impressions fit the plate.')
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
