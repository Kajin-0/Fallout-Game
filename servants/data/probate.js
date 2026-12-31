'use strict';
// The estate file concerns the player. It cannot tell the living who killed
// its clerk. The three leads on Citizen’s Walk keep their old flag names.
(({add,cast,greetings,journals,news})=>{
  const clerk=c=>!c.dead('permitClerk','vcDowntown') && c.s.chemDilemma!=='exposed';
  const before=c=>!c.s.patronCharterFound && !c.bag.patronCharter;
  const charter={quest:'drawer',when:before,set:{patronCharterFound:true},give:{patronCharter:1},
    xp:80,reason:'recovering the estate charter'};
  const objection=' Article IV of Vault City’s charter: without a Vault 8 witness on record, no Vault-born person can be resold at auction. Keep this for the Council hearing.';
  add('patronRegistry',[
    {...charter,id:'brassFace',stat:['LK',8],heat:1,crime:'burglary',
      ask:'Jam a bent cap into the registry terminal’s coin return to trip the drawer release.',
      simple:'Shove bent cap into slot.',
      line:'It triggers the drawer latch with a sharp chime, and Calloway’s ribbon-tied charter slides right into your hand.'+objection},
    {...charter,id:'badNumber',onlyLow:true,minutes:35,
      ask:'“Lot Nine! That’s mine!” Sit by the terminal calling out your number until someone helps you.',
      line:'After thirty-five minutes of loud chanting, a sympathetic old clerk walks over and pops the drawer release for you.'+objection},
    {...charter,id:'slideRule',skill:['lockpick',43],roll:['lockpick',30],crime:'burglary',
      when:c=>before(c)&&!c.s.jammed?.drawer09,
      ask:'Reach up through the lower return tray and slide Calloway’s file out without touching the lock.',simple:'Reach under tray and grab paper.',
      line:'From the hallway the drawer still looks locked shut — and Calloway’s original charter petition is in your hand.'+objection,
      fail:{heat:1,apply:c=>{(c.s.jammed??={}).drawer09=true;},
        line:'The feeder roller catches your sleeve and triggers the emergency stop. The lock is jammed, though the card reader and scanner still work.'}}
  ]);
  add('drawerFelt',[
    {id:'felt',when:c=>c.s.patronCharterFound,discovery:'claim',
      ask:'Pull the loose green thread tucked under the drawer’s felt lining.',simple:'Pull green string.',
      line:'Beneath the felt sits a cracked bronze stamping die with two crossed-out test marks: a double-notched servant bunk peg and a Council signet ring like the Proconsul’s. Your lot number (#09) was stamped last.'}
  ]);
  add('proconsulExam',[
    {id:'askedFirst',when:c=>c.d.felt,discovery:'claim',ask:'“I found your signet impression on Calloway’s estate die. Why weren’t you the one he named?”',
      simple:'“Your ring on paper. Why not you?”',
      line:'Calloway wanted a test-case petitioner with no prior obligations to Vault City. I had a family to think of, so I refused — and to his credit, he respected my answer.'}
  ]);
  add('stServant2',[
    {id:'pegMatch',when:c=>c.d.felt,ask:'“This stamping die has a double-notched bunk peg on it. Was that yours?”',simple:'“Two notches — your peg?”',
      line:'That’s my old peg mark. Citizen Calloway tried to sponsor me two years ago, before old Bellis renewed my bond. Never thought I’d be relieved to be stuck with Bellis.'}
  ]);
  add('citizenPhyllis',[
    {id:'secondBed',when:c=>c.d.felt,stat:['IN',6],discovery:'claim',ask:'“Why did Calloway’s bronze die crack after two crossed-out impressions?”',
      line:'That’s an old Vault-Tec single-sponsor contract die — it’s designed to fracture if anyone tries to assign the same charter to two employers. Calloway knew exactly what he was testing when he struck your lot number.'}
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
      skill:['doctor',31],minutes:20,ask:'Ignore the planted knife and check Guthrie’s wrist and collar for medical signs.',
      simple:'Check wrist and neck.',
      line:'There’s a violet surgical-ward stamp inside his wrist, and the knife wound barely bled — Guthrie was already dead from a clinical dose before anyone stabbed him.'},
    {...find('spoon','knife','finding the barman’s notch'),stat:['PE',7],
      ask:'Tilt the planted knife under the streetlight to inspect the handle.',simple:'Look close at knife handle.',
      line:'Three punched notches in a row — The Spittoon marks its kitchen cutlery that way. Someone bought this blade at the bar, and there’s blue lint from a Citizen’s cuff still snagged in the hilt.'}
  ]);
  add('oldSkeev',[
    {...find('tab','knife','tracing the knife backward through the bar'),cost:7,
      ask:'“Here’s 7 caps — who bought one of The Spittoon’s notched kitchen knives last night?”',simple:'“Seven caps. Who bought knife?”',
      line:'Didn’t catch a name — short guy in a crisp Vault 8 jumpsuit. Asked for the rustiest blade I could lift from Curtis’s drawer, threw down twenty caps, and bolted without waiting for change.'}
  ]);
  add('valerieMech',[
    {...find('doorTeeth','doorLog','matching the cache on the maintenance bench',c=>c.bag.probateBadge),
      skill:['repair',35],ask:'“Can you read the last door entry timestamp off the teeth of this access pass?”',
      simple:'“Can you read this keycard?”',
      line:'Gate 4, 02:15 AM — and only Councilor Halvorsen’s personal aide carries Pass #04. Good thing you didn’t swipe it at a reader first; these keys wipe their last log the second you reuse them.'}
  ]);
  add('chamberCorvus',[
    {id:'wardPardon',when:c=>proof(c)&&enough(c)&&clerk(c),crime:'blackmail',quest:'appeal',heat:-2,rep:{vaultCity:-1,followers:2},
      xp:90,reason:'holding the aide’s entry against the Council',set:{murderStage:2,murderOutcome:'blackmailed'},
      ask:'“No caps. Keep Security out of Hollis’s dispensary and Pass Four stays between us.”',
      simple:'“Hands off doctor. I don’t tell.”',tone:'bad',later:'safeWard',
      line:'Write it down? Dear child. If I wrote things down you’d be on your third auction by now. The doctor has my word.'},
    {id:'swallow',stat:['CH',-3],when:c=>proof(c)&&!enough(c)&&!c.s.murderClues?.doorLog&&!c.s.chiefServant,
      ask:'Stumble through the accusation. Let him fill in the part you forgot.',
      simple:'“Your man had a… a…”',
      line:'A pass. The fourth one. He walks the park every night at two fif— I don’t believe I’ve granted you an audience.',
      apply:c=>{(c.s.murderClues??={}).doorLog=true;},heat:1,discovery:'crime scene'}
  ]);
  news.set('safeWard',{after:180,where:'vcDowntown',return:true,unless:c=>!clerk(c),
    note:'Vault City Security has pulled back from the medical supply counter. Dr. Hollis looks like he can finally breathe.'});
  // A sworn deposition and a complete chain of proof buy an NCR bid.
  // The sealed account cannot also cause the public scandal.
  add('chamberRook',[
    {id:'pouch',quest:'appeal',when:c=>proof(c)&&c.d.felt&&c.s.patronCharterFound&&
      ['knife','doorLog','autopsy'].every(k=>c.s.murderClues?.[k])&&!c.s.chiefServant&&
      !c.s.rookBriefed&&!c.s.act1Outcome&&!c.dead('deputyRook','vcDowntown'),
      minutes:45,xp:95,reason:'handing Halvorsen’s secret to the NCR quietly',rep:{ncr:2,stacks:-1},
      set:{murderOutcome:'pouch',murderStage:2,rookBriefed:true},later:'stayed',
      ask:'“Guthrie was handling my charter claim when he was killed. I’ll give you a signed statement tying all three clues to Halvorsen’s aide if the NCR backs my bid quietly.” (45 min)',
      simple:'“Knife, door, blood — all Halvorsen’s man. Help me win bid and NCR gets proof.”',
      line:'I could blow this open right now for an hour of Council fireworks — or hand Shady Sands leverage that’ll last through three treaty talks. Keep your Charter safe; the Republic will back your bid.'}
  ]);
  news.set('stayed',{after:65,where:'vcDowntown',return:true,
    note:'Someone already scrubbed Guthrie’s blood off the Downtown walkway. Only chalk marks remain.'});
  const bid=[
    {id:'ownName',quest:'sponsor',when:offer,rep:{stacks:1,vaultCity:-1},karma:5,later:'names',
      ask:'“File the estate charter under my own name — Calloway never asked my permission.”',simple:'“Use my name, not dead man’s.”',
      line:'If I do, I’ll have to enter it as a disputed petition and let you speak on the Council floor. Honestly, I’m hoping you stand up and set the record straight.'},
    {id:'hisName',quest:'sponsor',when:offer,rep:{vaultCity:1},heat:-1,bargain:'standing',
      ask:'“Leave Calloway’s name at the top of the charter if you’ll pull mine off Security’s watch list.”',
      simple:'“Keep his name. Take mine off bad list.”',
      line:'Done — I’ll clear a mark off your watch file and keep Calloway’s name on top. It’s always easier to rally sympathy around a dead Citizen.'}
  ];
  add('councilorMarsh',bid);
  news.set('names',{after:120,where:'stacksTenements',return:true,unless:c=>c.dead('tessaStacks'),
    note:'Someone chalked your name onto The Stacks bulletin board, leaving a blank line right below it.'});
  add('chamberMarsh',[
    {id:'withdraw',when:c=>offer(c)&&!c.q.sponsor,quest:'sponsor',rep:{stacks:2,vaultCity:-1},
      ask:'“Stop using me as your charity project. I’ll make my own case on the floor.”',
      simple:'“Stop using me. Me talk for myself.”',line:'Fair enough — I’ll sit out the opening bid. Bring Calloway’s Charter forward before Clerk Swanson calls final gavel.'},
    {id:'corroborate',when:c=>proof(c)&&enough(c)&&c.d.askedFirst,quest:'appeal',
      ask:'“Proconsul Mercer turned Calloway down, Guthrie held the estate file, and Halvorsen’s aide entered at 02:15. I’ll testify myself.”',
      simple:'“Me saw proof. Me testify against Halvorsen.”',set:{murderStage:2,murderOutcome:'exposed'},rep:{stacks:2,ncr:1},
      heat:2,xp:110,karma:24,reason:'swearing out a complaint in person',later:'bench',
      line:'Put this on the Council record and they’ll have to move the annexation vote up five days. You can still lay Calloway’s Charter on the table — Swanson, summon Guthrie’s widow.'}
  ]);
  news.set('bench',{after:240,where:'vcCouncil',return:true,
    note:'Someone hastily painted over Halvorsen’s aide’s nameplate in Council Plaza. The paint is still wet.',rep:{vaultCity:-1}});
  add('auctionClerk',[
    {id:'callIt',stat:['CH',7],bargain:'standing',
      when:c=>!c.s.act1Outcome && c.q.sponsor==='withdraw' && sponsor(c),
      ask:'“Ask Councilor Marsh to renew her bid — this time I’m asking her myself.”',
      simple:'“Tell nice council lady me changed mind.”',rep:{vaultCity:1},
      line:'She just nodded — six hundred caps. You understand she’ll still hold your bond papers? Good. Step up to the lectern when you’re ready.'},
    {id:'toes',onlyLow:true,when:c=>!c.s.act1Outcome,more:true,ask:'“Who wins if nobody bids on me?” Wiggle your toes.',
      line:'The City wins, kid — they ship you down the line in a labor chain. Keep your feet under you if it comes to that.'}
  ]);
  journals.push(c=>c.d.felt && {
    title:'The other two',done:!!c.q.sponsor,failed:!c.q.sponsor && !!c.s.act1Outcome,
    note:({ownName:'Councilor Marsh will file the charter under my name.',hisName:'Marsh will keep Calloway’s name on the charter in exchange for clearing my watch file.',
      withdraw:c.d.callIt?'Marsh agreed to renew her bid on my terms.':'I turned down Marsh’s sponsorship. I’ll rely on Calloway’s Charter myself.'})[c.q.sponsor] ||
      (c.d.askedFirst?'Calloway tried to sponsor Proconsul Mercer before naming me on the charter.':'Two other impressions — a Council signet and a servant bunk peg — were crossed out before my lot number was stamped.')
  });
  greetings.push((c,k)=>{
    if(k==='chamberMarsh' && c.q.sponsor==='ownName')return 'At least they pronounced your name right on the floor this time.';
    if(k==='permitClerk' && c.d.safeWard)return 'Security walked right past my dispensary door twice without looking in. Whatever you said to Halvorsen worked.';
    if(k==='auctionClerk' && c.q.sponsor==='hisName')return 'Councilor Marsh instructed me to read Citizen Calloway’s name first.';
  });
})(window.DistrictLife);
