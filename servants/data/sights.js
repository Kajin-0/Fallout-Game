'use strict';
// What the player can actually see from the street. An examination records
// the clue, never the player’s decision. Each person may still be gone.
(({add,news,greetings})=>{
  function tell(sight,who,row){
    const when=row.when
    add(who,[{...row,sight,when:c=>!!c.book.sights?.[sight]&&(!when||when(c))}])
  }
  tell('mend','valerieMech',{
    id:'viseGrip',when:c=>!c.s.valerieTrust,minutes:25,xp:45,reason:'helping Valerie square the motor',set:{valerieTrust:true},
    ask:'“Got a scrap of leather? I can stop that motor rattling without scratching the housing.”',simple:'“I’ll hold the motor steady while you tighten it.”',
    line:'There — sounds smooth as the day it was built. You’ve earned some time at my bench. Now give me my belt back.'
  })
  tell('lash','cook',{
    id:'tinMan',when:c=>!c.d.pillow&&!c.q.bed&&c.p.clockMin<2640&&!c.s.chiefServant&&!c.dead('stServant2','stacksTenements'),
    ask:'“Why bother chaining up an empty water drum outside your kitchen?”',simple:'“Barrel’s empty — why chain it?”',
    line:'It’s our warning bell: one tap on the chain means it’s safe to step out, two means guards are passing. Go talk to Edie — if you help find her a bed, she’ll return the favor.',
    apply:c=>{c.book.bedLead=true}
  })
  tell('dies','keeper',{
    id:'cone',when:c=>c.s.heat>0&&c.s.heat<6&&!c.s.vcLockdown&&!c.s.vcWantedMurder,minutes:30,
    ask:'“Your yard floodlights are crossed. I’ll steady your ladder for half an hour while you re-aim them if you erase one infraction.”',
    simple:'“Lights are crooked — I’ll hold your ladder if you wipe one bad mark.”',
    heat:-1,rep:{vaultCity:1,stacks:-1},bargain:'standing',
    line:'Deal — keep the ladder steady. Huh, look at that chalk mark hidden under the rail; never would’ve seen it from the ground. I’ll have night shift scrub it off.'
  })
  tell('manifest','clerk',{
    id:'backHours',when:c=>!c.s.chiefServant&&!c.dead('cook','processingGate'),minutes:35,
    ask:'“You left the cleaning crew off the duty manifest. Put their paid hours back on the ledger before I alert the inspector.”',
    simple:'“You skipped the cleaners’ hours — put them back!”',rep:{stacks:1,vaultCity:-1},heat:1,
    line:'One moment, I’ll restore their credit — right alongside a permanent note next to your servant number. Vault City remembers troublemakers.'
  })
  tell('wool','followersMedic',{
    id:'bedRest',when:c=>!c.d.lockedDoor&&!c.dead('barracksServant','outerCourtyard'),
    ask:'“One of the laundry servants is coughing up blood. Cover his shift at the gate for an hour while I sit him up and tend him.”',
    simple:'“Sick man coughing red. I’ll watch him if you cover his shift.”',karma:6,minutes:60,rep:{followers:1},later:'coughed',
    line:'They’ll mark him absent in fifteen minutes if nobody reports. I can vouch for him for an hour — here, take him my spare pillow too.'
  })
  news.set('coughed',{where:'outerCourtyard',return:true,after:180,unless:c=>c.dead('barracksServant','outerCourtyard'),
    note:'The sick servant is sitting upright on the middle cot while his son brings him warm broth.'})
  tell('pin','caravanMira',{
    id:'pullLeft',when:c=>c.s.metBram&&!c.q.lift&&!c.d.hoist&&!c.q.freight&&!c.s.act1Outcome&&
      !c.dead('courtyardTrader','outerCourtyard')&&!c.dead('caravanScout','outerCourtyard'),
    ask:'“Your wagon’s pulling hard to the left — shift those heavier sacks to the other side.”',
    simple:'“Wagon leans left — move the heavy sacks over.”',
    apply:c=>{c.d.hoist=1},
    line:'Heavier? Every sack is supposed to weigh the same! Eleven on the manifest, fourteen in the wagon bed. Help me expose those three extra sacks when the caravan master arrives tomorrow.'
  })
  tell('fire','tomaStacks',{
    id:'badTea',when:c=>c.s.tomaSaved&&!c.s.tomaDead,
    ask:'“That tea stewing in the coals looks strong enough to burn a hole in your gut. Let me brew a fresh pot.”',
    simple:'“That tea looks awful — I’ll make a fresh pot.”',minutes:20,karma:4,
    line:'Thank God you offered. I was worried it’d look rude if I dumped it straight into the fire myself.'
  })
  tell('tally','tunnelRunner',{
    id:'lastChalk',when:c=>!c.s.chiefServant&&!c.s.cisternCleared&&!c.s.bexCisternAlly&&!c.dead('bexCistern','vcOverflowCistern'),
    ask:'“There’s one last tally mark left on your wall. Come down to the cistern with me — I’ll carry the rope.”',simple:'“One last trip left — come down with me?”',
    set:{bexCisternAlly:true},apply:c=>c.api.refresh(),minutes:25,
    line:'Somebody else can tally the next run. I’ll wait for you by the cistern hatch — and loop the rope around your waist, never your wrist.'
  })
  tell('cot','prisonerJora',{
    id:'snareKey',quest:'cell',when:c=>!c.s.joraFreed&&!c.s.imprisoned&&c.s.dornResolved!=='soldJora'&&!c.dead('correctionsGuard','vcDowntown'),
    ask:'“I’ll kick the dropped keys toward your thread loop — reel them in smooth.”',simple:'Kick the keys toward Della’s string loop.',
    roll:['steal',37],set:{joraFreed:true},heat:2,xp:95,reason:'getting the keys to Della',
    apply:c=>{c.api.cell('gate',1);c.api.refresh()},
    line:'Easy... got it! Hear the red latch click? Meet me in the Stacks — head out the other way.',
    fail:{heat:1,line:'Came up short — Barkus stepped right on my thread and spotted it. You’ll have to work the guard desk instead.'}
  })
  tell('palm','deputyRook',{
    id:'bearCart',when:c=>c.s.murderStage===1&&!c.s.murderOutcome&&!c.s.murderClues?.doorLog,
    ask:'“You watch Citizen’s Walk — what heavy hand-cart crossed the hedge after the gardener went home the night Guthrie died?”',simple:'“Who pushed a heavy cart past the hedge that night?”',
    minutes:25,xp:25,reason:'checking the porter’s time against the badge reader',
    apply:c=>{(c.s.murderClues??={}).doorLog=true},
    line:'We traced the porter’s name. He clocked Guthrie out at dawn — problem is, Vault 8’s door reader says Guthrie was still inside when he did.'
  })
  tell('block','proconsulExam',{
    id:'tutor',when:c=>!c.s.citizenshipAttempted&&!c.s.citizenshipPassed,rep:{vaultCity:1,stacks:-1},
    ask:'“Someone out under the trees is selling cheat sheets for your Citizenship Test. What’s a tip like that worth?”',
    simple:'“Somebody outside is selling test answers — want to know?”',bargain:'standing',
    line:'We’re aware — they’re all wrong answers anyway, though public cheating looks terrible. I’ll put a good word on your file and have Security haul him in.'
  })
  tell('ad','curtisBar',{
    id:'dryRail',cost:13,give:{whiskey:1},bargain:'goods',
    ask:'“Knock seven caps off that whiskey for the pre-war railroad freight charge you obviously never paid. Thirteen caps even.”',simple:'“No trains run anymore — sell me that bottle for thirteen caps.”',
    line:'Been up the dry line yourself, have you? Fair enough, thirteen it is — wait till you hear what I charge for “ocean” fish.'
  })
  tell('nail','redGambler',{
    id:'tapper',when:c=>!c.s.redCaught&&!c.dead('curtisBar','vcSpittoon'),bargain:'favor',
    ask:'“I won’t tell Curtis about the scratch marks you cut into his chair rail if you let me play with honest dice.”',
    simple:'Point at the secret marks on the chair. “Give me clean dice or I tell.”',set:{redCaught:true},
    line:'Cards carry too much baggage in here anyway. Clean dice are in the white cup — same stakes, same house cut.'
  })
  tell('dosimeter','drTroy',{
    id:'buriedBreath',minutes:25,rep:{followers:1,vaultCity:-1},karma:3,
    ask:'“I can hear the pauses in that patient’s breathing monitor. At least let the woman who brought him in listen.”',
    simple:'“His breathing is stopping — let his mother hear.”',
    line:'She asked yesterday and I turned her away, claiming a non-Citizen wouldn’t understand the telemetry. ...Stay with me a minute while I tell her?'
  })
  tell('coldAsh','haldenBos',{
    id:'twinPlugs',when:c=>!c.s.ridgeTracked&&!c.s.haleOutcome&&!c.dead('haleEnclave','vcPerimeterRidge'),
    ask:'“Those are Enclave boot-tread marks around your cold campfire. Did you switch sides, or was Corporal McAllister here?”',simple:'Point at the tracks by the fire. “Was the Enclave guy here?”',
    set:{ridgeTracked:true},
    line:'His fire — I got here just as he pulled back to his bunker. Crawl along the west ridge lip and you’ll find a blind gully leading straight behind him.'
  })
  greetings.push((c,id)=>{
    if(id==='stServant2'&&c.book.bedLead&&!c.d.pillow&&!c.q.bed)return 'I heard the drum chain rattle — did Marta send you?'
    if(id==='tomaStacks'&&c.d.badTea)return 'Slept straight through the night for the first time all week. You ought to sell that tea.'
    if(id==='barracksServant'&&c.d.coughed)return 'Feeling much better — though I still sleep sitting up so they don’t hand my job to somebody else.'
    if(id==='redGambler'&&c.d.tapper)return 'White dice cup — yeah, I remember our deal.'
  })
})(window.DistrictLife);
