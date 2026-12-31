'use strict';
// One wagon line, one field officer, one very distant knight. Information
// crosses those boundaries by a runner or by somebody carrying the disk.
(({add,news,greetings})=>{
  const yard='outerCourtyard',ridge='vcPerimeterRidge',town='vcDowntown';
  const noBlood=(c,k)=>!c.s.witnessedMurders?.[k]&&!c.s.factionHostile?.[k]&&!c.s.act1Outcome;
  const trade=c=>noBlood(c,'caravan')&&!c.dead('courtyardTrader',yard)&&!c.dead('caravanMira',yard)&&!c.d.orderedOff;
  const working=c=>trade(c)&&!c.d.lostJob;
  add('courtyardTrader',[
    {id:'forkWork',standing:['caravan',-5,-3],when:working,minutes:180,rep:{caravan:2},
      ask:'“Hand me a pitchfork. I’ll work three hours mucking out the brahmin pens to get back on your good side.”',
      simple:'“Me shovel brahmin pen. We friends again?”',line:'Keep shoveling — and stay on the brahmin’s calm side; the other end kicks without warning.'},
    {id:'firstCover',standing:['caravan',-2,0],when:c=>trade(c)&&!c.s.metLin,minutes:20,rep:{caravan:1},
      ask:'“Your water barrel is leaking off the back of the wagon. Need a hand patching it?” (20 min)',simple:'“Barrel leaking. Me help hold?”',
      line:'Appreciate it. If Dr. Lin asks, tell her we only lost a cup — if her supplier asks, we lost a whole barrel.'},
    {id:'tradeMark',standing:['caravan',1],when:c=>working(c)&&!c.s.bramUnderUnlocked,
      cost:6,set:{bramUnderUnlocked:true},bargain:'service',
      ask:'“Here’s 6 caps for your trouble — let me buy from your under-the-counter stock in broad daylight.”',
      simple:'“Six caps. Show secret box.”',line:'Fair enough — you’re paying for my discretion. What moves in and out of the false bottom is between us.'}
  ]);
  add('caravanScout',[
    {id:'countFair',standing:['caravan',3],when:c=>working(c)&&c.d.hoist&&c.q.lift&&!c.q.freight&&c.q.lift!=='guiltLoad',
      quest:'freight',caps:8,rep:{stacks:2},karma:6,xp:55,reason:'giving the whole crew a cut',bargain:'pay',later:'mealBell',
      ask:'“You trust my figures. Give me 8 caps, pay Mira her share, and buy hot rations for the loading crew.”',
      simple:'“Pay Mira, feed crew, give me eight caps.”',
      line:'Three sacks of cobbles buying lunch for a whole crew — fine by me. Here’s your 8 caps; tell the cook to dish out rations.'},
    {id:'stakeFront',standing:['caravan',6],when:c=>working(c)&&!c.s.caravanUnderUnlocked&&c.s.day>=2,
      minutes:60,set:{caravanUnderUnlocked:true},later:'earShot',
      ask:'“I’ll pull an hour on front watch if you let me trade directly from your private contraband stock.” (1 hour)',
      simple:'“Me guard wagon one hour. Open secret stock.”',line:'Deal. After your watch, you’re cleared for the under-the-wagon stock — no middlemen needed.'},
    {id:'freightLien',when:c=>working(c)&&!c.s.rookBriefed&&!c.s.chiefServant&&c.s.raidLedgerCopied,
      quest:'survey',minutes:20,rep:{caravan:2,ncr:-3},karma:-8,bargain:'pay',caps:11,
      ask:'“For 11 caps I’ll mark all the NCR patrol checkpoints on your route map so your wagons can bypass them.”',
      simple:'“Eleven caps. Me show where NCR guards wait.”',
      line:'Hand me the pencil — we’ll skirt right around them. Here’s 11 caps, and don’t look surprised if the NCR deputy starts asking questions.'}
  ]);
  news.set('mealBell',{where:yard,return:true,after:120,unless:c=>c.dead('caravanMira'),
    note:'The crew cook makes the caravan master wait at the very back of the chow line with a grin.'});
  news.set('earShot',{where:yard,return:true,after:170,unless:c=>c.dead('caravanScout'),
    note:'Someone chalked your servant number onto the caravan wagon axle — you’re recognized as trusted trade.'});
  const bear=c=>noBlood(c,'ncr')&&!c.s.chiefServant&&!c.dead('deputyRook',town);
  add('deputyRook',[
    {id:'bearRefund',standing:['ncr',-5,-3],when:bear,cost:11,minutes:80,rep:{ncr:2},bargain:'debt',
      ask:'“Here’s 11 caps and an 80-minute shift sorting your freight manifests. Will the NCR hear me out again?”',
      simple:'“Pay eleven caps and work. Talk again?”',line:'I’ll note that you settled up voluntarily — makes it a lot easier to smooth things over with Shady Sands.'},
    {id:'bearShoe',standing:['ncr',-2,0],when:c=>bear(c)&&!c.s.rookBriefed,discovery:'dispatch',
      ask:'“Why are you checking the boots of every courier who walks past?”',simple:'“Why look at people’s shoes?”',
      line:'Our Redding mail runner wears a built-up heel for a bad hip, and he’s a full day overdue. Keep an eye out on the northern canyon trail if you head that way.'},
    {id:'bearStamp',standing:['ncr',1],when:c=>bear(c)&&!c.s.murderOutcome&&c.s.murderStage===1&&
      !c.s.murderClues?.doorLog&&c.bag.probateBadge,minutes:30,
      ask:'“Check the NCR’s copy of the inner gate log against Guthrie’s probate badge.” (30 min)',
      simple:'“Check who used this badge at gate?”',xp:30,reason:'checking the night gate against the NCR register',
      apply:c=>{(c.s.murderClues??={}).doorLog=true;},
      line:'Here it is: Aide Pass #04 logged in at 02:15 AM. Good thing we keep a duplicate ledger — even if I’ve been trying to fire the clerk who copies it.'},
    {id:'bearWrit',standing:['ncr',3],when:c=>bear(c)&&!c.s.joraFreed&&!c.s.imprisoned&&!c.dead('prisonerJora',town),
      minutes:40,rep:{vaultCity:-1},later:'callBarkus',
      ask:'“Send an NCR observer down to Corrections to audit any Modoc prisoners — it’ll keep Officer Barkus busy.” (40 min)',
      simple:'“Send NCR man to count jail prisoners.”',line:'My man can be at Corrections within the hour. Let me know if Barkus’s prisoner count magically changes between inspections.'},
    {id:'publicName',standing:['ncr',6],when:c=>bear(c)&&!c.s.rookBriefed&&c.s.bountyWaybill&&c.d.postage,
      set:{rookBriefed:true},rep:{vaultCity:-2},minutes:45,discovery:'vote',
      ask:'“I finished your dead courier’s route for the Republic. Will you speak for me before the Vault City Council?” (45 min)',
      simple:'“Me finished mail route. Speak for me at Council?”',
      line:'You earned it. I’ll put the Republic’s weight behind your case on the Council floor — let’s see how they like hearing it.'},
    {id:'bearRefusal',when:c=>bear(c)&&!c.s.rookBriefed&&c.d.bearShoe&&c.bag.reddingWaybill&&!c.s.bountyWaybill,
      rep:{ncr:-2,stacks:1},quest:'post',bargain:'standing',
      ask:'“The NCR gets this waybill only after the courier’s mother gets her death benefit.”',
      simple:'“Pay dead courier family first. NCR waits.”',line:'You’re making a very public mistake holding up Republic mail, friend. Don’t expect us to forget it.'},
    {id:'openBarrel',when:c=>bear(c)&&c.s.raidLedgerCopied&&!c.s.rookBriefed,quest:'survey',
      rep:{ncr:2,caravan:-2},minutes:45,
      ask:'“Vault City’s acquisition patrols are smuggling captives in caravan wagons. Here are the exact checkpoints to inspect them.” (45 min)',
      simple:'“Bad wagons hide people. Stop them here.”',line:'There are free teamsters riding those wagons too, so when we start stopping them, we’ll finally separate traders from slavers.'}
  ]);
  news.set('callBarkus',{where:town,after:55,unless:c=>c.dead('correctionsGuard')||c.s.joraFreed||c.dead('deputyRook'),
    set:{barkusDistracted:true},note:'An NCR clerk with a clipboard has Officer Barkus tied up inspecting every cell on the block except Della’s.'});
  const order=c=>noBlood(c,'bos')&&!c.dead('haldenBos',ridge);
  const channel=c=>order(c)&&!c.s.haleOutcome&&!c.dead('haleEnclave',ridge);
  add('haldenBos',[
    {id:'slingAway',standing:['bos',-5,-3],when:order,take:{smallCell:1},minutes:50,rep:{bos:2},
      ask:'“Here’s an energy cell and 50 minutes helping crank your field generator. Can we clear the air?”',
      simple:'“Me bring battery and work generator. Friends?”',
      line:'Fair trade — I’ll wipe your name off my watch list. Keep your hands where I can see them and we’re square.'},
    {id:'blindBooth',standing:['bos',-2,0],when:c=>channel(c)&&!c.s.ridgeTracked,
      ask:'“Need a spotter? I’ll watch the low end of the canyon wash for an hour.”',
      simple:'“Me watch low canyon for you.” (1 hour)',minutes:60,rep:{bos:1},set:{ridgeTracked:true},
      line:'Appreciate the extra eyes. Here — I marked the blind spot where McAllister can’t see you from the bunker. Normally we keep that off civilian maps.'},
    {id:'keepNames',standing:['bos',1],when:c=>order(c)&&c.bag.enclaveHolodisk&&!c.s.bosRecognized,
      ask:'“I’ll let you inspect the Enclave patrol disk one page at a time — no copying the civilian names.” (45 min)',
      simple:'“Look one page at a time. No stealing names.”',minutes:45,bargain:'standing',rep:{bos:2},set:{bosRecognized:true},
      xp:75,reason:'allowing a limited inspection of the spool',
      line:'I get the Enclave turret coordinates and you keep your people’s names private. Remind me why we used to fight over this stuff.'},
    {id:'shade',standing:['bos',3],when:c=>channel(c)&&!c.s.relaySilenced,minutes:20,
      ask:'“Draw Corporal McAllister’s attention toward your side of the ridge so I can slip into the bunker.” (20 min)',
      simple:'“Make armor man look away so me sneak in.”',discovery:'relay',
      line:'I’ll glint my scope glass to keep his eyes glued west. Don’t touch the holotape spool with bare hands.'},
    {id:'shield',standing:['bos',6],when:c=>order(c)&&c.bag.enclaveHolodisk&&!c.s.rookGotEnclaveDisk,
      ask:'“Can you make a redacted copy of this Enclave disk for the NCR that blacks out the evacuee names?”',
      simple:'“Make NCR copy without names?”',
      line:'Easy. Personnel names will print out as solid black bars — enough for the NCR to count Enclave patrols without exposing anyone.'},
    {id:'cutMast',when:c=>channel(c)&&!c.s.relaySilenced&&(c.d.seep||c.d.coldSignal||c.d.doubleGlass===1),quest:'lineSide',rep:{bos:-3},
      minutes:20,ask:'“McAllister’s sick and stranded down there — I’m snapping your rangefinder pole before you use him for target practice.”',
      simple:'“Armor man sick! Me break your range stick!”',tone:'bad',
      line:'Go ahead and snap it — the damn pole was bent anyway. Next time I need a reliable spotter I’ll follow the NCR’s lead and hire one.'}
  ]);
  add('relayBeacon',[
    {id:'eyesWest',when:c=>c.d.shade&&channel(c)&&!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&!c.d.cutMast,
      set:{relaySilenced:true},give:{enclaveHolodisk:1},xp:45,reason:'crossing under a friendly lens',
      ask:'Slip through the bunker service door while McAllister watches Torrence, shut down the beacon, and take the holodisk.',
      simple:'Sneak in while armor man looks away. Take disk.',line:'A flash of scope glint pulls McAllister’s eyes west while you shut down the relay and pocket the Enclave holodisk unnoticed.'}
  ]);
  add('deputyRook',[
    {id:'readCopy',when:c=>bear(c)&&c.d.shield&&c.bag.enclaveHolodisk&&!c.s.rookGotEnclaveDisk,
      set:{rookGotEnclaveDisk:true,rookBriefed:true},rep:{ncr:1,bos:1},xp:65,reason:'handing over the censored patrol log',
      ask:'“Here’s a redacted copy of the Enclave patrol log — the names are blacked out, but I’ll swear to its accuracy under oath.”',
      simple:'“No names, just patrol count. Me swear it’s true.”',line:'At least this tells Shady Sands how many power-armor patrols are out there. The cattle barons will complain about the blacked-out names, but I’ll take it.'}
  ]);
  greetings.push((c,k)=>{
    if(k==='deputyRook'&&c.rep('ncr')<=-6)return 'I’ve been ordered to keep my distance from you, servant.';
    if(k==='deputyRook'&&c.rep('ncr')>=6)return 'Pull up a chair — the Republic always has time for a friend.';
    if(k==='haldenBos'&&c.rep('bos')<=-6)return 'Stay right in my sightline and keep your hands still.';
    if(k==='haldenBos'&&c.rep('bos')>=6)return 'Good to see a reliable pair of eyes up on the ridge again.';
    if(k==='caravanScout'&&c.rep('caravan')<=-6)return 'Caps up front with you — even if you’re just browsing.';
    if(k==='caravanScout'&&c.rep('caravan')>=6)return 'Set your pack down if you need a break — my crew’ll watch it.';
    if(k==='caravanMira'&&c.d.mealBell)return 'Wait till you hear this — the caravan master went back for thirds at the crew meal when he thought nobody was looking.';
  });
})(window.DistrictLife);
