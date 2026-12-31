'use strict';
// Expertise has uses before initiative. No new combat modifiers. A clue can
// be taken to a different person after the one who gave it has gone.
(({add,news,greetings})=>{
  const underground=c=>!c.s.chiefServant&&!c.s.manifoldStatus;
  const privateCell=c=>!c.s.joraFreed&&!c.s.imprisoned&&!c.dead('prisonerJora','vcDowntown');
  add('keeper',[
    {id:'polished',skill:['smallGuns',46],discovery:'watch',
      ask:'“There’s zero draw wear on that holster. Where’s the guard who actually carried it last week?”',
      simple:'“Your holster looks brand new. Who wore it before?”',
      line:'This is my Sunday rig. The guy on night shift draws left-handed. If you spot him by the field desk, he’s collecting a debt — stay clear of him.'},
    {id:'strapLine',skill:['bigGuns',31],when:c=>!c.s.annexAccess&&!c.bag.annexCard&&!c.s.caughtBy?.keeper,
      ask:'“Those brackets are mounts for a crew-served heavy weapon. Put me on Annex stores detail and I’ll sort the lefts from the rights.”',
      simple:'“Big gun parts need sorting. Put me on detail.”',roll:['bigGuns',32],minutes:95,set:{annexAccess:true},heat:1,
      xp:35,reason:'sorting condemned mounts in the Annex',
      line:'One shift, no clearance card. If Records asks who authorized you, tell them it was the morning shift.',
      fail:{minutes:30,line:'Wrong bracket — that’s for a water tank, not a turret. I logged half an hour as training. Try getting in through Maintenance instead.'}},
    {id:'softThumb',skill:['unarmed',65],when:c=>c.s.heat>0&&c.s.heat<5&&!c.s.vcWantedMurder&&!c.s.vcLockdown,
      ask:'Offer to demonstrate a non-lethal restraint hold if he drops one minor infraction off your record.',
      simple:'“I teach you a neat choke hold. You erase one bad mark.”',bargain:'standing',minutes:35,heat:-1,
      line:'You actually left me room to breathe — Vault City training skips that part. One infraction cleared. Now get lost before the others see my red ears.'}
  ]);
  add('courtyardTrader',[
    {id:'blued',skill:['smallGuns',48],when:c=>!c.s.downtownCleared&&c.rep('caravan')>=0,
      ask:'“The fresh bluing on these used guns rubs right off on my sleeve. Want me to inspect and sort your stock before you put it out?”',
      simple:'“Gun paint’s still wet. Let me sort them for you?”',minutes:35,rep:{caravan:1},bargain:'pay',caps:4,
      line:'Four caps — and keep the cleaning rag. If any customer asks, we ran them through a solvent bath and that’s just how they came out.'},
    {id:'lug',skill:['bigGuns',34],stat:['PE',6],discovery:'freight',
      ask:'“Those long weapon crates had their mounting lugs sawed off. What happened to the heavy machine guns?”',simple:'“Those long gun boxes look altered. What’s missing?”',
      line:'The NCR paid for complete weapons, and the caravan swapped in spare barrels at the weigh station. That’s the kind of math that makes a deputy commissioner nervous.'}
  ]);
  add('deputyRook',[
    {id:'weighHouse',when:c=>(c.d.lug||c.d.barrelNote)&&c.rep('ncr')>=-2,rep:{ncr:2,caravan:-2},minutes:60,
      ask:'“I know the serial number on those tampered heavy-gun crates at the scales. Just keep Bram’s name out of your report.”',
      simple:'“I saw the gun crate number. Don’t blame Bram.”',later:'weighed',
      line:'Bram’s the only trader in the Courtyard who signs for freight in person. I can leave his name off the warrant, though I can’t promise it’ll save him.'},
    {id:'plated',skill:['energyWeapons',35],when:c=>c.bag.enclaveFragment&&!c.s.rookGotEnclaveDisk,discovery:'ridge',
      ask:'“The power contacts on this Enclave part are freshly worn. Someone up on the ridge is still running current through it.”',
      simple:'“This black part has fresh sparks on it. It’s still working.”',rep:{ncr:1},
      line:'We thought that old relay north of the Courtyard was dead. I’ll pay well for its transmission log — just don’t make me pay for a body bag.'}
  ]);
  news.set('weighed',{where:'outerCourtyard',return:true,after:150,unless:c=>c.dead('courtyardTrader'),
    note:'An NCR customs seal is slapped across Bram’s long weapon crates. True to his word, Deputy Commissioner Castellano left Bram’s name off the seizure order.'});
  add('tunnelRunner',[
    {id:'twiceCold',skill:['smallGuns',50],when:c=>!c.s.cisternCleared&&!c.s.bexCisternAlly&&!c.dead('bexCistern','vcOverflowCistern'),
      ask:'“Both your magazines are cold — nobody’s relieved you all shift. Let me take a watch so you can sleep.”',
      simple:'“You sleep. I guard for a bit.”',minutes:70,later:'rested',
      set:{bexCisternAlly:true},rep:{stacks:1},xp:25,reason:'splitting the watch with Trix',
      line:'I woke up with my hand on your shoulder thinking you’d bolted. Thanks — I’ll take the next watch. Meet me behind the cistern hatch.'},
    {id:'ringThrow',skill:['throwing',32],when:c=>!c.s.tunnelTrapDisarmed&&!c.s.griggsPacified,
      ask:'“Hand me that iron washer — let’s see if I can skip it toward the north crates and test for tripwires.”',
      simple:'“I’ll toss this washer over there. Listen close.”',roll:['throwing',28],discovery:'snare',
      line:'Hear that metallic ping? Hair-thin tripwire. Griggs rigged it to something inside the crate — talk to him long enough and he’ll slip up about what.',
      fail:{minutes:5,line:'Well, there goes my good washer. Wait for the puddle to drain and maybe you’ll spot where it landed.'}}
  ]);
  news.set('rested',{where:'vcOverflowCistern',return:true,after:10,unless:c=>c.dead('bexCistern'),
    note:'Trix is already posted at the cistern hatch, both spare magazines wrapped in oilcloth against the damp.'});
  add('bexCistern',[
    {id:'oldCrush',skill:['bigGuns',29],when:c=>c.s.bexCisternAlly&&!c.s.connarLastStandLooted,discovery:'last stand',
      ask:'“A heavy tripod gun was mounted right here — the legs gouged the concrete. What was it aimed at?”',
      simple:'“Look at the deep tripod marks. What were they shooting at?”',
      line:'That locker over there. All that heavy fire aimed at one cornered man just trying to stash a holotape. If it’s still inside, get it to Marta before Security hears it.'}
  ]);
  add('tunnelLurker',[
    {id:'loosen',skill:['traps',35],when:c=>(c.d.ringThrow===1||c.d.drainWait)&&!c.s.griggsPacified&&!c.s.tunnelTrapDisarmed,
      ask:'“Listen to that wire hum — you pulled it too tight to disarm yourself. Share the alcove and I’ll untangle your trap.”',
      simple:'“Wire’s too tight. Let me share the corner and I’ll disarm it.”',minutes:15,set:{griggsPacified:true,tunnelTrapDisarmed:true},
      xp:65,reason:'making the north crates safe for both squatters',
      line:'Deal. You take the crates, I get the dry side every other night. If I turn up a spare blanket, it’s yours too.'},
    {id:'pile',skill:['throwing',38],when:c=>!c.s.griggsPacified&&c.p.caps>=5,roll:['throwing',20],
      ask:'“Five caps says I can toss a bottle cap straight into that old wall pipe from here. If I sink it, you let me pass.”',simple:'“Bet five caps I land this cap in the hole. Then I pass.”',
      xp:42,reason:'winning access to the alcove',set:{griggsPacified:true},cost:1,
      line:'Clean shot! I’ll keep the lucky cap. Go ahead, just stay out of the north crate unless you know how to disarm a tripwire.',
      fail:{cost:5,line:'Bounced right off the rim. Fork over five caps — and it’s still thirty-five if you want me to cut the wire.'}}
  ]);
  add('fitter',[
    {id:'biteBack',skill:['meleeWeapons',47],when:c=>underground(c)&&!c.s.toolIssued&&!c.bag.wrench,
      ask:'“Those are pry marks from the wrong side of a knife blade. Who’s been trying to force your pipe hatch?”',
      simple:'“Someone tried prying this open with a knife. Who?”',set:{gaugeSeen:true},discovery:'return',
      line:'Dr. Lin’s runner, trying to force the drain himself. If you need a real wrench, check where Rico watches the cellar — take the one with the serial number filed off.'},
    {id:'insulate',skill:['energyWeapons',32],when:c=>underground(c)&&c.s.conduitOpened,
      ask:'“That junction uses the same insulated socket as a laser battery pack. You can leave the power live when the water surges.”',
      simple:'“Same plug as a laser gun. Power stays safe in water.”',discovery:'conduit',
      line:'Exactly why I want the bypass switched while it’s hot. Stand in the runoff long enough to see the flap seat and it’ll seal itself without welding.'}
  ]);
  add('walker21',[
    {id:'wrongCradle',skill:['bigGuns',32],when:underground,discovery:'watch',
      ask:'“Look at the east guard tower — those boxy silhouettes are ammo feed-boxes. That gunner has a loader up there with him.”',simple:'“Two guards in the east tower! Look at the big ammo box.”',
      line:'A loader? I spotted the rifleman, missed the second man completely. Hang on — I need to warn our people before they move.',later:'cradle'},
    {id:'slowThrow',skill:['throwing',36],when:c=>underground(c)&&c.d.wrongCradle&&!c.dead('vexStacks','stacksTenements')&&c.p.clockMin+15<c.book.due?.cradle,
      ask:'“Give me a wrapped signal cloth — I can toss a warning straight over the fence without alerting the tower.”',
      simple:'“Let me throw a warning signal over the fence.”',minutes:15,roll:['throwing',38],rep:{stacks:1},
      line:'The cloth dropped right by the far tenement and somebody snatched it up. Good — now they know to wait through two watch rotations.',
      fail:{heat:1,line:'Damn — landed right on the guard captain’s roof. We’ll have to warn them on foot.'}}
  ]);
  news.set('cradle',{where:'stacksTenements',after:120,return:true,unless:c=>c.dead('vexStacks')||c.dead('walker21','processingGate'),
    note:c=>c.d.bareFeet?'The last family has got through safely. Vex points along the high wall ledge where they crept right past the tower.':
      c.d.slowThrow===1?'Vex flashes you two fingers — the families saw your signal and waited out both shifts.':'Vex missed the second lookout in the tower. Someone in the wash house caught a grazed ear.',rep:{}});
  add('prisonerJora',[
    {id:'fall',skill:['unarmed',59],when:waiting,discovery:'cage',
      ask:'“You look like you know how to take a controlled fall. If Barkus sees you collapse and bleed, will he open the cell?”',
      simple:'“Fall down loud and fake hurt. Will the guard come in?”',
      line:'He calls for a stretcher the second he sees blood — hates getting stains on his uniform. Slip me something red to fake it with.'}
  ]);
  function waiting(c){return privateCell(c)&&!c.dead('correctionsGuard','vcDowntown')}
  add('correctionsGuard',[
    {id:'redRag',when:c=>waiting(c)&&(c.d.fall||c.d.barCode)&&c.bag.shot,roll:['firstAid',34],take:{shot:1},
      ask:'“She just cracked her head on the bunk frame — call a stretcher before she bleeds out!” Slip Della your Stimpak.',
      simple:'“She’s bleeding! Open up!” Slip Della your Stimpak.',quest:'cell',xp:90,reason:'calling a stretcher for Della',
      set:{joraFreed:true},apply:c=>{c.api.cell('gate',1);c.api.refresh();},
      line:'Is that blood?! Get that rag off my floor! Send her straight to the Courtyard clinic — and you’re scrubbing that stain.',
      fail:{heat:1,line:'We replaced those bunks with smooth benches last week. Try again when you’ve actually got a medical license.'}}
  ]);
  add('valerieMech',[
    {id:'tapped',skill:['smallGuns',53],when:c=>!c.s.valerieTrust,
      ask:'“Hold on — set that pistol down. The receiver pins don’t line up. Someone sold you a mismatched slide and frame.”',
      simple:'“Wait! That gun’s top and bottom don’t match.”',set:{valerieTrust:true},xp:45,reason:'spotting a switched slide',rep:{vaultCity:1},
      line:'Well, that would have blown up in my hand. Keep quiet until I track down who swapped it. Anyway — what did you bring me?'},
    {id:'kiln',skill:['energyWeapons',39],when:c=>c.s.valerieTrust&&c.bag.smallCell&&!c.s.courtyardAutoDocFixed,
      take:{smallCell:1},minutes:30,discovery:'clinic',
      ask:'“Let me test the Auto-Doc’s relay circuit on your bench for half an hour using one of my small energy cells.”',
      simple:'“Let me test the doctor-machine relay here with my battery.”',
      line:'There’s your problem — the bottom contact’s bent. When you open the clinic Auto-Doc, lift the housing from the back hinge and leave it propped.'}
  ]);
  add('caravanScout',[
    {id:'leftTeam',skill:['bigGuns',36],when:c=>c.s.day>=2&&c.rep('caravan')>=0,
      ask:'“Your wagon’s pulling hard to the left because of that mounted gun. Let me rebalance the gun carriage after supper.”',simple:'“Wagon leans left. Let me balance the big gun.”',
      minutes:90,rep:{caravan:1},bargain:'pay',caps:9,
      line:'Rides dead level now — here’s nine caps for your work. Next time I’m bolting the gun straight down the centerline and everyone eats standing up.'},
    {id:'setPoint',skill:['meleeWeapons',49],stat:['AG',6],when:c=>c.s.day>=2,
      ask:'“Your new guard keeps telegraphing his right side. Want me to spar with him using practice sticks?”',
      simple:'“New guard fights clumsy. Let me train him with a stick.”',minutes:30,rep:{caravan:1},later:'teamWrist',
      line:'Nice work — he finally stopped dropping his guard. He’ll ask you to sign his ledger; he tracks everyone who ever bests him.'}
  ]);
  news.set('teamWrist',{where:'vcSpittoon',after:120,return:true,unless:c=>c.dead('redGambler'),
    note:'Red is nursing a bruised wrist at the bar, trying to blame a practice stick. He’s off caravan watch tonight.'});
  add('cassVisitor',[
    {id:'leftHook',skill:['unarmed',62],when:c=>c.d.teamWrist&&!c.dead('redGambler'),
      ask:'“Look at the bruise on the heel of Red’s hand — he broke a fall, nobody hit him with a stick.”',simple:'“Red fell down. Nobody hit his wrist.”',
      rep:{caravan:1},line:'I believe you. Too bad whoever covers his night shift won’t care — wait, damn it, that’s me.'},
    {id:'brownCase',skill:['smallGuns',43],when:c=>!c.s.bountyWaybill&&!c.s.ridgeDiscovered,
      ask:'“Those shell casings have been out of stock around here for weeks. Who brought them in?”',
      simple:'“Where’d you get those rare bullet shells?”',discovery:'ridge',
      line:'Nobody sold them. I found them in the dirt around a dead freight runner’s boot above the north gate. Sent word for someone to go fetch his waybill.'}
  ]);
  add('ridgeTrailProp',[
    {id:'bearing',when:c=>(c.d.plated||c.d.brownCase)&&!c.s.ridgeTracked,minutes:20,
      ask:'Match the description to the torn boot leather in the dirt and scout the ridge ledge out and back. (20 minutes)',
      simple:'Follow the torn boot tracks along the ridge for twenty minutes.',
      set:{ridgeTracked:true,ridgeDiscovered:true},xp:20,reason:'confirming the approach above the Courtyard',
      line:'The flattened grass ends at a rocky dugout overlooking the main trail — two sets of bootprints and a blind gully behind them.'}
  ]);
  add('pitPromoter',[
    {id:'oldBreak',skill:['unarmed',71],when:c=>!c.s.pitRank,discovery:'fight',
      ask:'“Both fighters in the opening match are wearing identical thumb braces. How often do they switch stances to rig the odds?”',
      simple:'“Both fighters wrap the same thumb? Are they faking?”',
      line:'One of them’s a natural southpaw — good money if you spot the switch before the crowd does. Now move along; my door boys need to eat.'},
    {id:'falseBell',skill:['meleeWeapons',53],when:c=>c.d.oldBreak,rep:{stacks:1},minutes:15,
      ask:'“Look under his hand wrap — that’s a flat knife blade taped to his palm. Stop the match before someone gets gutted.”',
      simple:'“He hid a knife in his wrap! Stop the fight!”',
      line:'I reached right under his tape and pulled out a shiv. You should’ve seen the glare he gave me — acted like I was the cheater.'}
  ]);
  add('redGambler',[
    {id:'stick',skill:['meleeWeapons',46],when:c=>!c.d.teamWrist&&c.p.caps>=3,roll:['meleeWeapons',20],caps:3,
      ask:'“Bet you three caps I can disarm your walking stick cleanly — no blood, no broken glasses.”',
      simple:'“Bet three caps I snatch your stick away.”',
      line:'Keep your three caps. New house rule: no grabbing below the elbow, and stay clear of me when I’ve got a stick.',
      fail:{cost:3,line:'Bar rules say I can brace against the counter. Hand over three caps.'}},
    {id:'chalk',skill:['throwing',39],when:c=>!c.d.stick,minutes:10,
      ask:'“Bet I can flick a stub of chalk clean through that brass ring without touching the rim.”',
      simple:'Flick a piece of chalk straight through the brass ring.',rep:{caravan:1},
      line:'Not bad — you could work the caravan unloading crew. Same trick on a steep ramp, except a miss knocks your teeth out.'}
  ]);
  add('cook',[
    {id:'catchTray',skill:['throwing',31],when:c=>!c.s.chiefServant&&!c.s.raidLedgerDelivered,
      ask:'Help Marta clear the dish line by tossing dried spoons cleanly into the cup for fifteen minutes.',
      simple:'“I’ll help catch the spoons!” (15 minutes)',minutes:15,karma:2,
      line:'Forty spoons and not one hit the floor. You’re the first helper who didn’t fumble. So — looking for honest work, or hiding from someone?'},
    {id:'breadHand',skill:['unarmed',61],when:c=>!c.s.chiefServant&&c.d.catchTray,
      ask:'“Your left hand’s cramping up because you’re gripping the ladle like a club. Loosen your thumb like this.”',simple:'“Don’t squeeze the spoon so hard. Hold it loose like this.”',
      line:'After all these years I forget I’m even clenching it. I’ll try that — be a real shame to lose kitchen duty to somebody with fresher hands.',rep:{stacks:1}}
  ]);
  add('innerGateGuard',[
    {id:'gentle',skill:['unarmed',67],when:c=>!c.s.downtownCleared&&!c.s.passRevoked&&!c.s.citizenshipPassed&&!c.s.vault8ComputerHacked&&!c.bag.downtownPass&&c.rep('vaultCity')>=1,
      ask:'“Need a volunteer who knows how to take a fall for your new guard escort drill? Use me.”',
      simple:'“I’ll play the troublemaker for your guard practice.”',minutes:45,heat:-1,discovery:'escort',
      line:'Good — that finishes the rookie drills. If Stark asks, say you came through for training. Here’s a Day Pass for your trouble.' ,
      set:{downtownCleared:true},give:{downtownPass:1},xp:45,reason:'working Stark’s escort drill'}
  ]);
  add('curtisBar',[
    {id:'cloth',skill:['unarmed',54],when:c=>!c.dead('redGambler')&&!c.d.thumb,
      ask:'“You don’t have to throw a punch to escort a drunk off a barstool. Pay me four caps and I’ll bounce the next loudmouth for an hour.”',
      simple:'“Pay me four caps and I’ll walk the loud drunks outside.”',bargain:'pay',caps:4,minutes:60,roll:['unarmed',20],
      line:'One quiet hour, four caps earned. Easy enough once — now try doing it every night for forty years.',
      fail:{minutes:25,rep:{caravan:-1},line:'Wait — stop! Not him, the guy in the corner! You just bounced the trader who pays for half my liquor!'}}
  ]);
  greetings.push((c,id)=>{
    if(id==='courtyardTrader'&&c.d.weighed)return 'NCR customs knew the exact weapon crates to seal.';
    if(id==='tunnelRunner'&&c.d.oldCrush)return 'Strange how you can remember every pipe in these tunnels and still forget a man’s face.';
    if(id==='redGambler'&&c.d.teamWrist)return 'Counting cards with my good hand tonight — playing on credit.';
    if(id==='bexCistern'&&c.d.rested)return 'Got any more spare nights to split watch with me?';
    if(id==='keeper'&&c.d.polished)return 'I had a quiet word with our left-handed night guard. Better if you steer clear.';
  });
})(window.DistrictLife);
