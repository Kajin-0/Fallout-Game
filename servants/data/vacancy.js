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
    ask:'“I missed Lindner’s count. Here’s my number. I’ll wait an hour for your relief.”',
    simple:'“Man gone. You count me.” Wait an hour.',
    line:'All right, Thirteen. Stand at the end. When I call thirteen don’t say anything. The first one’s still here.'
  });
  after('tessaStacks',stacks,'barracksServant',{
    id:'dryWatch',when:c=>c.d.pillow&&!c.d.pegHeld&&!c.d.bedded&&!c.dead('stServant2',stacks)
      &&c.s.day<=2&&c.p.clockMin+180<2640,
    quest:'bed',minutes:180,karma:4,xp:40,reason:'earning a bunk on the dry side',
    ask:'“Tessa left a shift uncovered. I’ll turn sheets for three hours if Edie can sleep in the warm room.”',
    simple:'“Edie sleep by stove. Me work.” Turn sheets for three hours.',
    line:'Turn them, count them, turn them again. Mind her little dog. I know, I know. I keep thinking he’ll go home.'
  });
  after('cook',gate,'tessaStacks',{
    id:'mourningWax',quest:'impression',when:c=>c.s.raidLedgerDelivered&&!c.s.stampLifted&&!c.s.sealDelivered&&!c.bag.notarySeal,
    minutes:70,cost:6,heat:1,xp:40,reason:'taking the mark off the burial order',set:{sealDelivered:true},
    apply:c=>c.api.cell('ledger',1),
    ask:'“Could we lift the seal from Marta’s burial order? Six for wax. I’ll take the risk.”',
    simple:'“Copy stamp. I pay six.”',
    line:'Keep your thumb there. Take it off too soon, you get two half seals. They gave her a Citizen’s funeral on paper. Nice of them.'
  });
  after('fitter',gate,'geckoManifold',{
    id:'singleFile',quest:'collar',when:c=>c.s.conduitOpened&&!c.s.manifoldStatus&&c.bag.tunnelMap,
    minutes:100,xp:55,reason:'marking the drain for the next runner',set:{manifoldStatus:'mapped'},rep:{stacks:1},
    ask:'Trace the drain from the chalk map. Seat the bypass and mark the way back. A hundred minutes.',
    simple:'Follow the marks. Open the drain. Leave arrows.',
    line:'There’s just enough fall to drain it. Under the ladder you leave a big white arrow and the number of rungs missing.'
  });
  after('walker21',gate,'vexStacks',{
    id:'threeKnocks',when:c=>c.s.manifoldStatus==='sabotaged'&&!c.s.bellRelayReported,
    set:{bellRelayReported:true},heat:1,minutes:30,xp:45,reason:'warning the fence crew',rep:{stacks:1},
    ask:'“The lights will go out. Forget the whistle. Help me get word to the people at the wire.”',
    simple:'“No whistle. Tell them now.”',
    line:'Three knocks on a post. Everybody goes home. I’ll tell the others. You take the road side. It’s the side with the dogs.'
  });
  after('followersMedic',yard,'rinse',{
    id:'nightWindow',quest:'meds',when:c=>c.s.chemDilemma==='smuggled'&&c.s.returnGauge,
    take:{autoDocMeds:1},minutes:120,xp:45,reason:'sitting the first fever watch',set:{chemDilemma:'dispenser'},rep:{followers:1},
    ask:'Feed the fever medicine through the service hatch. Stay two hours to hand out the first doses.',
    simple:'Give out medicine. Stay two hours.',
    line:'The first five cups are gone before the blades stop turning. A woman with a scarf takes your place at the hatch.'
  });
  after('keeper',gate,'dispatch',{
    id:'lostCourier',quest:'rinse',when:c=>c.s.conduitOpened&&c.s.returnGauge&&!c.s.returnPaid&&!c.s.annexArmoryOpen&&!c.p.annexStock,
    minutes:90,rep:{vaultCity:1,followers:1},xp:25,reason:'clearing the impound line by hand',set:{returnPaid:'relief',runnerVouches:true,annexArmoryOpen:true},
    apply:c=>{c.p.annexStock={};},
    ask:'Wait for the relief guard to check the numbers. Send the seizure back. Waive the fee for a clean service record. Ninety minutes.',
    simple:'Wait for guard. All goes to clinic.',
    line:'The guard checks every number twice. The courier signs for the load and slips your name onto the Inner Gate delivery list.'
  });
  after('haldenBos','vcPerimeterRidge','relayBeacon',{
    id:'lastCarrier',when:c=>c.s.haleOutcome==='talked'&&!c.s.relaySilenced&&!c.s.bosRecognized,
    take:{enclaveHolodisk:1},set:{relaySilenced:true},rep:{bos:1},heat:1,xp:50,reason:'sending the final carrier report',
    ask:'Transmit the patrol disk on the knight’s open channel, then burn it out with the beacon. Names and all.',
    simple:'Send names. Burn disk and radio.',
    line:'A short burst comes back. Two clicks, then one. The relay eats the disk and blows a neat hole through the glass.'
  });
  after('councilorMarsh','vcCouncil','deputyRook',{
    id:'sealedAffair',quest:'appeal',when:c=>c.s.murderStage===1&&!c.s.murderOutcome&&!c.s.rookBriefed&&
      ['knife','doorLog','autopsy'].every(k=>c.s.murderClues?.[k]),
    set:{murderStage:2,murderOutcome:'pouch',rookBriefed:true},heat:2,rep:{ncr:1},minutes:90,
    xp:65,reason:'testifying on Guthrie in private',
    ask:'“Marsh can’t move for a hearing. I have the blade, the log and the autopsy. Take my testimony in private.”',
    simple:'“You hear. Knife, door, blood. No more them.”',
    line:'My people can keep this sealed. Your people will see you walking out of here an hour and a half from now. Lock the door.'
  });
  after('caravanScout',yard,'caravanMira',{
    id:'makeWeight',when:c=>c.s.day>=2&&c.d.hoist&&c.q.lift&&c.q.freight==='missed'&&!c.dead('courtyardTrader',yard),
    minutes:60,cost:8,rep:{caravan:1},karma:3,apply:c=>{c.q.freight='crew';},
    ask:'“The master’s gone. Eight of mine for what he shorted you. I’ll give you an hour on the tailboard too.”',
    simple:'“Me pay eight. Me help lift.”',
    line:'That’ll do. You’re hired. Hour’s up when the wagon turns around. Mind you don’t get paid the way I did.'
  });
})(window.DistrictLife);
