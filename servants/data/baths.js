'use strict';
// Two days in the baths. No vacancy tokens go in the reusable item economy.
// Times are in the district clock, starting at 08:30 on the first morning.
(({cast,add,journals,listeners,greetings})=>{
  const stacks='stacksTenements', town='outerCourtyard', desk='vcDowntown';
  const lastCount=1440+20*60;
  const inTime=c=>c.s.day<=2 && c.p.clockMin<lastCount && !c.s.act1Outcome;
  const open=c=>inTime(c) && !c.q.bed && !c.dead('stServant2',stacks);
  const help=c=>open(c) && c.d.pillow;
  const credit={quest:'bed',xp:60,reason:'settling Edie’s rent',apply:c=>{c.d.pegHeld=0;}};
  const fates={
    backStitch:'I spent three hours mending mattresses at the barracks. Edie got a cot in the airing room until she finds a place.',
    dryWatch:'Edie gets to sleep in the warm room while I cover Tessa’s shift.',
    piecemeal:'Edie got a small room for eight nights, and I kept a 4-cap finder’s fee.',
    mirrorType:'Ione’s son gave up his pigeon loft so Edie could have a room of her own.',
    secondShift:'Edie took a sewing job at the clinic and gets a bunk in back.',
    windowSleep:'I watched over Ione’s boy for the night. Edie got her own room and key.',
    wringer:'I covered Tessa’s laundry shift so Edie could have a bunk until payday.',
    peg:'Edie took the stolen barracks bunk, leaving the caravan seamstress outside for the night.',
    hem:'Edie and the caravan seamstress agreed to share a barracks bunk in exchange for sewing lessons.',
    winter:'Edie signed a winter contract with Mrs. Bellis — warm meals and a bed, back in service until spring.',
    rent:'Ione Bellis guaranteed Edie’s rent for ten nights while Edie keeps her freedom.',
    morgue:'Edie took the seated night job preparing bodies at Dr. Lin’s clinic, with a bunk included.',
    press:'I intimidated Ione Bellis into paying Edie’s rent. Edie won’t forget how I handled it.',
    outside:'All the bunks filled before eight o’clock. Edie had to sleep outside.',
    lost:'Edie was killed before she ever got a safe place to sleep.'
  };
  const finish=(c,id)=>{c.q.bed=id;c.d.pegHeld=0;};
  listeners.push((c,type)=>{
    if (!c.d.pillow || c.q.bed) return;
    if (c.dead('stServant2',stacks)) return finish(c,'lost');
    if (!inTime(c)) {
      finish(c,c.d.bedded?'peg':'outside');
      if (c.d.bedded) {
        c.api.karma(-8);
        if (!c.dead('caravanMira',town)) c.book.dresserToldMira=true;
        c.api.award(35,'getting Edie indoors at another woman’s expense');
      }
    }
  });
  journals.push(c=>c.d.pillow && {
    title:'The second bed', done:!!c.q.bed, failed:['lost','outside'].includes(c.q.bed),
    note:c.q.bed && c.q.bed!=='lost' && c.dead('stServant2',stacks)?'Edie was killed in The Stacks before she could enjoy her new bunk.':fates[c.q.bed] || (c.d.bedded?'Edie took the stolen barracks bunk, leaving the caravan seamstress outside. Nadia checks bunk tags at 20:00 tomorrow.':
      c.d.pegHeld?'I stole an occupied barracks bunk tag from Nadia. There’s still time to return it.':
      'Edie Vale was just freed and needs a bed before 20:00 on Day 2. Talk to Tessa in The Stacks, Dr. Lin in the Courtyard, or Mrs. Ione Bellis in Downtown.')
  });
  cast.stServant2={
    name:'Edie Vale', skin:'Skirt', line:c=>c.q.bed ?
      (c.q.bed==='press'?'You shouldn’t have threatened Mrs. Bellis without asking me.':c.q.bed==='winter'?'Can’t talk long — I’m back on the Bellis household bell again.':'I actually got a full night’s sleep. Imagine that.') :
      c.d.pillow?'My shoes are clean and I’ve got my freedom papers, so why won’t anyone let me rent a bunk?':
        'Been free six hours and I’ve already packed and unpacked my only dress three times. I have nowhere to sleep tonight.'
  };
  add('stServant2',[
    {id:'pillow', when:open, more:true, ask:'“Did someone kick you out of your bunk?”', simple:'“Where you sleep?”',
      line:'Old man Bellis freed me in his will, and his sons wanted my bunk back. Mrs. Bellis would take me in — heated brick for my bad foot and all — but only if I sign another servant contract. Tessa only has two bunks over here, and four people are already splitting them.'},
    {id:'ditch', when:help, more:true, ask:'“Ever think about heading out into the wasteland?”', simple:'“Why not leave town?”',
      line:'I tried — made it as far as the irrigation ditch outside town. What’s a woman supposed to do out there when she’s never lived a day outside Vault City’s walls?'},
    {id:'foot', stat:['PE',7], when:help, more:true, discovery:'clinic',
      ask:'“Your left shoe has a thick lift on the sole. Do you have to stand all day at work?”',
      simple:'“One shoe thick. Foot hurt?”',
      line:'Ever since I was nine. I can mend and wash just fine sitting down, though nobody ever offers a stool. Dr. Lin has stools in her Followers clinic, doesn’t she?'},
    {id:'bedTerms', when:c=>help(c) && !c.dead('dtCitizen2',desk), more:true,
      ask:'“If I talk to Mrs. Bellis in Downtown, what do you want me to tell her?”', simple:'“What me tell Mrs. Bellis?”',
      line:'She lives up near the Vault in Downtown. Tell her I’d still come over for supper — if she lets me knock on the front door like a free woman.'},
    {...credit,id:'morgue', when:c=>help(c) && !c.d.bedded && !c.dead('followersMedic',town) &&
        (c.d.lastBlock===1 || c.d.fragile || c.d.foot || c.d.linSeat || c.d.brickRefused), rep:{followers:1}, karma:6,
      ask:'“Dr. Lin has seated work at the Followers clinic, and they’ll let you sleep in the back.”',
      simple:'“Doctor tent has chair job and bed for you.”',
      line:'I know what I’ll be washing back there — cleaning up the dead. At least they won’t complain about my limp. I’ll take it.'},
    {id:'bedded', when:c=>help(c) && c.d.pegHeld, ask:'“Here — a barracks bunk tag. Don’t ask whose boots are under it.” Hand over the stolen tag.',
      simple:'“Empty bed tag. Here.” Give her the stolen tag.',tone:'bad',
      apply:c=>{c.d.pegHeld=0;},
      line:'Wait — there’s someone’s half-finished dress on that cot. Are you sure it’s empty? Well… if anyone comes looking for it, tell them to see Nadia before evening count.'},
    {id:'reckoning',when:c=>c.q.bed==='piecemeal',ask:'“Need help carrying the rest of your things over to the room?”',
      simple:'“Need help carry bag?”',line:'And how many caps will you charge me for that? Never mind — I’ve still got a bed tonight.'},
    {id:'warmTowel',when:c=>c.q.bed==='wringer' && c.p.clockMin>=c.book.bathVote,
      ask:'“Heard they put you in charge of the bathhouse keys?”',simple:'“You run bathhouse now?”',
      line:'They voted me in! I charge Citizens extra for hot towels, and funny enough they tip twice as much.'},
    {id:'halfHem',when:c=>c.q.bed==='hem',ask:'“How are you getting along with your new roommate?”',simple:'“Roommate nice?”',
      line:'Taught her how to hem a cuff last night. She’s walked across half the wasteland and never owned a second shirt.'},
    {id:'frontDoor',when:c=>['rent','winter','morgue','press','windowSleep'].includes(c.q.bed),
      ask:'“Did you end up going to Mrs. Bellis’s house for supper?”',simple:'“Dinner go good?”',
      line:c=>({rent:'I knocked right on the front door — stood there holding the brass knocker for ten minutes before I had the nerve.',
        windowSleep:'Her boy opened the front door himself and never once ordered me around. I nearly cried into the soup.',
        winter:'We ate in the kitchen, just like before. At least the children were happy to see me.',morgue:'I went, and the second she asked what kind of work I’m doing at Lin’s clinic, the conversation died.',
        press:'You scared the hell out of her. If you ever need favors around Downtown, don’t expect any from her.'})[c.q.bed]}
  ]);
  cast.tessaStacks={name:'Tessa',skin:'Skirt',line:'Two bunks for four of us in The Stacks. If I stay awake longer, it almost feels spacious.'};
  add('tessaStacks',[
    {id:'seam',when:c=>open(c) && !c.d.pillow && (c.s.metMarta||c.s.tomaSpokeStacks) && !c.s.chiefServant,
      ask:'“Who’s that woman over there who keeps folding and refolding her dress?”',simple:'“Why lady keep folding dress?”',
      line:'That’s Edie Vale over on the west side. Old Bellis just freed her in his will, and now she’s got nowhere to sleep. Somebody ought to check on her.'},
    {...credit,id:'wringer',minutes:120,karma:8,rep:{stacks:1},tone:'good',
      when:c=>help(c) && !c.d.bedded && !c.s.chiefServant && c.p.clockMin+120<lastCount,
      ask:'“I’ll work two hours on the laundry wringer so you can rest early and let Edie have the bunk.”',
      simple:'“You sleep now. Me turn laundry crank.” (2 hours)',
      apply:c=>{c.d.pegHeld=0;c.book.bathVote=c.p.clockMin+8*60;},
      line:'Best two hours of sleep I’ve had in a month. Edie gets the bunk every night until payday — and hide those blisters before Vault City figures out how to tax them.'}
  ]);
  cast.barracksServant={name:'Nadia',skin:'PrimitiveFemale',line:c=>c.s.caughtBy?.barracksServant?
    'Last time you stood that close I had to count my pockets. Keep your hands where I can see them.':c.d.bedded?
    'Bunk tag #4 is missing. A caravan seamstress owns the boots under that bed, and your friend Edie is holding her tag.':
    'Barracks bed count is at 20:00 tomorrow night. I’ve got brass bunk tags clipped to my belt — all spoken for.'};
  add('barracksServant',[
    {id:'pinch',crime:'pocket',when:c=>help(c) && !c.s.chiefServant && !c.d.pegHeld && !c.d.bedded,
      roll:['steal',20],apply:c=>{c.d.pegHeld=1;},
      ask:'Lift brass bunk tag #4 off Nadia’s belt while she sorts laundry.',simple:'Steal brass tag from belt.',
      line:'You slip tag #4 off her belt cleanly. Underneath bunk #4 sits a small pair of worn boots with a sewing needle tucked through the laces.',
      fail:{heat:1,rep:{stacks:-1},apply:c=>{(c.s.caughtBy??={}).barracksServant=true;},
        line:'Hands off my belt! Get back to The Stacks before I call Sergeant Stark over here.'}},
    {...credit,id:'hem',when:c=>help(c) && (c.d.pegHeld || c.d.bedded),tone:'good',
      ask:'“I stole bunk tag #4 — give it back to the seamstress. Ask if she’ll split the bunk with Edie in exchange for sewing lessons.”',
      simple:'“Me took tag. Sorry. They share bed and sew together?”',karma:4,
      apply:c=>{c.d.pegHeld=0;c.d.bedded=0;},line:'She agreed — Edie gets the wall side of the cot, and you owe me a week of laundry duty to square taking my tag.'},
    {id:'halfFare',when:c=>c.q.awning==='laundry'&&!c.d.fare&&c.s.tomaSaved&&!c.dead('tomaStacks',stacks),
      bargain:'pay',caps:3,minutes:30,skill:['barter',34],
      ask:'“Six caps to smuggle Toma was steep. I’ll haul your next laundry cart back for 3 caps.” (30 min)',
      simple:'“Give three caps back. Me push cart.” (30 min)',
      line:'Toma told me you’re steady on your feet. Fine — take the cart with the crooked wheel and 3 caps back.'},
    {id:'fare',when:c=>c.q.awning==='laundry'&&!c.d.halfFare,rep:{stacks:1},
      ask:'“Did Toma make it okay in that laundry cart?”',simple:'“Toma okay in cart?”',
      line:'He tipped me a brass coat button when we dumped him out by the fire. I’d call that a smooth ride.'}
  ]);
  cast.dtCitizen2={name:'Ione Bellis',skin:'Skirt',line:c=>c.d.brickRefused?
    'I even wrapped a warm brick for her bad foot. Have you seen how hard stairs are for her?':
    'We have a warm hearth, a clean room, and a winter servant contract ready for Edie. I wouldn’t charge her a single cap.'};
  const widow=c=>help(c) && !c.d.bedded && c.d.bedTerms && !c.d.brickRefused;
  add('dtCitizen2',[
    {...credit,id:'rent',when:widow,stat:['CH',7],rep:{vaultCity:-1,stacks:1},
      ask:'“Edie wants to come for supper — through the front door, as a free woman. Could you just cover her rent instead of a contract?”',
      simple:'“Let her stay free and come front door. Just pay rent?”',tone:'good',
      line:'She always knocked with both fists — I’d know her knock anywhere. Fine. Tell the Stacks keeper I’ll guarantee ten nights’ rent for her.'},
    {...credit,id:'winter',when:widow,rep:{vaultCity:1,stacks:-1},
      ask:'Let Edie sign the winter servant contract and move back into the Bellis house.',simple:'“She can come back to work for you.”',
      line:'She’s already agreed. I kept her supper bowl on the shelf — outsiders think service is all cruelty, don’t they?'},
    {id:'brickRefused',when:widow,more:true,bargain:'favor',
      ask:'“Put Edie’s rent on my tab — I’ll pay you back out of my first wages.”',simple:'“Me pay you back later.”',
      line:'Edie warned me you’d offer that, and she forbade it. She’d rather wash bodies at Dr. Lin’s Followers clinic than owe anyone — go ask Lin if you don’t believe me.'},
    {...credit,id:'piecemeal',when:widow,skill:['barter',44],bargain:'pay',rep:{stacks:-1},karma:-4,caps:4,
      ask:'“Guarantee Edie eight nights in her own room, and pay me 4 caps from the other two nights as a finder’s fee.”',
      simple:'“Pay eight nights for her, four caps for me.”',
      line:'She’d refuse ten nights from me out of pride, yet she’ll take eight if you pocket a cut. Fine — here’s your four caps.'},
    {...credit,id:'press',when:widow,stat:['ST',8],karma:-12,heat:1,rep:{vaultCity:-2},
      ask:'Smash the hearth brick against the wall. “You’re going to pay for Edie’s room, no strings attached.”',simple:'Break brick. “You pay for bed now.”',tone:'bad',
      line:'*Steps back sharply.* Ten nights — the caps will be there before evening. Now get off my step before I call my sons.'}
  ]);
  cast.caravanMira={name:'Mira',skin:'Vault13Female',line:c=>c.book.dresserToldMira?
    'Know what it costs to put up a stranded seamstress in a wagon full of hides? Ask whoever stole her bunk tag.':'Wagon’s loaded. Something about the barracks bunks?'};
  add('caravanMira',[
    {id:'splitBlanket',when:c=>c.book.dresserToldMira && !c.dead('courtyardTrader',town),
      ask:'“I didn’t know bunk #4 belonged to your caravan’s seamstress.”',simple:'“Didn’t know bed was hers.”',
      line:'Well, she knows your face now. Don’t ask me to vouch for you at the gate.',rep:{caravan:-1}},
    {id:'dresserMet',when:c=>c.q.bed==='hem' && !c.dead('courtyardTrader',town),
      ask:'“Nice stitching on your cuffs — did the caravan seamstress fix those?”',simple:'“Who sewed your shirt?”',rep:{caravan:1},
      line:'Edie showed her that stitch. Great for hiding spare caps inside a cuff — and no, you can’t check.'}
  ]);
  add('followersMedic',[{id:'linSeat',when:c=>help(c)&&!c.d.bedded,
    ask:'“Do you have any seated work at the clinic for Edie Vale? She has a bad foot.”',simple:'“Got chair job for Edie?”',
    line:'I’ve got a stool in the back room and plenty of prep work — mostly washing the dead, so the patients don’t complain much.'}]);
  add('tomaStacks',[{id:'lateCount',when:c=>c.s.day>1 && !c.dead('stServant2',stacks),
    ask:'“How did you end up getting beaten by patrol near the fence?”',simple:'“Why patrol hit you?”',
    line:'I was showing Edie how far past the perimeter a freed servant could walk without a collar — stepped over the line myself to prove it wasn’t mined, and walked right into a patrol.'}]);
  greetings.push((c,id)=>id==='followersMedic' && c.q.bed==='morgue'?'Edie’s working out great in the back room — steadier hands than half my volunteers.':null);
})(window.DistrictLife);
