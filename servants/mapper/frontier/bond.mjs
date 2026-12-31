// The chamber owns the verdict. The common scales witness the first
// crossing, once, even for somebody carrying a v21 post-Auction record.
import {reconcileHandoff} from './continuity.mjs'
import {refreshChanges,recordChanges} from './amendments.mjs'
import {docket,announce} from './almanac.mjs'
import {apply} from '../ledger.mjs'

export const rulings={
  reformist:['Marsh','Reformist bond','Two plainclothes fixers',
    'Marsh buys out your labor contract for six hundred caps. She presses the bond into your hand, still warm from her pocket — though the tracking collar stays on.','Follow the water main.'],
  charter:['The estate','Article IV release','Guild title hunters',
    'Swanson slashes through the auction price, blows the ink dry on your Article IV release, and bills the estate for his trouble. A Guild courier beats you out the south gate.','Follow the southern feeder.'],
  citizenExam:['Mercer','Courtesy badge','A watch officer',
    'A Vault City guard actually salutes you. A woman waiting in the intake line asks what names you gave them to earn that badge — you don’t even know who she is.','Show the badge on the service road.'],
  mainframe:['Vault 8','Local exemption','Technical recovery crew',
    'A stamped brass plate drops into the Vault 8 tray. On radio channel 88.4, a voice orders SUB-ADMINISTRATOR 13 to report home — and nobody will say whose home.','Cut across the scrub.'],
  scandal:['The witness detail','Indictment stub','A frightened creditor',
    'Halvorsen is marched home under guard for Guthrie’s murder while the witness detail escorts you to the water main. Word’s already out: a New Reno bank called the estate loan five days early.','Walk between the witnesses.'],
  ncr:['Castellano','Republic escort badge','City militia',
    'Deputy Castellano pins a Republic escort badge on your chest and counts out eighteen caps in travel wages. Vault City militia count every head on the westbound wagon twice.','Ride to the weigh station.'],
  forged:['The back room','Backdated release','A city investigator',
    'Your forged release is backdated to before you were ever sold. The gate sergeant laughs and waves you through anyway — while a furious city investigator rips the carbon copy off the desk behind you.','Take the Modoc trail.'],
  gate:['Sneed','Tunnel map','Acquisition Rangers',
    'Sneed’s escape tunnel reeks of lye. When you climb out on the other side, Vault City has already slapped a five-hundred-cap bounty on your head. The chalk lines on Sneed’s map rub off on your fingers.','Climb out beside the main.'],
  bell:['The Bell','Blackout countersign','Stark’s night patrol',
    'The Bell kills the yard lights. Hands pull you through the blackout toward the fence while runners relay the countersign backwards to throw Stark’s night patrol off your trail.','Follow the blackout northeast.'],
  chiefServant:['Halvorsen','Inner pass','A Council witness',
    'Lindner slips you an inner pass and the radio frequency of a man named Kellerman. Nobody around the servant cookfire will meet your eye as you walk out.','Take the supervisor’s walk.'],
  outlaw:['Nobody','Smuggler’s directions','City and Den hunters',
    'A smuggler lends you a bypass map sketched on the back of a cigarette pack — and tells you he wants it back. Vault City is already selling your description to Den bounty hunters.','Take the southern bypass.'],
  indentured:['Corrections','Tracking collar','Work-gang escort',
    'Four hundred caps change hands and Corrections takes your collar. The last clerk threads an iron chain through a work cart’s axle and asks which of you knows how to grease a bearing.','Walk with the cart.']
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
      app.flash(pen?'Corrections detail · Inspect the work cart to break free. Press L for the field log.':
        'At the scales · The death wire has gone out. Read the south board, talk to Fitch, or take the gallery.')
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
        'A laundry woman carefully unpicks the estate lot number from your bag. “Funny — I washed this every week for two years, and I never once asked where you came from.”',
        [...opts,['Let her keep working.',leave],['I need a minute.',back]])
    }
    live().show('Estate cabin  /  Lot 09',ticket.paper,ticket.body+
      '\n\nEvery road out of Vault City passes the pipeline scales. Sewn inside your laundry bag is a five-socket brass cylinder — it clicks when you shake it.',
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
export function leavesCity(session,r){
  const {visit:v,api}=session,s=api.state,h=s.story,id=h.act1Outcome
  const alive=person=>!dead(s,person)&&!(s.companion?.id===person&&s.companion.dead)
  const take=key=>r.events[key]=true
  if(r.filed!=null||!id)return
  if(v.here==='chain'){
    if(id!=='indentured'||v.rewards['work-cart'])return
    apply(session,{once:'work-cart',tokens:{chain:1},quest:{id:'work-detail',state:'open'},note:'The cart wheel drags hard. Inspect the axle to see how to break the chain.'})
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
  announce(r,s.clockMin,who+' · '+body)
  announce(r,s.clockMin,'On your trail · '+tail+'. Their scanner tracks your brass collar plate.')
  if(knownOrigin(h))announce(r,s.clockMin,'At the cabin · '+lines[h.origin])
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
