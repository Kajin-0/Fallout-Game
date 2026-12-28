'use strict';
// The existing hold menu supplies the item. The ordinary approach and
// reach must finish before this check. Always offer a chance to put it back.
window.DistrictUses=(()=>{
  const pairs=new Map(), objects=new Set()
  function offer(zone,who,item,id,ask,simple,line,effects={}){
    const {when=()=>true,...terms}=effects
    const key=[zone,who,item].join('/')
    if(pairs.has(key)||window.DistrictLife.rows.has(id))throw Error('Duplicate handoff '+key)
    objects.add(item)
    pairs.set(key,{zone,who,item,id,ask,simple,line,...terms,
      when:c=>c.zone===zone&&c.bag[item]>0&&!c.s.act1Outcome&&when(c)})
  }
  const yard='outerCourtyard',stack='stacksTenements',town='vcDowntown',gate='processingGate'
  const shop='vcMaintenance',ridge='vcPerimeterRidge',vault='vcVault8',bar='vcSpittoon',pipe='maintenanceTunnels'
  const free=c=>!c.s.chiefServant&&!c.s.imprisoned
  offer(gate,'clerk','bondReceipt','redRisk',
    '“Why are there two punch holes straight through UNVERIFIED on my bond?”','“Why two holes on my paper?”',
    'First punch is for intake; the second is when a sponsor refuses to guarantee delivery. Calloway punched that one himself.')
  offer(yard,'barracksServant','bondReceipt','washDetail',
    'Sign on for the missing laundry-tag detail and spend an hour sorting dirty bundles.','“Got my bond. I’ll help sort laundry.” (1 hour)',
    'Two tags missing — one was sewn onto a collar, and the other onto a servant’s shirt. Next roll call is at eight tomorrow night.',
    {when:c=>free(c)&&c.p.clockMin+60<2640,minutes:60,rep:{stacks:1}})
  offer(gate,'fitter','connarKey','doubleCut',
    '“Did you cut a second copy of Connar’s locker key?”','“You make two keys?”',
    'I cut a spare for whoever took Connar’s bunk under the awning, and it vanished the very same day. Where’d you get yours?',
    {when:free})
  offer(gate,'keeper','connarLedger','patrolShift',
    'Show Officer Vance the patrol schedule in Connar’s ledger, keeping your thumb over the servant names.','Show guard times. Hide the names.',
    'Up to date, too. Look — the guard who takes the eight o’clock shift logs in at the Field Post. Appreciate the heads-up.',
    {when:c=>!c.d.deadSeal&&!c.s.sealDelivered,heat:1,rep:{vaultCity:1}})
  offer(stack,'noticeBoard','connarLedger','chalkLesson',
    'Copy Connar’s two white signal marks onto the corner of the Stacks notice board.','Draw the two white marks on the board.',
    'A servant hauling two buckets immediately turns toward the hatch. When he comes back a minute later, both buckets are empty.',
    {when:c=>free(c)&&!c.dead('ricoStacks',stack),minutes:15,apply:c=>c.api.cell('gate',1)})
  offer(town,'correctionsGuard','raidLedger','wrongCell',
    '“Your ledger lists this detainee as voluntary labor, not locked custody. Want to call Allocation to check?”','“Book says she’s free. Why is she locked up?”',
    'I’m going to fetch someone from Allocation to sort out your little theory. Don’t touch a thing while I’m gone.',
    {when:c=>free(c)&&!c.s.joraFreed&&!c.s.barkusDistracted&&!c.dead('prisonerJora',town),
      set:{barkusDistracted:true},heat:1,minutes:20})
  offer(yard,'fieldClerk','annexCard','stripEdge',
    'Ask Taggart to run the chipped edge of your Annex clearance card through his outer reader.','“Try scanning the chipped side.”',
    'Pulls up a buried personnel file. If you want to see whose name is on it, try the Estate Registry terminal Downtown — just don’t leave your card in the slot.')
  offer(yard,'stampPress','notarySeal','seatDie',
    'Fit the notary stamp die into the Courtyard press and make a clean rubbing to prove the petition’s seal.','Fit the stamp die in and take a print.',
    'The chip under the number eight lines up perfectly. Now you have solid proof of where the petition was stamped — and you still keep the die.',
    {when:c=>free(c)&&c.s.raidLedgerDelivered&&!c.s.sealDelivered,minutes:25,heat:1,
      set:{sealDelivered:true},apply:c=>c.api.cell('ledger',1)})
  offer(pipe,'geckoManifold','tunnelMap','fallMark',
    'Hold Connar’s tunnel map level against the bypass pipes and trace which way the drainage lines slope.','Hold the map flat and check where the pipes slope.',
    'Loose chalk dust trickles downhill. The Stacks lie uphill; the dry branch slopes straight toward the overflow cistern.',
    {when:c=>!c.s.manifoldStatus&&!c.s.cisternDiscovered,minutes:25})
  offer(stack,'ricoStacks','tunnelMap','wetEnd',
    '“Point to the spot on Connar’s map where you actually fill your water buckets.”','“Show me where the clean water is.”',
    'Right here. If runoff drains down to the next junction, that’s where Griggs washes his boots. Only drink from this side.',
    {when:free})
  offer(bar,'oldSkeev','downtownPass','bonaFide',
    'Let Skeev study your genuine Day Pass for twenty minutes to compare against his counterfeit plate.','“Check my real pass.” (20 minutes)',
    'Genuine Vault City stock. My old press over-inked again — see the tail on the letter Y? No charge for the lesson.',
    {when:c=>!c.s.passRevoked,minutes:20,karma:-3})
  offer(town,'patronRegistry','patronCharter','carbonHeir',
    'Press the Patron Charter against the registry blotter and rub a copy of the crossed-out name beneath it.','Rub the paper to read what’s underneath.',
    'Two crossed-out impressions emerge in the light: a servant’s laundry mark, then the Proconsul’s signet ring — with your number stamped right on top.',
    {when:c=>!c.d.felt&&!c.d.askedFirst&&c.s.patronCharterFound,apply:c=>{c.d.felt=1},minutes:30})
  offer(vault,'vault8AutoDoc','autoDocMeds','lotCold',
    'Keep the medicine cooler sealed and let the Vault 8 Auto-Doc scan its factory lot number.','Scan the box without opening it.',
    'One red rejection lamp blinks: EXPIRED WARRANTY — ELIGIBLE FOR SIX-BED TRIAL. Dr. Troy could legally release it as a clinical trial.',
    {when:c=>!c.d.watchIce&&c.s.chemDilemma==='smuggled',minutes:10})
  offer(town,'prisonerJora','cellKey','watchKey',
    'Hold Barkus’s yellow-striped cell key up to the bars so Della can check it.','“Is this the right key?”',
    'That’s the master card for the cell doors. If you don’t want to abandon the guy in the next cell, slip it to me for a minute first.',
    {when:c=>free(c)&&!c.s.joraFreed&&!c.s.dornResolved})
  offer(shop,'maintTerminal','enclaveFragment','coldSignal',
    'Run the Enclave fragment’s four-pulse signal through Valerie’s diagnostic terminal. (30 minutes)','Plug the black chip in and watch the screen. (30 minutes)',
    'The fourth pulse drifts across the trace — an active return signal bouncing off high ground north of the Courtyard.',
    {minutes:30,when:c=>!c.s.ridgeTracked})
  offer(vault,'serviceLift','vault8Pass','lowerFloor',
    'Try swiping your Vault 8 pass in the slot for the missing lower sub-level.','Try the badge in the empty floor slot.',
    'A spring flicks your pass straight onto the floor. Bending to pick it up, you see the dummy slot just ends in a tin cup.')
  offer(yard,'fieldClerk','skeevBadPass','badInk',
    '“Someone sold me this forged Day Pass. Can Vault City trace who made it?” Turn in Skeev’s fake pass.','Hand over the fake pass.',
    'Oh, I can definitely tell you who I’d charge with possession — relaxed, I’m kidding. Give me a minute to log this as an anonymous tip.',
    {take:{skeevBadPass:1},minutes:15,rep:{vaultCity:1},when:c=>c.s.skeevDeal==='badPass'&&!c.s.passRevoked})
  offer(shop,'weaponBench','opticKit','seatGlass',
    'Clamp the optics kit lenses into the padded vise and align them cleanly for Valerie. (30 minutes)','Line up the blue lenses on the bench. (30 minutes)',
    'The twin sights converge into one razor-sharp ring. Valerie reaches for the case, sees how cleanly you aligned it, and slides it back to you.',
    {minutes:30,set:{valerieTrust:true},when:c=>!c.s.valerieTrust&&!c.dead('valerieMech',shop)&&c.book.pockets?.blueGlass!=='held'})
  offer(bar,'curtisBar','whiskey','shortPour',
    '“Compare this bottle’s stopper to your house whiskey. Did you pour this one?”','“Is this your whiskey bottle?”',
    'I can even tell you which woman I was trying to impress when I filled it — look at that generous pour. Never mind, I know who gave it to you.')
  offer(shop,'valerieMech','bookScience','wrongCircuit',
    'Lend Valerie the feedback-circuit chapter from your Science manual for half an hour. (You keep the book.)','“Read this page, then give the book back.”',
    'Well damn — that’s the same circuit as the clinic rinse tank, wired upside down. Check the outflow pipe next time you’re there; I may have work for you.',
    {minutes:30,when:c=>!c.s.returnGauge})
  offer(yard,'courtyardTrader','bookGuns','barrelNote',
    'Show Bram the gunsmithing manual’s diagram of heavy-weapon mounting lugs.','“Your gun crates missing these parts?”',
    'Someone noted which lugs detach cleanly. Those long crates came through an NCR weigh station — you can guess what they weighed before somebody trimmed them.',
    {when:c=>!c.d.lug&&!c.d.weighHouse})
  offer(vault,'citizenPhyllis','bookFirstAid','clinicMark',
    '“Do you recognize the handwritten initials inside this First Aid book?”','“Know whose letters these are?”',
    'Guthrie’s — same awful block capitals he scribbled on my chart. He was down here the night of that procedure. Ask Dr. Troy who signed his discharge.',
    {when:c=>c.s.murderStage===1&&!c.s.murderOutcome})
  offer(gate,'walker21','connarHolotape','lastBreath',
    'Play just the rushing-water section at the end of Connar’s holotape for Roxy.','“Listen to the water sound on this tape.”',
    'Hear him gasp for air right before it cuts? That means there’s an air pocket down there. All these years people called the runners who swam back cowards.',
    {when:free,minutes:15,rep:{stacks:1}})
  offer(ridge,'relayBeacon','enclaveHolodisk','matchCall',
    'Feed the recorded Enclave command loop back into the relay’s return jack with the antenna lowered.','Play the recording back into the radio box.',
    'The relay immediately starts answering its own loop. McAllister’s team can talk to this echo until the batteries rot.',
    {when:c=>!c.s.relaySilenced&&!c.dead('haleEnclave',ridge)})
  offer(shop,'maintTerminal','probateBadge','clockSlip',
    'Swipe the probate badge through Valerie’s reader twice to check if its clock log is stuck. (40 minutes)','Swipe the badge twice and watch the clock. (40 minutes)',
    '02:15 both times — the system is printing a frozen timestamp instead of the real hour. The original paper ribbon in Medical might still show who actually entered.',
    {when:c=>c.s.murderStage===1&&!c.s.murderClues?.doorLog&&!c.d.lampScout,minutes:40})
  offer(vault,'vault8Computer','waterChipRelic','wrongFreight',
    'Cross-check the Water Chip crate serial number against Vault 8’s receiving manifest.','“How many chips came in?”',
    '420 crates received, zero shipped out — and right below it, an open billing dispute over the empty shipping containers. Whoever sent them still wants the crates back.',
    {minutes:20})
  offer(bar,'cassVisitor','reddingWaybill','paperTrail',
    '“Which bend on the north trail was the courier talking about? Point it out on this waybill.”','“Show me where the ambush spot is.”',
    'Cass folds a corner of the waybill against the customs stamp. “Right at this blind turn. If you can see the whole signal lamp, you’ve gone too far.”',
    {when:c=>!c.s.ridgeTracked,set:{ridgeTracked:true}})
  offer(yard,'caravanMira','reddingWaybill','wetTins',
    '“This waybill says the four ration crates went out full. How much did they weigh coming back?”','“Were those ration boxes too heavy?”',
    'Way too heavy — padded underneath with stone sacks. If you want to help me prove it, meet me at the next load and help weigh them.',
    {when:c=>!c.q.freight&&!c.d.hoist&&c.s.metBram&&!c.dead('caravanScout',yard)&&!c.dead('courtyardTrader',yard)})
  offer(gate,'clerk','citizenshipHash','strikeBond',
    'Lay your Citizenship test score beside your servant bond and ask for your collar deposit back.','“I’m a Citizen now. Give back my deposit?”',
    'Most regrettable, Citizen, but collar deposits are refunded only to the original purchaser. Shall I fetch your laundry instead?',
    {when:c=>c.s.citizenshipPassed&&c.bag.bondReceipt})
  offer(stack,'cellarHatch','wrench','redHinge',
    'Reset the rusted cellar-hatch hinges a quarter turn so the tunnel runners can push it open from below. (1 hour, noisy)','Fix the hatch hinges for an hour. Loud.',
    'A minute later someone tests it from underneath. The hatch lifts smoothly, a hand pops up, and leaves a grateful thumbprint in the grease.',
    {when:c=>free(c)&&!c.dead('tunnelRunner',pipe),minutes:60,heat:1,rep:{stacks:1}})
  function find(c,id,item,person){
    const offer=pairs.get([c.zone,id,item].join('/'))
    if(!offer||c.s.imprisoned||person?.dead||person?.hostile||person?.shaken||c.dead(id,c.zone))return
    if(window.DistrictLife.eligible(c,offer))return offer
  }
  return {pairs,objects,find}
})();
