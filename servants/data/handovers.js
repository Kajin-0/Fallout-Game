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
    '“Why are there two holes through UNVERIFIED?”','“Two holes?”',
    'One when we take a person in. One when a bidder won’t guarantee delivery. Calloway punched it himself.')
  offer(yard,'barracksServant','bondReceipt','washDetail',
    'Sign on for the missing tags detail. Spend an hour checking dirty bundles.','“Got orders. I count.” Work an hour.',
    'Two missing. Here. This one was sewn to a collar and this one was sewn to the man. The next count’s at eight tomorrow evening.',
    {when:c=>free(c)&&c.p.clockMin+60<2640,minutes:60,rep:{stacks:1}})
  offer(gate,'fitter','connarKey','doubleCut',
    '“Have you got the other one?”','“Two keys?”',
    'Made a spare for the next man they put under that awning. Went missing the day I put it there. How’d you get yours?',
    {when:free})
  offer(gate,'keeper','connarLedger','patrolShift',
    'Show Vance the change of watch. Leave a finger over the names.','Show times. Hide names.',
    'Up to date, too. Look. The fellow that takes over at eight signs in at the Field Post. Thank you very much for the warning.',
    {when:c=>!c.d.deadSeal&&!c.s.sealDelivered,heat:1,rep:{vaultCity:1}})
  offer(stack,'noticeBoard','connarLedger','chalkLesson',
    'Transfer the two white ticks to the corner of the board.','Put white marks on the board.',
    'A man carrying two buckets starts for the hatch. The second trip he brings the same buckets back empty.',
    {when:c=>free(c)&&!c.dead('ricoStacks',stack),minutes:15,apply:c=>c.api.cell('gate',1)})
  offer(town,'correctionsGuard','raidLedger','wrongCell',
    '“The voluntary detail’s listed in a locked cell. Want to send for Allocation?”','“Says free. Why locked?”',
    'I’m going to get a man to come down here and explain that word to you. Don’t touch anything while I’m gone.',
    {when:c=>free(c)&&!c.s.joraFreed&&!c.s.barkusDistracted&&!c.dead('prisonerJora',town),
      set:{barkusDistracted:true},heat:1,minutes:20})
  offer(yard,'fieldClerk','annexCard','stripEdge',
    'Ask him to run the chipped edge through the outer reader.','“Try short end.”',
    'Comes up as a personnel file. If you want to see who owned the file, try that in the estate machine Downtown. Just take the card out before you leave.')
  offer(yard,'stampPress','notarySeal','seatDie',
    'Compare the jaw to its seat. Take a rubbing for the petition.','Fit mark to mark. Take print.',
    'That dot under the eight fits the gap exactly. You can show where the petition was sealed. You still have the die.',
    {when:c=>free(c)&&c.s.raidLedgerDelivered&&!c.s.sealDelivered,minutes:25,heat:1,
      set:{sealDelivered:true},apply:c=>c.api.cell('ledger',1)})
  offer(pipe,'geckoManifold','tunnelMap','fallMark',
    'Hold the map level against the bypass. Sight along the fishbones.','Hold it flat. Follow the bones.',
    'A little run of chalk dust slides off the top. The Stacks are uphill. The dry branch disappears toward the overflow tank.',
    {when:c=>!c.s.manifoldStatus&&!c.s.cisternDiscovered,minutes:25})
  offer(stack,'ricoStacks','tunnelMap','wetEnd',
    '“Where do you fill those buckets? Put a wet thumb on it.”','“Show water.”',
    'Right here. If the chalk runs down to the next cross you’re looking at where Griggs puts his boots. Drink from this side.',
    {when:free})
  offer(bar,'oldSkeev','downtownPass','bonaFide',
    'Let him try to take an impression of the crest. Twenty minutes.','“You copy.” Wait twenty minutes.',
    'Real stock. They ran my old press one turn too far again. Watch the tail of the Y. No charge to you.',
    {when:c=>!c.s.passRevoked,minutes:20,karma:-3})
  offer(town,'patronRegistry','patronCharter','carbonHeir',
    'Lay the signature over the felt. Rub a copy of the line underneath it.','Rub paper. See under.',
    'The light catches two crossed-out impressions. Two nicks on a laundry peg, then the Proconsul’s ring. Your number’s on top.',
    {when:c=>!c.d.felt&&!c.d.askedFirst&&c.s.patronCharterFound,apply:c=>{c.d.felt=1},minutes:30})
  offer(vault,'vault8AutoDoc','autoDocMeds','lotCold',
    'Keep the cooler sealed. Have the machine read the original lot number.','Check number. Keep shut.',
    'One red rejection lamp. Under it, SIX BEDS. Someone here can issue treatment as a trial, if the patients will give their names.',
    {when:c=>!c.d.watchIce&&c.s.chemDilemma==='smuggled',minutes:10})
  offer(town,'prisonerJora','cellKey','watchKey',
    'Let her see the yellow stripe through the bars.','“This one?”',
    'That’s it. Card works the doors. If you don’t want to leave the next man in there, give me a minute with it before you go.',
    {when:c=>free(c)&&!c.s.joraFreed&&!c.s.dornResolved})
  offer(shop,'maintTerminal','enclaveFragment','coldSignal',
    'Test the four pulses against the line monitor. Thirty minutes.','Plug it in. Count four.',
    'The fourth pulse walks up and down the trace. A return from high ground. The line fault register points north.',
    {minutes:30,when:c=>!c.s.ridgeTracked})
  offer(vault,'serviceLift','vault8Pass','lowerFloor',
    'Try the badge in the missing floor’s slot.','Try other hole.',
    'A spring behind the panel flicks your badge onto the floor. Bent over to get it, you can see the slot ends in a tin cup.')
  offer(yard,'fieldClerk','skeevBadPass','badInk',
    '“Somebody sold me this. Can I find out who?” Surrender the false pass.','Give him the bad pass.',
    'You can find out who I’m charging with possession. I’m joking. Give me a minute to write this up as an anonymous tip.',
    {take:{skeevBadPass:1},minutes:15,rep:{vaultCity:1},when:c=>c.s.skeevDeal==='badPass'&&!c.s.passRevoked})
  offer(shop,'weaponBench','opticKit','seatGlass',
    'Set the lenses in the padded jaws and line them up for Valerie. Half an hour.','Turn blue side up. Half an hour.',
    'The two circles settle into one. Valerie holds out her hand for the case, sees the clean jaws and pushes it back toward you.',
    {minutes:30,set:{valerieTrust:true},when:c=>!c.s.valerieTrust&&!c.dead('valerieMech',shop)&&c.book.pockets?.blueGlass!=='held'})
  offer(bar,'curtisBar','whiskey','shortPour',
    '“Compare the stopper to your house pour. Who filled it?”','“Yours?”',
    'I can tell you which girl I was trying to impress when I filled it. See how far up it goes? Never mind. I can guess who gave it to you.')
  offer(shop,'valerieMech','bookScience','wrongCircuit',
    'Lend her the feedback chapter for half an hour. Keep the book.','“Look here. Give back.”',
    'Same circuit as the rinse controls, only the drawing’s upside down. Watch the fluid on the way out. I’ve got a job for you if you do.',
    {minutes:30,when:c=>!c.s.returnGauge})
  offer(yard,'courtyardTrader','bookGuns','barrelNote',
    'Show Bram the pictures of the lugs above the grease stain.','“Your barrels?”',
    'Somebody’s made a note of which ones come off. These long boxes came through a Republic weigh station. You can guess what they weighed there.',
    {when:c=>!c.d.lug&&!c.d.weighHouse})
  offer(vault,'citizenPhyllis','bookFirstAid','clinicMark',
    '“Can you place these initials?”','“His letters?”',
    'Guthrie. Same awful capitals he used on my notes. He was here the night of that little operation. Ask Troy how he got his discharge.',
    {when:c=>c.s.murderStage===1&&!c.s.murderOutcome})
  offer(gate,'walker21','connarHolotape','lastBreath',
    'Let Roxy hear just the water at the end of the tape.','“Listen. Water.”',
    'Hear him stop to take a breath? That’s an air pocket. All this time we called the ones who swam back cowards.',
    {when:free,minutes:15,rep:{stacks:1}})
  offer(ridge,'relayBeacon','enclaveHolodisk','matchCall',
    'Play the old order back into the return socket with the antenna down.','Feed voice back in.',
    'The box answers itself. McAllister can go on answering this thing until the batteries turn to powder.',
    {when:c=>!c.s.relaySilenced&&!c.dead('haleEnclave',ridge)})
  offer(shop,'maintTerminal','probateBadge','clockSlip',
    'Feed the key through the reader twice. Print the time of each entry. Forty minutes.','Try twice. Wait for numbers.',
    '02.15 both times. It’s logging the key, not the hour you used it. The original ribbon might still tell you who came through Medical.',
    {when:c=>c.s.murderStage===1&&!c.s.murderClues?.doorLog&&!c.d.lampScout,minutes:40})
  offer(vault,'vault8Computer','waterChipRelic','wrongFreight',
    'Check the crate number against the incoming manifest.','“How many?”',
    '420 in. None sent out. On the next line, an open claim for the cost of the empty crates. The sender still wants them back.',
    {minutes:20})
  offer(bar,'cassVisitor','reddingWaybill','paperTrail',
    '“What turn was he talking about? Show me on the packet.”','“Where lights?”',
    'She folds one corner against the stamp. “Here’s the blind turn. If you see the whole lamp you’re too far out.”',
    {when:c=>!c.s.ridgeTracked,set:{ridgeTracked:true}})
  offer(yard,'caravanMira','reddingWaybill','wetTins',
    '“The four crates of rations were full going out. What did they weigh coming in?”','“Tins heavy?”',
    'Too much. Sacks underneath. You want to do me some good, come to the next load and weigh the sacks.',
    {when:c=>!c.q.freight&&!c.d.hoist&&c.s.metBram&&!c.dead('caravanScout',yard)&&!c.dead('courtyardTrader',yard)})
  offer(gate,'clerk','citizenshipHash','strikeBond',
    'Set the score slip beside the bond. Ask for the collar deposit.','“Citizen. Money back?”',
    'Most regrettable. We can only pay it to the man who bought you. Will the Citizen be wanting his laundry back?',
    {when:c=>c.s.citizenshipPassed&&c.bag.bondReceipt})
  offer(stack,'cellarHatch','wrench','redHinge',
    'Shift the hinges a quarter turn so the runners can open it from below. One hour of hammering.','One hour. Fix door. Loud.',
    'Someone gives it a try from underneath. The hatch lifts, a hand sticks out, and you get a nice clean thumbprint in the grease.',
    {when:c=>free(c)&&!c.dead('tunnelRunner',pipe),minutes:60,heat:1,rep:{stacks:1}})
  function find(c,id,item,person){
    const offer=pairs.get([c.zone,id,item].join('/'))
    if(!offer||c.s.imprisoned||person?.dead||person?.hostile||person?.shaken||c.dead(id,c.zone))return
    if(window.DistrictLife.eligible(c,offer))return offer
  }
  return {pairs,objects,find}
})();
