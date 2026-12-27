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
    ask:'“Got a piece of leather? I can take that chatter out without scratching the case.”',simple:'“I hold motor. You tighten.”',
    line:'There. That’s what that thing sounded like the day I got it. I can give you a little time on the bench. And I’ll have my belt back.'
  })
  tell('lash','cook',{
    id:'tinMan',when:c=>!c.d.pillow&&!c.q.bed&&c.p.clockMin<2640&&!c.s.chiefServant&&!c.dead('stServant2','stacksTenements'),
    ask:'“Why chain up an empty drum?”',simple:'“Water gone. Chain stays?”',
    line:'That’s the doorbell. Man holds the chain, I hear one tap when I can come out. Two when the watch is here. Edie can find you a bed if you can find her one.',
    apply:c=>{c.book.bedLead=true}
  })
  tell('dies','keeper',{
    id:'cone',when:c=>c.s.heat>0&&c.s.heat<6&&!c.s.vcLockdown&&!c.s.vcWantedMurder,minutes:30,
    ask:'“Your lights are crossed. I’ll hold the ladder if you let me work off a mark.” Half an hour.',
    simple:'“Two lights. One hole. I hold. One less bad mark.”',
    heat:-1,rep:{vaultCity:1,stacks:-1},bargain:'standing',
    line:'Deal. Keep the feet steady. See the chalk under the rail there? Never would’ve seen that from down below. I’ll have the next shift scrub it off.'
  })
  tell('manifest','clerk',{
    id:'backHours',when:c=>!c.s.chiefServant&&!c.dead('cook','processingGate'),minutes:35,
    ask:'“No listing for the cleaners. Put the hours back or I’ll whistle for the inspector.”',
    simple:'“Cleaners missing. Pay.”',rep:{stacks:1,vaultCity:-1},heat:1,
    line:'Just a minute, I’ll get their money. And your number, of course. These are the sort of things we like to remember.'
  })
  tell('wool','followersMedic',{
    id:'bedRest',when:c=>!c.d.lockedDoor&&!c.dead('barracksServant','outerCourtyard'),
    ask:'“He’s coughing blood. I’ll sit him up if you take his place at the gate.” An hour.',
    simple:'“Man in bed. Red pillow. I stay.”',karma:6,minutes:60,rep:{followers:1},later:'coughed',
    line:'They count you out in fifteen minutes if you don’t report for the wash. I can cover an hour. Here. Take him my pillow too.'
  })
  news.set('coughed',{where:'outerCourtyard',return:true,after:180,unless:c=>c.dead('barracksServant','outerCourtyard'),
    note:'There’s a man sitting up on the middle bed. His son has brought him something to eat.'})
  tell('pin','caravanMira',{
    id:'pullLeft',when:c=>c.s.metBram&&!c.q.lift&&!c.d.hoist&&!c.q.freight&&!c.s.act1Outcome&&
      !c.dead('courtyardTrader','outerCourtyard')&&!c.dead('caravanScout','outerCourtyard'),
    ask:'“Your team pulls left. Put the heavier sacks on the other side.”',
    simple:'“Big ones go THAT side.”',
    apply:c=>{c.d.hoist=1},
    line:'Heavier? They’re supposed to weigh the same. Eleven on the books. Fourteen on the wagon. Help me get the last three down for the master. He comes through the second morning.'
  })
  tell('fire','tomaStacks',{
    id:'badTea',when:c=>c.s.tomaSaved&&!c.s.tomaDead,
    ask:'“That stuff in the coals is strong enough to peel your stomach. I’ll start another pot.”',
    simple:'“Too black. Me make new.”',minutes:20,karma:4,
    line:'I was hoping you’d say that. I was afraid it’d be bad manners if I went and poured it on the fire.'
  })
  tell('tally','tunnelRunner',{
    id:'lastChalk',when:c=>!c.s.chiefServant&&!c.s.cisternCleared&&!c.s.bexCisternAlly&&!c.dead('bexCistern','vcOverflowCistern'),
    ask:'“There’s one trip left on the wall. Take it with me. I’ll carry the line.”',simple:'“One left. You come?”',
    set:{bexCisternAlly:true},apply:c=>c.api.refresh(),minutes:25,
    line:'Somebody else can mark the next one. I’ll wait for you by the ladder. Wind it round your belt. Never round your hand.'
  })
  tell('cot','prisonerJora',{
    id:'snareKey',quest:'cell',when:c=>!c.s.joraFreed&&!c.s.imprisoned&&c.s.dornResolved!=='soldJora'&&!c.dead('correctionsGuard','vcDowntown'),
    ask:'“When I kick the keys, draw in the thread.”',simple:'Kick the keys toward the loop.',
    roll:['steal',37],set:{joraFreed:true},heat:2,xp:95,reason:'getting the keys to Della',
    apply:c=>{c.api.cell('gate',1);c.api.refresh()},
    line:'Slowly. I got it. There’s a red stud under the bow. Hear it? I’ll be in the Stacks. Go the other way.',
    fail:{heat:1,line:'Too short. I’ve got his boots and he’s got my thread. Try the desk.'}
  })
  tell('palm','deputyRook',{
    id:'bearCart',when:c=>c.s.murderStage===1&&!c.s.murderOutcome&&!c.s.murderClues?.doorLog,
    ask:'“What crossed the hedge after the gardener went home? You watch the street.”',simple:'“Heavy feet. Who?”',
    minutes:25,xp:25,reason:'checking the porter’s time against the badge reader',
    apply:c=>{(c.s.murderClues??={}).doorLog=true},
    line:'We’ve got the porter’s name. He punched Guthrie out at dawn. Trouble is, the vault machine says Guthrie was still inside when he did it.'
  })
  tell('block','proconsulExam',{
    id:'tutor',when:c=>!c.s.citizenshipAttempted&&!c.s.citizenshipPassed,rep:{vaultCity:1,stacks:-1},
    ask:'“There’s somebody under that tree selling the answers to your test. What’s that worth to the City?”',
    simple:'“Bad school out there. You like me more?”',bargain:'standing',
    line:'I know. They’re the wrong answers, but publicity of any sort is undesirable. I’ll put in a word for you. And have Security bring the fellow in.'
  })
  tell('ad','curtisBar',{
    id:'dryRail',cost:13,give:{whiskey:1},bargain:'goods',
    ask:'“Seven off the bottle for the rail fare you never paid. Thirteen even.”',simple:'“No train there. Thirteen.”',
    line:'You’ve been there, have you? Here. Wait till you see what I have to pay to get the ocean fish in.'
  })
  tell('nail','redGambler',{
    id:'tapper',when:c=>!c.s.redCaught&&!c.dead('curtisBar','vcSpittoon'),bargain:'favor',
    ask:'“I won’t say anything about those marks if you let me play with the clean dice.”',
    simple:'Point from the chair to the dealer. “Good dice or I tell.”',set:{redCaught:true},
    line:'Cards got too much history here anyway. The bones you want are in the white cup. Same bet, same cut.'
  })
  tell('dosimeter','drTroy',{
    id:'buriedBreath',minutes:25,rep:{followers:1,vaultCity:-1},karma:3,
    ask:'“I can hear the stops between breaths. Play it for the woman who brought him in.”',
    simple:'“No air. Let his mama listen.”',
    line:'She asked for that yesterday. Sent her away. I told her a person without a degree wouldn’t understand. Will you stay? Just while I tell her.'
  })
  tell('coldAsh','haldenBos',{
    id:'twinPlugs',when:c=>!c.s.ridgeTracked&&!c.s.haleOutcome&&!c.dead('haleEnclave','vcPerimeterRidge'),
    ask:'“Those are eagle marks in your fire. Have you changed sides?”',simple:'Point at the fire. “His?”',
    set:{ridgeTracked:true},
    line:'His fire. I arrived in time to see him fall back on the bunker. Crawl along the west lip. There’s another way round to him in the gully.'
  })
  greetings.push((c,id)=>{
    if(id==='stServant2'&&c.book.bedLead&&!c.d.pillow&&!c.q.bed)return 'I heard a chain go. Marta send you?'
    if(id==='tomaStacks'&&c.d.badTea)return 'Had a quiet night for the first time in a week. You should charge for that tea.'
    if(id==='barracksServant'&&c.d.coughed)return 'Much better. I still sleep sitting up. I’m afraid if I lie down they’ll give the boy my job.'
    if(id==='redGambler'&&c.d.tapper)return 'White cup. I remember.'
  })
})(window.DistrictLife);
