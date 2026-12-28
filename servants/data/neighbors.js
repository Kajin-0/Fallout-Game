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
      ask:'“I’ll work a three-hour shift hauling latrine waste if you clear my name off one of your disciplinary lists.”',
      simple:'“I shovel waste for three hours. You less mad at me?”',minutes:180,heat:-1,rep:{vaultCity:2},bargain:'standing',
      line:'Clears one list — I’ll put the short sheet back in the drawer. Just remember I’ve still read the long one.'},
    {id:'sightWires',standing:[city,-2,0],when:c=>!c.s.annexAccess&&!c.d.dayMark,
      ask:'“What kind of honest work actually improves a servant’s standing around here?”',simple:'“How do I get on Vault City’s good side?”',discovery:'patrol',
      line:'The Courtyard bounty board pays witnesses — people only get into trouble when they act without filing paperwork. Clerk Lindner behind me can sign you onto perimeter watch.'},
    {id:'goodWatch',standing:[city,1],when:c=>heat(c)&&!c.s.annexAccess,
      ask:'“Let me watch the perimeter wire during your meal break in exchange for erasing one infraction.”',
      simple:'“You go eat, I watch the fence. Erase one bad mark.”',heat:-1,minutes:45,bargain:'favor',
      line:'Fine — stay where I can see you. I don’t trust anyone guarding a fence from the wrong side.'}
  ]);
  add('clerk',[
    {id:'dayMark',when:c=>desk(c)&&c.d.sightWires&&c.rep(city)>-3,minutes:80,rep:{vaultCity:1},
      ask:'“Officer Vance sent me — sign me up for an eighty-minute perimeter watch shift.”',
      simple:'“Vance sent me to watch the fence. Stamp my shift.”',
      line:'What should I put under occupation? Ah, never mind — right under fence maintenance there’s a neat little box labeled “bait.”'},
    {id:'doubleEntry',standing:[city,6],when:c=>desk(c)&&!c.s.annexAccess&&!c.bag.annexCard,minutes:10,
      ask:'“My standing with Vault City is solid — authorize my access into the Processing Annex.”',
      simple:'“City trusts me now. Let me inside the Annex.”',set:{annexAccess:true},
      line:'Approved. Amazing how much goodwill a little unpaid extra labor earns someone who already works for free.'}
  ]);
  add('innerGateGuard',[
    {id:'lateWatch',standing:[city,3],when:c=>desk(c)&&c.s.downtownCleared&&!c.s.curfewWarned&&!c.s.citizenshipPassed,
      ask:'“I’ll stand a thirty-minute gate shift in exchange for a late crossing past curfew.”',
      simple:'“I guard gate half an hour, you let me cross late.”',minutes:30,bargain:'favor',
      line:'You get one late crossing — still carrying your papers, still emptying your pockets. And stay in my line, I’m the patient one.'},
    {id:'officeEscort',standing:[city,6],when:c=>desk(c)&&!c.s.downtownCleared&&!c.bag.downtownPass,
      minutes:30,give:{downtownPass:1},set:{downtownCleared:true},
      ask:'“The Council offices already know my record. Check upstairs and issue me an Inner Gate Day Pass.”',
      simple:'“Ask upstairs — they trust me. Give me a Day Pass.”',
      line:'Half the damn building knows your name. Here’s your Day Pass for Downtown — though nobody authorized you for Vault 8.'}
  ]);
  const friendship=c=>normal(c)&&clean(c,'stacks');
  add('tessaStacks',[
    {id:'rinseDebt',standing:['stacks',-5,-3],when:friendship,cost:6,minutes:160,rep:{stacks:2},karma:4,
      ask:'“You don’t have to like me — I’ll put up six caps for soap and spend nearly three hours doing the Stacks laundry.”',
      simple:'“Here’s six caps. I’ll wash everyone’s clothes.”',line:'All right. I’ll bring the children’s clothes first — the adults can fend for themselves.'},
    {id:'oneShirt',standing:['stacks',-2,0],when:friendship,take:{soda:1},rep:{stacks:1},
      ask:'“I don’t have spare water, so take this Nuka-Cola — it strips rust stains right out of cloth.”',
      simple:'“Take this soda — gets rust stains out.”',
      line:'Hard to believe my youngest used to drink this stuff — back when she still had all her teeth.'},
    {id:'bellHush',standing:['stacks',1],when:c=>friendship(c)&&!c.s.barkusDistracted&&!c.s.joraFreed,
      discovery:'cage',ask:'“Do they ever assign Stacks kids to work crews outside the Downtown holding cells?”',
      simple:'“Any kids work near the jail cells?”',line:'One small kid counts the crew off for Corrections — he’d gladly slip a message to a prisoner if someone vouched for you. Ask Rico.'}
  ]);
  add('ricoStacks',[
    {id:'sendBoots',standing:['stacks',3],when:c=>friendship(c)&&c.d.bellHush&&!c.s.joraFreed&&!c.s.barkusDistracted&&
        !c.dead('correctionsGuard',town)&&!c.dead('prisonerJora',town),
      cost:3,minutes:30,later:'oddMan',bargain:'service',
      ask:'“Here’s three caps for that work-party kid if he purposely miscounts the crew to distract Officer Barkus.”',
      simple:'“Three caps if the kid messes up the guard’s headcount.”',
      line:'Done — give him an hour to reach Downtown. Don’t walk in waving a gun, and he might even live to spend those caps.'},
    {id:'crateNight',standing:['stacks',6],when:c=>friendship(c)&&!c.s.manifoldStatus,
      ask:'“Start moving the Stacks residents clear before we cut the floodlights.” (2 hours)',
      simple:'“Lights going out soon — get everyone ready to move.”',minutes:120,apply:c=>c.api.cell('bell',1),later:'countSafe',
      line:'Understood — blind folks first, paired up on guide ropes. Go do what you came to do.'}
  ]);
  news.set('oddMan',{where:town,return:true,after:60,unless:c=>c.dead('correctionsGuard')||c.s.joraFreed||c.dead('prisonerJora'),
    set:{barkusDistracted:true},note:'Officer Barkus is furiously recounting a work detail for the third time while the runner kid sprints back to the Stacks.'});
  news.set('countSafe',{where:stack,return:true,after:90,unless:c=>c.dead('ricoStacks'),
    note:'A quiet line of Stacks residents holds onto a single guide rope. Half the bunks are already cleared out.'});
  const nurse=c=>clean(c,'followers')&&!c.d.lockedDoor&&c.s.chemDilemma!=='exposed';
  add('followersMedic',[
    {id:'onProbation',standing:['followers',-5,-3],when:nurse,take:{shot:1},rep:{followers:2},minutes:60,
      ask:'“Let me put a Stimpak back in your supply tin and help out at the clinic for an hour.”',
      simple:'“Take my Stimpak and let me help for an hour.”',line:'Stand right there where everyone you complained to can watch you refilling the supply box.'},
    {id:'backStep',standing:['followers',-2,0],when:c=>nurse(c)&&!c.s.linDrain&&!c.s.returnGauge,minutes:25,
      ask:'“Show me how you sterilize your clinic trays — I’ll help wash a batch.”',
      simple:'“Let me help wash clinic trays.”',set:{linDrain:true,gaugeSeen:true},
      line:'Truth is, we scrub them clean and then the broken drain floods them with dirty water. Go inspect the Auto-Doc tank on your way out.'},
    {id:'clothBook',standing:['followers',1],when:c=>nurse(c)&&!c.s.runnerVouches&&!c.s.downtownCleared&&desk(c),
      ask:'“Let me fold bandages for ninety minutes and join your next medical supply run into Downtown.”',
      simple:'“I’ll fold bandages for ninety minutes and help carry supplies.”',minutes:90,discovery:'entrance',
      line:'I’ve logged your number in the delivery book. You’ll just need someone in the Courtyard to vouch they saw you working — Mira by the caravan wagons will do.'},
    {id:'needlePass',standing:['followers',6],when:c=>nurse(c)&&!c.s.imprisoned&&!c.s.joraFreed&&!c.s.barkusDistracted&&!c.d.cot&&!c.d.informCot&&
      !c.dead('prisonerJora',town),
      ask:'“Sign a medical transfer for Della — tell Corrections I’ll carry her stretcher myself.”',
      simple:'“Sign transfer papers — I’ll carry Della out.”',apply:c=>{c.d.cot=1;},minutes:40,
      line:'Folding stretcher’s ready by the door. The second Barkus looks away, hit the forcefield controls and bring her straight out.'}
  ]);
  add('caravanMira',[
    {id:'otherSignature',standing:['followers',3],when:c=>nurse(c)&&c.d.clothBook&&desk(c)&&!c.s.downtownCleared&&
      !c.s.runnerVouches&&!c.dead('followersMedic',yard)&&!c.d.orderedOff,
      ask:'“Dr. Lin just needs you to vouch that you saw me working at the clinic tent.”',
      simple:'“Can you tell the gate guard you saw me helping Dr. Lin?”',set:{runnerVouches:true},rep:{caravan:1},
      line:'Sure did — saw you fold half the laundry too. Sketch a cross on Stark’s slip; he’ll know I vouched for you.'}
  ]);
  greetings.push((c,id)=>{
    if(id==='keeper'&&c.rep(city)<=-6)return 'I’ve got your servant number memorized from all the radio alerts.';
    if(id==='innerGateGuard'&&c.rep(city)>=6)return 'Council offices have been singing your praises.';
    if(id==='followersMedic'&&c.rep('followers')<=-6)return 'Life-or-death emergencies only. I won’t tell you twice.';
    if(id==='followersMedic'&&c.rep('followers')>=6)return 'We always keep one end of the clinic bench open for you.';
    if(id==='tessaStacks'&&c.rep('stacks')<=-6)return 'Say what you have to say out here — stay off our steps.';
    if(id==='tomaStacks'&&c.d.countSafe)return 'Turns out half the blind folks find their way better in the dark than we do.';
  });
})(window.DistrictLife);
