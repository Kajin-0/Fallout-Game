'use strict';
(({add,scene,cast,news,greetings})=>{
  const short=(who,rows,during)=>scene(who,rows,{low:true,during});
  const friend=c=>!c.s.chiefServant&&!c.s.act1Outcome;
  const guest=c=>friend(c)&&!c.dead('courtyardTrader','outerCourtyard');
  cast.vexStacks={name:'Vex',skin:'LongHairJacket',line:'Roxy sent you? What’s the sign?'};
  short('vexStacks',[
    {id:'blink',ask:'Stand still. Open and shut your eyes like a light going out.',
      line:'Good. Now tell me what you see in that dark.'},
    {id:'darkSleeve',from:'blink',ask:'“You.” Take hold of his cuff.',
      line:'Hell of a way to teach a lesson. You’re right. You could make it through holding on to a cuff. There’s six blind men at the mill.'},
    {id:'darkHand',from:'blink',ask:'“My hand. Now I don’t.”',
      line:'Hold on to it. The switch in the pipe tunnel has three teeth. Put your sleeve over the two short ones. Pull the string I’ll leave on the long one. There’s no going back.'},
    {id:'darkWalk',from:'darkSleeve',ask:'Practice taking turns in a chain. Do it for an hour.',
      minutes:60,rep:{stacks:1},later:'sixMen',
      line:'By the end of the hour one of them’s got my wallet. Can’t imagine who. Now we know six more people can come with us.'}
  ],c=>friend(c)&&c.d.hideEyes&&!c.s.manifoldStatus&&!c.dead('walker21','processingGate'));
  news.set('sixMen',{where:'processingGate',after:20,return:true,unless:c=>c.dead('walker21'),
    note:'There’s an extra length of cuff sewn onto Roxy’s jacket. Six neat handholds.'});
  add('geckoManifold',[{id:'longTooth',quest:'collar',when:c=>c.d.darkHand&&friend(c)&&!c.s.manifoldStatus&&
    !c.dead('vexStacks','stacksTenements')&&!c.dead('walker21','processingGate'),
    ask:'Wrap the short teeth. Pull Vex’s string on the long one. Blackout. Lose the quiet way.',
    set:{manifoldStatus:'sabotaged'},xp:90,reason:'opening the lamp circuit with Vex',heat:1,
    apply:c=>{c.api.cell('bell',2);c.api.cell('gate',-2);c.api.cell('ledger',-1);},
    line:'White, then a spot that stays with you for a while. The little test lamp doesn’t light again. A guard on the other side of the wall has heard it too.'}]);
  short('tunnelRunner',[
    {id:'wrongSong',ask:'“Your pipe got somebody breathing in it.”',
      line:'Doesn’t stop. Not all night. I used to put my head up to it and ask him what I should tell his mother.'},
    {id:'answerPipe',from:'wrongSong',ask:'“What he tell you?”',
      line:'He’d tell me to get the hell out of the water. I held one end of the rope when they let the water in. For about a minute. That part I didn’t tell her.'},
    {id:'stopPipe',from:'wrongSong',ask:'Put a thumb over the little brass hole.',
      line:'Well, you can hear the claws now. Lovely. That’s the way to the flooded place. Listen for more than one.'},
    {id:'standTogether',from:'answerPipe',ask:'“I hold one end this time. You say when to let go.”',
      when:c=>!c.s.cisternCleared&&!c.s.bexCisternAlly&&!c.dead('bexCistern','vcOverflowCistern'),
      set:{bexCisternAlly:true},apply:c=>c.api.cell('gate',1),xp:25,reason:'keeping hold of the line for Trix',
      line:'Once. When you go through the oval hatch, I’ll be on the other side. If it gets bad I’m leaving. I need you to understand that.'}
  ],c=>friend(c)&&!c.s.cisternCleared);
  short('courtyardTrader',[
    {id:'twoPrice',ask:'“Your prices got a little one and a big one. I’ll take little.”',
      line:'Little one’s what I paid. I tell you what. See that stack of empties? Fifty of those and I’ll give you a reason to come back.'},
    {id:'stackFifty',from:'twoPrice',ask:'Carry the empties. Count them in piles of five. Forty minutes.',minutes:40,
      line:'Forty-nine. One’s got a bug in it. I can’t pay on a full bottle.'},
    {id:'buyBug',from:'stackFifty',ask:'“Bug bought it. Pay me.” Hold out a hand for the whole wage.',
      caps:4,bargain:'pay',line:'Fine. Four caps. Next time I’ll have Mira count the damned things.'},
    {id:'keepBug',from:'stackFifty',ask:'“I’ll wait for it.” Set the bottle by Mira’s wheel.',
      when:c=>guest(c)&&!c.dead('caravanMira'),rep:{caravan:1},later:'cork',line:'Your bug’s got all day. My wagon goes first thing. Tell Mira you can have the collar off the bottle.'},
    {id:'drinkPrice',from:'twoPrice',ask:'“Your little one got a little one too?”',
      line:'There’s always a smaller one. Ask the woman loading outside how much I paid her to bring that in.'}
  ]);
  news.set('cork',{after:60,where:'outerCourtyard',unless:c=>c.dead('caravanMira'),
    note:'An empty bottle rolls under the wagon. Mira finished punching a hole through the cork.'});
  cast.caravanMira={name:'Mira',skin:'Vault13Female',line:'Fill a wagon right and you can tip it with a finger. Just don’t.'};
  short('caravanMira',[
    {id:'underWheel',ask:'“Little price for you too?” Tilt the empty bottle.',
      line:'No price. I get a cut of whatever falls off. So far I’ve made a left boot. Quick. What’s the secret to folding a sheet?'},
    {id:'loaf',from:'underWheel',ask:'Roll it up and sit on it.',
      line:'Riding thirty miles on that, I’d give you a week’s pay for another. Keep sitting. I’ve got a cigarette on this.'},
    {id:'corners',from:'underWheel',ask:'Tuck the two dirty corners inside the two clean ones.',
      minutes:15,rep:{caravan:1},line:'Close. Pick it up with the dirty side out. The officer checks the stains and never bothers to unfold it.'},
    {id:'shirtPocket',from:'corners',ask:'“If I put a name in there, will you take it far?”',
      when:c=>c.d.pillow&&!c.dead('stServant2','stacksTenements'),
      line:'I can get it to the road. If it’s Edie tell her I have her good shoes. Lin needs somebody who can work sitting down.',
      apply:c=>{c.d.linSeat=1;}}
  ],c=>guest(c)&&c.s.metBram&&(c.d.drinkPrice||c.d.cork));
  short('barracksServant',[
    {id:'elbows',ask:'“How you wash inside your elbows?”',
      line:'I work next to somebody. You get her back, she gets yours. You ever seen a Citizen wash anybody but himself?'},
    {id:'elbowKid',from:'elbows',ask:'“Babies.”',
      line:'Their babies? We wash those too. I used to wash the woman that wakes me up to come and wash her sheets.'},
    {id:'washTwo',from:'elbows',ask:'Roll up both sleeves. “I get yours.” Work for twenty minutes.',
      minutes:20,rep:{stacks:1},line:'Scrub the blue out. Thank you. If he tells you you can’t sleep here, ask him whose name’s on the wash list.'},
    {id:'warmLeg',from:'elbowKid',ask:'“Who washed Edie? Her bad foot?”',
      when:c=>c.d.pillow&&!c.q.bed,
      line:'Oh, Lin used to do that. There’s a sitting job over there. Ask Edie what she thinks of washing dead people.',
      apply:c=>{c.d.linSeat=1;}}
  ],c=>friend(c)&&(c.s.tomaSpokeStacks||c.d.pillow)&&!c.s.caughtBy?.barracksServant);
  short('followersMedic',[
    {id:'ninety',ask:'“You put sand back inside that glass?”',
      line:'I turn it over for the boiling. You see that little neck? Watch it. If it jams, the next man gets whatever the last man had.'},
    {id:'shakeGlass',from:'ninety',ask:'“Stuck!” Pick it up and shake it.',
      minutes:20,line:'You’ve just dirtied twenty good minutes. We’ll have to start over. No. Stay. I know the feeling.'},
    {id:'redHand',from:'ninety',ask:'Lean close and point to the drips going up the outside.',
      line:'That’s the waste backing up. God. Go to the tank. Put your palm over the tube and take it off when the sand runs out.',set:{gaugeSeen:true,linDrain:true}},
    {id:'newGlass',from:'shakeGlass',ask:'Stay and watch another turn. Count out loud.',
      minutes:20,rep:{followers:1},karma:3,
      line:'This one goes to a man who can hear every number you counted through the wall. He says you missed sixteen. Twice.'}
  ]);
  add('rinse',[{id:'hotPalm',when:c=>c.d.redHand&&!c.s.returnGauge,minutes:20,set:{returnGauge:true},
    xp:20,reason:'timing the wash return for the clinic',ask:'Hold your palm over the tube for one long turn of the glass.',
    line:'The top glass fills, the lower one doesn’t move. Lin taps the metal twice. Take the bad news to Vance at the gate.'}]);
  short('fieldClerk',[
    {id:'mouse',ask:'“There’s a mouse in your drawer.” Scratch twice under the counter.',
      line:'The gray one? Not again. I moved the schedule up here. It’s the fat one I’m worried about. He chewed the first three days right off the month.'},
    {id:'bringMouse',from:'mouse',ask:'“He needs a little house.” Fold the corner of the book over.',
      line:'Out. You’ll have me sending the truck to the same house three times.'},
    {id:'mouseTrack',from:'mouse',ask:'Trace the scratches over the keyhole.',
      line:'Those are mine. Can’t see the keyhole after sundown. Run a wet rag over the slot, lay it on clean paper. Gives you a print.'},
    {id:'mouseDays',from:'bringMouse',ask:'“Same house. Same people?”',
      line:'No, new names. With a little work you can get four paydays out of one family. I didn’t say that.'}
  ],c=>friend(c)&&!c.s.stampLifted&&!c.s.sealDelivered);
  add('stampPress',[{id:'wetPrint',quest:'impression',when:c=>c.d.mouseTrack&&friend(c)&&!c.s.stampLifted&&!c.s.sealDelivered&&!c.bag.notarySeal,
    minutes:35,heat:1,xp:60,reason:'copying a usable notch from the stamp drawer',set:{sealDelivered:true},
    apply:c=>c.api.cell('ledger',1),ask:'Take the clerk’s print on a wet rag. Wring it out on the petition. Leave the seal.',
    line:'The first two prints run. The third stays on the sheet. By the time you put the rag back the clerk has called a guard.'}]);
  short('innerGateGuard',[
    {id:'howHigh',ask:'Look up at the wall. “You lift all that every time?”',
      line:'With this little button. One finger. See that line? Anybody on it gets measured, anybody over it gets turned back.'},
    {id:'littleFinger',from:'howHigh',ask:'Reach for the button with your smallest finger.',
      heat:1,line:'I said one. I didn’t say yours. Another inch and you’d be eating left-handed.'},
    {id:'tooSmall',from:'howHigh',ask:'Crouch. “Under.”',
      line:'That’s funny. When the little ones come for their shots they hold on to the back of the nurse just like that. Bring the doctor a receipt from the Annex. Let her runner tell me you’re coming.'},
    {id:'littleOne',from:'tooSmall',ask:'“Who tells you when YOU can come?”',
      line:'My daughter. Six years old. She goes in without me. She has a number on her card I can’t get.'}
  ],c=>!c.s.downtownCleared&&!c.s.act1Outcome);
  greetings.push((c,id)=>{
    if(id==='walker21' && c.d.sixMen)return 'Hold on tight. Somebody’s got the other end.';
    if(id==='courtyardTrader' && c.d.buyBug)return 'I can’t afford to pay you for any more bugs.';
    if(id==='caravanMira'&&c.d.loaf)return 'My week’s pay’s pretty close to a cigarette. We’re even.';
    if(id==='innerGateGuard'&&c.d.littleFinger)return 'Keep it tucked in.';
  });
})(window.DistrictLife);
