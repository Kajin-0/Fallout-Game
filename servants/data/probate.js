'use strict';
// The estate file concerns the player. It cannot tell the living who killed
// its clerk. The three leads on Citizen’s Walk keep their old flag names.
(({add,cast,greetings,journals,news})=>{
  const clerk=c=>!c.dead('permitClerk','vcDowntown') && c.s.chemDilemma!=='exposed';
  const before=c=>!c.s.patronCharterFound && !c.bag.patronCharter;
  const charter={quest:'drawer',when:before,set:{patronCharterFound:true},give:{patronCharter:1},
    xp:80,reason:'recovering the estate charter'};
  const objection=' No Vault 8 witness, no second sale of a vault-born subject. Article IV. Keep it for the floor.';
  add('patronRegistry',[
    {...charter,id:'brassFace',stat:['LK',8],heat:1,crime:'burglary',
      ask:'Try the bent coin in the coin return. It looks about the size of a drawer slug.',
      simple:'Push the bad penny back in.',
      line:'It is a drawer slug. The bell rings and the ribbon comes loose in your hand.'+objection},
    {...charter,id:'badNumber',onlyLow:true,minutes:35,
      ask:'“Nine. Mine.” Sit on the floor and call your number till the machine calls it back.',
      line:'It takes thirty-five minutes. An old man in button boots gets up and shows you how to work the release.'+objection},
    {...charter,id:'slideRule',skill:['lockpick',43],roll:['lockpick',30],crime:'burglary',
      when:c=>before(c)&&!c.s.jammed?.drawer09,
      ask:'Lift the file through the tray below. Leave the lock shut.',simple:'Reach up. Feel for ribbon.',
      line:'The guard sees a closed drawer. You see a petition in Calloway’s hand.'+objection,
      fail:{heat:1,apply:c=>{(c.s.jammed??={}).drawer09=true;},
        line:'The drum eats your sleeve. Emergency stop. The card and clothing scanner are still lit.'}}
  ]);
  add('drawerFelt',[
    {id:'felt',when:c=>c.s.patronCharterFound,discovery:'claim',
      ask:'Pull the green thread under the drawer lining.',simple:'Pull string.',
      line:'Under the felt, a split stamping die. Two impressions. A wash peg with a double nick and a signet like the Proconsul’s. Both crossed out. Your number was struck last.'}
  ]);
  add('proconsulExam',[
    {id:'askedFirst',when:c=>c.d.felt,discovery:'claim',ask:'“That’s your ring. Why isn’t it you on the block?”',
      simple:'“Your hand. My number. Why?”',
      line:'Calloway wanted a petitioner with no prior claim against his name. I had a family to consider. He took no for an answer. I imagine that was rather nice of him.'}
  ]);
  add('stServant2',[
    {id:'pegMatch',when:c=>c.d.felt,ask:'“Two nicks. You ever see this die?”',simple:'“Same as your peg?”',
      line:'Mine. That old citizen asked for me two years ago. Bellis already had me. Never thought I’d be glad for that mark.'}
  ]);
  add('citizenPhyllis',[
    {id:'secondBed',when:c=>c.d.felt,stat:['IN',6],discovery:'claim',ask:'“Two tries before me. Why only one place to sign?”',
      line:'That die assigned the cost of a bed to one employer. Two tenants claim it and neither company pays. It breaks after a good bite. Calloway knew what he was buying.'}
  ]);
  const sponsor=c=>!c.s.marshAlienated&&!c.s.chiefServant&&c.s.heat<7&&
    !c.dead('fieldClerk','outerCourtyard')&&!c.dead('permitClerk','vcDowntown')&&
    !c.dead('courtyardTrader','outerCourtyard')&&!c.dead('chamberMarsh','vcCouncilChamber');
  const offer=c=>sponsor(c)&&c.d.felt&&!c.s.act1Outcome&&!c.s.chiefServant;
  const proof=c=>c.s.murderStage===1&&!c.s.murderOutcome;
  const enough=c=>Object.values(c.s.murderClues||{}).filter(Boolean).length>=2;
  const find=(id,key,reason,other)=>({id,discovery:'crime scene',
    when:c=>proof(c)&&!c.s.murderClues?.[key]&&(!other||other(c)),
    apply:c=>{(c.s.murderClues??={})[key]=true;},xp:25,reason});
  add('probateCrimeScene',[
    {...find('wrist','autopsy','distinguishing the wound from the cause of death'),
      skill:['doctor',31],minutes:20,ask:'Leave the knife alone. Check wrist and collar for medical marks.',
      simple:'Feel under his cuff.',
      line:'A violet theatre stamp at the wrist. He’d already stopped bleeding when that knife went in. The stamp matches the surgical code on the badge.'},
    {...find('spoon','knife','finding the barman’s notch'),stat:['PE',7],
      ask:'Turn the blade till the park light catches the handle.',simple:'Turn the knife over.',
      line:'Three punches in a row. The Spittoon cuts those in the handles of its loaners. Somebody packed this kitchen knife in blue uniform cloth.'}
  ]);
  add('oldSkeev',[
    {...find('tab','knife','tracing the knife backward through the bar'),cost:7,
      ask:'“Seven caps for the name that ran up a knife on last night’s tab.”',simple:'“Blue man? Seven.”',
      line:'Couldn’t give a name. Little sleeve, big yellow eight on it. Bought it from a drawer of spoons and ran. Didn’t wait for change.'}
  ]);
  add('valerieMech',[
    {...find('doorTeeth','doorLog','matching the cache on the maintenance bench',c=>c.bag.probateBadge),
      skill:['repair',35],ask:'“Is the entry time still burned into the teeth of this pass?”',
      simple:'“Read these marks?”',
      line:'Gate four. Two fifteen. Only Halvorsen’s aide uses that number. Funny thing. These keys forget where they went the second you put them back in the slot.'}
  ]);
  add('chamberCorvus',[
    {id:'wardPardon',when:c=>proof(c)&&enough(c)&&clerk(c),crime:'blackmail',quest:'appeal',heat:-2,rep:{vaultCity:-1,followers:2},
      xp:90,reason:'holding the aide’s entry against the Council',set:{murderStage:2,murderOutcome:'blackmailed'},
      ask:'“No caps. Keep Security out of Hollis’s clinic and Pass Four stays between us.”',
      simple:'“Hands off doctor. I don’t tell.”',tone:'bad',later:'safeWard',
      line:'Write it down? Dear child. If I wrote things down you’d be on your third auction by now. The doctor has my word.'},
    {id:'swallow',stat:['CH',-3],when:c=>proof(c)&&!enough(c)&&!c.s.murderClues?.doorLog&&!c.s.chiefServant,
      ask:'Stumble through the accusation. Let him fill in the part you forgot.',
      simple:'“Your man had a… a…”',
      line:'A pass. The fourth one. He walks the park every night at two fif— I don’t believe I’ve granted you an audience.',
      apply:c=>{(c.s.murderClues??={}).doorLog=true;},heat:1,discovery:'crime scene'}
  ]);
  news.set('safeWard',{after:180,where:'vcDowntown',return:true,unless:c=>!clerk(c),
    note:'The watch has moved off the supply counter. Hollis is breathing through his nose again.'});
  // A sworn deposition and a complete chain of proof buy an NCR bid.
  // The sealed account cannot also cause the public scandal.
  add('chamberRook',[
    {id:'pouch',quest:'appeal',when:c=>proof(c)&&c.d.felt&&c.s.patronCharterFound&&
      ['knife','doorLog','autopsy'].every(k=>c.s.murderClues?.[k])&&!c.s.chiefServant&&
      !c.s.rookBriefed&&!c.s.act1Outcome&&!c.dead('deputyRook','vcDowntown'),
      minutes:45,xp:95,reason:'putting a suppressed inheritance on the treaty docket',rep:{ncr:2,stacks:-1},
      set:{murderOutcome:'pouch',murderStage:2,rookBriefed:true},later:'stayed',
      ask:'“The dead man handled my claim. I’ll swear to all three links if you bid. Keep it out of open session.” Forty-five minutes.',
      simple:'“Knife, door, blood. He had my name. You tell your men. Not them.”',
      line:'I can read the names here and watch you win your hour in the sun. Or I can have their grandchildren explaining this at a treaty table. Hold the ribbon. You keep the Charter.'}
  ]);
  news.set('stayed',{after:65,where:'vcDowntown',return:true,
    note:'The blood has been washed off the walk. Only the little holes from the examiner’s pins are left.'});
  const bid=[
    {id:'ownName',quest:'sponsor',when:offer,rep:{stacks:1,vaultCity:-1},karma:5,later:'names',
      ask:'“File it in my name. He never asked me.”',simple:'“Write my name. He didn’t ask.”',
      line:'I’ll have to say you knew what you signed. You can stand up and correct me. I’m hoping you do.'},
    {id:'hisName',quest:'sponsor',when:offer,rep:{vaultCity:1},heat:-1,bargain:'standing',
      ask:'“Keep Calloway’s name on it if you’ll take mine off the watch list.”',
      simple:'“Use his. Take mine off the wall.”',
      line:'One line off the list. I’ll keep the dead man at the top. It’s easier to take up a collection for a dead man.'}
  ];
  add('councilorMarsh',bid);
  news.set('names',{after:120,where:'stacksTenements',return:true,unless:c=>c.dead('tessaStacks'),
    note:'Your name is in chalk on the board. Next to it the scribe has left room for another.'});
  add('chamberMarsh',[
    {id:'withdraw',when:c=>offer(c)&&!c.q.sponsor,quest:'sponsor',rep:{stacks:2,vaultCity:-1},
      ask:'“Take my name off your collection tin. I’ll make my own case.”',
      simple:'“Stop selling me.”',line:'Then I’ll sit the first bid out. You can still bring the Charter. Don’t let Swanson get to three.'},
    {id:'corroborate',when:c=>proof(c)&&enough(c)&&c.d.askedFirst,quest:'appeal',
      ask:'“Mercer turned the old man down. Guthrie had the next name. Ask about the aide. I’ll testify myself.”',
      simple:'“I saw the two tries. I’ll stand up.”',set:{murderStage:2,murderOutcome:'exposed'},rep:{stacks:2,ncr:1},
      heat:2,xp:110,karma:24,reason:'swearing out a complaint in person',later:'bench',
      line:'Put this on the floor and they’ll move the vote up five days. You can still take the Charter instead. Swanson, call the clerk’s widow in.'}
  ]);
  news.set('bench',{after:240,where:'vcCouncil',return:true,
    note:'Someone has scrubbed the aide’s name off the bench. The paint around it is still wet.',rep:{vaultCity:-1}});
  add('auctionClerk',[
    {id:'callIt',stat:['CH',7],bargain:'standing',
      when:c=>!c.s.act1Outcome && c.q.sponsor==='withdraw' && sponsor(c),
      ask:'“Ask Marsh to bid again. This time I’m asking in my own name.”',
      simple:'“Tell her I changed my mind.”',rep:{vaultCity:1},
      line:'She’s nodded. Six hundred. You know she’ll still own your bond? Good. I’ll take her motion when you step forward.'},
    {id:'toes',onlyLow:true,when:c=>!c.s.act1Outcome,more:true,ask:'“Who wins if nobody says anything?” Wiggle all ten toes.',
      line:'They do. You get sent down the pipe in a chain. You’ve still got your feet. If somebody has to buy you, save your strength for the first bend.'}
  ]);
  journals.push(c=>c.d.felt && {
    title:'The other two',done:!!c.q.sponsor,failed:!c.q.sponsor && !!c.s.act1Outcome,
    note:({ownName:'My name goes on the case.',hisName:'Marsh will keep Calloway’s name on it.',
      withdraw:c.d.callIt?'Marsh will bid after all.':'I refused the bid. The Charter stands.'})[c.q.sponsor] ||
      (c.d.askedFirst?'Calloway asked the Proconsul first. He did not ask me.':'A signet and a laundry peg failed the test before my number took.')
  });
  greetings.push((c,k)=>{
    if(k==='chamberMarsh' && c.q.sponsor==='ownName')return 'They pronounced your name correctly this time.';
    if(k==='permitClerk' && c.d.safeWard)return 'The patrol passed my door twice. Didn’t even look in.';
    if(k==='auctionClerk' && c.q.sponsor==='hisName')return 'I’m to read the dead gentleman’s name first.';
  });
})(window.DistrictLife);
