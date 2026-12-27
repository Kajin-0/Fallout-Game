'use strict';
// The lies are local until somebody checks a charge or sees the missing
// property. Closing a debt retires that claim, including after a reload.
(({add,news,greetings})=>{
  const yard='outerCourtyard',town='vcDowntown',bar='vcSpittoon';
  const missing=c=>c.s.raidLedgerCopied&&!c.s.sealDelivered&&!c.bag.notarySeal&&!c.s.chiefServant;
  const notSold=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  const retaliation=(w,k,who)=>c=>c.d[k]||c.dead(who,w);
  add('fieldClerk',[
    {id:'deadSeal',crime:'fraud',when:c=>missing(c)&&!c.s.burned?.taggart,
      roll:['speech',18],skill:['speech',43],quest:'impression',heat:1,karma:-5,later:'secondPlate',
      ask:'“I broke it. I was told to come here and stamp my petition before you condemn the die.”',
      simple:'“I broke. Last stamp?”',tone:'bad',
      set:{sealDelivered:true},xp:60,reason:'passing a genuine die off as scrap',apply:c=>c.api.cell('ledger',1),
      line:'One stamp. Be here when I take the die to the pit. You can tell them how it happened.',
      fail:{heat:2,rep:{vaultCity:-1},apply:c=>{(c.s.burned??={}).taggart=true;},
        line:'You couldn’t break a die that size with a truck. Leave before I ask you to try.'}},
    {id:'receiptAsh',when:c=>c.d.deadSeal===1&&!c.d.secondPlate,minutes:20,cost:12,bargain:'debt',
      ask:'“Here’s twelve against the die. Tell them you found the broken bit.”',
      simple:'“Twelve. Forget it.”',line:'Go on home. I’ll put it down to wear and tear. Not sure whose.'}
  ]);
  news.set('secondPlate',{where:yard,return:true,after:160,unless:retaliation(yard,'receiptAsh','fieldClerk'),
    heat:2,rep:{vaultCity:-2},note:'Taggart and two guards take turns trying to break the die. He points at you between blows.'});
  add('dtServant1',[
    {id:'windows',when:notSold,more:true,discovery:'entrance',ask:'“What’s the white spot on your sleeve?”',simple:'“White spot?”',
      line:'Lime. Pipe upstairs burst two nights ago. The guard’s taking money to let in a dry gang. If they ever get up there tell them to shut the little valve first.'}
  ]);
  add('vault8Gate',[
    {id:'rightHand',when:c=>c.d.windows&&c.s.valerieTrust&&!c.s.burned?.vault8Guard&&!c.s.vault8Access&&
      !c.s.vault8ComputerHacked&&!c.s.citizenshipPassed&&!c.s.marshVault8Writ&&!c.bag.vault8Pass,
      crime:'bribe',cost:55,skill:['barter',48],roll:['barter',15],karma:-6,heat:1,later:'chalkGang',
      ask:'“Here’s fifty-five for the dry gang. You can check the tools with Valerie.” Palm the payment.',
      simple:'“Dry hands. Fifty-five.”',tone:'bad',set:{vault8Access:true},xp:55,reason:'getting on the cellar gang',
      line:'Level One. Don’t get clever at the lift. I’ll have an orderly sign you out when you go.',
      fail:{cost:55,heat:2,rep:{vaultCity:-1},apply:c=>{(c.s.burned??={}).vault8Guard=true;},
        line:'That takes care of the bill for the water. Who the hell said anything about you coming in?'}}
  ]);
  news.set('chalkGang',{where:town,return:true,after:240,unless:c=>c.dead('dtServant1'),
    note:'The man with the lime on his sleeve nods at the floor. Water has stopped coming through it.'});
  add('correctionsArmory',[
    {id:'mirrorLock',when:c=>!c.s.correctionsArmoryOpen&&!c.s.jammed?.armory&&!c.bag.cellKey&&
      (c.s.barkusDistracted||c.dead('correctionsGuard',town)),crime:'burglary',skill:['lockpick',46],roll:['lockpick',12],
      minutes:50,later:'brightDust',karma:-4,set:{correctionsArmoryOpen:true},
      ask:'Work on the underside of the evidence drawer while no one is watching. Fifty minutes.',
      simple:'“Nobody looking.” Go underneath.',line:'You can reach your things now. There’s a small bright pile of metal on the floor.',
      fail:{minutes:25,heat:2,apply:c=>{(c.s.jammed??={}).armory=true;},
        line:'You hear the deadbolt slam into its socket. The key should still work.'}}
  ]);
  news.set('brightDust',{where:town,return:true,after:140,unless:c=>c.dead('correctionsGuard'),
    note:'Barkus is comparing the filings by the locker with the fittings on a prisoner’s belt.'});
  add('maintTerminal',[
    {id:'backShelf',when:c=>c.d.blownGlass&&!c.d.fileBite&&!c.s.courtyardAutoDocFixed&&c.s.valerieTrust,
      skill:['sneak',46],roll:['sneak',22],minutes:20,crime:'burglary',karma:-4,
      ask:'Follow the service cable under the parts counter and slip the test relay out of its cradle.',
      simple:'Sneak underneath. Take the relay.',tone:'bad',
      discovery:'clinic',line:'Somebody’s written BRING IT BACK across the fuse in two colors. Lin’s stalled machine takes the same relay.',
      fail:{heat:1,rep:{vaultCity:-1},line:'The mechanic turns around. You come out with a mouthful of wire clippings.'}}
  ]);
  add('rinse',[
    {id:'stolenHeart',when:c=>c.d.backShelf===1&&!c.s.courtyardAutoDocFixed,minutes:55,
      xp:65,reason:'giving the clinic a stolen relay',set:{courtyardAutoDocFixed:true},rep:{followers:1},later:'makeUp',
      ask:'Put Valerie’s good relay in the stalled machine. Fifty-five minutes.',simple:'Put in the stolen part.',
      line:'It draws the needle down, then lets it go again. You can still see the writing through a crack in the case.'}
  ]);
  news.set('makeUp',{where:'vcMaintenance',return:true,after:120,unless:retaliation('vcMaintenance','paidPart','valerieMech'),
    note:'The machine on the floor is open. Valerie is counting down from a hundred. She’s up to a hundred and two.'});
  add('valerieMech',[
    {id:'paidPart',when:c=>c.d.backShelf===1,cost:9,karma:4,bargain:'debt',
      ask:'“I took that relay. Nine for a new one. Keep my name out of it.”',
      simple:'“Your part. Nine. Sorry.”',line:'You could have asked. I make a very good living saying yes.'}
  ]);
  add('caravanMira',[
    {id:'guiltLoad',when:c=>c.d.hoist&&!c.q.lift&&!c.q.freight&&c.s.metBram,crime:'fraud',skill:['speech',38],
      roll:['speech',23],quest:'lift',karma:-6,later:'newWeigh',
      ask:'“Say we weighed it together. Thirty pounds. I’ve done this all my life.”',
      simple:'“Say thirty. We guess.”',tone:'bad',
      line:'I saw you looking at that scale. If we’re wrong I’ll tell him which of us is good at figures.',
      fail:{rep:{caravan:-1},line:'You said thirty before you touched the load. Here. Show me how you did it.'}}
  ]);
  news.set('newWeigh',{where:yard,return:true,after:270,unless:c=>c.dead('caravanMira')||c.dead('caravanScout'),
    heat:1,rep:{caravan:-2},note:'The wagon master wants to know how you managed to use scales that went out on the first caravan.'});
  add('courtyardBountyBoard',[
    {id:'kinPay',when:c=>!c.s.bountyWaybill&&!c.s.burned?.kinPay,take:{reddingWaybill:1},
      crime:'fraud',karma:-15,rep:{caravan:-1},roll:['speech',15],set:{bountyWaybill:true},xp:40,
      reason:'signing for the runner’s death benefit',caps:91,bargain:'pay',later:'realKin',
      ask:'“I’m the dead man’s cousin. Count in the six for burial.” Sign for $91.',simple:'“Family. Pay for hole too.”',tone:'bad',
      line:'The clerk gives you your six in small change. “Two shovels. We require you to bring the shovels back.”',
      fail:{heat:1,apply:c=>{(c.s.burned??={}).kinPay=true;},
        line:'What was his name? Go and find it before we call him down here.'}}
  ]);
  news.set('realKin',{where:yard,return:true,after:180,unless:c=>c.dead('fieldClerk'),
    rep:{ncr:-3,caravan:-2},heat:2,note:'A neatly dressed little man is asking at the bounty board when his brother went into the ground.'});
  // The locked tip box shares the top shelf, not the proprietor's pockets.
  add('nixonDollShelf',[
    {id:'tillSpring',when:c=>c.s.metCurtis&&!c.dead('curtisBar',bar),crime:'burglary',
      skill:['lockpick',39],roll:['lockpick',19],minutes:10,caps:9,karma:-4,later:'shortTill',
      ask:'Pick the little iron box behind the doll while Curtis changes a barrel.',
      simple:'Open tip box. Take what’s in it.',tone:'bad',
      line:'Nine caps in a heap of salt. One has a thumb mark on it. Behind you someone asks why a beer takes ten minutes.',
      fail:{heat:1,minutes:10,rep:{caravan:-1},
        line:'The box has a bell. The bartender has your number. You still have your fingers.'}}
  ]);
  news.set('shortTill',{where:bar,return:true,after:75,unless:c=>c.d.paidSalt||c.dead('curtisBar'),
    note:'Curtis is docking the boy’s pay. The boy puts nine caps in the till, one by one.'});
  add('curtisBar',[
    {id:'paidSalt',when:c=>c.d.tillSpring===1&&!c.d.shortTill,cost:9,karma:3,bargain:'debt',
      ask:'“The boy’s good. I took it.” Give back the nine before they count up.',
      simple:'“My fault.” Return nine.',line:'There’s a man who’s worked behind a bar. All right. I won’t tell him either.'},
    {id:'payTongue',when:c=>!c.d.thirstPaid&&!c.s.cassDrinkShared&&!c.dead('cassVisitor',bar),
      crime:'fraud',roll:['barter',24],give:{whiskey:1},heat:1,karma:-4,later:'overTap',
      ask:'“She said put one on her father’s account. The good stuff.” Point at Cass.',
      simple:'“Dad pays.” Point to the girl.',tone:'bad',
      line:'He slides you a bottle. “You tell her I want the empty back, same as always.”',
      fail:{rep:{caravan:-1},line:'Last time her father ran a tab he owned the place.'}},
    {id:'thirstPaid',when:c=>c.d.payTongue===1&&!c.d.overTap,cost:20,karma:4,heat:-1,
      ask:'“I was kidding about the account.” Pay twenty for the bottle.',simple:'Pay the whole twenty.',
      line:'You know who else is funny? Her. Go on, try it on her sometime.'}
  ]);
  news.set('overTap',{where:bar,return:true,after:60,unless:retaliation(bar,'thirstPaid','cassVisitor'),
    rep:{caravan:-2},note:'Cass stops reading the bar bill long enough to make sure you see her holding it.'});
  add('drTroy',[
    {id:'glassFraud',when:c=>c.d.strapVial&&!c.d.fileBite&&!c.s.vault8ImplantDone&&!['blackmailed','exposed'].includes(c.s.chemDilemma),
      crime:'fraud',quest:'sample',roll:['science',18],karma:-5,rep:{vaultCity:1,followers:-2},caps:11,bargain:'pay',
      ask:'“I tested the sample. Clean steel. Eleven for the inspection.” Pocket the blue tube.',
      simple:'“Test good. Eleven.”',tone:'bad',later:'nurseBack',
      line:'You charge less than the last man. He retired at thirty-five. Had to. He went blind.',
      fail:{heat:2,line:'You forgot the cap. Do you always put a full sample in your pocket upside down?'}}
  ]);
  news.set('nurseBack',{where:'vcVault8',return:true,after:160,unless:c=>c.dead('citizenPhyllis'),
    rep:{vaultCity:-2},note:'Phyllis has the original slide. She’s moved your name into a column headed SECOND OPINION.'});
  add('pitPromoter',[
    {id:'jockey',when:c=>c.d.talkOdds&&!c.s.pitChampBonus,take:{jet:1},crime:'contraband',rep:{followers:-1},
      karma:-8,heat:2,set:{caravanUnderUnlocked:true},later:'quitCard',
      ask:'“For your man. I want a look under the master’s second tarp.” Slip him the Jet.',
      simple:'“Jet. Show me what’s under.”',tone:'bad',
      line:'Take the side with the dirty boots. Come back through the other end. Don’t let me catch you putting any money on my boy.'}
  ]);
  news.set('quitCard',{where:bar,return:true,after:120,unless:c=>c.dead('pitPromoter'),
    note:'Knuckles has put his thumb through the card where the favorite’s name used to be.'});
  add('fieldClerk',[
    {id:'nameLoader',when:c=>c.q.freight==='payPave'&&!c.dead('caravanMira',yard)&&!c.d.lostJob,
      crime:'betrayal',karma:-22,heat:-2,rep:{vaultCity:2},later:'orderedOff',
      ask:'“Want to find the paving? The woman on the wagon took it. Put me down for helping.”',
      simple:'“Mira did it. I helped you.”',tone:'bad',bargain:'standing',
      line:'“You’ll see it on your record.” He takes off a sleeve protector and heads out to the yard.'}
  ]);
  news.set('orderedOff',{where:yard,return:true,after:90,unless:c=>c.dead('caravanMira'),rep:{caravan:-4,stacks:-2},
    note:'Mira’s tools are tied up in a bundle. You recognize the string from Taggart’s desk.'});
  add('correctionsGuard',[
    {id:'informCot',when:c=>c.d.cot&&!c.s.joraFreed&&!c.dead('followersMedic',yard)&&!c.dead('prisonerJora',town),
      crime:'betrayal',karma:-26,rep:{vaultCity:2},later:'lockedDoor',heat:-1,
      ask:'“The doctor outside has a litter ready for Della. Tell your boss I warned you.”',tone:'bad',
      simple:'“Lin wants Della. Stop her.”',line:'I’ll send you a man for a statement. You can give her the cot. She’ll be needing a place to lie down.'}
  ]);
  news.set('lockedDoor',{where:yard,return:true,after:90,rep:{followers:-4},unless:c=>c.dead('followersMedic'),
    note:'Two men in uniform leave the clinic by the back. Lin’s head comes up when she hears your voice.'});
  greetings.push((c,id)=>{
    if(id==='curtisBar'&&c.d.tillSpring===-1)return 'Two hands on the bar where I can count them.';
    if(id==='curtisBar'&&c.d.shortTill)return 'Can you believe it? His third day here and already I have to find another boy.';
    if(id==='cassVisitor'&&c.d.overTap)return 'He’ll spot you a bottle. I’ll spot you a mile away.';
    if(id==='caravanMira'&&c.d.orderedOff)return 'No. I’ve got enough help.';
    if(id==='followersMedic'&&c.d.lockedDoor)return 'They knew what time I told you to bring her. I hope you got something for it.';
    if(id==='citizenPhyllis'&&c.d.nurseBack)return 'I keep two of everything now.';
  });
})(window.DistrictLife);
