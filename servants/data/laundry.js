'use strict';
(({add,scene,cast,news,greetings})=>{
  const short=(who,rows,during)=>scene(who,rows,{low:true,during});
  const friend=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  const guest=c=>friend(c)&&!c.dead('courtyardTrader','outerCourtyard');
  cast.vexStacks={name:'Vex',skin:'LongHairJacket',line:'Roxy sent you? What’s the signal?'};
  short('vexStacks',[
    {id:'blink',ask:'Stand still and open and shut your eyes slowly like a light going out.',
      line:'That’s the signal. Now tell me what you can still see in the dark.'},
    {id:'darkSleeve',from:'blink',ask:'“I can find you.” Grab hold of his coat sleeve.',
      line:'Hah — smart way to make a point. You’re right: folks can walk out in the dark holding onto sleeves. We’ve got six blind servants down at the mill.'},
    {id:'darkHand',from:'blink',ask:'“See my hand? Now it’s gone in the dark!”',
      line:'Hold onto that thought. The floodlight relay down in the pipe tunnel has three contacts. Wrap your sleeve over the two short ones, then yank the string I’ll tie to the long one. Just know there’s no turning back once the lights blow.'},
    {id:'darkWalk',from:'darkSleeve',ask:'Practice walking blind in a hand-on-sleeve chain for an hour.',
      minutes:60,rep:{stacks:1},later:'sixMen',
      line:'By the end of the hour one of them somehow lifted my wallet — no idea who. At least we know six more people can make it out with us now.'}
  ],c=>friend(c)&&c.d.hideEyes&&!c.s.manifoldStatus&&!c.dead('walker21','processingGate'));
  news.set('sixMen',{where:'processingGate',after:20,return:true,unless:c=>c.dead('walker21'),
    note:'Someone sewed an extra length of cloth onto Roxy’s jacket sleeve with six neat handholds.'});
  add('geckoManifold',[{id:'longTooth',quest:'collar',when:c=>c.d.darkHand&&friend(c)&&!c.s.manifoldStatus&&
    !c.dead('vexStacks','stacksTenements')&&!c.dead('walker21','processingGate'),
    ask:'Wrap the two short contacts and yank Vex’s string on the long one to blow the floodlights. (No going back to the quiet route.)',
    set:{manifoldStatus:'sabotaged'},xp:90,reason:'opening the lamp circuit with Vex',heat:1,
    apply:c=>{c.api.cell('bell',2);c.api.cell('gate',-2);c.api.cell('ledger',-1);},
    line:'A blinding white flash leaves purple spots in your eyes. The test lamp dies for good — and a guard on the far side of the wall definitely heard the bang.'}]);
  short('tunnelRunner',[
    {id:'wrongSong',ask:'“Hey, your pipe sounds like somebody’s breathing inside it.”',
      line:'Never stops, not even all night. I used to press my ear against it and ask Connar what I ought to tell his mother.'},
    {id:'answerPipe',from:'wrongSong',ask:'“What did he tell you back?”',
      line:'He’d tell me to get the hell out of the water. I held one end of his safety rope when the flood came — for about a minute, before I let go. Never told her that part.'},
    {id:'stopPipe',from:'wrongSong',ask:'Press your thumb over the whistling brass vent hole.',
      line:'Great — now you can hear the claws scratching instead. That pipe leads straight to the flooded cistern, and there’s more than one critter down there.'},
    {id:'standTogether',from:'answerPipe',ask:'“I’ll hold the rope with you this time. You tell me when to let go.”',
      when:c=>!c.s.cisternCleared&&!c.s.bexCisternAlly&&!c.dead('bexCistern','vcOverflowCistern'),
      set:{bexCisternAlly:true},apply:c=>c.api.cell('gate',1),xp:25,reason:'keeping hold of the line for Trix',
      line:'Deal — just this once. Climb through the oval cistern hatch and I’ll meet you on the other side. Just understand: if things go ugly, I’m running.'}
  ],c=>friend(c)&&!c.s.cisternCleared);
  short('courtyardTrader',[
    {id:'twoPrice',ask:'“Your price board has a small number and a big number. Can I pay the small one?”',
      line:'The small number is what I paid wholesale. Tell you what: stack fifty of those empty bottles over there and I’ll pay you.'},
    {id:'stackFifty',from:'twoPrice',ask:'Carry and stack the empty bottles in neat piles of five. (40 minutes)',minutes:40,
      line:'Forty-nine empty bottles. That fiftieth one has a beetle crawled inside — can’t pay full rate for an occupied bottle.'},
    {id:'buyBug',from:'stackFifty',ask:'“Then the bug bought it! Pay me my caps.” Hold out your hand.',
      caps:4,bargain:'pay',line:'Ha — fine, take your four caps. Next time I’m making Mira count the damn bottles.'},
    {id:'keepBug',from:'stackFifty',ask:'“I’ll wait for the bug to walk out.” Set the bottle by Mira’s wagon wheel.',
      when:c=>guest(c)&&!c.dead('caravanMira'),rep:{caravan:1},later:'cork',line:'Your bug’s got all day; my wagon rolls at dawn. Tell Mira you can keep the bottle cap if it leaves.'},
    {id:'drinkPrice',from:'twoPrice',ask:'“Is there an even smaller price under the small price?”',
      line:'Always is. Go ask Mira — the woman loading outside — how little I paid her to haul that stuff in.'}
  ]);
  news.set('cork',{after:60,where:'outerCourtyard',unless:c=>c.dead('caravanMira'),
    note:'An empty bottle rolls out from under the wagon. Mira punched air holes through the cork for your beetle.'});
  cast.caravanMira={name:'Mira',skin:'Vault13Female',line:'Pack a wagon right and you can tip it with one finger. Just don’t actually try.'};
  short('caravanMira',[
    {id:'underWheel',ask:'“Did Bram pay you the tiny price too?” Hold up the empty bottle.',
      line:'Not even a price — I get whatever falls off the back, which so far is one left boot. Quick: what’s the trick to folding a dirty sheet?'},
    {id:'loaf',from:'underWheel',ask:'Roll the sheet into a cushion and sit right on it.',
      line:'Riding thirty miles on a plank wagon, I’d pay a week’s wages for a seat pad like that. Stay put — I’ve got a cigarette riding on a bet about this.'},
    {id:'corners',from:'underWheel',ask:'Tuck the two dirty corners neatly inside the two clean ones.',
      minutes:15,rep:{caravan:1},line:'Almost! Actually, fold the dirty side out — inspectors check the stains right away and never bother unfolding it to see what’s inside.'},
    {id:'shirtPocket',from:'corners',ask:'“If I hide a friend’s name in your wagon, can you help her?”',
      when:c=>c.d.pillow&&!c.dead('stServant2','stacksTenements'),
      line:'I can help get her out of the rain. If you mean Edie, tell her I’ve got her good shoes — and Dr. Lin needs someone at the clinic who can work sitting down.',
      apply:c=>{c.d.linSeat=1;}}
  ],c=>guest(c)&&c.s.metBram&&(c.d.drinkPrice||c.d.cork));
  short('barracksServant',[
    {id:'elbows',ask:'“How do you scrub the backs of your own elbows?”',
      line:'You wash alongside a friend — I scrub hers, she scrubs mine. Ever notice how Citizens never wash anybody except themselves?'},
    {id:'elbowKid',from:'elbows',ask:'“What about their babies?”',
      line:'We wash their babies too. Hell, I used to bathe the woman who now wakes me up at dawn to scrub her bedsheets.'},
    {id:'washTwo',from:'elbows',ask:'Roll up both sleeves. “I’ll scrub your arms for you!” Work for twenty minutes.',
      minutes:20,rep:{stacks:1},line:'Careful not to scrub the blue out of your suit — thanks, kid. If anyone tries kicking you out of the barracks, ask whose name is on the wash list.'},
    {id:'warmLeg',from:'elbowKid',ask:'“Who used to help wash Edie’s bad foot?”',
      when:c=>c.d.pillow&&!c.q.bed,
      line:'Dr. Lin used to tend it. Speaking of which, Lin has sitting work at the clinic — ask Edie if she minds washing bodies in the morgue.',
      apply:c=>{c.d.linSeat=1;}}
  ],c=>friend(c)&&(c.s.tomaSpokeStacks||c.d.pillow)&&!c.s.caughtBy?.barracksServant);
  short('followersMedic',[
    {id:'ninety',ask:'“Why do you keep flipping that little sand-glass over?”',
      line:'To time how long I boil the tools. Watch the narrow middle — if the sand jams, the next patient catches whatever the last one had.'},
    {id:'shakeGlass',from:'ninety',ask:'“Look, it’s stuck!” Pick up the hourglass and give it a good shake.',
      minutes:20,line:'Great — you just ruined a twenty-minute sterilization run. We have to start over. No, stay — I know the urge to shake broken things.'},
    {id:'redHand',from:'ninety',ask:'Lean close and point at the brown water backing up out of the pipe.',
      line:'That’s dirty waste water backing up! Damn it — go over to the rinse tank, hold your palm over the outflow tube, and time it for one full sand-glass.',set:{gaugeSeen:true,linDrain:true}},
    {id:'newGlass',from:'shakeGlass',ask:'Sit patiently through another twenty-minute timer and count the seconds out loud.',
      minutes:20,rep:{followers:1},karma:3,
      line:'These clean tools are for a patient who heard every single number through the tent wall. He says you skipped sixteen — twice.'}
  ]);
  add('rinse',[{id:'hotPalm',when:c=>c.d.redHand&&!c.s.returnGauge,minutes:20,set:{returnGauge:true},
    xp:20,reason:'timing the wash return for the clinic',ask:'Hold your palm over the Auto-Doc outflow tube for one full twenty-minute run of the timer.',
    line:'The upper sight-glass fills right up, while the return pipe stays dead dry. Lin taps the casing twice — take the bad news straight to Officer Vance at the gate.'}]);
  short('fieldClerk',[
    {id:'mouse',ask:'“Hey, there’s a mouse in your desk drawer!” Scratch twice under his counter.',
      line:'The gray one again?! I moved the duty schedule up top — it’s the fat one I’m worried about, he chewed the first three days right off the calendar.'},
    {id:'bringMouse',from:'mouse',ask:'“Mouse needs a little roof.” Fold the corner of his open ledger page down.',
      line:'Get out of here! Fold that page and I’ll accidentally send the labor truck to the same house three times.'},
    {id:'mouseTrack',from:'mouse',ask:'Trace the fresh scratch marks around his locked drawer keyhole.',
      line:'Those are from my own key — can’t see the slot after dark. Press a damp rag over the stamp slot and blot it on paper; picks up a clean print.'},
    {id:'mouseDays',from:'bringMouse',ask:'“Same house three times? Same people inside?”',
      line:'No, brand-new names every time. With creative paperwork you can squeeze four paydays out of one household — and you didn’t hear that from me.'}
  ],c=>friend(c)&&!c.s.stampLifted&&!c.s.sealDelivered);
  add('stampPress',[{id:'wetPrint',quest:'impression',when:c=>c.d.mouseTrack&&friend(c)&&!c.s.stampLifted&&!c.s.sealDelivered&&!c.bag.notarySeal,
    minutes:35,heat:1,xp:60,reason:'copying a usable notch from the stamp drawer',set:{sealDelivered:true},
    apply:c=>c.api.cell('ledger',1),ask:'Lift Taggart’s stamp impression with a damp rag, transfer it onto the petition, and leave the metal seal untouched.',
    line:'The first two tries smudge, but the third impression sticks cleanly to the petition. By the time you tuck the rag away, Taggart’s already yelling for a guard.'}]);
  short('innerGateGuard',[
    {id:'howHigh',ask:'Look up at the giant inner gate wall. “You lift that whole wall up every time?”',
      line:'With this one little button — one finger. See that painted line? Stand on it and you get searched; step over it without a pass and you get bounced.'},
    {id:'littleFinger',from:'howHigh',ask:'Poke toward his gate button with your pinky finger.',
      heat:1,line:'I said one finger — I didn’t say yours! Reach an inch closer and you’ll be eating left-handed.'},
    {id:'tooSmall',from:'howHigh',ask:'Crouch down real low. “What if I sneak right under?”',
      line:'Hah — cute. Kids coming in for shots duck behind the clinic nurse just like that. Bring Dr. Lin an Annex delivery receipt and have her runner vouch for you.'},
    {id:'littleOne',from:'tooSmall',ask:'“Who decides when YOU get to go inside Downtown?”',
      line:'My six-year-old daughter. She’s a Citizen — walks right in without me, carrying a card clearance I’ll never earn.'}
  ],c=>!c.s.downtownCleared&&!c.s.act1Outcome);
  greetings.push((c,id)=>{
    if(id==='walker21' && c.d.sixMen)return 'Grab hold of my sleeve tight — someone’s holding the other end.';
    if(id==='courtyardTrader' && c.d.buyBug)return 'I’m not paying you for any more bottled bugs.';
    if(id==='caravanMira'&&c.d.loaf)return 'A week of my pay is worth about one cigarette anyway. We’re even.';
    if(id==='innerGateGuard'&&c.d.littleFinger)return 'Keep those fingers tucked away from my gate button.';
  });
})(window.DistrictLife);
