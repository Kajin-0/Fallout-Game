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
    '“I’ve got two good legs. Where do you need me?”','“Who needs me?”',
    'Man under the canvas has been asking for water. Go see how he’s doing. If they catch me over there he’ll have someone to talk to all night.',
    'Marta sent me to the man under the canvas. He needs help before the next shift.')
  job('barracksServant','shortSheet','The second bed',
    c=>!c.d.pillow&&!c.q.bed&&c.p.clockMin<2640&&!c.dead('stServant2',tenements),null,
    '“A sheet went missing? I’ll ask at the wash line.”','“I find your sheet.”',
    'I know where it went. Edie’s making a bed of it on the west steps. Find her a bunk before they count tomorrow evening. I can lose one sheet.',
    'Nadia wants me to find Edie a bunk in the Stacks. Count is at eight tomorrow evening.',{sight:'berth'})
  job('stServant3','hotCuffs','The dry return',
    c=>!c.bag.connarLedger&&!c.s.returnGauge&&!c.s.returnPaid&&!c.s.annexArmoryOpen,null,
    '“Let me try the line before you put your arm in again.”','“Water bites? I see.”',
    'You can feel the clinic sterilizer through the pipe. They’ve had the wash water in there since Tuesday. Try the tank out in the Courtyard.',
    'The wash crew traced a hot pipe to the Courtyard clinic. Test the tank there.',
    {set:{gaugeSeen:true,linDrain:true}})
  job('barCaravan1','looseChange','Thirty pounds of road',
    c=>!c.d.hoist&&!c.q.lift&&!c.q.freight&&c.s.metBram&&
      !c.dead('courtyardTrader',yard)&&!c.dead('caravanMira',yard)&&!c.dead('caravanScout',yard),null,
    '“Bram’s crew hire by weight? I’ll check the load.”','“I weigh load.”',
    'We weighed the lot in Redding. It put on thirty pounds getting here. Get me a fair weight before the master pays out. Ask the loader what she had for breakfast.',
    'The freight guard wants an honest weight on Bram’s load. See who’s unloading in the Courtyard.')
  job('tessaStacks','schoolSlates','The Ledger — Raid Schedules & Notary Seal',
    c=>!c.s.metMarta&&!c.s.martaLedgerShown&&!c.s.raidLedgerCopied&&!c.s.stampLifted&&
      !c.s.rookBriefed&&!c.s.solidarity.ledger,null,
    '“I’ll take a turn copying. Where do you get the dates?”','“I copy. Which numbers?”',
    'The Annex keeps the dates. Kids learn to write them on slates. Don’t ask them whose folks got picked up that morning. A notary’s mark will get us heard.',
    'Tessa needs the Annex raid dates and a notary’s impression. She can collect the seal at the fire.')
  job('tunnelRunner','sleeper','The Gate — Gecko Conduit',
    c=>!c.s.metPell&&!c.s.pellLedgerShown&&!c.s.conduitOpened&&!c.s.toolIssued&&!c.s.manifoldStatus&&
      !c.s.solidarity.gate&&!c.dead('fitter',gate),null,
    '“I can go first. Which way?”','“I crawl. You stay.”',
    'Follow the culvert to the collar. Top end has to be open first. Old Sneed can tell you what fits. Leave room for a stretcher.',
    'Trix wants a clear stretcher run through the culvert. Check both ends before turning the collar.')
  job('curtisBar','lastRound','The Bell — Floodlight Blackout',
    c=>!c.s.kessIntroDone&&!c.s.bellRelayReported&&!c.s.manifoldStatus&&!c.s.solidarity.bell&&!c.dead('walker21',gate),null,
    '“You want the yard dark for closing? I can arrange that.”','“Big light. I put out.”',
    'For opening. You ever try to get twenty people over a fence with those lights on? Roxy’s looking for someone who can get at the relay from below.',
    'Curtis wants the yard lights down. Roxy walks the Processing yard. There’s a relay underground.')
  job('dtCitizen2','peachStone','The woman in Cell B',
    c=>!c.met.prisonerJora&&!c.s.joraFreed&&!c.s.dornResolved,
    ['prisonerJora',inner],
    '“I’ll see who’s been slipping things through your fence.”','“I find girl.”',
    'Things used to go the other way. I gave her the peaches. They took Della to Corrections for stealing my fruit. Get her out of there.',
    'Ione gave Della the fruit. Try to get her out of Cell B.')
  job('barPatron2','stoolPigeon','The Bounty on Della (The Spittoon)',
    c=>!c.s.joraFreed&&!c.s.dornResolved&&!c.dead('prisonerJora',inner)&&!c.dead('dornBounty',bar),null,
    '“I’ll find out who’s paying for that stool. Keep the change.” Leave one cap.','Give one cap. “I ask.”',
    'Big man out of the Den. Wants me to hold it for him till they let a farm girl out of Corrections. You find her first. Tell her Butch is coming.',
    'A drinker at the Spittoon put me on to Butch. He’s waiting for a farm girl to get out of Corrections.',{cost:1})
  job('followersMedic','inkFreeze','Diverted Auto-Doc Meds (Dr. Hollis)',
    c=>!c.s.chemDilemma&&!c.bag.autoDocMeds&&!c.dead('permitClerk',inner),null,
    '“I’ll ask around for a cold box. How cold?”','“I get cold medicine.”',
    'Cold enough for the little red marks to stay white. Hollis has spare cartridges on the other side of the wall. Ask for me. He knows what it costs.',
    'Lin needs cold antibiotics. Dr. Hollis handles the medical stores in Downtown.')
  job('clerk','boardBill',"The Late Patron's Papers",
    c=>!c.s.patronCharterFound&&!c.s.metMarsh,null,
    '“I’ll take up the cost of my board with the estate. Where do I start?”','“He pays. I ask where.”',
    'Estate Registry. You can’t claim the dead man’s effects without his seal. If you happen to be one of his effects, bring proof you aren’t.',
    'Lindner sent me to the Estate Registry over a debt. Check the terms of Calloway’s purchase.')
  job('dtServant1','dustPan',"Murder on Citizen's Walk (Probate Clerk Guthrie)",
    c=>c.s.day>=2&&!c.s.murderStage&&!c.s.murderOutcome&&!c.bag.probateBadge,null,
    '“Leave that patch. I’ll look before you sweep.”','“Wait. Show me.”',
    'Guthrie fell there. Look where the dust is thicker. Men with clean shoes don’t leave a mark. Men who’ve wiped their shoes do.',
    'The sweeper left a patch of dust undisturbed where Guthrie fell on Citizen’s Walk.')
  job('fieldClerk','ghostPay','Relay 04 — Ghosts of Navarro',
    c=>!c.s.metHalden&&!c.s.haleOutcome&&!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&!c.s.bosRecognized,null,
    '“I’ll find out who’s calling your field telephone.”','“I stop ringing.”',
    'Someone on the ridge wants to know when his relief is coming. Six mornings now. I’d go myself if he’d take a day off.',
    'Taggart’s getting the same call from the ridge every day. Find out who’s waiting for relief.')
  job('caravanMira','redSaddle','Outer Courtyard Bounty Board',
    c=>c.s.metBram&&!c.s.bountyWaybill&&!c.s.waybillFound&&!c.bag.reddingWaybill&&!c.s.bountyCistern&&!c.s.bountyScorp,null,
    '“I’ll go back up the trail for the other bag.”','“I look for bag.”',
    'Take the bend up on the ridge. There was a Redding waybill under the flap. They’ll pay for that at the board. You can keep whatever’s left of the strap.',
    'Mira lost a Redding waybill at the bend in the ridge trail. Turn it in at the Courtyard board.')
  job('redGambler','thirdFall','The Spittoon Night Fighting Pit',
    c=>!c.s.pitRank&&!c.s.redCaught&&!c.dead('pitPromoter',bar),null,
    '“I’ll take the short odds on myself. Where do I sign?”','“I fight. Where?”',
    'Tell the promoter you want in after dark. First fall pays the least. It’s the one you’ll remember, though.',
    'Red put me down for the night fights. Ask the promoter at the Spittoon after dark.')
  const introductions={
    keeper:['hotCuffs','Feels like a kettle, does it? You’ve still got to prove where the trouble is.'],
    permitClerk:['inkFreeze','Lin still sending people over here? I told her the wall doesn’t come down for a fever.'],
    tunnelRunner:['lastRound','Curtis pays for the beer he breaks. You tell him he’s paying for this too.'],
    prisonerJora:['peachStone','Mrs. Bellis? Wish she’d sent another peach instead of company.'],
    pitPromoter:['thirdFall','Red sent you? He collects from the losers, too.'],
    followersMedic:['hotCuffs','You came about the laundry pipe? Good. I’ve been using it to boil my instruments.']
  }
  greetings.push(({met,d,s},id)=>{
    const r=introductions[id]
    if(r&&d[r[0]]&&met[id]?.count===1&&!s.chiefServant)return r[1]
  })
})(window.DistrictLife)
