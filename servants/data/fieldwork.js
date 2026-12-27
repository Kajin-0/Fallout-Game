'use strict';
(({add,news,greetings})=>{
  const free=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  const crate=c=>!c.s.tunnelCacheLooted&&!c.s.tunnelTrapDisarmed;
  const service=c=>!c.s.courtyardAutoDocFixed;
  const onBook=c=>c.s.returnGauge&&c.s.conduitOpened&&!c.s.returnPaid&&!c.s.annexArmoryOpen&&!c.p.annexStock;
  add('dispatch',[
    {id:'washPay',stat:['EN',8],when:onBook,quest:'rinse',bargain:'pay',minutes:90,caps:14,
      rep:{followers:1,vaultCity:1},later:'bootsOut',
      ask:'Take the extra ninety minutes in the drain for fourteen caps. Send the gun to the clinic.',
      simple:'“I stay wet. Fourteen.” No gun.',
      apply:c=>{c.s.annexArmoryOpen=true;c.s.returnPaid='clinic';c.p.annexStock={};},
      line:'You spend the last half hour pulling old socks out of the grate. They pay the wet rate. The runner signs you on for the next trip through the gate.'}
  ]);
  news.set('bootsOut',{after:190,where:'processingGate',return:true,unless:c=>c.dead('keeper'),
    note:'A pair of good socks hangs from Vance’s drying line. You recognize a darn on the heel.'});
  add('tunnelCache',[
    {id:'coldCut',stat:['AG',8],when:crate,roll:['traps',32],xp:42,reason:'taking the spring off the lid',
      set:{tunnelTrapDisarmed:true},minutes:8,
      ask:'Pin the loose catch with one hand and turn the lid on its side. Risk the wire.',simple:'Catch the little hook. Let the box turn.',
      line:'The whole mess falls out sideways. Nothing between you and the north crates now except the man who owns them.',
      fail:{heat:1,minutes:15,line:'The latch cuts through your glove. You get the lid down just in time. Try a different way.'}},
    {id:'carryDry',stat:['ST',9],when:c=>crate(c)&&c.s.griggsPacified,minutes:35,rep:{stacks:1},
      ask:'Lift the crate, platform and all. Carry it clear of the seep before anyone tries the latch.',
      simple:'Lift the whole thing. Keep dry.',discovery:'snare',
      line:'Water pours out of the hollow base. The wire runs straight down into it. You could reach it from below.'},
    {id:'reeds',when:c=>crate(c)&&c.d.carryDry,minutes:10,xp:36,reason:'clearing the flooded trigger',set:{tunnelTrapDisarmed:true},
      ask:'Slip the firing cord out through the bottom.',simple:'Pull from below.',
      line:'A little wooden bird comes down with it. Somebody carved the stopper to look like the ones you see in the reeds.'}
  ]);
  add('tunnelLurker',[
    {id:'numberBlind',stat:['LK',8],when:c=>!c.s.griggsPacified&&c.p.caps>=8,rep:{stacks:-1},
      ask:'“First number comes up off the top crate, that’s what I pay.” Set aside eight.',
      simple:'“Price on top. Eight or less.”',
      set:{griggsPacified:true},xp:40,reason:'making Griggs honor a zero',
      line:'Zero? It’s the letter O, you ass. Fine. I said the first number. The next man pays twice.'}
  ]);
  add('correctionsGuard',[
    {id:'narrowBars',stat:['ST',7],when:c=>!c.s.barkusDistracted&&!c.s.joraFreed&&!c.s.imprisoned,
      ask:'“The man who put these bars in skimped on the bolts.” Shift the empty partition.',
      simple:'“See? Wobbly.” Bend the bars.',minutes:10,heat:1,set:{barkusDistracted:true},
      line:'Get away from that. Stark! I want the contractor back here. Bring a man to look at the other bunk too.'},
    {id:'cellHeat',stat:['EN',-4],when:c=>!c.s.joraFreed&&!c.s.imprisoned,
      ask:'Sit down hard. “Can’t get air through that grille.”',simple:'Sit. Try to breathe.',
      discovery:'cage',line:'Follow the line on the floor. Yellow for the cell. White to the fan. If you know a doctor ask him what the air in here’s worth.'}
  ]);
  add('prisonerJora',[
    {id:'breath',skill:['firstAid',33],when:c=>c.d.cellHeat&&!c.s.imprisoned&&!c.s.joraFreed,
      ask:'“Breathe low to the floor. I’ll take your pulse from here.”',simple:'“Down. Let me feel.”',rep:{stacks:1},
      line:'I can breathe. They’ll want to know how slow it got. Tell the doctor the man next door quit counting a half hour ago.'}
  ]);
  add('followersMedic',[
    {id:'cot',stat:['ST',7],when:c=>c.d.breath&&!c.s.joraFreed&&!c.dead('prisonerJora','vcDowntown'),
      ask:'“I can carry a litter in alone if you’ll put your name on it.”',
      simple:'“I carry her. You sign.”',minutes:30,rep:{followers:1},discovery:'cage',
      line:'Take the light one. I’ll take responsibility for it from the door out. If you’ve got Barkus busy just bring her along. Don’t wait for him to sign.'},
    {id:'giveArm',stat:['EN',7],when:c=>!c.s.chemDilemma&&c.p.hp>=20,minutes:70,rep:{followers:2},karma:5,
      ask:'“Try this arm for the blood drive. I’ve got an hour to spare.”',simple:'“Take some. Leave some.”',
      later:'spun',line:'You never moved. That’s a first. I’ll keep a little of this back in case we have to give it to you again.'},
    {id:'readDye',skill:['doctor',34],when:c=>c.d.spun,discovery:'clinic',
      ask:'“The dye’s still separate. Was that test even for blood?”',simple:'“Two colors. Why?”',
      line:'That’s saline from downtown. We’re supposed to irrigate wounds with it. It sets the samples solid. If you see a box sweating at the gate, keep walking.'}
  ]);
  news.set('spun',{after:160,where:'outerCourtyard',return:true,unless:c=>c.dead('followersMedic'),
    note:'A wheel rattles down to a stop. Someone has chalked a warning on a bottle at Lin’s elbow.'});
  add('forceFieldEmitter',[
    {id:'underSheets',when:c=>!c.d.informCot&&c.d.cot&&c.s.barkusDistracted&&!c.s.joraFreed&&!c.s.imprisoned&&
      !c.dead('prisonerJora','vcDowntown')&&!c.dead('followersMedic','outerCourtyard'),
      quest:'cell',set:{joraFreed:true},xp:95,reason:'getting Della through the ward transfer',minutes:30,
      ask:'Press the white button for a medical transfer. Get the litter under Della.',simple:'White button. Cover Della. Go.',
      line:'The screen drops. “I’ll walk from here,” she says at the gate. She won’t let you sleep on her end of the litter.',
      apply:c=>{c.api.cell('gate',1);c.api.refresh();}}
  ]);
  add('rinse',[
    {id:'threadCatch',stat:['AG',7],when:c=>service(c)&&c.d.countBraid,minutes:45,
      set:{courtyardAutoDocFixed:true},xp:75,reason:'rethreading the entangled release',apply:c=>c.api.cell('ledger',1),
      ask:'Keep your fingers in the gap and rethread the release by touch. Forty-five minutes.',
      simple:'Thread it like Troy showed you.',
      line:'You feel the catch turn. The arm rises to a polite distance above the cot.'},
    {id:'rustFilm',stat:['LK',-4],when:c=>service(c)&&!c.s.returnGauge,discovery:'return',
      ask:'Catch the brown drip that keeps finding the back of your collar.',simple:'“Always on me.” Look up.',
      set:{gaugeSeen:true,linDrain:true},
      line:'A string of colored lint runs back to the drain tube. Somebody’s drawn an arrow in the dirt. UPHILL.'}
  ]);
  const guard=c=>!c.dead('keeper','processingGate')&&!c.s.vcWantedMurder;
  add('caravanMira',[
    {id:'proofBoot',stat:['EN',7],when:c=>c.d.hoist&&!c.q.freight,
      ask:'Take her place on the hot boards. One hour without a break.',simple:'“Rest. I stand here.” One hour.',
      minutes:60,rep:{caravan:1},later:'shiftSwap',line:'Try standing on the heels. I used to get blisters all the way across. Wake me if you hear a fight.'},
    {id:'turnRail',stat:['AG',-4],when:c=>c.d.hoist&&!c.q.freight,
      ask:'“I can’t even walk on that rail. Who keeps it greased?”',simple:'Slip. Catch at the rail.',
      discovery:'freight',line:'Every third night he gets up there with a can of fat, takes the weight off and takes my pay with it. Get the man inside to bring out the jack.'}
  ]);
  news.set('shiftSwap',{where:'outerCourtyard',return:true,after:90,unless:c=>c.dead('caravanMira'),
    note:'Mira has saved you a place in the shade. Someone else has been standing in it.'});
  add('courtyardBountyBoard',[
    {id:'postage',stat:['EN',8],when:c=>c.bag.reddingWaybill&&!c.s.bountyWaybill,
      take:{reddingWaybill:1},set:{bountyWaybill:true},minutes:150,xp:65,caps:72,rep:{ncr:1,caravan:2},karma:12,bargain:'pay',
      reason:'finishing the dead runner’s last round',later:'morningPost',
      ask:'Negotiate a family share of the $85. Deliver the round yourself. $72 after their cut, two and a half hours.',
      simple:'Run his last stops. $72 for you. $13 home.',
      line:'The last house has a box outside for him. A clean collar, a boiled egg, one of those little books you can roll up in your boot. You leave the thirteen there.'},
    {id:'bindBill',skill:['speech',43],when:c=>c.bag.reddingWaybill&&!c.s.bountyWaybill,
      take:{reddingWaybill:1},set:{bountyWaybill:true},caps:60,xp:65,reason:'charging the rest against a guard’s debt',
      rep:{ncr:-1,caravan:2},bargain:'debt',
      ask:'Tell the office you’ll take $60 if they close the dead runner’s debt.',
      simple:'“Sixty. Stop asking his family.”',
      line:'The clerk writes PAID twice. The first time he looks at you. The second time he looks at the window.'},
    {id:'rollTwin',stat:['LK',7],when:c=>!c.s.bountyScorp&&c.p.foeXP&&c.s.heat>0&&guard(c),
      set:{bountyScorp:true},caps:55,xp:45,heat:-2,rep:{vaultCity:1},bargain:'standing',
      reason:'clearing a fine against perimeter pay',
      ask:'A guard with your number owes five caps. Charge it to the sixty-cap hazard bounty and clear your own fine too.',
      simple:'Pay five of the sixty. Clear two names.',
      line:'Two men call out the same number. The shorter one goes away cursing. The clerk hands you fifty-five caps and a clean slate for the day.'}
  ]);
  news.set('morningPost',{where:'vcSpittoon',return:true,after:300,unless:c=>c.dead('curtisBar'),
    note:'Curtis is passing a small book round the bar. None of the men at the table seem to be reading it.'});
  add('tomaStacks',[
    {id:'fitLoop',stat:['AG',7],when:c=>c.s.tomaSaved&&!c.s.coatClaim&&free(c),
      ask:'Loop the sling tighter with one hand so he can tie it himself.',simple:'“One hand. Like this.”',
      minutes:10,rep:{stacks:1},line:'Give me a minute. I can even tie my boots now. Tell Sneed you can sew. He’s got work for somebody with good hands.'},
    {id:'fragile',stat:['EN',-3],when:c=>c.s.tomaSaved,discovery:'shelter',
      ask:'“I get that too, after the walk over here.” Sit at the fire with him.',
      simple:'“Sit here. Both of us.”',minutes:15,
      line:'Here, slide over. There’s work you can sit down for. Air’s a bit off. Tell that woman who keeps folding her dress about the cold room.'}
  ]);
  add('fitter',[
    {id:'welt',when:c=>c.d.fitLoop&&!c.s.coatClaim&&free(c),minutes:50,bargain:'pay',caps:8,
      ask:'“Toma said you had some sewing. Pay me eight for the hour. Keep the spare coat.”',
      simple:'“I sew. Eight. You keep coat.”',set:{coatClaim:'welt'},
      line:'Eight. Work’s good. I kept the buttons off a dead man’s sleeve to pay for that coat. Never thought I’d get it back.'}
  ]);
  add('dtCitizen2',[
    {id:'windowSleep',when:c=>c.d.pillow&&c.p.clockMin+120<=2640&&!c.s.act1Outcome&&!c.q.bed&&!c.d.bedded&&!c.s.chiefServant&&!c.dead('stServant2','stacksTenements'),
      stat:['EN',8],quest:'bed',minutes:120,apply:c=>{c.d.pegHeld=0;},rep:{stacks:1,vaultCity:1},xp:55,reason:'taking the Bellis night watch',later:'glassCold',
      ask:'“I’ll sit up with your youngest for two hours. Pay me with the room, no bond.”',
      simple:'“I watch. She sleeps. No paper.”',
      line:'He won’t go to sleep if the window’s shut. I don’t care what young Dr. Troy says. We’ll have a room ready by the end of your watch.'}
  ]);
  news.set('glassCold',{after:360,where:'vcDowntown',return:true,unless:c=>c.dead('dtCitizen2'),
    note:'All the windows at the Bellis house are wide open. Even the small one at the side.'});
  greetings.push((c,id)=>{
    if(id==='caravanMira'&&c.d.shiftSwap)return 'Get your feet off. That’s his good side.';
    if(id==='curtisBar'&&c.d.morningPost)return 'Nasty little yellow book. His mother had no idea he wrote poetry.';
    if(id==='innerGateGuard'&&c.d.rollTwin)return 'The fine’s been paid. I saw both copies.';
  });
})(window.DistrictLife);
