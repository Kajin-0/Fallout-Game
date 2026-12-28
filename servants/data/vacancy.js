'use strict';
// A dead principal can leave a job behind. No proxy signs a bid for
// somebody else, clears a murder, restocks a case or restores a service.
(({add})=>{
  const gate='processingGate', stacks='stacksTenements', yard='outerCourtyard';
  function after(id,zone,who,r){
    const {when}=r;
    add(who,[{...r,lost:[id,zone],when:c=>!c.s.act1Outcome&&!c.s.chiefServant&&c.dead(id,zone)&&when(c)}]);
  }
  after('clerk',gate,'keeper',{
    id:'countAgain',when:c=>!c.s.audited&&c.bag.bondReceipt,minutes:60,
    set:{audited:true},xp:10,reason:'standing the second count',
    ask:'“With Clerk Lindner gone, I need to log my intake number — I’ll wait an hour for your shift relief.”',
    simple:'“Clerk’s gone, so count me in instead.” (Wait 1 hour)',
    line:'All right, Thirteen, step to the end of the line. Just keep quiet when I call thirteen — the first servant with that tag is still standing there.'
  });
  after('tessaStacks',stacks,'barracksServant',{
    id:'dryWatch',when:c=>c.d.pillow&&!c.d.pegHeld&&!c.d.bedded&&!c.dead('stServant2',stacks)
      &&c.s.day<=2&&c.p.clockMin+180<2640,
    quest:'bed',minutes:180,karma:4,xp:40,reason:'earning a bunk on the dry side',
    ask:'“With Tessa gone, her laundry shift is uncovered. I’ll fold sheets for three hours if Edie gets a cot in the warm room.”',
    simple:'“I’ll work Tessa’s laundry shift three hours so Edie sleeps warm.”',
    line:'Fold them, count them, fold them again — and watch out for her little dog. I know, I keep expecting him to wander home too.'
  });
  after('cook',gate,'tessaStacks',{
    id:'mourningWax',quest:'impression',when:c=>c.s.raidLedgerDelivered&&!c.s.stampLifted&&!c.s.sealDelivered&&!c.bag.notarySeal,
    minutes:70,cost:6,heat:1,xp:40,reason:'taking the mark off the burial order',set:{sealDelivered:true},
    apply:c=>c.api.cell('ledger',1),
    ask:'“Can we lift a wax impression off Marta’s official burial order? I’ll pay six caps for wax and take the risk.”',
    simple:'“Copy the seal off Marta’s paper — here’s six caps.”',
    line:'Hold your thumb steady or the wax splits in half. They actually gave Marta a Citizen’s funeral on paper — real generous of them.'
  });
  after('fitter',gate,'geckoManifold',{
    id:'singleFile',quest:'collar',when:c=>c.s.conduitOpened&&!c.s.manifoldStatus&&c.bag.tunnelMap,
    minutes:100,xp:55,reason:'marking the drain for the next runner',set:{manifoldStatus:'mapped'},rep:{stacks:1},
    ask:'Follow Connar’s chalk map through the drain, latch the bypass open, and chalk exit arrows for the runners. (100 minutes)',
    simple:'Follow the map, open the drain, and draw exit arrows. (100 minutes)',
    line:'Just enough slope to drain the passage. Below the ladder, you chalk a bold white arrow and mark the missing rungs.'
  });
  after('walker21',gate,'vexStacks',{
    id:'threeKnocks',when:c=>c.s.manifoldStatus==='sabotaged'&&!c.s.bellRelayReported,
    set:{bellRelayReported:true},heat:1,minutes:30,xp:45,reason:'warning the fence crew',rep:{stacks:1},
    ask:'“With Roxy gone, we can’t rely on her whistle — help me spread word to the crew by the fence that the lights are going out.”',
    simple:'“Roxy’s gone — let’s warn everyone by the fence before the blackout.”',
    line:'Three knocks on a fence post means move. I’ll warn the back houses; you take the road side — watch out for the patrol dogs.'
  });
  after('followersMedic',yard,'rinse',{
    id:'nightWindow',quest:'meds',when:c=>c.s.chemDilemma==='smuggled'&&c.s.returnGauge,
    take:{autoDocMeds:1},minutes:120,xp:45,reason:'sitting the first fever watch',set:{chemDilemma:'dispenser'},rep:{followers:1},
    ask:'Load the fever medicine through the Auto-Doc service hatch and stay two hours handing out the first doses.',
    simple:'Put medicine in the machine and hand out doses for two hours.',
    line:'The first five doses are gone before the dispenser even cools. A woman in a headscarf steps up to take the next shift.'
  });
  after('keeper',gate,'dispatch',{
    id:'lostCourier',quest:'rinse',when:c=>c.s.conduitOpened&&c.s.returnGauge&&!c.s.returnPaid&&!c.s.annexArmoryOpen&&!c.p.annexStock,
    minutes:90,rep:{vaultCity:1,followers:1},xp:25,reason:'clearing the impound line by hand',set:{returnPaid:'relief',runnerVouches:true,annexArmoryOpen:true},
    apply:c=>{c.p.annexStock={};},
    ask:'Wait ninety minutes for the relief guard to audit the impound log, release the clinic’s supplies, and waive your fee for a clean record.',
    simple:'Wait for the guard, give everything to the clinic, keep a clean record.',
    line:'The relief guard double-checks every crate number, signs off on the clinic delivery, and slips your name onto the Inner Gate roster.'
  });
  after('haldenBos','vcPerimeterRidge','relayBeacon',{
    id:'lastCarrier',when:c=>c.s.haleOutcome==='talked'&&!c.s.relaySilenced&&!c.s.bosRecognized,
    take:{enclaveHolodisk:1},set:{relaySilenced:true},rep:{bos:1},heat:1,xp:50,reason:'sending the final carrier report',
    ask:'Transmit the Enclave patrol holodisk on Torrence’s open Brotherhood channel, then overload the relay to fry both disk and beacon.',
    simple:'Send the patrol report to the Brotherhood, then fry the radio.',
    line:'A short confirmation burst clicks back — two beeps, then one — right before the relay eats the disk and blows a clean hole through its faceplate.'
  });
  after('councilorMarsh','vcCouncil','deputyRook',{
    id:'sealedAffair',quest:'appeal',when:c=>c.s.murderStage===1&&!c.s.murderOutcome&&!c.s.rookBriefed&&
      ['knife','doorLog','autopsy'].every(k=>c.s.murderClues?.[k]),
    set:{murderStage:2,murderOutcome:'pouch',rookBriefed:true},heat:2,rep:{ncr:1},minutes:90,
    xp:65,reason:'testifying on Guthrie in private',
    ask:'“Council Member Marsh is gone, so there’s no public hearing. I have the knife, the door log, and the autopsy — take my testimony for the NCR.”',
    simple:'“Marsh is dead. Take my murder proof — knife, door log, autopsy — in private.”',
    line:'My office can keep your name sealed. Ninety minutes from now you’ll walk right back out like nothing happened. Close and lock the door.'
  });
  after('caravanScout',yard,'caravanMira',{
    id:'makeWeight',when:c=>c.s.day>=2&&c.d.hoist&&c.q.lift&&c.q.freight==='missed'&&!c.dead('courtyardTrader',yard),
    minutes:60,cost:8,rep:{caravan:1},karma:3,apply:c=>{c.q.freight='crew';},
    ask:'“With the caravan master gone, take eight caps out of my pocket to cover what he shorted you — plus an hour of my help loading.”',
    simple:'“Here’s eight caps of my own, and I’ll help load your wagon for an hour.”',
    line:'Fair enough — you’re hired. Your hour’s up when the wagon pulls out; just pray nobody pays you the way they paid me.'
  });
})(window.DistrictLife);
