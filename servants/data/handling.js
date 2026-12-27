'use strict';
// Expertise has uses before initiative. No new combat modifiers. A clue can
// be taken to a different person after the one who gave it has gone.
(({add,news,greetings})=>{
  const underground=c=>!c.s.chiefServant&&!c.s.manifoldStatus;
  const privateCell=c=>!c.s.joraFreed&&!c.s.imprisoned&&!c.dead('prisonerJora','vcDowntown');
  add('keeper',[
    {id:'polished',skill:['smallGuns',46],discovery:'watch',
      ask:'“There’s no wear at the mouth of that holster. Where’s the man who carried it last week?”',
      simple:'“Your gun goes in backwards.”',
      line:'That’s my Sunday rig. The one on the night shift draws left. If you see him by the field desk he’s collecting a debt. Stay out of his way.'},
    {id:'strapLine',skill:['bigGuns',31],when:c=>!c.s.annexAccess&&!c.bag.annexCard&&!c.s.caughtBy?.keeper,
      ask:'“Those brackets are for a crew weapon. Put me on stores detail. I’ll separate the lefts from the rights.”',
      simple:'“Big gun needs two. I sort.”',roll:['bigGuns',32],minutes:95,set:{annexAccess:true},heat:1,
      xp:35,reason:'sorting condemned mounts in the Annex',
      line:'One shift. No clearance card. If the man in Records asks who put you on, tell him it was the earlier shift.',
      fail:{minutes:30,line:'Wrong pair. That one fits a water tank. I’ve put half an hour down as instruction. You can still get on through Maintenance.'}},
    {id:'softThumb',skill:['unarmed',65],when:c=>c.s.heat>0&&c.s.heat<5&&!c.s.vcWantedMurder&&!c.s.vcLockdown,
      ask:'Offer to demonstrate a quiet hold on the condition he forgets one minor infraction.',
      simple:'“I show how. You forget one.”',bargain:'standing',minutes:35,heat:-1,
      line:'You left me room to breathe. That part they didn’t teach us. One mark gone. Clear out before the others see my ears.'}
  ]);
  add('courtyardTrader',[
    {id:'blued',skill:['smallGuns',48],when:c=>!c.s.downtownCleared&&c.rep('caravan')>=0,
      ask:'“That blue comes off on my cuff. Need somebody to sort the returned pieces before you lay them out?”',
      simple:'“Gun paint wet. I sort?”',minutes:35,rep:{caravan:1},bargain:'pay',caps:4,
      line:'Four caps. Keep the rag. If anybody asks, we ran them all through the wash and that’s the color they came out.'},
    {id:'lug',skill:['bigGuns',34],stat:['PE',6],discovery:'freight',
      ask:'“Those long boxes have had their lugs cut off. What happened to the belt guns?”',simple:'“Boxes too short.”',
      line:'The Republic paid for complete guns. The caravan picked up spare barrels at the weigh station. That’s the sort of sum that bothers a deputy commissioner.'}
  ]);
  add('deputyRook',[
    {id:'weighHouse',when:c=>(c.d.lug||c.d.barrelNote)&&c.rep('ncr')>=-2,rep:{ncr:2,caravan:-2},minutes:60,
      ask:'“The shipment at the scales. I can give you the number on the box. Keep Bram out of it.”',
      simple:'“I saw box. I draw number.”',later:'weighed',
      line:'Bram’s the only one in this yard who takes delivery in person. I can promise not to mention him. I can’t promise it’ll do any good.'},
    {id:'plated',skill:['energyWeapons',35],when:c=>c.bag.enclaveFragment&&!c.s.rookGotEnclaveDisk,discovery:'ridge',
      ask:'“This contact’s polished clean. Somebody up there is still drawing current.”',
      simple:'“Old black thing. New burn.”',rep:{ncr:1},
      line:'We thought the relay was dead. Old line up the north slope of the Courtyard. I’d pay for the log. I wouldn’t pay for a corpse.'}
  ]);
  news.set('weighed',{where:'outerCourtyard',return:true,after:150,unless:c=>c.dead('courtyardTrader'),
    note:'A red seal on Bram’s long boxes. The deputy kept the name off the order.'});
  add('tunnelRunner',[
    {id:'twiceCold',skill:['smallGuns',50],when:c=>!c.s.cisternCleared&&!c.s.bexCisternAlly&&!c.dead('bexCistern','vcOverflowCistern'),
      ask:'“Both your clips are cold. Nobody’s relieved you. I can take one watch if you’ll take the next.”',
      simple:'“You sleep. I hold for one turn.”',minutes:70,later:'rested',
      set:{bexCisternAlly:true},rep:{stacks:1},xp:25,reason:'splitting the watch with Trix',
      line:'I woke up with my hand on your shoulder. I thought you’d gone. I’ll take the next watch. See you behind the hatch.'},
    {id:'ringThrow',skill:['throwing',32],when:c=>!c.s.tunnelTrapDisarmed&&!c.s.griggsPacified,
      ask:'“That washer. Think I can skip it all the way to the north crates?”',
      simple:'“I bounce this. You listen.”',roll:['throwing',28],discovery:'snare',
      line:'Heard it catch? Wire the width of a hair. Griggs tied it to something inside. If you listen long enough he’ll tell you what.',
      fail:{minutes:5,line:'There goes my good washer. Wait for the water to go down, then you can tell me where that came to rest.'}}
  ]);
  news.set('rested',{where:'vcOverflowCistern',return:true,after:10,unless:c=>c.dead('bexCistern'),
    note:'Trix is already at the hatch. Both magazines have been wrapped against the damp.'});
  add('bexCistern',[
    {id:'oldCrush',skill:['bigGuns',29],when:c=>c.s.bexCisternAlly&&!c.s.connarLastStandLooted,discovery:'last stand',
      ask:'“A heavy gun stood here once. Both feet left marks. See what it was covering?”',
      simple:'“Look where the legs dug in.”',
      line:'The locker. All that lead and nothing behind it but a man trying to get a tape out. If it’s still in there take it to Marta before anybody else hears it.'}
  ]);
  add('tunnelLurker',[
    {id:'loosen',skill:['traps',35],when:c=>(c.d.ringThrow===1||c.d.drainWait)&&!c.s.griggsPacified&&!c.s.tunnelTrapDisarmed,
      ask:'“Listen to it sing. You can’t reach the catch either. Share the alcove and I’ll get your line free.”',
      simple:'“I untie. We share.”',minutes:15,set:{griggsPacified:true,tunnelTrapDisarmed:true},
      xp:65,reason:'making the north crates safe for both squatters',
      line:'You take the box, I get the dry side every other night. If I can find you a blanket I’ll throw that in too.'},
    {id:'pile',skill:['throwing',38],when:c=>!c.s.griggsPacified&&c.p.caps>=5,roll:['throwing',20],
      ask:'“Five says I can put a cap in the old outlet from here. You let me by if I do.”',simple:'“This one in. Me in.”',
      xp:42,reason:'winning access to the alcove',set:{griggsPacified:true},cost:1,
      line:'Went right in. I’ll take the cap. Stay out of the north crate if you don’t know what to do with a wire.',
      fail:{cost:5,line:'Hit the lip. My five. I’ll still take thirty-five to cut the wire.'}}
  ]);
  add('fitter',[
    {id:'biteBack',skill:['meleeWeapons',47],when:c=>underground(c)&&!c.s.toolIssued&&!c.bag.wrench,
      ask:'“That’s a pry mark. Wrong side of the blade. Who was trying to get in?”',
      simple:'“Bent knife went in here.”',set:{gaugeSeen:true},discovery:'return',
      line:'Lin’s boy. Trying to get me to open the drain. You’ll find a wrench where Rico watches the cellar. Take the one with the number filed off.'},
    {id:'insulate',skill:['energyWeapons',32],when:c=>underground(c)&&c.s.conduitOpened,
      ask:'“It’s the same socket as a laser’s battery case. You could leave it hot when the water comes down.”',
      simple:'“Water out. Light still goes.”',discovery:'conduit',
      line:'That’s why I want the bypass, with the power on. Stand in the water long enough to see the flap shut and it’ll hold without welding.'}
  ]);
  add('walker21',[
    {id:'wrongCradle',skill:['bigGuns',32],when:underground,discovery:'watch',
      ask:'“Those long shadows in the east tower. Feedboxes. That lookout has help.”',simple:'“Two there. See?”',
      line:'A loader. I saw the rifleman. Didn’t see a loader. Give me a minute to get somebody to count heads again.',later:'cradle'},
    {id:'slowThrow',skill:['throwing',36],when:c=>underground(c)&&c.d.wrongCradle&&!c.dead('vexStacks','stacksTenements')&&c.p.clockMin+15<c.book.due?.cradle,
      ask:'“I can get a warning over the mesh without ringing the tower.”',
      simple:'“Throw it over.”',minutes:15,roll:['throwing',38],rep:{stacks:1},
      line:'The cloth’s down by the last house. Somebody’s got it. Good. They know to wait for two changes of watch now.',
      fail:{heat:1,line:'That’s the captain’s roof. We’ll have to do it on foot.'}}
  ]);
  news.set('cradle',{where:'stacksTenements',after:120,return:true,unless:c=>c.dead('vexStacks')||c.dead('walker21','processingGate'),
    note:c=>c.d.bareFeet?'The last family has got through. Vex shows you the path they took. All the way along the wall, just above your head.':
      c.d.slowThrow===1?'Vex gives two fingers back. The families waited.':'Vex missed the second man. Somebody in the wash house has a bloody ear.',rep:{}});
  add('prisonerJora',[
    {id:'fall',skill:['unarmed',59],when:waiting,discovery:'cage',
      ask:'“You know how to fall. If the guard sees you go down, will he come in?”',
      simple:'“Fall soft. Make it sound big.”',
      line:'He sends for a stretcher if he sees blood. Give him something red when he looks over. He hates getting it on him.'}
  ]);
  function waiting(c){return privateCell(c)&&!c.dead('correctionsGuard','vcDowntown')}
  add('correctionsGuard',[
    {id:'redRag',when:c=>waiting(c)&&(c.d.fall||c.d.barCode)&&c.bag.shot,roll:['firstAid',34],take:{shot:1},
      ask:'“She caught her head on the lip of the bed. Call for a stretcher.” Let Della have your Stimpak.',
      simple:'“She’s hurt!” Give her the needle.',quest:'cell',xp:90,reason:'calling a stretcher for Della',
      set:{joraFreed:true},apply:c=>{c.api.cell('gate',1);c.api.refresh();},
      line:'That’s blood? Get that sheet off the floor. She goes to the tent. You’re responsible for the stain.',
      fail:{heat:1,line:'We changed those beds last week. They don’t have a lip. Take another crack at it when you’ve got a medical degree.'}}
  ]);
  add('valerieMech',[
    {id:'tapped',skill:['smallGuns',53],when:c=>!c.s.valerieTrust,
      ask:'“Set that pistol down. The pin holes don’t meet. Somebody’s sold you two different halves.”',
      simple:'“Tops don’t match.”',set:{valerieTrust:true},xp:45,reason:'spotting a switched slide',rep:{vaultCity:1},
      line:'That would have been a fun afternoon. Don’t say anything to the owner till I find the rest. What did you bring me?'},
    {id:'kiln',skill:['energyWeapons',39],when:c=>c.s.valerieTrust&&c.bag.smallCell&&!c.s.courtyardAutoDocFixed,
      take:{smallCell:1},minutes:30,discovery:'clinic',
      ask:'“I can check the surgeon’s relay without a patient. Give me half an hour at the bench.” Spend one small energy cell.',
      simple:'“Test here. No sick man.” Use one small cell.',
      line:'There’s your fault. The little contact underneath is bent. When you get to the clinic lift the lid from the wrong end and leave it there.'}
  ]);
  add('caravanScout',[
    {id:'leftTeam',skill:['bigGuns',36],when:c=>c.s.day>=2&&c.rep('caravan')>=0,
      ask:'“That pair pulls left. Let me load the gun carriage after dinner.”',simple:'“I balance it.”',
      minutes:90,rep:{caravan:1},bargain:'pay',caps:9,
      line:'Two even traces and nine caps for the trouble. Next time I put the gun down the middle and we all eat standing up.'},
    {id:'setPoint',skill:['meleeWeapons',49],stat:['AG',6],when:c=>c.s.day>=2,
      ask:'“The new guard’s favoring his good side. Want somebody to stand in with a stick?”',
      simple:'“I show him. With a stick.”',minutes:30,rep:{caravan:1},later:'teamWrist',
      line:'Good. He’s stopped looking at his hand. He’ll want you to sign something. He keeps track of everybody who’s beaten him.'}
  ]);
  news.set('teamWrist',{where:'vcSpittoon',after:120,return:true,unless:c=>c.dead('redGambler'),
    note:'Red is comparing a bruise on his wrist to the size of a stick. He’s off caravan duty for the night.'});
  add('cassVisitor',[
    {id:'leftHook',skill:['unarmed',62],when:c=>c.d.teamWrist&&!c.dead('redGambler'),
      ask:'“That’s a fall on the heel of his hand. Nobody hit him there.”',simple:'“He fell. See?”',
      rep:{caravan:1},line:'I believe you. The one who takes his watch won’t. Wait. That’s me.'},
    {id:'brownCase',skill:['smallGuns',43],when:c=>!c.s.bountyWaybill&&!c.s.ridgeDiscovered,
      ask:'“That caliber’s been out of stock for weeks. Who brought those down?”',
      simple:'“Little ones. Where’d you get them?”',discovery:'ridge',
      line:'Nobody brought them down. They were in the dust around a freight runner’s boot. Left him up above the north gate. Told them to send somebody for the waybill.'}
  ]);
  add('ridgeTrailProp',[
    {id:'bearing',when:c=>(c.d.plated||c.d.brownCase)&&!c.s.ridgeTracked,minutes:20,
      ask:'Match the account to the torn strip of leather. Walk the little shelf out and back.',
      simple:'“They said look for a boot.” Follow it twenty minutes.',
      set:{ridgeTracked:true,ridgeDiscovered:true},xp:20,reason:'confirming the approach above the Courtyard',
      line:'The bent grass runs out at a hole above the main trail. Two sets of prints, and a gully on the blind side.'}
  ]);
  add('pitPromoter',[
    {id:'oldBreak',skill:['unarmed',71],when:c=>!c.s.pitRank,discovery:'fight',
      ask:'“The two men in the first bout both wear the same thumb brace. How often do they switch?”',
      simple:'“Same thumb? Both men?”',
      line:'One’s a southpaw. Bout pays when you know the difference. Enough looking. The boys at the door have to make a living.'},
    {id:'falseBell',skill:['meleeWeapons',53],when:c=>c.d.oldBreak,rep:{stacks:1},minutes:15,
      ask:'“That’s the flat of a knife under his wrap. Stop this one before somebody needs a needle.”',
      simple:'“Knife there. Call time.”',
      line:'I put my hand right inside the wrap. He gave me such a look. You’d think I was the one with the knife.'}
  ]);
  add('redGambler',[
    {id:'stick',skill:['meleeWeapons',46],when:c=>!c.d.teamWrist&&c.p.caps>=3,roll:['meleeWeapons',20],caps:3,
      ask:'“Three caps to take your walking stick off you. No blood, no broken glasses.”',
      simple:'“Three I get the stick.”',
      line:'Keep the three. The new rule is you can’t touch me below the elbow. Or come in here when I’m holding a stick.',
      fail:{cost:3,line:'Bar rules. That means I can lean on the bar. Three.'}},
    {id:'chalk',skill:['throwing',39],when:c=>!c.d.stick,minutes:10,
      ask:'“Can you put a chalk nub inside the circle without catching the rim?”',
      simple:'Toss a nub of chalk through the brass ring.',rep:{caravan:1},
      line:'You could be in the unloading gang. It’s just like that on the slope except if you miss it takes your teeth out.'}
  ]);
  add('cook',[
    {id:'catchTray',skill:['throwing',31],when:c=>!c.s.chiefServant&&!c.s.raidLedgerDelivered,
      ask:'Toss the clean spoons back into the cup as she dries them. Take a fifteen-minute turn.',
      simple:'“Me catch.” Fifteen minutes.',minutes:15,karma:2,
      line:'Right. You and me and forty spoons. You’re the first one who never let one touch the dirt. Are you looking for work or are you hiding?'},
    {id:'breadHand',skill:['unarmed',61],when:c=>!c.s.chiefServant&&c.d.catchTray,
      ask:'“Your left hand’s getting stiff. You’re holding the ladle like a fist.”',simple:'“Let go. Like this.”',
      line:'All that time with it in my hand I do forget I’m holding it. I’ll try what you said. Be a shame to give this job to somebody who’s got two good hands.',rep:{stacks:1}}
  ]);
  add('innerGateGuard',[
    {id:'gentle',skill:['unarmed',67],when:c=>!c.s.downtownCleared&&!c.s.passRevoked&&!c.s.citizenshipPassed&&!c.s.vault8ComputerHacked&&!c.bag.downtownPass&&c.rep('vaultCity')>=1,
      ask:'“Demonstrate the new escort hold on me. You need someone who can take a fall.”',
      simple:'“I be bad man. You show them.”',minutes:45,heat:-1,discovery:'escort',
      line:'That’s the last of the recruits. If the captain sees you, tell him you came through on drill. You get the day.' ,
      set:{downtownCleared:true},give:{downtownPass:1},xp:45,reason:'working Stark’s escort drill'}
  ]);
  add('curtisBar',[
    {id:'cloth',skill:['unarmed',54],when:c=>!c.dead('redGambler')&&!c.d.thumb,
      ask:'“You don’t have to swing at a man to get him off a chair. I’ll take the next one to the door.”',
      simple:'“I put the loud one out.”',bargain:'pay',caps:4,minutes:60,roll:['unarmed',20],
      line:'A whole hour. Four caps. Easiest thing in the world, isn’t it? Now try it every night for forty years.',
      fail:{minutes:25,rep:{caravan:-1},line:'Out you go. I meant the one in the corner. That one’s paying for half my stock.'}}
  ]);
  greetings.push((c,id)=>{
    if(id==='courtyardTrader'&&c.d.weighed)return 'They knew which boxes to take.';
    if(id==='tunnelRunner'&&c.d.oldCrush)return 'Funny how you can remember every hole in a wall and still forget a face.';
    if(id==='redGambler'&&c.d.teamWrist)return 'I’m using my good hand to count. We’re playing on credit.';
    if(id==='bexCistern'&&c.d.rested)return 'Got any more nights going spare?';
    if(id==='keeper'&&c.d.polished)return 'Had a word with the left-hander. Best you don’t.';
  });
})(window.DistrictLife);
