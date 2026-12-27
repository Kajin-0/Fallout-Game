'use strict';
// Different doors keep different accounts. Prices still use the original
// barter calculation. No settlement here clears an assault or a blood feud.
(({add,news,greetings})=>{
  const city='vaultCity',yard='outerCourtyard',stack='stacksTenements',town='vcDowntown';
  const normal=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  const clean=(c,f)=>!c.s.witnessedMurders?.[f]&&!c.s.factionHostile?.[f]&&
    !(f===city&&(c.s.vcLockdown||c.s.vcWantedMurder));
  const desk=c=>clean(c,city)&&!c.s.imprisoned&&!c.s.passRevoked&&!c.s.act1Outcome;
  const heat=c=>clean(c,city)&&c.s.heat>0&&c.s.heat<7;
  add('keeper',[
    {id:'wetLaundry',standing:[city,-5,-3],when:c=>desk(c)&&!c.s.caughtBy?.keeper,
      ask:'“I’ll do a shift on night soil. Take my name off one of those lists.” Three hours.',
      simple:'“I shovel. Less mad?” Three hours.',minutes:180,heat:-1,rep:{vaultCity:2},bargain:'standing',
      line:'One list. I’ll put the short one back in the drawer. Tab on the side means I’ve read the other.'},
    {id:'sightWires',standing:[city,-2,0],when:c=>!c.s.annexAccess&&!c.d.dayMark,
      ask:'“What can I do that counts around here?”',simple:'“How get name on list?”',discovery:'patrol',
      line:'Bounty board pays witnesses. People get in trouble when they do the work and don’t tell anybody. Clerk behind me can stamp you in for a watch.'},
    {id:'goodWatch',standing:[city,1],when:c=>heat(c)&&!c.s.annexAccess,
      ask:'“I’ll watch the wire through the meal break if you strike a mark.”',
      simple:'“Eat. I watch.”',heat:-1,minutes:45,bargain:'favor',
      line:'Stay where I can see you. I don’t trust a man guarding a fence from the wrong side.'}
  ]);
  add('clerk',[
    {id:'dayMark',when:c=>desk(c)&&c.d.sightWires&&c.rep(city)>-3,minutes:80,rep:{vaultCity:1},
      ask:'“Vance sent me. Put me down for the perimeter watch.” Eighty minutes.',
      simple:'“Watch wire. Stamp here.”',
      line:'What do I write for occupation? Never mind. Under fence maintenance there’s a little box for bait.'},
    {id:'doubleEntry',standing:[city,6],when:c=>desk(c)&&!c.s.annexAccess&&!c.bag.annexCard,minutes:10,
      ask:'“Put the good things they’ve said about me to work for once. Sign me into the Annex.”',
      simple:'“Everybody knows. Let me in.”',set:{annexAccess:true},
      line:'Approved. You’d be astonished how far a little unpaid labor will get a man who already works for nothing.'}
  ]);
  add('innerGateGuard',[
    {id:'lateWatch',standing:[city,3],when:c=>desk(c)&&c.s.downtownCleared&&!c.s.curfewWarned&&!c.s.citizenshipPassed,
      ask:'“Half an hour on the gate in return for a late crossing. Name the shift.”',
      simple:'“I stand. You let me in late.”',minutes:30,bargain:'favor',
      line:'You’ve got a crossing. You still carry papers and you still empty your pockets. Mine’s the line with the short temper.'},
    {id:'officeEscort',standing:[city,6],when:c=>desk(c)&&!c.s.downtownCleared&&!c.bag.downtownPass,
      minutes:30,give:{downtownPass:1},set:{downtownCleared:true},
      ask:'“The committee knows me. Check with your office and issue the pass.”',
      simple:'“Call up. They know.”',
      line:'Whole damn building knows. Good for the inner streets. Nobody said anything about the Vault.'}
  ]);
  const friendship=c=>normal(c)&&clean(c,'stacks');
  add('tessaStacks',[
    {id:'rinseDebt',standing:['stacks',-5,-3],when:friendship,cost:6,minutes:160,rep:{stacks:2},karma:4,
      ask:'“You don’t have to like me. I’ll do the wash and pay for the soap.” Six caps. Most of three hours.',
      simple:'“Six. I wash.”',line:'I’ll come and take the children’s things first. The rest of us can fend for ourselves.'},
    {id:'oneShirt',standing:['stacks',-2,0],when:friendship,take:{soda:1},rep:{stacks:1},
      ask:'“Can’t give you water. Use this to get the rust out.” Give up a soda.',
      simple:'“This eats rust.” Give her a soda.',
      line:'Would you believe my youngest used to drink the stuff? She still had her own teeth then.'},
    {id:'bellHush',standing:['stacks',1],when:c=>friendship(c)&&!c.s.barkusDistracted&&!c.s.joraFreed,
      discovery:'cage',ask:'“Do they put boys on the work party outside the cells?”',
      simple:'“Boy runs there?”',line:'One little fellow just to count the men off. He’d take a word to a prisoner if he knew you. Ask Rico.'}
  ]);
  add('ricoStacks',[
    {id:'sendBoots',standing:['stacks',3],when:c=>friendship(c)&&c.d.bellHush&&!c.s.joraFreed&&!c.s.barkusDistracted&&
        !c.dead('correctionsGuard',town)&&!c.dead('prisonerJora',town),
      cost:3,minutes:30,later:'oddMan',bargain:'service',
      ask:'“Three to the boy if he counts one too many on the way back.”',
      simple:'“Three. Count one more.”',
      line:'Done. Give him another hour. Don’t go in waving a pistol and he might even live to spend it.'},
    {id:'crateNight',standing:['stacks',6],when:c=>friendship(c)&&!c.s.manifoldStatus,
      ask:'“Get your people out of the way before we take the lights.” Two hours.',
      simple:'“Dark soon. Take them out.”',minutes:120,apply:c=>c.api.cell('bell',1),later:'countSafe',
      line:'All right. Blind ones first, in pairs. You do what you came to do.'}
  ]);
  news.set('oddMan',{where:town,return:true,after:60,unless:c=>c.dead('correctionsGuard')||c.s.joraFreed||c.dead('prisonerJora'),
    set:{barkusDistracted:true},note:'Barkus is counting a work party for the third time. The boy has run all the way home.'});
  news.set('countSafe',{where:stack,return:true,after:90,unless:c=>c.dead('ricoStacks'),
    note:'A line of people have their hands on the same rope. There’s room where the beds used to be.'});
  const nurse=c=>clean(c,'followers')&&!c.d.lockedDoor&&c.s.chemDilemma!=='exposed';
  add('followersMedic',[
    {id:'onProbation',standing:['followers',-5,-3],when:nurse,take:{shot:1},rep:{followers:2},minutes:60,
      ask:'“Let me stand my hour at the tent. I’ll put a shot in the tin.”',
      simple:'“Take it. I wait.”',line:'Stand right there. Where the people you’re going to tell about the empty tin can see you filling it.'},
    {id:'backStep',standing:['followers',-2,0],when:c=>nurse(c)&&!c.s.linDrain&&!c.s.returnGauge,minutes:25,
      ask:'“Show me how you clean these things.” Wash a tray.',
      simple:'“Help wash?”',set:{linDrain:true,gaugeSeen:true},
      line:'We don’t. We wash the tray. Then we fill it up with rotten water. Take a look at that machine when you go by.'},
    {id:'clothBook',standing:['followers',1],when:c=>nurse(c)&&!c.s.runnerVouches&&!c.s.downtownCleared&&desk(c),
      ask:'“Let me take dressings in on your next run.” Ninety minutes at the folding table.',
      simple:'“Fold, then carry.”',minutes:90,discovery:'entrance',
      line:'I’ve put your number in the book. I’ll need somebody in the yard to say they saw you work. The woman on the wagon will do.'},
    {id:'needlePass',standing:['followers',6],when:c=>nurse(c)&&!c.s.imprisoned&&!c.s.joraFreed&&!c.s.barkusDistracted&&!c.d.cot&&!c.d.informCot&&
      !c.dead('prisonerJora',town),
      ask:'“Use my name. Tell Corrections I’ll carry her.”',
      simple:'“Use me. Carry her.”',apply:c=>{c.d.cot=1;},minutes:40,
      line:'I have the litter by the door. She can go when the officer goes. You’re wanted at the field controls.'}
  ]);
  add('caravanMira',[
    {id:'otherSignature',standing:['followers',3],when:c=>nurse(c)&&c.d.clothBook&&desk(c)&&!c.s.downtownCleared&&
      !c.s.runnerVouches&&!c.dead('followersMedic',yard)&&!c.d.orderedOff,
      ask:'“All you have to say is that you saw me at the tent.”',
      simple:'“Saw me? Tell him.”',set:{runnerVouches:true},rep:{caravan:1},
      line:'I did. I saw you do half the laundry over too. Draw a cross for Stark. He’ll know what that means.'}
  ]);
  greetings.push((c,id)=>{
    if(id==='keeper'&&c.rep(city)<=-6)return 'I know the sound of your number coming over the radio.';
    if(id==='innerGateGuard'&&c.rep(city)>=6)return 'Been hearing your name from upstairs.';
    if(id==='followersMedic'&&c.rep('followers')<=-6)return 'Emergency cases only. I’m not going to say that twice.';
    if(id==='followersMedic'&&c.rep('followers')>=6)return 'We keep one end of the bench clear for you.';
    if(id==='tessaStacks'&&c.rep('stacks')<=-6)return 'I’ll speak to you out here. Stay off our steps.';
    if(id==='tomaStacks'&&c.d.countSafe)return 'Joke’s on us. Some of them see better at night.';
  });
})(window.DistrictLife);
