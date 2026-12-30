'use strict';
// The saloon has two games. Red takes money at the table. Off the table
// a group of teamsters are betting away somebody else's boots.
(({add,news,greetings,cast})=>{
  const house='vcSpittoon';
  const table=c=>!c.s.redCaught && !c.dead('redGambler',house);
  const circle=c=>!c.q.soles&&!c.dead('barPatron1',house)&&!c.dead('barCaravan1',house);
  const shoes=c=>circle(c)&&(c.d.woodenFoot||c.d.spikes||c.d.evens);
  const bare={quest:'soles',xp:35,reason:'settling the bet on the spare boots'};
  cast.barPatron1={line:'Don’t kick under the table — if anybody asks, I’m still wearing my boots.'};
  cast.barCaravan1={line:c=>c.zone==='vcSpittoon'&&c.s.courtBuildings&&c.s.day===1&&
    !c.s.act1Outcome&&!c.s.vcLockdown&&!c.q.soles
    ? 'Eight hours standing by a wagon for two caps. Driver blamed the wait on NCR freight for the Dam. This morning he blamed the axle.'
    : 'Stood eight hours guarding a stalled caravan today and barely cleared two caps. Going to make it back right here.'};
  add('barPatron1',[
    {id:'woodenFoot',when:circle,more:true,ask:'“How much of your gear did you bet away?”',simple:'“Where did your boots go?”',
      line:'Everything up to my knees. That caravan guard bet me I couldn’t walk a straight chalk line — and my wife’s outside looking for me. Don’t turn around.'},
    {id:'spikes',when:circle,stat:['PE',7],more:true,discovery:'boots',
      ask:'“Your boots are facing backward — you stuffed your barstool legs inside them, didn’t you?”',simple:'“Hey, your stool is wearing your boots!”',
      line:'Stands straighter than I can right now. I’ve got a week on the road starting tomorrow — don’t let that guard walk off with my boots.'},
    {...bare,id:'heel',stat:['AG',8],when:shoes,minutes:15,rep:{caravan:-1,stacks:1},later:'sock',
      ask:'“Slip your boots onto my feet under the table — I’ll walk the chalk line right behind you.”',simple:'Walk the chalk line for him while he leans on you.',
      line:'First time all year anybody cheered me standing upright — though I think the guard caught your face in the bar mirror.'},
    {id:'wrongPair',when:c=>c.d.sock,ask:'“Wait — I thought we won your boots back.”',simple:'“Where are your boots again?”',
      line:'We did — and then my wife showed up and confiscated the right one too.'}
  ]);
  add('barCaravan1',[
    {id:'evens',when:circle,skill:['gambling',28],discovery:'boots',more:true,
      ask:'“Why are you giving five-to-two odds on that drunk walking straight when you’re already holding his boots?”',simple:'“Why is everyone betting against you?”',
      line:'Everybody loves an underdog, which means steady profit for me. If he somehow sneaks those boots off his stool without me noticing, I’ll quit gambling for good.'},
    {...bare,id:'spread',when:c=>shoes(c)&&c.p.caps>=4,skill:['gambling',38],roll:['gambling',30],rep:{caravan:1},karma:-4,caps:6,bargain:'pay',
      ask:'“Four-cap buy-in for a six-cap payout — bet you on how wide the chalk line is instead of whether he stays on it.”',simple:'“Bet four caps to win six on the wide chalk line.”',tone:'bad',
      fail:{cost:4,minutes:5,line:'He smudges the chalk line thinner with his boot toe and pockets your four caps. “Got another bet, or are you done?”'},
      line:'Here’s your six caps — poor bastard’s still barefoot to the knee. Almost had me worried when he dropped to all fours.'},
    {...bare,id:'eyesFront',when:shoes,stat:['CH',7],roll:['speech',24],rep:{caravan:1},karma:7,later:'goodFit',
      ask:'“Give the man his boots back — you’d be the first guard in Vault City to pay someone just to walk away sober.”',
      simple:'“Give him his boots back so he goes home.”',
      fail:{rep:{caravan:-1},line:'Already tried paying a loudmouth to walk away today — and yet here you are.'},
      line:'All right, let him walk. Next time you see the caravan master, tell him I kept a good worker on his feet.'},
    {...bare,id:'holdUp',when:shoes,stat:['ST',8],minutes:20,heat:1,rep:{caravan:-2},tone:'bad',
      ask:'Heft the corner of the heavy table off the floor. “Let’s see how well YOU walk on these floorboards.”',
      simple:'Lift the table up. “Your turn to balance.”',
      line:'Set it down, asshole! Fine, take his boots — next time I catch you in my yard, I’m charging admission.'},
    {...bare,id:'softWear',when:shoes,skill:['barter',30],take:{whiskey:1},karma:5,rep:{stacks:1},bargain:'goods',
      ask:'“Trade you a full bottle of caravan whiskey for his boots — worth way more than old leather.”',
      simple:'“Trade you whiskey for his boots.”',line:'Brings a tear to my eye. All month Vault City’s been preaching about the evils of booze — let’s start testing their theory.'}
  ]);
  add('barPatron2',[
    {id:'knotTally',when:table,stat:['IN',7],discovery:'cup',minutes:10,
      ask:'“You’re tallying dice pairs, not wins. How many times has Red actually rolled a one on that side?”',
      simple:'“Your tally marks look weird — Red never rolls a one?”',line:'Not once in two whole weeks. If you can force him to switch to a clear glass cup, I might actually make rent.'},
    {id:'hidePurse',when:c=>table(c)&&c.d.knotTally,skill:['sneak',38],roll:['sneak',28],set:{redCaught:true},
      rep:{stacks:1},xp:40,reason:'switching cups while Red collected',
      ask:'Quietly swap Red’s leather dice cup for a clear glass while he leans over to collect bets.',simple:'Sneak a clear glass in place of Red’s dice cup.',
      fail:{heat:1,line:'Someone tied a tiny brass bell inside that cup — it rings loudly and every head in the bar snaps toward you.'},
      line:'Hard to palm loaded dice when the whole room can watch through clear glass! Let him win a couple fair hands — poor guy looks heartbroken.'},
    {id:'bleed',when:c=>c.s.redCaught,skill:['firstAid',31],minutes:25,karma:6,rep:{stacks:1},
      ask:'“Set that split hand flat on the table and let me clean and wrap it for you.”',
      simple:'“Stop licking your cut knuckles — let me bandage them.”',discovery:'pit',
      line:'Thanks — feels way better. When the fight pit opens at eight, go talk to Knuckles. That crook’s been paying fighters to keep weighted gloves on after the bell.'}
  ]);
  add('redGambler',[
    {id:'fourLow',when:c=>table(c)&&c.p.caps>=3,stat:['LK',-3],minutes:5,cost:3,
      set:{redCaught:true},xp:30,reason:'losing so persistently even Red can’t cover it',later:'fedUp',
      ask:'“Watch me lose three more caps right now — call Curtis over so he sees how rigged this cup is.” (Bet 3 caps)',
      simple:'“Watch me lose three times straight!” Put down three caps.',
      line:'The crowd parts as Curtis watches you bust three impossible rolls in a row. Red sighs. “Fine — clear glass cup from here on out.”'},
    {id:'nines',when:c=>table(c)&&!c.s.redHighStakes,skill:['gambling',34],discovery:'cup',
      ask:'“Nobody rolls three nines and a four and then shoves the pot left. Who are you skimming for?”',
      simple:'“Hey, why are you sliding the pot over there?”',
      line:'Part of it goes to the fighting pit; the rest pays for eye surgery for a kid Downtown whose dad bet away everything.'},
    {id:'tenOut',when:c=>table(c)&&c.d.nines,stat:['LK',7],rep:{caravan:-1},caps:10,set:{redCaught:true},
      xp:28,reason:'calling Red’s last roll blind',bargain:'debt',
      ask:'“Bet you ten caps I can call the exact number under that closed cup right now — send the rest of the pot to that kid’s eyes.”',
      simple:'“Bet ten caps I guess the hidden dice! Give the rest to the kid.”',
      line:'You just called a dead man’s lucky number blind. Debts stay with the seat — here’s your ten, and I’ll send the rest over.'},
    {id:'till',when:c=>c.d.knotTally&&!c.s.redCaught,skill:['speech',42],rep:{stacks:1},set:{redCaught:true},
      xp:35,reason:'talking Red into a fair game',bargain:'standing',
      ask:'“Switch to an honest cup, and I’ll spread word to the Courtyard wives that this is the only clean table in town.”',
      simple:'“Play fair and I’ll tell everyone your game is honest.”',
      line:'Careful — half those wives play upstairs and can hear you! Fine, here’s a clean glass cup. Wipe the lipstick off the rim yourself.'}
  ]);
  add('pitPromoter',[
    {id:'talkOdds',when:c=>c.d.bleed||c.d.nines,skill:['gambling',32],xp:25,reason:'diverting the late money',later:'mittsPaid',
      minutes:30,rep:{stacks:1},ask:'“I’ll calculate honest odds for tonight’s fight card if you stop letting guys bust up their bare hands.”',
      simple:'“I’ll help set your fight odds if you stop wrecking fighters’ hands.”',
      line:'Deal — grab a pencil. I never trust odds calculated purely inside somebody’s skull.'},
    {id:'newWrap',when:c=>!c.s.pitRank,skill:['doctor',35],minutes:25,rep:{followers:1},discovery:'pit',
      ask:'“You’re wrapping that fighter’s thumb backward — you’ll break his hand on the first jab. Let me show you.”',simple:'“You wrapped his thumb wrong! Let me fix it.”',
      line:'Wait — that guy at ringside told me to bend it back tight. ...Hold on, he’s betting against my fighter, isn’t he?'}
  ]);
  add('oldSkeev',[
    {id:'loanInk',when:c=>!c.s.skeevDeal&&c.d.spikes&&c.p.caps>=7,skill:['gambling',36],roll:['gambling',29],
      cost:7,heat:1,later:'smack',discovery:'stock',
      ask:'“Those boot heels carry your counterfeiter’s mark. Bet you seven caps I can point out which man here runs your forged passes.”',
      simple:'“Bet seven caps I know who delivers your fake passes.”',
      fail:{cost:7,heat:2,line:'Your seventh cap rolls straight under the door — and the runner who grabs it is going to warn everyone you’re playing detective.'},
      line:'Damn it — my runner left a whole stack of uncut blanks with me. Bring forty more caps if you want a pass; good ink costs extra.'},
    {id:'forty',when:c=>c.d.loanInk===1&&!c.s.skeevDeal&&!c.s.downtownCleared,
      cost:40,heat:2,crime:'contraband',bargain:'service',give:{skeevBadPass:1},set:{skeevDeal:'badPass'},
      ask:'“Here’s forty caps for one of your uncut Inner Gate passes — I’ll risk the ink myself.”',simple:'“Forty caps for a fake pass.”',
      line:'Just keep your thumb over the second letter when you flash it — reads a lot smoother that way.'}
  ]);
  news.set('mittsPaid',{where:house,return:true,after:120,unless:c=>c.dead('barPatron2'),
    note:'The patron whose hand you bandaged is happily counting out drink caps with his healed fingers.'});
  news.set('goodFit',{where:'outerCourtyard',return:true,after:90,unless:c=>c.dead('caravanMira'),
    note:'Mira hired an extra loader to haul cargo — he’s wearing freshly reclaimed boots and favoring one sore foot.'});
  news.set('sock',{where:house,return:true,after:210,unless:c=>c.dead('barPatron1'),
    note:'The patron you helped is right back on his barstool with bare feet tucked underneath it again.'});
  news.set('fedUp',{where:house,return:true,after:160,unless:c=>c.dead('curtisBar'),
    note:'Curtis nailed up a fresh sign next to the dice table: NO MORE CREDIT FOR THE UNLUCKY.'});
  news.set('smack',{where:house,return:true,after:125,unless:c=>c.dead('oldSkeev'),
    note:'Old Skeev is nursing a fresh bruise on his cheek — looks like his runner wasn’t thrilled about getting spotted.'});
  greetings.push((c,id)=>{
    if(id==='caravanScout'&&c.d.goodFit)return 'Heard you kept a good loader on his feet for us. Appreciate it.';
    if(id==='pitPromoter'&&c.d.mittsPaid)return 'Got four dozen padded fight gloves piled on my desk — fighters are playing cards instead of breaking thumbs.';
    if(id==='curtisBar'&&c.d.fedUp)return 'Never seen a losing streak like yours — nearly cleared out the whole bar.';
    if(id==='oldSkeev'&&c.d.smack)return 'Really wish you’d left my runner out of your little guessing game.';
  });
})(window.DistrictLife);
