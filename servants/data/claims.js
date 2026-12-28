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
      ask:'“I accidentally cracked the official notary stamp die. They told me to stamp my petition here before you condemn it.”',
      simple:'“Me broke stamp. One last stamp?”',tone:'bad',
      set:{sealDelivered:true},xp:60,reason:'passing a genuine die off as scrap',apply:c=>c.api.cell('ledger',1),
      line:'Fine — one last impression. Be here when I haul the die to the scrap pit so you can explain how you broke it.',
      fail:{heat:2,rep:{vaultCity:-1},apply:c=>{(c.s.burned??={}).taggart=true;},
        line:'You couldn’t crack a bronze notary die like that with a freight truck. Get out before I call Security.'}},
    {id:'receiptAsh',when:c=>c.d.deadSeal===1&&!c.d.secondPlate,minutes:20,cost:12,bargain:'debt',
      ask:'“Here’s 12 caps to cover the notary die. Just write it off as damaged.”',
      simple:'“Twelve caps. Forget broken stamp.”',line:'Fine, get lost. I’ll log it under normal wear and tear.'}
  ]);
  news.set('secondPlate',{where:yard,return:true,after:160,unless:retaliation(yard,'receiptAsh','fieldClerk'),
    heat:2,rep:{vaultCity:-2},note:'Clerk Taggart and two guards are hammering on the notary die to test your story. He glares right at you.'});
  add('dtServant1',[
    {id:'windows',when:notSold,more:true,discovery:'entrance',ask:'“What’s that white chalky stain on your sleeve?”',simple:'“What white stuff on shirt?”',
      line:'Plaster and lime. A water pipe burst inside Vault 8 two nights ago, and the Vault gate guard has been taking bribes to let outside repair hands slip in. Just shut the small valve first if you go in there.'}
  ]);
  add('vault8Gate',[
    {id:'rightHand',when:c=>c.d.windows&&c.s.valerieTrust&&!c.s.burned?.vault8Guard&&!c.s.vault8Access&&
      !c.s.vault8ComputerHacked&&!c.s.citizenshipPassed&&!c.s.marshVault8Writ&&!c.bag.vault8Pass,
      crime:'bribe',cost:55,skill:['barter',48],roll:['barter',15],karma:-6,heat:1,later:'chalkGang',
      ask:'“Here’s 55 caps to join the pipe-repair crew inside Vault 8. Valerie can vouch for my tools.”',
      simple:'“Fifty-five caps. Me fix pipe inside.”',tone:'bad',set:{vault8Access:true},xp:55,reason:'getting on the cellar gang',
      line:'Level One only, and stay away from the lower lift. I’ll have an orderly sign you out when you’re done.',
      fail:{cost:55,heat:2,rep:{vaultCity:-1},apply:c=>{(c.s.burned??={}).vault8Guard=true;},
        line:'Thanks for the 55-cap fine toward pipe repairs. Now who the hell told you that buys entry into Vault 8?'}}
  ]);
  news.set('chalkGang',{where:town,return:true,after:240,unless:c=>c.dead('dtServant1'),
    note:'The Downtown servant with lime on his sleeve gives you a quiet nod — the Vault 8 pipe leak has stopped.'});
  add('correctionsArmory',[
    {id:'mirrorLock',when:c=>!c.s.correctionsArmoryOpen&&!c.s.jammed?.armory&&!c.bag.cellKey&&
      (c.s.barkusDistracted||c.dead('correctionsGuard',town)),crime:'burglary',skill:['lockpick',46],roll:['lockpick',12],
      minutes:50,later:'brightDust',karma:-4,set:{correctionsArmoryOpen:true},
      ask:'Pick the latch from underneath the evidence locker while nobody is watching. (50 min)',
      simple:'“Nobody looking.” Pick under locker.',line:'The underside panel pops open and you can reach the confiscated gear inside — leaving a faint scatter of metal filings on the floor.',
      fail:{minutes:25,heat:2,apply:c=>{(c.s.jammed??={}).armory=true;},
        line:'The deadbolt snaps shut into lockout. Only the cell key will open it now.'}}
  ]);
  news.set('brightDust',{where:town,return:true,after:140,unless:c=>c.dead('correctionsGuard'),
    note:'Officer Barkus is crouched by the evidence locker, inspecting fresh metal filings on the floor.'});
  add('maintTerminal',[
    {id:'backShelf',when:c=>c.d.blownGlass&&!c.d.fileBite&&!c.s.courtyardAutoDocFixed&&c.s.valerieTrust,
      skill:['sneak',46],roll:['sneak',22],minutes:20,crime:'burglary',karma:-4,
      ask:'Reach under Valerie’s parts counter and steal her spare test relay for the Courtyard Auto-Doc. (20 min)',
      simple:'Sneak under desk and take Auto-Doc part.',tone:'bad',
      discovery:'clinic',line:'You pull the relay free — Valerie scrawled “BRING IT BACK” across the casing in bright ink. It’s an exact fit for Dr. Lin’s stalled Auto-Doc.',
      fail:{heat:1,rep:{vaultCity:-1},line:'Valerie turns around right as your fingers touch the cradle. You duck out empty-handed.'}}
  ]);
  add('rinse',[
    {id:'stolenHeart',when:c=>c.d.backShelf===1&&!c.s.courtyardAutoDocFixed,minutes:55,
      xp:65,reason:'giving the clinic a stolen relay',set:{courtyardAutoDocFixed:true},rep:{followers:1},later:'makeUp',
      ask:'Install Valerie’s stolen relay into the stalled Courtyard Auto-Doc. (55 min)',simple:'Put stolen part in doctor machine.',
      line:'The Auto-Doc hums back to life and its pressure needle steadies — though you can still see Valerie’s writing through the vent.'}
  ]);
  news.set('makeUp',{where:'vcMaintenance',return:true,after:120,unless:retaliation('vcMaintenance','paidPart','valerieMech'),
    note:'Valerie’s test bench is torn open and she looks furious — she noticed her spare relay is missing.'});
  add('valerieMech',[
    {id:'paidPart',when:c=>c.d.backShelf===1,cost:9,karma:4,bargain:'debt',
      ask:'“I’m the one who took your test relay. Here’s 9 caps for a replacement — keep my name out of it.”',
      simple:'“Me took part. Here nine caps. Sorry.”',line:'Next time just ask! Selling parts is literally how I make a living.'}
  ]);
  add('caravanMira',[
    {id:'guiltLoad',when:c=>c.d.hoist&&!c.q.lift&&!c.q.freight&&c.s.metBram,crime:'fraud',skill:['speech',38],
      roll:['speech',23],quest:'lift',karma:-6,later:'newWeigh',
      ask:'“Just tell the caravan master we weighed the extra sacks at 30 pounds — I know freight weights.”',
      simple:'“Say thirty pounds. Guess it.”',tone:'bad',
      line:'Alright, I’ll vouch for 30 pounds — but if the master checks and we’re wrong, I’m telling him whose idea it was.',
      fail:{rep:{caravan:-1},line:'You called out thirty pounds without even lifting a sack. Nice try.'}}
  ]);
  news.set('newWeigh',{where:yard,return:true,after:270,unless:c=>c.dead('caravanMira')||c.dead('caravanScout'),
    heat:1,rep:{caravan:-2},note:'The caravan master is fuming — the yard scales left with the first wagon, so he knows you faked the weight.'});
  add('courtyardBountyBoard',[
    {id:'kinPay',when:c=>!c.s.bountyWaybill&&!c.s.burned?.kinPay,take:{reddingWaybill:1},
      crime:'fraud',karma:-15,rep:{caravan:-1},roll:['speech',15],set:{bountyWaybill:true},xp:40,
      reason:'signing for the runner’s death benefit',caps:91,bargain:'pay',later:'realKin',
      ask:'“I’m the dead courier’s cousin — add the 6-cap burial allowance too.” Sign for 91 caps.',simple:'“Me family. Pay burial money too.”',tone:'bad',
      line:'The bounty clerk counts out 91 caps, including the burial allowance. “Sign here — and if you borrow shovels, bring them back.”',
      fail:{heat:1,apply:c=>{(c.s.burned??={}).kinPay=true;},
        line:'Oh yeah? What was his first name? Thought so — get out of here before I call a guard.'}}
  ]);
  news.set('realKin',{where:yard,return:true,after:180,unless:c=>c.dead('fieldClerk'),
    rep:{ncr:-3,caravan:-2},heat:2,note:'A grieving man matching the dead courier’s build is at the bounty board asking who claimed his brother’s death benefit.'});
  // The locked tip box shares the top shelf, not the proprietor's pockets.
  add('nixonDollShelf',[
    {id:'tillSpring',when:c=>c.s.metCurtis&&!c.dead('curtisBar',bar),crime:'burglary',
      skill:['lockpick',39],roll:['lockpick',19],minutes:10,caps:9,karma:-4,later:'shortTill',
      ask:'Pick the locked iron tip box behind the Nixon doll while Curtis changes a keg.',
      simple:'Open tip box and take caps.',tone:'bad',
      line:'You pocket 9 caps from the tip box just as someone down the bar yells to ask why a beer is taking ten minutes.',
      fail:{heat:1,minutes:10,rep:{caravan:-1},
        line:'A tiny bell rattles inside the lid and Curtis glares straight at you. You pull your hands back empty.'}}
  ]);
  news.set('shortTill',{where:bar,return:true,after:75,unless:c=>c.d.paidSalt||c.dead('curtisBar'),
    note:'Curtis is blaming his bar-back for the short tip box and docking 9 caps out of the kid’s pay.'});
  add('curtisBar',[
    {id:'paidSalt',when:c=>c.d.tillSpring===1&&!c.d.shortTill,cost:9,karma:3,bargain:'debt',
      ask:'“Don’t blame the kid — I took the 9 caps from the tip box. Here it is back.”',
      simple:'“Me took tip money. Here nine caps back.”',line:'At least you’ve got a conscience. Alright, I won’t tell the kid or the guards.'},
    {id:'payTongue',when:c=>!c.d.thirstPaid&&!c.s.cassDrinkShared&&!c.dead('cassVisitor',bar),
      crime:'fraud',roll:['barter',24],give:{whiskey:1},heat:1,karma:-4,later:'overTap',
      ask:'“Cass said to put a bottle of the good whiskey on her father’s tab.”',
      simple:'“Put whiskey on Cass dad’s tab.”',tone:'bad',
      line:'Curtis slides a bottle across the bar. “Tell Cassidy I want the empty bottle back like always.”',
      fail:{rep:{caravan:-1},line:'Nice try — last time Cassidy ran a tab here, he owned the bar.'}},
    {id:'thirstPaid',when:c=>c.d.payTongue===1&&!c.d.overTap,cost:20,karma:4,heat:-1,
      ask:'“I was joking about Cass’s tab — here’s the full 20 caps for the whiskey.”',simple:'Pay twenty caps for bottle.',
      line:'Smart move. You don’t want to find out what Cass does to people who stiff her tab.'}
  ]);
  news.set('overTap',{where:bar,return:true,after:60,unless:retaliation(bar,'thirstPaid','cassVisitor'),
    rep:{caravan:-2},note:'Cass is staring at her bar tab — and shoots you a razor-sharp look from across The Spittoon.'});
  add('drTroy',[
    {id:'glassFraud',when:c=>c.d.strapVial&&!c.d.fileBite&&!c.s.vault8ImplantDone&&!['blackmailed','exposed'].includes(c.s.chemDilemma),
      crime:'fraud',quest:'sample',roll:['science',18],karma:-5,rep:{vaultCity:1,followers:-2},caps:11,bargain:'pay',
      ask:'“I already ran a lab test on the coolant sample — clean steel. That’ll be 11 caps.” Pocket the vial.',
      simple:'“Sample tested good. Give eleven caps.”',tone:'bad',later:'nurseBack',
      line:'Cheap rate — our last lab tech charged double before he went blind at thirty-five. Here’s your 11 caps.',
      fail:{heat:2,line:'You didn’t even cap the vial before stuffing it in your pocket. Get out of my medical bay.'}}
  ]);
  news.set('nurseBack',{where:'vcVault8',return:true,after:160,unless:c=>c.dead('citizenPhyllis'),
    rep:{vaultCity:-2},note:'Phyllis checked the original sample slide and moved your name to a list labeled “SECOND OPINION.”'});
  add('pitPromoter',[
    {id:'jockey',when:c=>c.d.talkOdds&&!c.s.pitChampBonus,take:{jet:1},crime:'contraband',rep:{followers:-1},
      karma:-8,heat:2,set:{caravanUnderUnlocked:true},later:'quitCard',
      ask:'“Here’s some Jet for your fighter — in exchange, introduce me to the caravan master’s black-market stash.”',
      simple:'“Trade Jet for secret caravan shop.”',tone:'bad',
      line:'Deal. Go round the dirty side of the caravan wagon and knock twice — and don’t let me catch you betting against my fighter.'}
  ]);
  news.set('quitCard',{where:bar,return:true,after:120,unless:c=>c.dead('pitPromoter'),
    note:'Knuckles crossed his star fighter right off the pit board after that Jet dose went sideways.'});
  add('fieldClerk',[
    {id:'nameLoader',when:c=>c.q.freight==='payPave'&&!c.dead('caravanMira',yard)&&!c.d.lostJob,
      crime:'betrayal',karma:-22,heat:-2,rep:{vaultCity:2},later:'orderedOff',
      ask:'“Want to know who dumped Vault City paving stones in The Stacks? It was Mira from the caravan. Put my name down for reporting it.”',
      simple:'“Mira took city stones. Me told you.”',tone:'bad',bargain:'standing',
      line:'“I’ll note your cooperation on your servant file.” Taggart pulls off his sleeve protectors and heads straight for the wagon.'}
  ]);
  news.set('orderedOff',{where:yard,return:true,after:90,unless:c=>c.dead('caravanMira'),rep:{caravan:-4,stacks:-2},
    note:'Mira’s tools are packed up in a bundle tied with Taggart’s official office twine. She’s been kicked off the yard.'});
  add('correctionsGuard',[
    {id:'informCot',when:c=>c.d.cot&&!c.s.joraFreed&&!c.dead('followersMedic',yard)&&!c.dead('prisonerJora',town),
      crime:'betrayal',karma:-26,rep:{vaultCity:2},later:'lockedDoor',heat:-1,
      ask:'“Dr. Lin at the Courtyard clinic is planning to smuggle prisoner Della out on a stretcher. Thought Security should know.”',tone:'bad',
      simple:'“Clinic doctor wants sneak Della out.”',line:'Appreciate the tip, servant. I’ll send a detail over to Lin’s clinic — sounds like she’ll be needing that cot herself.'}
  ]);
  news.set('lockedDoor',{where:yard,return:true,after:90,rep:{followers:-4},unless:c=>c.dead('followersMedic'),
    note:'Two Vault City guards walk out the back of the Followers clinic. Dr. Lin stares coldly at you the moment she hears your voice.'});
  greetings.push((c,id)=>{
    if(id==='curtisBar'&&c.d.tillSpring===-1)return 'Keep both hands on the bar where I can see them.';
    if(id==='curtisBar'&&c.d.shortTill)return 'Can you believe it? Three days on the job and I have to hire a new bar-back because the tip box came up short.';
    if(id==='cassVisitor'&&c.d.overTap)return 'Curtis might front you a bottle on my name, pal, but I won’t forget it.';
    if(id==='caravanMira'&&c.d.orderedOff)return 'Save your breath — I’ve had enough help from you already.';
    if(id==='followersMedic'&&c.d.lockedDoor)return 'Security knew what time I planned to bring Della out. I hope whatever they paid you was worth it.';
    if(id==='citizenPhyllis'&&c.d.nurseBack)return 'I double-check everything now — every lab sample, every chart — no thanks to you.';
  });
})(window.DistrictLife);
