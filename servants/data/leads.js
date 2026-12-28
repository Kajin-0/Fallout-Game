'use strict';
// Other ways of taking a job. A name given in a bar isn't proof that
// someone met the principal. Hand the journal back to the district as
// soon as it has better information. Never pay for taking an assignment.
(({add,journals,greetings})=>{
  const gate='processingGate',yard='outerCourtyard',tenements='stacksTenements'
  const inner='vcDowntown',ridge='vcPerimeterRidge',bar='vcSpittoon'
  const awaiting=c=>!c.s.act1Outcome&&!c.s.chiefServant
  function job(who,id,title,open,person,ask,simple,line,note,extra={}){
    const available=c=>awaiting(c)&&open(c)
    // A clue discovered by looking gates the offer, never a job already taken.
    const offer=c=>available(c)&&(!extra.sight||c.book.sights?.[extra.sight])
    add(who,[{id,lead:title,when:offer,ask,simple,line,...extra}])
    journals.push(c=>{
      if(!c.d[id]||!open(c))return
      const failed=!awaiting(c)||person&&c.dead(person[0],person[1])
      return {title,note:failed?'I lost my chance. '+note:note,done:false,failed:!!failed}
    })
  }
  job('cook','cleanCloth','Under the awning',
    c=>c.s.day===1&&!c.s.metToma&&!c.s.tomaSaved&&!c.s.tomaDead,null,
    '“I’ve got two good legs. Anybody out here need a hand?”','“Who needs help?”',
    'The injured man under the awning has been begging for water. Go check on him before the next guard shift — if they catch me over there, they’ll lock me up all night.',
    'Marta sent me to help the injured man under the awning before the next shift change.')
  job('barracksServant','shortSheet','The second bed',
    c=>!c.d.pillow&&!c.q.bed&&c.p.clockMin<2640&&!c.dead('stServant2',tenements),null,
    '“Did a bedsheet go missing? I can ask around the wash line.”','“I’ll help find your missing sheet.”',
    'I already know who took it — Edie’s trying to sleep on the west steps. Find her a real bunk before tomorrow night’s eight o’clock count. I can cover one missing sheet.',
    'Nadia asked me to find Edie a bunk in the Stacks before tomorrow’s 8:00 PM count.',{sight:'berth'})
  job('stServant3','hotCuffs','The dry return',
    c=>!c.bag.connarLedger&&!c.s.returnGauge&&!c.s.returnPaid&&!c.s.annexArmoryOpen,null,
    '“Let me check that drain pipe before you burn your arm in it again.”','“Water’s too hot? Let me look.”',
    'The clinic’s sterilizer heat is backing straight into our pipe — they’ve been dumping wash water in there since Tuesday. Go check the rinse tank out in the Courtyard.',
    'The laundry crew traced scalding runoff to the Courtyard clinic. Check the Auto-Doc rinse tank there.',
    {set:{gaugeSeen:true,linDrain:true}})
  job('barCaravan1','looseChange','Thirty pounds of road',
    c=>!c.d.hoist&&!c.q.lift&&!c.q.freight&&c.s.metBram&&
      !c.dead('courtyardTrader',yard)&&!c.dead('caravanMira',yard)&&!c.dead('caravanScout',yard),null,
    '“Does Bram’s caravan crew hire by freight weight? I can check the scales.”','“I can help weigh the caravan load.”',
    'We weighed that cargo back in Redding, and somehow it gained thirty pounds on the road here. Get an honest weigh-in before the caravan master pays out — ask Mira while she unloads.',
    'A caravan guard wants an honest weight check on Bram’s cargo. Talk to Mira in the Courtyard.')
  job('tessaStacks','schoolSlates','The Ledger — Raid Schedules & Notary Seal',
    c=>!c.s.metMarta&&!c.s.martaLedgerShown&&!c.s.raidLedgerCopied&&!c.s.stampLifted&&
      !c.s.rookBriefed&&!c.s.solidarity.ledger,null,
    '“I can help copy the raid schedules. Where are the dates kept?”','“I’ll help copy dates. Where are they?”',
    'The Processing Annex keeps the master raid ledger — our kids practice writing the dates on slates so we never forget who got taken. Bring me the dates and a notary’s seal impression.',
    'Tessa needs the Annex raid schedules and a Vault City notary seal impression.')
  job('tunnelRunner','sleeper','The Gate — Gecko Conduit',
    c=>!c.s.metPell&&!c.s.pellLedgerShown&&!c.s.conduitOpened&&!c.s.toolIssued&&!c.s.manifoldStatus&&
      !c.s.solidarity.gate&&!c.dead('fitter',gate),null,
    '“I can scout the maintenance tunnel first. Which way does it run?”','“I’ll crawl through first. Which way?”',
    'Follow the drainage culvert up to the main collar. The upper grate has to be unlocked first — ask Old Sneed what fits it, and make sure a stretcher can pass through.',
    'Trix needs a clear stretcher route through the drainage culvert. Ask Old Sneed about opening the upper grate.')
  job('curtisBar','lastRound','The Bell — Floodlight Blackout',
    c=>!c.s.kessIntroDone&&!c.s.bellRelayReported&&!c.s.manifoldStatus&&!c.s.solidarity.bell&&!c.dead('walker21',gate),null,
    '“Looking for somebody to cut the yard floodlights after dark?”','“Want me to turn off the big yard lights?”',
    'Not for closing — for getting twenty people over the fence without getting shot. Talk to Roxy over at the Processing Gate; there’s a lighting relay underground.',
    'Curtis tipped me off to a floodlight blackout plan. Talk to Roxy at the Processing Gate.')
  job('dtCitizen2','peachStone','The woman in Cell B',
    c=>!c.met.prisonerJora&&!c.s.joraFreed&&!c.s.dornResolved,
    ['prisonerJora',inner],
    '“Heard someone got arrested near your fence — what actually happened?”','“Who got locked up by your fence?”',
    'I handed a hungry farm girl some of my peaches, and Security dragged her off to Corrections for “theft.” Her name is Della — please try to get her out of Cell B.',
    'Ione Bellis gave Della those peaches willingly. Try to get Della out of Corrections Cell B.')
  job('barPatron2','stoolPigeon','The Bounty on Della (The Spittoon)',
    c=>!c.s.joraFreed&&!c.s.dornResolved&&!c.dead('prisonerJora',inner)&&!c.dead('dornBounty',bar),null,
    '“Here’s a cap — who’s paying you to keep an eye on that empty barstool?”','Give him one cap. “Who are you watching for?”',
    'A bounty hunter named Butch, fresh up from the Den. He’s waiting for Vault City to release a farm girl from Corrections. If you reach her first, warn her Butch is hunting her.',
    'A Spittoon drinker warned me that a Den bounty hunter named Butch is waiting for Della to leave Corrections.',{cost:1})
  job('followersMedic','inkFreeze','Diverted Auto-Doc Meds (Dr. Hollis)',
    c=>!c.s.chemDilemma&&!c.bag.autoDocMeds&&!c.dead('permitClerk',inner),null,
    '“Need me to track down a cold crate of Auto-Doc medicine? What am I looking for?”','“Where can I get cold medicine for your clinic?”',
    'Look for sealed cartridges with white frost indicators. Dr. Hollis manages medical stores Downtown — mention my name, he knows the price.',
    'Dr. Lin needs refrigerated Auto-Doc meds. Talk to Dr. Hollis in Downtown.')
  job('clerk','boardBill',"The Late Patron's Papers",
    c=>!c.s.patronCharterFound&&!c.s.metMarsh,null,
    '“If I want to check my late buyer’s estate over my bond debt, where do I start?”','“Where do I ask about the dead man who bought me?”',
    'The Estate Registry Downtown. You can’t inspect a deceased Citizen’s effects without his seal — and if you’re listed as one of his assets, bring proof you’re not.',
    'Clerk Lindner sent me to the Downtown Estate Registry to check Calloway’s purchase charter.')
  job('dtServant1','dustPan',"Murder on Citizen's Walk (Probate Clerk Guthrie)",
    c=>c.s.day>=2&&!c.s.murderStage&&!c.s.murderOutcome&&!c.bag.probateBadge,null,
    '“Hold on — don’t sweep that patch of pavement yet. Let me take a look.”','“Wait! Show me what’s in the dust.”',
    'Probate Clerk Guthrie dropped dead right there. Notice the smudges in the dust — clean shoes don’t leave marks, but someone wiping blood off their soles does.',
    'The Downtown sweeper left an undisturbed patch of dust where Guthrie died on Citizen’s Walk.')
  job('fieldClerk','ghostPay','Relay 04 — Ghosts of Navarro',
    c=>!c.s.metHalden&&!c.s.haleOutcome&&!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&!c.s.bosRecognized,null,
    '“Want me to find out who keeps pinging your perimeter radio?”','“I’ll go see who keeps calling your radio.”',
    'Some soldier up on the north ridge keeps radioing in asking when his relief arrives — six mornings straight. I’d go tell him to knock it off myself if I had the day free.',
    'Clerk Taggart keeps picking up a strange radio call from the north ridge. Go investigate.')
  job('caravanMira','redSaddle','Outer Courtyard Bounty Board',
    c=>c.s.metBram&&!c.s.bountyWaybill&&!c.s.waybillFound&&!c.bag.reddingWaybill&&!c.s.bountyCistern&&!c.s.bountyScorp,null,
    '“Want me to hike up the north trail and look for your missing saddlebag?”','“I’ll go look for the lost freight bag.”',
    'Check the blind bend up on the ridge trail. There’s a Redding waybill tucked under the flap — the Courtyard bounty board pays for it, and you can keep whatever’s left.',
    'Mira says a Redding waybill was lost near the ridge trail bend. Turn it in at the Courtyard Bounty Board.')
  job('redGambler','thirdFall','The Spittoon Night Fighting Pit',
    c=>!c.s.pitRank&&!c.s.redCaught&&!c.dead('pitPromoter',bar),null,
    '“I’d bet on myself in the fighting pit. Who do I sign up with?”','“Where do I sign up to fight?”',
    'Talk to the promoter in the Spittoon after dark. First bout pays peanuts, though it’s definitely the one your ribs will remember.',
    'Red pointed me to the Spittoon’s night fighting pit. Talk to the promoter after dark.')
  const introductions={
    keeper:['hotCuffs','Pipes running hot as a kettle, eh? You still have to prove where the blockage is before I unlock anything.'],
    permitClerk:['inkFreeze','Dr. Lin still sending servants after my stock? Tell her the inner wall doesn’t open just for a Courtyard fever.'],
    tunnelRunner:['lastRound','Curtis still owes me for a broken keg. Tell him if I help with the lights, he’s paying for this too.'],
    prisonerJora:['peachStone','Mrs. Bellis sent you? Wish she’d sent another peach instead of more trouble.'],
    pitPromoter:['thirdFall','Red sent you to fight? Careful — he collects bets on the losers too.'],
    followersMedic:['hotCuffs','Here about the scalding laundry drain? Good — I’ve practically been boiling surgical tools on the runoff.']
  }
  greetings.push(({met,d,s},id)=>{
    const r=introductions[id]
    if(r&&d[r[0]]&&met[id]?.count===1&&!s.chiefServant)return r[1]
  })
})(window.DistrictLife)
