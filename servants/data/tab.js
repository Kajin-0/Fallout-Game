'use strict';
// The saloon has two games. Red takes money at the table. Off the table
// a group of teamsters are betting away somebody else's boots.
(({add,news,greetings,cast})=>{
  const house='vcSpittoon';
  const table=c=>!c.s.redCaught && !c.dead('redGambler',house);
  const circle=c=>!c.q.soles&&!c.dead('barPatron1',house)&&!c.dead('barCaravan1',house);
  const shoes=c=>circle(c)&&(c.d.woodenFoot||c.d.spikes||c.d.evens);
  const bare={quest:'soles',xp:35,reason:'settling the bet on the spare boots'};
  cast.barPatron1={line:'Don’t move your foot. Anybody asks, my boots are right here under the table.'};
  cast.barCaravan1={line:'I stood eight hours at a dead stop today and it cost me two caps. Gonna make it back sitting down.'};
  add('barPatron1',[
    {id:'woodenFoot',when:circle,more:true,ask:'“How much of you is in hock?”',simple:'“Where shoes?”',
      line:'All the way up to the knees. Freight guard bet me I couldn’t walk a straight line. My wife’s out there looking for me. Don’t look.'},
    {id:'spikes',when:circle,stat:['PE',7],more:true,discovery:'boots',
      ask:'“Those heels point the wrong way. You’ve got the stool in your shoes.”',simple:'“Chair’s got feet!”',
      line:'Walks straighter than I do. I’ve a week on the road tomorrow. Don’t let that guard carry them off.'},
    {...bare,id:'heel',stat:['AG',8],when:shoes,minutes:15,rep:{caravan:-1,stacks:1},later:'sock',
      ask:'“Put them on me under the table. You walk right behind me.”',simple:'Do the walking for him.',
      line:'First time in a year anybody’s cheered the sight of me standing up. I think the guard saw your face in the mirror.'},
    {id:'wrongPair',when:c=>c.d.sock,ask:'“I thought you won them back.”',simple:'“No boots?”',
      line:'I did. Now she’s got the right one, too.'}
  ]);
  add('barCaravan1',[
    {id:'evens',when:circle,skill:['gambling',28],discovery:'boots',more:true,
      ask:'“Why are you laying five to two on the drunk when you’re holding the shoes?”',simple:'“Who bets against you?”',
      line:'Everyone. Means I win small if I win. If he gets the boots off that stool without me seeing I can stop gambling forever.'},
    {...bare,id:'spread',when:c=>shoes(c)&&c.p.caps>=4,skill:['gambling',38],roll:['gambling',30],rep:{caravan:1},karma:-4,caps:6,bargain:'pay',
      ask:'“Six for a call. Bet on the width of the line instead. I’ll buy in for four.”',simple:'“Wide line. Six if I win.”',tone:'bad',
      fail:{cost:4,minutes:5,line:'He moves the line with the toe of his boot. That cost you four. I’ll hear another proposition.'},
      line:'Here’s your six. Fellow’s bare to the knee. Had me scared there when he put both hands down.'},
    {...bare,id:'eyesFront',when:shoes,stat:['CH',7],roll:['speech',24],rep:{caravan:1},karma:7,later:'goodFit',
      ask:'“You could be the first man in the yard to pay a fellow for walking away.”',
      simple:'“Give him shoes. Nobody comes back.”',
      fail:{rep:{caravan:-1},line:'I already paid a man to walk away today. Here you are back.'},
      line:'All right, walk. Next time you see the master tell him I kept a good man on his feet.'},
    {...bare,id:'holdUp',when:shoes,stat:['ST',8],minutes:20,heat:1,rep:{caravan:-2},tone:'bad',
      ask:'Hoist the corner of the table. “You try walking on these boards.”',
      simple:'Tip it. “Your turn.”',
      line:'Put it down, asshole. Take ’em. First time I see that face in my yard I’m going to charge admission.'},
    {...bare,id:'softWear',when:shoes,skill:['barter',30],take:{whiskey:1},karma:5,rep:{stacks:1},bargain:'goods',
      ask:'“I’ll trade you something that can put four men on the floor.” Give him a whiskey.',
      simple:'“Bottle for boots.”',line:'My eyes just got wet. All month I’ve been hearing about the dangers of drinking. Let’s start with the big one.'}
  ]);
  add('barPatron2',[
    {id:'knotTally',when:table,stat:['IN',7],discovery:'cup',minutes:10,
      ask:'“You’re marking pairs, not wins. How many times has a one come up on that side?”',
      simple:'“Those marks don’t add up.”',line:'Hasn’t. Not for two weeks. If you can get him to swap the cup I might just about make rent.'},
    {id:'hidePurse',when:c=>table(c)&&c.d.knotTally,skill:['sneak',38],roll:['sneak',28],set:{redCaught:true},
      rep:{stacks:1},xp:40,reason:'switching cups while Red collected',
      ask:'Slip the glass cup onto the felt while he’s leaning over you.',simple:'Switch the cups.',
      fail:{heat:1,line:'Somebody put a brass bell under that cup. The whole room looks up.'},
      line:'Can’t switch dice with everybody watching through the glass. Let him win a few first. He looks sad.'},
    {id:'bleed',when:c=>c.s.redCaught,skill:['firstAid',31],minutes:25,karma:6,rep:{stacks:1},
      ask:'“Put that hand on the table. Can I wrap it up for you?”',
      simple:'“Quit licking it. Here.”',discovery:'pit',
      line:'Nice job. When the ring opens at eight, talk to Knuckles. That bastard’s been paying people to keep their gloves on after the bell.'}
  ]);
  add('redGambler',[
    {id:'fourLow',when:c=>table(c)&&c.p.caps>=3,stat:['LK',-3],minutes:5,cost:3,
      set:{redCaught:true},xp:30,reason:'losing so persistently even Red can’t cover it',later:'fedUp',
      ask:'“Let me lose three more of these on credit. Bring your boss over here.” Put three caps down.',
      simple:'“I always lose. Watch.” Lose three.',
      line:'A hole opens up in the crowd by the till. Curtis watches you lose all three. Red sighs. “Fine. Glass cup from here on in.”'},
    {id:'nines',when:c=>table(c)&&!c.s.redHighStakes,skill:['gambling',34],discovery:'cup',
      ask:'“Nobody throws three nines and a four and pushes the pot to his left. Who’s got you laying off?”',
      simple:'“Money goes round and round.”',
      line:'Some of that’s going into the ring. Some to a kid downtown that needs a new pair of eyes. That’s how big his dad lost.'},
    {id:'tenOut',when:c=>table(c)&&c.d.nines,stat:['LK',7],rep:{caravan:-1},caps:10,set:{redCaught:true},
      xp:28,reason:'calling Red’s last roll blind',bargain:'debt',
      ask:'“Ten you find my number under the cup you never lifted. Give his kid the difference.”',
      simple:'“Ten for me. More for eyes.”',
      line:'You called a dead man’s number. Well, debts go with the seat. I’ll send the rest over.'},
    {id:'till',when:c=>c.d.knotTally&&!c.s.redCaught,skill:['speech',42],rep:{stacks:1},set:{redCaught:true},
      xp:35,reason:'talking Red into a fair game',bargain:'standing',
      ask:'“I’ll go round telling the wives what an honest house this is. Put out an honest cup.”',
      simple:'“Tell wives. Good game. Honest.”',
      line:'The wives play upstairs. They can hear you. Here’s a clean one. Wipe the lipstick off yourself.'}
  ]);
  add('pitPromoter',[
    {id:'talkOdds',when:c=>c.d.bleed||c.d.nines,skill:['gambling',32],xp:25,reason:'diverting the late money',later:'mittsPaid',
      minutes:30,rep:{stacks:1},ask:'“I’ll price the next card for you if you leave the hands alone.”',
      simple:'“I count. No more hurt hands.”',
      line:'All right. Bring a pencil. I don’t trust arithmetic that comes out of a head.'},
    {id:'newWrap',when:c=>!c.s.pitRank,skill:['doctor',35],minutes:25,rep:{followers:1},discovery:'pit',
      ask:'“The thumb’s on backwards. Let me see how you’re wrapping those hands.”',simple:'“Let me fix it.”',
      line:'Your man at ringside said bend it as far as it goes. Oh. His man, is he? Then where’s mine?'}
  ]);
  add('oldSkeev',[
    {id:'loanInk',when:c=>!c.s.skeevDeal&&c.d.spikes&&c.p.caps>=7,skill:['gambling',36],roll:['gambling',29],
      cost:7,heat:1,later:'smack',discovery:'stock',
      ask:'“Those heels have Crown stamps. Seven I can tell you which man here’s running your passes.”',
      simple:'“I know your feet. Seven.”',
      fail:{cost:7,heat:2,line:'That’s your seventh cap going under the door. Man who picked it up will tell his friends you’re a detective.'},
      line:'Shit. Man left a whole rack of uncut passes with me. Bring another forty if you want one. Ink costs extra.'},
    {id:'forty',when:c=>c.d.loanInk===1&&!c.s.skeevDeal&&!c.s.downtownCleared,
      cost:40,heat:2,crime:'contraband',bargain:'service',give:{skeevBadPass:1},set:{skeevDeal:'badPass'},
      ask:'“Forty. Leave the ink to me.”',simple:'“Forty. Mine.”',
      line:'Keep your thumb on the second letter. It’s easier to read that way.'}
  ]);
  news.set('mittsPaid',{where:house,return:true,after:120,unless:c=>c.dead('barPatron2'),
    note:'A man at the bar is paying for a drink with the hand you saved him.'});
  news.set('goodFit',{where:'outerCourtyard',return:true,after:90,unless:c=>c.dead('caravanMira'),
    note:'Mira has found an extra man to load the bricks. He goes easy on one foot.'});
  news.set('sock',{where:house,return:true,after:210,unless:c=>c.dead('barPatron1'),
    note:'The man you helped is back on his stool. Bare feet under it again.'});
  news.set('fedUp',{where:house,return:true,after:160,unless:c=>c.dead('curtisBar'),
    note:'Curtis has put a sign beside the dice. CREDIT NO LONGER AVAILABLE TO THE UNLUCKY.'});
  news.set('smack',{where:house,return:true,after:125,unless:c=>c.dead('oldSkeev'),
    note:'Skeev is dusting off the part of his face he usually puts first through a door.'});
  greetings.push((c,id)=>{
    if(id==='caravanScout'&&c.d.goodFit)return 'Heard you kept a man on the road for us. Glad of it.';
    if(id==='pitPromoter'&&c.d.mittsPaid)return 'Got four dozen mitts here on the desk. Boys are taking up cards.';
    if(id==='curtisBar'&&c.d.fedUp)return 'Nobody likes a losing streak like yours. Empties the place.';
    if(id==='oldSkeev'&&c.d.smack)return 'Wish you’d left my runner out of this.';
  });
})(window.DistrictLife);
