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
    backStitch:'I spent three hours closing up mattresses. Edie has a cot in the airing room until she finds a place.',
    dryWatch:'Edie has the warm room until they find someone to take Tessa’s shift.',
    piecemeal:'Edie has the small room for eight nights. I took a finder’s fee out of her ten.',
    mirrorType:'Ione’s son lost a pigeon loft. Edie got her own room.',
    secondShift:'Edie sews for the dead. The clinic sees she gets a bunk.',
    windowSleep:'I stayed up with Ione’s boy. Edie got the little room and a key of her own.',
    wringer:'Tessa took mornings. Edie has the bed until payday.',
    peg:'The basted coat is still on the step. The dresser spent the night outside.',
    hem:'Edie and the dresser share a room. The rent’s paid in sewing lessons.',
    winter:'Board and supper until spring. Edie belongs to the Bellis household again.',
    rent:'Ione guaranteed the room. Edie gets to keep her own time.',
    morgue:'Edie took the night shift washing the dead. They let her sleep behind the clinic.',
    press:'Ione paid. Edie won’t forget what I did to get her the room.',
    outside:'The bunks filled before I found one. Edie had to sleep out.',
    lost:'There’s a hollow in the pillowcase where Edie used to rest her cheek.'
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
    note:c.q.bed && c.q.bed!=='lost' && c.dead('stServant2',stacks)?'Edie died in the Stacks. The bedding went back to the wash.':fates[c.q.bed] || (c.d.bedded?'Edie signed in. The dresser is outside. Nadia counts pegs at eight tomorrow evening.':
      c.d.pegHeld?'I took an occupied bunk peg from Nadia. There’s still time to put it back.':
      'Find Edie a bunk before eight on the second evening. Tessa works nights. The Bellis widow lives inside.')
  });
  cast.stServant2={
    name:'Edie Vale', skin:'Skirt', line:c=>c.q.bed ?
      (c.q.bed==='press'?'You could have asked me first.':c.q.bed==='winter'?'Don’t keep me. I have a bell again.':'I got some sleep. Imagine that.') :
      c.d.pillow?'The soles of my shoes are clean. You want to tell me why I can’t just sleep on the stairs?':
        'Been free six hours. Packed my dress three times. I know how to fold it so I can sleep on it.'
  };
  add('stServant2',[
    {id:'pillow', when:open, more:true, ask:'“Has somebody put you out?”', simple:'“Where’s your bed?”',
      line:'Old Bellis left me my freedom. His boys want the bunk. Mrs. Bellis would take me back, brick for my feet and all. But she’d keep me. Tessa has two beds over there. Ask how many people sleep in them.'},
    {id:'ditch', when:help, more:true, ask:'“Tried your luck outside?”', simple:'“Road’s free too.”',
      line:'I tried. Got to the ditch. Which side are you supposed to walk on when nobody owns you?'},
    {id:'foot', stat:['PE',7], when:help, more:true, discovery:'clinic',
      ask:'“That shoe’s built up on one side. Do the baths make you stand all day?”',
      simple:'“One shoe tall. Foot hurt?”',
      line:'Since I was nine. I can work sitting down. Nobody ever asks me that. Lin’s got stools in the cold room.'},
    {id:'bedTerms', when:c=>help(c) && !c.dead('dtCitizen2',desk), more:true,
      ask:'“If I see Mrs. Bellis, what should I tell her?”', simple:'“Hot brick lady. What do I say?”',
      line:'She’s up by the Vault. Tell her I’d still come for supper. Tell her I’d like to come through the front.'},
    {...credit,id:'morgue', when:c=>help(c) && !c.d.bedded && !c.dead('followersMedic',town) &&
        (c.d.lastBlock===1 || c.d.fragile || c.d.foot || c.d.linSeat || c.d.brickRefused), rep:{followers:1}, karma:6,
      ask:'“Lin’s got a seated job. They let you sleep on the premises, too.”',
      simple:'“At the tent you can sit and work.”',
      line:'I know what I’d be washing. Least they won’t complain how I touch them. I’ll do it.'},
    {id:'bedded', when:c=>help(c) && c.d.pegHeld, ask:'“A vacancy. Don’t look at the boots.” Hand over the peg.',
      simple:'“Empty. Here.” Give her the stolen peg.',tone:'bad',
      apply:c=>{c.d.pegHeld=0;},
      line:'There’s a half-finished dress on that bed. You sure? Well. If anybody comes back for it, send them to Nadia before count.'},
    {id:'reckoning',when:c=>c.q.bed==='piecemeal',ask:'“Do you want me to bring the rest of your things?”',
      simple:'“More clothes?”',line:'How much do you want to do that? I’ve still got time to sleep tonight.'},
    {id:'warmTowel',when:c=>c.q.bed==='wringer' && c.p.clockMin>=c.book.bathVote,
      ask:'“Who’s holding the bathhouse keys?”',simple:'“You got keys now?”',
      line:'They voted for me. I charge Citizens extra for a hot towel. They come back twice as often.'},
    {id:'halfHem',when:c=>c.q.bed==='hem',ask:'“How’s your roommate?”',simple:'“She fit?”',
      line:'Taught her to turn a cuff last night. She’s been across half the desert and she’s never had a second shirt.'},
    {id:'frontDoor',when:c=>['rent','winter','morgue','press','windowSleep'].includes(c.q.bed),
      ask:'“Did you go back for supper?”',simple:'“Dinner good?”',
      line:c=>({rent:'I used the front. Stood there with the knocker in my hand for ten minutes.',
        windowSleep:'Her boy let me in. Never once asked me to fetch him anything. I nearly cried into the soup.',
        winter:'We ate in the kitchen. The children will be pleased.',morgue:'I did. She asked about work. Conversation died right there.',
        press:'You frightened her. If you ever need that back way through the clinic, go around.'})[c.q.bed]}
  ]);
  cast.tessaStacks={name:'Tessa',skin:'Skirt',line:'Two bunks. Four of us. If I stay up longer it gets quite spacious.'};
  add('tessaStacks',[
    {id:'seam',when:c=>open(c) && !c.d.pillow && (c.s.metMarta||c.s.tomaSpokeStacks) && !c.s.chiefServant,
      ask:'“That woman keeps folding the same dress.”',simple:'“She lost something?”',
      line:'Edie, stitching over on the west side. Woman just got her freedom. Somebody ought to sit with her till it wears off.'},
    {...credit,id:'wringer',minutes:120,karma:8,rep:{stacks:1},tone:'good',
      when:c=>help(c) && !c.d.bedded && !c.s.chiefServant && c.p.clockMin+120<lastCount,
      ask:'“I’ll do two hours at the wringer. Take the early watch and give Edie the bunk.”',
      simple:'“You sleep now. Me turn crank.” Work two hours for Edie’s bed.',
      apply:c=>{c.d.pegHeld=0;c.book.bathVote=c.p.clockMin+8*60;},
      line:'I slept through a search and three babies. Edie gets the bunk at night till payday. Don’t put a name on that blister. They’ll tax it.'}
  ]);
  cast.barracksServant={name:'Nadia',skin:'PrimitiveFemale',line:c=>c.s.caughtBy?.barracksServant?
    'Last time you were here I had to count my fingers. You want to work, you can do it standing where I can see you.':c.d.bedded?
    'Brass number four. A dresser has the boots to go with it, and your friend has the number.':
    'Count’s at eight tomorrow night. A row of brass pegs. Wet boots under the one nearest her elbow.'};
  add('barracksServant',[
    {id:'pinch',crime:'pocket',when:c=>help(c) && !c.s.chiefServant && !c.d.pegHeld && !c.d.bedded,
      roll:['steal',20],apply:c=>{c.d.pegHeld=1;},
      ask:'Slip the brass peg off Nadia’s belt while she sorts linen.',simple:'Take the yellow hook. Quiet.',
      line:'Number four slips into your hand. The boots are small, with a bent sewing needle through the laces.',
      fail:{heat:1,rep:{stacks:-1},apply:c=>{(c.s.caughtBy??={}).barracksServant=true;},
        line:'I had five fingers on that belt. Yours made six. Back to the Stacks before I call the watch again.'}},
    {...credit,id:'hem',when:c=>help(c) && (c.d.pegHeld || c.d.bedded),tone:'good',
      ask:'“I took the peg. Give it back to the dresser. Edie could teach her to sew for half a bunk.”',
      simple:'“I took it. Sorry. They can sew together.”',karma:4,
      apply:c=>{c.d.pegHeld=0;c.d.bedded=0;},line:'She says Edie gets the wall side. You wash their sheets a week. I’ll let you know when your week starts.'},
    {id:'halfFare',when:c=>c.q.awning==='laundry'&&!c.d.fare&&c.s.tomaSaved&&!c.dead('tomaStacks',stacks),
      bargain:'pay',caps:3,minutes:30,skill:['barter',34],
      ask:'“Six for the ride was steep. I’ll take the next load back for three.” Half an hour.',
      simple:'“Three back. Me pull now.”',
      line:'Toma’s told me how well you steer. Use the cart with the bad wheel. They already know about the wall.'},
    {id:'fare',when:c=>c.q.awning==='laundry'&&!c.d.halfFare,rep:{stacks:1},
      ask:'“Did the ride hurt him?”',simple:'“Cart bumpy?”',
      line:'He tipped me a button. We’ll call that a good trip.'}
  ]);
  cast.dtCitizen2={name:'Ione Bellis',skin:'Skirt',line:c=>c.d.brickRefused?
    'I had this all ready for her bad foot. Have you ever seen her try to climb a stair?':
    'We have a fire, a place, a winter bond already made out. I won’t charge her a cent.'};
  const widow=c=>help(c) && !c.d.bedded && c.d.bedTerms && !c.d.brickRefused;
  add('dtCitizen2',[
    {...credit,id:'rent',when:widow,stat:['CH',7],rep:{vaultCity:-1,stacks:1},
      ask:'“She’ll come to supper. Through the front this time. Will you stand her rent?”',
      simple:'“Front door. Please. Just pay for bed.”',tone:'good',
      line:'She used to knock with both fists. I could tell it was her. Tell the keeper at the baths I’ll guarantee ten nights.'},
    {...credit,id:'winter',when:widow,rep:{vaultCity:1,stacks:-1},
      ask:'Leave them to settle on a winter bond.',simple:'“She can come home.”',
      line:'She’s agreed. I kept her bowl. You people think it’s all one way.'},
    {id:'brickRefused',when:widow,more:true,bargain:'favor',
      ask:'“Put her rent against my first free wages.”',simple:'“Take my pay. Later.”',
      line:'She said you’d offer that. She absolutely forbids it. Apparently the two of you would prefer she wash corpses in Lin’s tent. Go ask her.'},
    {...credit,id:'piecemeal',when:widow,skill:['barter',44],bargain:'pay',rep:{stacks:-1},karma:-4,caps:4,
      ask:'“Eight nights in a room of her own. Pay me four caps out of the other two for bringing her over.”',
      simple:'“Eight for her. Two nights in money for me.”',
      line:'She wouldn’t take ten nights from me. I suppose she’ll take eight from you.'},
    {...credit,id:'press',when:widow,stat:['ST',8],karma:-12,heat:1,rep:{vaultCity:-2},
      ask:'Crack the brick against the wall. “You’re going to buy her that room.”',simple:'Break the brick. “Pay.”',tone:'bad',
      line:'Ten nights. The money will be there. I’m sending for my sons.'}
  ]);
  cast.caravanMira={name:'Mira',skin:'Vault13Female',line:c=>c.book.dresserToldMira?
    'Know what it costs to put up a dressmaker in a wagon full of hides? I do.':'The wagon’s loaded. What about the bunks?'};
  add('caravanMira',[
    {id:'splitBlanket',when:c=>c.book.dresserToldMira && !c.dead('courtyardTrader',town),
      ask:'“I didn’t know whose peg it was.”',simple:'“Didn’t know her.”',
      line:'She knew yours. Don’t ask me to put a word in at the gate.',rep:{caravan:-1}},
    {id:'dresserMet',when:c=>c.q.bed==='hem' && !c.dead('courtyardTrader',town),
      ask:'“Is that the dresser’s work?”',simple:'“Who did your sleeves?”',rep:{caravan:1},
      line:'Edie showed her the stitch. Good for hiding a little coin. No, you can’t check.'}
  ]);
  add('followersMedic',[{id:'linSeat',when:c=>help(c)&&!c.d.bedded,
    ask:'“Any work here for a woman who’s bad on her feet?”',simple:'“Edie can wash sitting down?”',
    line:'I’ve got a stool in back and enough work to keep her. Some of the customers are a little stiff.'}]);
  add('tomaStacks',[{id:'lateCount',when:c=>c.s.day>1 && !c.dead('stServant2',stacks),
    ask:'“How did you miss count?”',simple:'“Why late?”',
    line:'Was showing Edie how far she could go without a collar. I stepped over the line to show her it wasn’t mined.'}]);
  greetings.push((c,id)=>id==='followersMedic' && c.q.bed==='morgue'?'Edie can tie a jaw one-handed now.':null);
})(window.DistrictLife);
