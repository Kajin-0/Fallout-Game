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
      ask:'“Give me a fork. Three hours in the pens to get back on your good side.”',
      simple:'“I shovel. We square?”',line:'Keep shoveling. That’s his good side too. Other one doesn’t give much warning.'},
    {id:'firstCover',standing:['caravan',-2,0],when:c=>trade(c)&&!c.s.metLin,minutes:20,rep:{caravan:1},
      ask:'“You’re losing water off the tailboard. Want a hand?”',simple:'“Big leak. Hold it?”',
      line:'Thanks. When Lin asks, we lost a cup. If the man paying her asks, we lost a barrel.'},
    {id:'tradeMark',standing:['caravan',1],when:c=>working(c)&&!c.s.bramUnderUnlocked,
      cost:6,set:{bramUnderUnlocked:true},bargain:'service',
      ask:'“Six to stand watch. I want the false bottom open in daylight when I get back.”',
      simple:'“Six. Open other box.”',line:'You’re buying my time. What goes in and out of that box while I’m looking the other way is your business.'}
  ]);
  add('caravanScout',[
    {id:'countFair',standing:['caravan',3],when:c=>working(c)&&c.d.hoist&&c.q.lift&&!c.q.freight&&c.q.lift!=='guiltLoad',
      quest:'freight',caps:8,rep:{stacks:2},karma:6,xp:55,reason:'giving the whole crew a cut',bargain:'pay',later:'mealBell',
      ask:'“You trust my weights. Put eight on my end. Pay Mira and feed the people who loaded it.”',
      simple:'“Pay her. Feed them. Eight for me.”',
      line:'Three sacks is a hell of a lot of lunch. Dinner for the crew. Not for me, thank you. I’m a little off my feed.'},
    {id:'stakeFront',standing:['caravan',6],when:c=>working(c)&&!c.s.caravanUnderUnlocked&&c.s.day>=2,
      minutes:60,set:{caravanUnderUnlocked:true},later:'earShot',
      ask:'“I’ll stand the front watch if your axle man will deal with me direct.” One hour.',
      simple:'“I stand watch. Open both boxes.”',line:'He’ll deal direct. Tell him it’s you. No, don’t tell him. He already knows.'},
    {id:'freightLien',when:c=>working(c)&&!c.s.rookBriefed&&!c.s.chiefServant&&c.s.raidLedgerCopied,
      quest:'survey',minutes:20,rep:{caravan:2,ncr:-3},karma:-8,bargain:'pay',caps:11,
      ask:'“I’ll identify the NCR checkpoints for eleven. You deal with the Commissioner.”',
      simple:'“Bear stops here. Eleven.”',
      line:'Hand me the pencil. We’ll go around. Next time a man in a tan hat says he’s short a watch, don’t look at me.'}
  ]);
  news.set('mealBell',{where:yard,return:true,after:120,unless:c=>c.dead('caravanMira'),
    note:'The woman holding the ladle makes the master take a place at the back of the line.'});
  news.set('earShot',{where:yard,return:true,after:170,unless:c=>c.dead('caravanScout'),
    note:'There’s a fresh chalk line on the axle. Someone has drawn your number in it.'});
  const bear=c=>noBlood(c,'ncr')&&!c.s.chiefServant&&!c.dead('deputyRook',town);
  add('deputyRook',[
    {id:'bearRefund',standing:['ncr',-5,-3],when:bear,cost:11,minutes:80,rep:{ncr:2},bargain:'debt',
      ask:'“Eleven and a shift on the freight list. Can I get a hearing?”',
      simple:'“Pay. Work. Talk?”',line:'I can tell the freight men you came in of your own accord. Try to make that sound like a good thing.'},
    {id:'bearShoe',standing:['ncr',-2,0],when:c=>bear(c)&&!c.s.rookBriefed,discovery:'dispatch',
      ask:'“Why are you checking the soles of the men going by?”',simple:'“Bear likes feet?”',
      line:'Mail runner’s got one lifted heel. Bad hip. He’s a day late. Check the north trail, if you’re on your way back to the yard.'},
    {id:'bearStamp',standing:['ncr',1],when:c=>bear(c)&&!c.s.murderOutcome&&c.s.murderStage===1&&
      !c.s.murderClues?.doorLog&&c.bag.probateBadge,minutes:30,
      ask:'“Get me the Commissioners’ copy of the gate log. Here’s the dead man’s badge.”',
      simple:'“Who took badge in?”',xp:30,reason:'checking the night gate against the NCR register',
      apply:c=>{(c.s.murderClues??={}).doorLog=true;},
      line:'Aide 04. Entered at two fifteen. We pay a man to write it down twice. I’ve been trying to get him fired.'},
    {id:'bearWrit',standing:['ncr',3],when:c=>bear(c)&&!c.s.joraFreed&&!c.s.imprisoned&&!c.dead('prisonerJora',town),
      minutes:40,rep:{vaultCity:-1},later:'callBarkus',
      ask:'“Send a man down to Corrections to count the prisoners with Modoc addresses.”',
      simple:'“Count Modoc people. Now.”',line:'He can be there inside an hour. Do me a favor. When he counts them the second time, tell me if he gets the same number.'},
    {id:'publicName',standing:['ncr',6],when:c=>bear(c)&&!c.s.rookBriefed&&c.s.bountyWaybill&&c.d.postage,
      set:{rookBriefed:true},rep:{vaultCity:-2},minutes:45,discovery:'vote',
      ask:'“I finished a dead man’s route for the Republic. Will you put my case before the Council?”',
      simple:'“I took mail home. You get me out?”',
      line:'I’ll speak. They’ll hear me. After that you’d better hope they like the sound of their own voices.'},
    {id:'bearRefusal',when:c=>bear(c)&&!c.s.rookBriefed&&c.d.bearShoe&&c.bag.reddingWaybill&&!c.s.bountyWaybill,
      rep:{ncr:-2,stacks:1},quest:'post',bargain:'standing',
      ask:'“Your office gets its waybill when the mother gets her money. Tell that to the line outside.”',
      simple:'“Family first. Bear waits.”',line:'You’re making a mistake. A very public mistake. I can tell you who your audience will be in the morning.'},
    {id:'openBarrel',when:c=>bear(c)&&c.s.raidLedgerCopied&&!c.s.rookBriefed,quest:'survey',
      rep:{ncr:2,caravan:-2},minutes:45,
      ask:'“The same wagons carry the same people both ways. Here’s where to inspect them.”',
      simple:'“Stop wagons here.”',line:'You know there’s free men on those wagons too. The day I stop them I get to find out which is which.'}
  ]);
  news.set('callBarkus',{where:town,after:55,unless:c=>c.dead('correctionsGuard')||c.s.joraFreed||c.dead('deputyRook'),
    set:{barkusDistracted:true},note:'A man with a tan hat and a pencil has Barkus opening every cell on the block except Della’s.'});
  const order=c=>noBlood(c,'bos')&&!c.dead('haldenBos',ridge);
  const channel=c=>order(c)&&!c.s.haleOutcome&&!c.dead('haleEnclave',ridge);
  add('haldenBos',[
    {id:'slingAway',standing:['bos',-5,-3],when:order,take:{smallCell:1},minutes:50,rep:{bos:2},
      ask:'“One cell and a turn on your generator. Do I get my name off that board?”',
      simple:'“I turn handle. Bring cell. Good?”',
      line:'You can have the board. I know your face. You may pass as long as I can still see it.'},
    {id:'blindBooth',standing:['bos',-2,0],when:c=>channel(c)&&!c.s.ridgeTracked,
      ask:'“What do you need watched?” Take the low end of the wash. One hour.',
      simple:'“I watch there.”',minutes:60,rep:{bos:1},set:{ridgeTracked:true},
      line:'Here’s where he can’t see you. We normally take that out of the drawing we give civilians.'},
    {id:'keepNames',standing:['bos',1],when:c=>order(c)&&c.bag.enclaveHolodisk&&!c.s.bosRecognized,
      ask:'“I’ll show you one page at a time. The rest stays shut.”',
      simple:'“No names. Page at a time.”',minutes:45,bargain:'standing',rep:{bos:2},set:{bosRecognized:true},
      xp:75,reason:'allowing a limited inspection of the spool',
      line:'I get the turret positions. You keep your secrets. Remind me why we used to shoot people for this.'},
    {id:'shade',standing:['bos',3],when:c=>channel(c)&&!c.s.relaySilenced,minutes:20,
      ask:'“Make him watch your side for a while. I’ll take the other.”',
      simple:'“Make him turn.”',discovery:'relay',
      line:'I’ll keep his eyes on the glass for you. Don’t touch the spool with your bare hands.'},
    {id:'shield',standing:['bos',6],when:c=>order(c)&&c.bag.enclaveHolodisk&&!c.s.rookGotEnclaveDisk,
      ask:'“How much of this could I show to the Republic without giving them the people?”',
      simple:'“Bear gets names?”',
      line:'I’ll make you a copy. Personnel codes come out as little black squares. They’ll still be able to count us.'},
    {id:'cutMast',when:c=>channel(c)&&!c.s.relaySilenced&&(c.d.seep||c.d.coldSignal||c.d.doubleGlass===1),quest:'lineSide',rep:{bos:-3},
      minutes:20,ask:'“That’s a sick man down there. I’ll break your range pole before you use him for practice.”',
      simple:'“I break stick before you hurt him.”',tone:'bad',
      line:'Break it. The damned thing’s bent anyway. Next time I need a witness I’ll take a lesson from the Republic and buy one.'}
  ]);
  add('relayBeacon',[
    {id:'eyesWest',when:c=>c.d.shade&&channel(c)&&!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&!c.d.cutMast,
      set:{relaySilenced:true},give:{enclaveHolodisk:1},xp:45,reason:'crossing under a friendly lens',
      ask:'Open the service door while the corporal watches Torrence. Turn off the set and take the disk.',
      simple:'“Look there.” Take disk.',line:'A bright spot dances on the other side of the bunker. Nobody looks round when the door swings shut.'}
  ]);
  add('deputyRook',[
    {id:'readCopy',when:c=>bear(c)&&c.d.shield&&c.bag.enclaveHolodisk&&!c.s.rookGotEnclaveDisk,
      set:{rookGotEnclaveDisk:true,rookBriefed:true},rep:{ncr:1,bos:1},xp:65,reason:'handing over the censored patrol log',
      ask:'“Redacted. I’ll stand to the rest under oath.” Give him the copy.',
      simple:'“No names. My word.”',line:'I can tell how many. The ranchers will ask me who. I’ll have to tell them you won’t say.'}
  ]);
  greetings.push((c,k)=>{
    if(k==='deputyRook'&&c.rep('ncr')<=-6)return 'I was told not to see you. I expect to be told again.';
    if(k==='deputyRook'&&c.rep('ncr')>=6)return 'Pull up a chair. I can give you all the time in the world until lunch.';
    if(k==='haldenBos'&&c.rep('bos')<=-6)return 'Stay in the glass. No sudden movements.';
    if(k==='haldenBos'&&c.rep('bos')>=6)return 'Good to have a second pair of eyes again.';
    if(k==='caravanScout'&&c.rep('caravan')<=-6)return 'Pay up front. Even if you’re just looking.';
    if(k==='caravanScout'&&c.rep('caravan')>=6)return 'Set your load down. I’ll watch it.';
    if(k==='caravanMira'&&c.d.mealBell)return 'He came back for thirds when nobody was looking.';
  });
})(window.DistrictLife);
