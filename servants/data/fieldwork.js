'use strict';
(({add,news,greetings})=>{
  const free=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  const crate=c=>!c.s.tunnelCacheLooted&&!c.s.tunnelTrapDisarmed;
  const service=c=>!c.s.courtyardAutoDocFixed;
  const onBook=c=>c.s.returnGauge&&c.s.conduitOpened&&!c.s.returnPaid&&!c.s.annexArmoryOpen&&!c.p.annexStock;
  add('dispatch',[
    {id:'washPay',stat:['EN',8],when:onBook,quest:'rinse',bargain:'pay',minutes:90,caps:14,
      rep:{followers:1,vaultCity:1},later:'bootsOut',
      ask:'Work an extra ninety minutes clearing the flooded drain for fourteen caps, and let the surplus weapon go to the clinic instead.',
      simple:'“I stay in the wet drain for fourteen caps. Don’t need the gun.”',
      apply:c=>{c.s.annexArmoryOpen=true;c.s.returnPaid='clinic';c.p.annexStock={};},
      line:'You spend the last half hour hauling soggy rags out of the grate. Dispatch pays the hazard rate and signs you off for the next run through the gate.'}
  ]);
  news.set('bootsOut',{after:190,where:'processingGate',return:true,unless:c=>c.dead('keeper'),
    note:'A pair of clean wool socks hangs from Officer Vance’s drying line — mended at the heel.'});
  add('tunnelCache',[
    {id:'coldCut',stat:['AG',8],when:crate,roll:['traps',32],xp:42,reason:'taking the spring off the lid',
      set:{tunnelTrapDisarmed:true},minutes:8,
      ask:'Hold the loose trap latch pinned with one hand and tip the crate lid sideways off the tripwire.',simple:'Hold the hook still and tip the lid sideways.',
      line:'The whole booby-trap assembly spills harmlessly out the side. Nothing stands between you and the north stash now except Griggs.',
      fail:{heat:1,minutes:15,line:'The spring slices right through your glove. You slam the lid shut in time, but you’ll need another approach.'}},
    {id:'carryDry',stat:['ST',9],when:c=>crate(c)&&c.s.griggsPacified,minutes:35,rep:{stacks:1},
      ask:'Heave the whole crate and wooden pallet clear of the puddle so you can inspect the trap safely.',
      simple:'Lift the whole heavy crate out of the water.',discovery:'snare',
      line:'Dirty water pours from the hollow base — and the tripwire runs straight down through a drain hole underneath. You can disarm it from below.'},
    {id:'reeds',when:c=>crate(c)&&c.d.carryDry,minutes:10,xp:36,reason:'clearing the flooded trigger',set:{tunnelTrapDisarmed:true},
      ask:'Reach underneath the lifted pallet and slip the trigger cord free from below.',simple:'Pull the trap cord out from underneath.',
      line:'The cord slides free along with a small carved wooden bird someone used as a stopper.'}
  ]);
  add('tunnelLurker',[
    {id:'numberBlind',stat:['LK',8],when:c=>!c.s.griggsPacified&&c.p.caps>=8,rep:{stacks:-1},
      ask:'“Make you a deal: whatever first number is stenciled on that top crate, that’s what I pay you to pass — up to eight caps.”',
      simple:'“I pay whatever number is painted on that box. Eight tops.”',
      set:{griggsPacified:true},xp:40,reason:'making Griggs honor a zero',
      line:'Zero?! That’s the letter O, you smartass! ...Fine, I gave my word on the first number. Go ahead, but the next trespasser pays double.'}
  ]);
  add('correctionsGuard',[
    {id:'narrowBars',stat:['ST',7],when:c=>!c.s.barkusDistracted&&!c.s.joraFreed&&!c.s.imprisoned,
      ask:'“Whoever built this holding pen skimped on the anchor bolts.” Heave on the empty partition frame until it groans.',
      simple:'“Look, loose bars!” Shake the metal frame hard.',minutes:10,heat:1,set:{barkusDistracted:true},
      line:'Hey! Get your hands off that! Stark! Get Maintenance down here — and have them inspect the far bunk too!'},
    {id:'cellHeat',stat:['EN',-4],when:c=>!c.s.joraFreed&&!c.s.imprisoned,
      ask:'Drop onto the bench, gasping. “There’s no air coming through that vent in here.”',simple:'Sit down and wheeze from the heat.',
      discovery:'cage',line:'Stay off the yellow line — white paint goes to the exhaust fan. If you know a doctor, ask them what the air in this cellblock’s worth.'}
  ]);
  add('prisonerJora',[
    {id:'breath',skill:['firstAid',33],when:c=>c.d.cellHeat&&!c.s.imprisoned&&!c.s.joraFreed,
      ask:'“Crouch low by the floor where the air’s cooler and let me check your pulse through the bars.”',simple:'“Get down low. Let me check your heartbeat.”',rep:{stacks:1},
      line:'I’m managing, barely. Tell Dr. Lin how slow my pulse is — and tell her the detainee in the next cell stopped moving half an hour ago.'}
  ]);
  add('followersMedic',[
    {id:'cot',stat:['ST',7],when:c=>c.d.breath&&!c.s.joraFreed&&!c.dead('prisonerJora','vcDowntown'),
      ask:'“I’m strong enough to carry a stretcher out of Corrections by myself if you sign a medical transfer order for Della.”',
      simple:'“I carry Della out. You sign doctor paper.”',minutes:30,rep:{followers:1},discovery:'cage',
      line:'Take the folding stretcher. I’ll vouch for the transfer once she’s outside. Just get Barkus distracted first — don’t wait around for him to countersign.'},
    {id:'giveArm',stat:['EN',7],when:c=>!c.s.chemDilemma&&c.p.hp>=20,minutes:70,rep:{followers:2},karma:5,
      ask:'“Take a pint from my arm for the blood drive. I’ve got an hour to spare.”',simple:'“Take my blood to help sick people.”',
      later:'spun',line:'You didn’t even flinch. That’s a first. I’ll set a little aside in case you need it back later.'},
    {id:'readDye',skill:['doctor',34],when:c=>c.d.spun,discovery:'clinic',
      ask:'“The test dye separated right out of that sample. Was that vial even clean saline?”',simple:'“Blood turned two colors. Something wrong with it?”',
      line:'It’s Downtown saline — supposed to be sterile, but it clots every blood sample we run. If you spot a cold med crate sweating at the gate, don’t touch it.'}
  ]);
  news.set('spun',{after:160,where:'outerCourtyard',return:true,unless:c=>c.dead('followersMedic'),
    note:'The hand-crank centrifuge clatters to a stop. Dr. Lin has chalked a sharp warning across a saline bottle at her elbow.'});
  add('forceFieldEmitter',[
    {id:'underSheets',when:c=>!c.d.informCot&&c.d.cot&&c.s.barkusDistracted&&!c.s.joraFreed&&!c.s.imprisoned&&
      !c.dead('prisonerJora','vcDowntown')&&!c.dead('followersMedic','outerCourtyard'),
      quest:'cell',set:{joraFreed:true},xp:95,reason:'getting Della through the ward transfer',minutes:30,
      ask:'Hit the white medical-transfer override, drop the field, and haul Della out under a clinic sheet.',simple:'Press white button. Put sheet over Della. Go.',
      line:'The forcefield drops. “I can walk from here,” Della whispers once you’re past the gate. She refuses to let you carry her another step.',
      apply:c=>{c.api.cell('gate',1);c.api.refresh();}}
  ]);
  add('rinse',[
    {id:'threadCatch',stat:['AG',7],when:c=>service(c)&&c.d.countBraid,minutes:45,
      set:{courtyardAutoDocFixed:true},xp:75,reason:'rethreading the entangled release',apply:c=>c.api.cell('ledger',1),
      ask:'Reach carefully into the tight housing and rethread the tangled Auto-Doc release cable by feel. (45 minutes)',
      simple:'Reach in and fix the tangled wire like Dr. Troy said.',
      line:'You feel the catch click back into place. The surgical arm lifts smoothly to its parked position above the cot.'},
    {id:'rustFilm',stat:['LK',-4],when:c=>service(c)&&!c.s.returnGauge,discovery:'return',
      ask:'Wipe the rusty drip that just landed straight down the back of your collar and trace it upward.',simple:'“Ugh, always drips on me.” Look up at the pipe.',
      set:{gaugeSeen:true,linDrain:true},
      line:'A damp trail of colored lint leads straight back toward the main drain tube. Someone chalked an arrow in the grime beside it: UPHILL.'}
  ]);
  const guard=c=>!c.dead('keeper','processingGate')&&!c.s.vcWantedMurder;
  add('caravanMira',[
    {id:'proofBoot',stat:['EN',7],when:c=>c.d.hoist&&!c.q.freight,
      ask:'Offer to take her spot standing watch on the sun-baked loading boards for an hour so she can rest.',simple:'“Go rest. I stand watch for an hour.”',
      minutes:60,rep:{caravan:1},later:'shiftSwap',line:'Keep your weight on your heels or you’ll blister right through your soles. Wake me if anybody starts throwing punches.'},
    {id:'turnRail',stat:['AG',-4],when:c=>c.d.hoist&&!c.q.freight,
      ask:'“I nearly broke my neck slipping on that loading rail. Who keeps greasing it?”',simple:'Slip and grab the railing. “Why is this so slippery?”',
      discovery:'freight',line:'Every third night the weigh-man greases the rail, skims the cargo weight, and docks my pay for the difference. Get Old Sneed inside to bring out his floor jack.'}
  ]);
  news.set('shiftSwap',{where:'outerCourtyard',return:true,after:90,unless:c=>c.dead('caravanMira'),
    note:'Mira saved you a spot in the shade by the wagons, though another driver is already standing in it.'});
  add('courtyardBountyBoard',[
    {id:'postage',stat:['EN',8],when:c=>c.bag.reddingWaybill&&!c.s.bountyWaybill,
      take:{reddingWaybill:1},set:{bountyWaybill:true},minutes:150,xp:65,caps:72,rep:{ncr:1,caravan:2},karma:12,bargain:'pay',
      reason:'finishing the dead runner’s last round',later:'morningPost',
      ask:'Finish the dead courier’s last delivery route yourself and leave 13 caps of the 85-cap bounty for his family, keeping 72 caps. (2.5 hours)',
      simple:'Finish his deliveries. Keep 72 caps, leave 13 caps for his family.',
      line:'At the last stop, his family left a wooden box out for him — a clean shirt, a boiled egg, and a pocket notebook. You leave the thirteen caps inside.'},
    {id:'bindBill',skill:['speech',43],when:c=>c.bag.reddingWaybill&&!c.s.bountyWaybill,
      take:{reddingWaybill:1},set:{bountyWaybill:true},caps:60,xp:65,reason:'charging the rest against a guard’s debt',
      rep:{ncr:-1,caravan:2},bargain:'debt',
      ask:'Tell the caravan office you’ll settle for 60 caps on the waybill if they write off the dead runner’s family debt.',
      simple:'“Pay me sixty caps and forgive his family’s debt.”',
      line:'The clerk stamps PAID twice. First he looks straight at you; the second time, he glances nervously toward the guard post.'},
    {id:'rollTwin',stat:['LK',7],when:c=>!c.s.bountyScorp&&c.p.foeXP&&c.s.heat>0&&guard(c),
      set:{bountyScorp:true},caps:55,xp:45,heat:-2,rep:{vaultCity:1},bargain:'standing',
      reason:'clearing a fine against perimeter pay',
      ask:'A guard shares your roster number and owes a five-cap fine. Deduct it from your sixty-cap radscorpion bounty to clear both records.',
      simple:'Take five caps out of my sixty-cap bounty to erase my fine too.',
      line:'Two clerks call out the same ID number. A short guard stalks off cursing while the clerk hands you fifty-five caps and a clean disciplinary record.'}
  ]);
  news.set('morningPost',{where:'vcSpittoon',return:true,after:300,unless:c=>c.dead('curtisBar'),
    note:'Curtis is passing a small pocket notebook around the bar. None of the caravan guards seem sure what to make of it.'});
  add('tomaStacks',[
    {id:'fitLoop',stat:['AG',7],when:c=>c.s.tomaSaved&&!c.s.coatClaim&&free(c),
      ask:'Re-tie his arm sling with a one-handed slipknot so he can tighten it himself.',simple:'“Do the knot like this, with one hand.”',
      minutes:10,rep:{stacks:1},line:'Wait a second — I can even tighten it myself now. Tell Old Sneed you’ve got steady hands; he’s looking for someone who can sew.'},
    {id:'fragile',stat:['EN',-3],when:c=>c.s.tomaSaved,discovery:'shelter',
      ask:'“The walk over here wipes me out too.” Sit down by the fire with him for a bit.',
      simple:'“My legs hurt too. Mind if I sit by the fire?”',minutes:15,
      line:'Slide over. If you need work you can do sitting down, tell Edie — the woman always folding her dress — about the clinic’s cold room.'}
  ]);
  add('fitter',[
    {id:'welt',when:c=>c.d.fitLoop&&!c.s.coatClaim&&free(c),minutes:50,bargain:'pay',caps:8,
      ask:'“Toma said you needed sewing done. Pay me eight caps for an hour’s stitching and keep the spare coat.”',
      simple:'“I’ll sew for eight caps. You keep the coat.”',set:{coatClaim:'welt'},
      line:'Eight caps, fair and square. Neat stitching too. I stripped brass buttons off a dead man’s sleeves to afford that coat — glad to keep it.'}
  ]);
  add('dtCitizen2',[
    {id:'windowSleep',when:c=>c.d.pillow&&c.p.clockMin+120<=2640&&!c.s.act1Outcome&&!c.q.bed&&!c.d.bedded&&!c.s.chiefServant&&!c.dead('stServant2','stacksTenements'),
      stat:['EN',8],quest:'bed',minutes:120,apply:c=>{c.d.pegHeld=0;},rep:{stacks:1,vaultCity:1},xp:55,reason:'taking the Bellis night watch',later:'glassCold',
      ask:'“I’ll sit up two hours watching your youngest so you can sleep. In return, let Edie have the spare room with no bond attached.”',
      simple:'“I stay awake and watch your kid. You give Edie the room, no papers.”',
      line:'He won’t sleep a wink if the window’s closed, no matter what Dr. Troy says. All right — finish the watch and the room’s hers.'}
  ]);
  news.set('glassCold',{after:360,where:'vcDowntown',return:true,unless:c=>c.dead('dtCitizen2'),
    note:'Every window on the Bellis house is propped wide open — even the tiny side casement.'});
  greetings.push((c,id)=>{
    if(id==='caravanMira'&&c.d.shiftSwap)return 'Watch your boots — you’re standing in my shaded spot.';
    if(id==='curtisBar'&&c.d.morningPost)return 'Wild little yellow notebook. That courier’s mother had no idea he wrote poetry.';
    if(id==='innerGateGuard'&&c.d.rollTwin)return 'Your fine’s cleared — I saw both copies of the receipt.';
  });
})(window.DistrictLife);
