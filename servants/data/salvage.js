'use strict';
// An unrepeatable bad roll opens a different transaction. Keep the -1,
// including any lost stake, witnesses, broken parts or jammed locks.
(({add,rows})=>{
  const gate='processingGate',yard='outerCourtyard',town='vcDowntown',stack='stacksTenements',bar='vcSpittoon';
  function salvage(failed,id,ask,simple,line,{who,when,...terms}){
    const parent=rows.get(failed);
    if(!parent?.fail) throw Error('No failed check '+failed);
    add(who||parent.who,[{id,failed,ask,simple,line,...terms,
      when:c=>c.d[failed]===-1&&!c.s.act1Outcome&&!c.s.chiefServant&&(!when||when(c))}]);
  }
  const prisoner=c=>!c.s.joraFreed&&!c.s.imprisoned&&c.s.dornResolved!=='soldJora'&&!c.dead('prisonerJora',town);
  const pay=(xp,reason)=>({xp,reason});

  salvage('pinch','backStitch','“Three hours on your split mattresses. Let Edie sleep on one.”',
    '“I sew. Three hours. Edie sleeps.”',
    'The airing room. I’ll put a cot in there till she’s settled. Sew sitting down. I want to see your hands.',
    {quest:'bed',minutes:180,...pay(30,'working for a temporary cot'),
      when:c=>c.d.pillow&&!c.d.pegHeld&&!c.d.bedded&&c.p.clockMin+180<2640&&!c.dead('stServant2',stack)});
  salvage('ghostSeal','publicStamp','“That was me at the press. Read the list aloud. I’ll swear to it in person.” Two hours.',
    '“Me. I did it. Tell them my name.” Two hours.',
    'All the way down to Lot Nine, I suppose. Stand there. The line starts laughing at the prices. By the time I get to yours there isn’t a sound.',
    {who:'fieldClerk',quest:'impression',minutes:120,heat:2,rep:{vaultCity:-1},set:{sealDelivered:true},
      when:c=>c.s.raidLedgerCopied&&c.bag.raidLedger&&!c.s.sealDelivered&&!c.s.stampLifted&&!c.bag.notarySeal&&!c.s.burned?.taggart,
      ...pay(40,'attesting to the prices in public'),apply:c=>c.api.cell('ledger',1)});
  salvage('line','bucketChain','Clear the sump a bucket at a time. Seat the bypass by hand. Three hours.',
    'Bail water. Three hours. Keep lights.',
    'At the bottom you find your loop tied in a perfect knot round a dead rat. The flap stays up. There’s a way out now.',
    {quest:'collar',minutes:180,set:{manifoldStatus:'mapped'},...pay(45,'emptying the lower sump'),
      when:c=>!c.s.manifoldStatus&&c.s.conduitOpened&&!c.dead('fitter',gate),
      apply:c=>{c.api.cell('gate',1);c.api.cell('bell',-2);}});
  salvage('fuse','torchPost','Use up a small energy cell welding the naked contacts shut. Lose the culvert. An hour.',
    'Burn one little cell. Lights out. Tunnel shut. One hour.',
    'The linkage slumps into the teeth of the wheel. The water starts backing up. Somewhere overhead a relay lets go.',
    {quest:'collar',minutes:60,take:{smallCell:1},heat:1,set:{manifoldStatus:'sabotaged'},
      when:c=>!c.s.manifoldStatus&&!c.dead('walker21',gate),...pay(45,'fusing the wrecked linkage'),
      apply:c=>{c.api.cell('bell',1);c.api.cell('gate',-2);c.api.cell('ledger',-1);}});
  salvage('yellow','handCrank','Crank the shutter up from the dead side. An hour if nobody looks in.',
    'Wind the wheel. One hour.',
    'The crank is too short to clear the sill. Half a turn, pull it out, put it back. You have a blister on every finger by the time Della can crawl through.',
    {quest:'cell',minutes:60,heat:2,set:{joraFreed:true},...pay(45,'lifting the shutter by hand'),
      when:c=>prisoner(c)&&(c.s.barkusDistracted||c.dead('correctionsGuard',town)),apply:c=>c.api.refresh()});
  salvage('splitPot','cutCards','“Show Curtis that bottom card, or sell me the warrant for another twenty.”',
    '“Twenty. Or show the barkeep.”',
    'Twenty. Here, tear it up yourself. You think it’s easy keeping a card there all that time? Used to have to practice on the dog.',
    {quest:'hunter',cost:20,set:{dornResolved:'withdrawn'},rep:{caravan:-1},...pay(35,'buying back the warrant'),
      when:c=>c.s.joraFreed&&!c.s.dornResolved&&!c.dead('joraStacks',stack)&&!c.dead('curtisBar',bar),apply:c=>c.api.refresh()});
  salvage('slideRule','pinkMatter','Leave your sleeve in the drum. Show your bond to the claims window. Wait three hours.',
    'Show red number. Wait three hours.',
    'A hand comes out holding two things. Half a cuff and the petition it was wrapped round. Article IV bars a second sale without a witness from Vault 8.',
    {quest:'drawer',minutes:180,heat:1,set:{patronCharterFound:true},give:{patronCharter:1},
      when:c=>c.s.jammed?.drawer09&&!c.s.patronCharterFound&&!c.bag.patronCharter&&c.bag.bondReceipt,
      ...pay(40,'getting the charter out through lost property')});
  salvage('strapLine','oilBath','“Give me the bad brackets. I can clean the grease off all of them in three hours.”',
    '“Three hours. I clean.”',
    'Go on through. Don’t touch your face. If it starts to tingle, that’s the solvent doing its job.',
    {minutes:180,set:{annexAccess:true},when:c=>!c.s.annexAccess&&!c.bag.annexCard&&!c.s.caughtBy?.keeper});
  salvage('ringThrow','drainWait','“I’ll wait for low water. Show me which way I threw it.” Two hours.',
    '“Two hours. Find your ring.”',
    'There. Still caught on his wire. If you’re going to tell Griggs anything tell him it’s wound so tight it’s sawing right through the spring.',
    {minutes:120,when:c=>!c.s.griggsPacified&&!c.s.tunnelTrapDisarmed&&!c.dead('tunnelLurker')});
  salvage('pile','lowShelf','“You keep my five. What if I built you a bunk above the flood mark?” Three hours.',
    '“Me build dry bed. Three hours. I get by?”',
    'You keep off the bunk. I keep off your toes. And there’s a wire on the crate. That part of the deal hasn’t changed.',
    {minutes:180,set:{griggsPacified:true},when:c=>!c.s.griggsPacified,...pay(20,'moving Griggs out of the water')});
  salvage('slowThrow','bareFeet','“No more throwing. Give me forty minutes. I’ll take the long way, under the gallery.”',
    '“Me walk. Forty minutes.”',
    'Leave the boots. Walk with the water to your right. Hold up two fingers to the woman in the window. See? She’s got it.',
    {minutes:40,when:c=>!c.s.manifoldStatus&&!c.dead('vexStacks',stack)&&c.p.clockMin+40<c.book.due?.cradle});
  salvage('redRag','realCot','“You caught me. Take the Stimpak yourself. Go check the mattress for blood.”',
    '“Take needle. Look under her.”',
    'You point out the only place he can’t see from his desk. He signs the needle into the infirmary book and goes around to the other side.',
    {take:{shot:1},heat:1,set:{barkusDistracted:true},when:c=>prisoner(c)&&!c.s.barkusDistracted});
  salvage('stick','leanBack','“Let’s see what’s holding you up.” Strip the sticky leather off the rail. Twenty minutes.',
    'Peel the strip off the bar. Twenty minutes.',
    'I’ll give you one back for the leather. Two I keep for thinking of it. A man has to make a living.',
    {minutes:20,caps:1,when:c=>!c.s.redCaught});
  salvage('cloth','dryGlasses','“Tell him I’ll pay for his drink and do your glasses for the rest of the shift.” Two caps, two hours.',
    '“Two. Me wash two hours. Sorry.”',
    'He’s buying you a drink now. Pour it in the sink when he turns his back. You’re going to need steady hands.',
    {minutes:120,cost:2,rep:{caravan:1}});
  salvage('skid','axlePins','“They’ve seen me. Hire a jack and let the whole wagon down in front of them.” Nine caps. An hour.',
    '“Nine. Rent jack. One hour.”',
    'Every driver in the yard has a suggestion. The three sacks roll off onto the scale. Thirty pounds of the road we’re standing on.',
    {minutes:60,cost:9,quest:'lift',when:c=>c.d.hoist&&c.s.metBram&&!c.q.freight&&!c.dead('caravanScout',yard)&&!c.dead('courtyardTrader',yard)});
  salvage('coldCut','unwind','Take the hinge out one link at a time with Griggs watching the hammer. Seventy minutes.',
    'He watches. You turn wire. Seventy minutes.',
    'Once the lid comes off it takes another ten minutes to persuade him to take his thumb off the hammer. The shell lands in your lap.',
    {minutes:70,when:c=>!c.s.tunnelTrapDisarmed&&!c.s.tunnelCacheLooted&&c.s.griggsPacified&&!c.dead('tunnelLurker'),
      set:{tunnelTrapDisarmed:true},...pay(20,'backing the hinge off the trap')});
  salvage('spread','markStone','“My four caps bought that line. Give him the boots and I’ll scrub it up.” Forty minutes.',
    '“I clean. Give shoes back.” Forty minutes.',
    'Both knees in the sawdust, friend. People like to see that sort of thing. Yeah, on you go, old man. Tie them when you get outside.',
    {minutes:40,quest:'soles',karma:3,when:c=>!c.dead('barPatron1',bar),...pay(15,'getting the loser shod')});
  salvage('hidePurse','listenIn','“Leave the bell. Pass the cup around. I’ll put ten on the last throw.”',
    '“Bell tells. Bet ten.”',
    'Listen. Two rattles and a clink on every losing throw. That’s when he taps the bottom. Now listen to the room.',
    {cost:10,heat:1,set:{redCaught:true},when:c=>!c.s.redCaught&&!c.dead('redGambler',bar),...pay(20,'letting the room hear the trick')});
  salvage('floatLatch','fray','Saw at the wet cord with the broken tip. An hour and a half. Save only the tape.',
    'Cut string. Save voice. Ninety minutes.',
    'The cord is through. Your hand closes on oilskin as the box slips free. You sit there listening to the rest of your fortune hit bottom.',
    {minutes:90,quest:'pouch',when:c=>rows.get('floatLatch').when(c),later:'underWater',...pay(35,'cutting Connar’s tape loose'),
      set:{connarLastStandLooted:true,tapeOnly:true},give:{connarHolotape:1}});
  salvage('ringBait','keepWatch','“Forget the bell. I’ll sit on the axle till your man comes on.” Three hours.',
    '“No bell. Me sit. Three hours.”',
    'It’s the first man who comes to relieve you that wants the wheel. Wait for the second.',
    {minutes:180,rep:{caravan:1}});
  salvage('silverWrap','breakMast','Pull down the aerial in plain view. Leave the disk in place. Half an hour.',
    'Break pole. Leave shiny. Half hour.',
    'The knight sees you climbing and lowers his glasses in disgust. At ground level the set has a range of about nine feet.',
    {minutes:30,heat:2,rep:{bos:-2},set:{relaySilenced:true},
      when:c=>!c.s.haleOutcome&&!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&!c.dead('haldenBos'),
      ...pay(20,'bringing down the antenna')});
  salvage('oldWax','countBack','Peel the split wax away from the pins. Turn each by hand. Three hours.',
    'Take wax off. Turn little pins. Three hours.',
    'The last pin comes up stuck to your nail. There are four hundred and twenty little boxes made to keep your water clean. You take one.',
    {minutes:180,heat:1,give:{waterChipRelic:1},set:{waterChipsFound:true},...pay(35,'getting into crate 409'),
      when:c=>!c.s.waterChipsFound&&!c.bag.waterChipRelic});
  salvage('backShelf','rentRelay','“You saw me. Lin’s got the same relay, only hers is dead. Twelve for a loan?”',
    '“Sorry. For Lin. Borrow it? Twelve.”',
    'You’ll bring back the dead one. If I can get it running you can owe me another twelve.',
    {who:'valerieMech',cost:12,when:c=>c.s.valerieTrust&&!c.s.courtyardAutoDocFixed&&!c.dead('followersMedic',yard)});
  add('rinse',[{id:'loanReturn',ask:'Fit the borrowed relay. Put the bad one aside for Valerie. An hour.',
    simple:'Put good one in. Save bad one. One hour.',minutes:60,set:{courtyardAutoDocFixed:true},rep:{followers:1},
    ...pay(40,'getting the clinic running on a loan'),
    when:c=>c.d.rentRelay&&!c.s.courtyardAutoDocFixed,
    line:'The doctor comes to life, asks for your insurance number and starts work before you can think of one.'}]);
  salvage('kinPay','ownUp','“All right, I never knew him. I’ll sign for the shovel and leave his folks the money.” Two hours.',
    '“I lied. I dig.” Give up the bill. Two hours.',
    'You take the shovel back. There’s an old fellow standing where you stood, getting paid out in little stacks of ten.',
    {minutes:120,set:{bountyWaybill:true},take:{reddingWaybill:1},rep:{caravan:1},karma:4,
      when:c=>!c.s.bountyWaybill,...pay(20,'leaving the runner’s pay to his family')});
  salvage('payTongue','houseBottle','“All right, my account. I’ll stand the house a round, too.” Twenty-four caps.',
    '“I buy. Twenty-four.”',
    'Well, look who’s got a father all of a sudden. This one’s yours to take over. The rest of it never leaves the bar.',
    {cost:24,give:{whiskey:1},when:c=>!c.s.cassDrinkShared&&!c.dead('cassVisitor',bar)});
})(window.DistrictLife);
