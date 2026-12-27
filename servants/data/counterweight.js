'use strict';
// A heavy outgoing load and a light pay envelope. The livestock is already
// at the tie rail. Only the master on the second day can close the account.
(({add,news,journals,greetings,listeners})=>{
  const yard='outerCourtyard',stack='stacksTenements';
  const dock=c=>c.s.metBram&&!c.s.act1Outcome&&!c.dead('courtyardTrader',yard)&&!c.dead('caravanMira',yard)&&!c.dead('caravanScout',yard);
  const preparing=c=>dock(c)&&!c.q.freight;
  const ask=c=>preparing(c)&&c.d.hoist;
  const load=c=>ask(c)&&!c.q.lift;
  const ready=c=>ask(c)&&c.q.lift&&c.s.day>=2;
  const cargo={quest:'lift',when:load};
  const pay={quest:'freight',xp:55,reason:'settling up for the last three sacks'};
  add('caravanMira',[
    {id:'hoist',when:preparing,more:true,ask:'“Why are you unloading the same sacks twice?”',
      simple:'“It was IN already.”',
      line:'Paid by weight. Eleven on the scale. Fourteen going out. Get the last three off the bed and tell me what’s in ’em. The master’s here from the second morning. He’ll pay if there’s a weight.'},
    {...cargo,id:'backLoad',stat:['ST',8],minutes:45,rep:{caravan:1},
      ask:'Take a corner of the bed on your back. Let Mira pull the sacks out. Forty-five minutes.',
      simple:'“I lift. You pull.” Forty-five minutes.',
      line:'Paving stones. With nice clean towels round them. Thirty pounds even. My God. My father made a living laying this road once.'},
    {...cargo,id:'skid',stat:['AG',7],minutes:20,roll:['sneak',42],
      ask:'Ease yourself down between the wagon and the pickets. Drop the load in the dust.',
      simple:'Slide between the spikes. Stay quiet.',
      line:'Cobblestones. Thirty pounds, near enough. There’s the mark of an eight on the underside. Good luck getting the guard to admit he saw you.',
      fail:{heat:1,minutes:10,line:'Leave your sleeve there. Might be all they get. You could ask the bathhouse to lend you a hand.'}},
    {id:'lath',when:load,stat:['ST',-4],discovery:'freight',
      ask:'“I can’t even lift the little one. Hand me that slat.”',
      simple:'“Too heavy. Use stick.”',
      line:'No, stop. Listen to it. Stone against stone. That’s the same noise we had down by the baths. Go see if Nadia has any of that wet sacking left.'},
    {id:'glisten',when:load,stat:['PE',7],discovery:'freight',
      ask:'“There’s blue powder on the draw cord. Who washed these?”',simple:'“Look. Blue at the bottom.”',
      line:'Nadia. Along with a dozen others. Blue means city property. If she can tell you how much came over in the wash we won’t have to move a thing.'},
    {...cargo,id:'roundTrip',minutes:150,
      ask:'“I’ll haul them back down the road, one at a time. Two and a half hours.”',
      simple:'“One at a time.” Two and a half hours.',
      line:'Bring the last one here. There’s a big 10 on it, just like the other two. Thirty pounds of street. They’re shipping the road out one wagon ahead of us.'},
    {id:'gotMine',when:c=>c.q.freight==='ownCut',ask:'“Are we square?”',simple:'“Good?”',
      line:'I said bring me the weight. You brought me a good lesson.'},
    {id:'thumbStone',when:c=>c.q.freight==='shutUp',ask:'“Did he tell you what they were?”',simple:'“He tell?”',
      line:'He told me they were my last load. He’s got a boy on the wagon now. Son of the man who owns the quarry.'}
  ]);
  add('barracksServant',[
    {...cargo,id:'wetStones',when:c=>load(c)&&(c.d.glisten||c.d.lath||c.d.washTwo||c.d.corners)&&!c.s.chiefServant,
      minutes:25,ask:'“What did those blue sacks weigh before you washed them?” Help with the wet sheets.',
      simple:'“How big? I wring.”',
      line:'They weighed thirty on the laundry scale before I took the towels off. You should have seen the inspector. Kept asking where I got a scale.'}
  ]);
  add('courtyardTrader',[
    {...cargo,id:'pavers',skill:['barter',37],minutes:20,
      ask:'“I’ll swap the freight weights for your six-pounders. No need to pay for both sets.”',
      simple:'“Use your weights. How many?”',
      line:'Five of mine. That’s thirty pounds of nothing. In the books I call it road maintenance. Some of it might even fall off in a hole.'},
    {...cargo,id:'buckle',skill:['repair',28],minutes:35,
      ask:'“Give me the hand jack. I’ll straighten the toe and roll the weight off on that.”',
      simple:'Fix the jack. Tip them out.',
      line:'Look at that. Three sacks of Council paving. Thirty on the nose. Keep the toe straight, now. The master will swear you used your thumb.'},
    {id:'localHaul',when:c=>c.q.freight==='weighedIn'&&c.d.voucher,
      ask:'“They still charging for the stones?”',simple:'“Still heavy?”',
      line:'They’re carrying them the other way for twice as much. On the bright side, this side of town’s got a pavement again.'}
  ]);
  add('caravanScout',[
    {...pay,id:'weighedIn',when:ready,bargain:'pay',caps:3,rep:{caravan:2,stacks:1},karma:6,later:'voucher',
      ask:'“Pay the loader her thirty pounds. Three caps for me.”',
      simple:'“Thirty for Mira. Three for me.”',
      line:'Tell her to put the next load on by hand and leave it there. Three for you. Tell her I said all that in the right order.'},
    {...pay,id:'ownCut',when:ready,stat:['CH',7],caps:12,bargain:'pay',rep:{caravan:-2},karma:-9,
      ask:'“Deduct twelve caps for the checker. Write the balance down as breakage.”',
      simple:'“Give me twelve. Tell her it broke.”',tone:'bad',
      line:'Get it up front. That’s what I tell my boy. If Mira comes to me I’ll send her right over.'},
    {...pay,id:'payPave',when:c=>ready(c)&&c.p.caps>=5,rep:{caravan:-1,stacks:2},cost:5,later:'roadbed',
      ask:'“Drop the stones at the Stacks. Give Mira the whole fee. Five from me for the cart.”',
      simple:'“Leave them here. Pay her. My five.”',
      line:'A job paid for by the man who did it. I’m glad to see one of you people finally learns the trade.'},
    {...pay,id:'shutUp',when:c=>ready(c)&&c.d.polished,crime:'blackmail',caps:9,rep:{caravan:-2,vaultCity:-1},
      karma:-10,heat:1,later:'lostJob',tone:'bad',
      ask:'“Your load’s padded with city stone. Vance knows the night collector. What’s my silence worth?”',
      simple:'“Your stones? Their stones. I tell guard.”',
      line:'Nine. Same as I pay him to look the other way. He gets to decide which of us he wants next time.'}
  ]);
  listeners.push(c=>{
    if(!c.d.hoist||c.q.freight)return;
    if(c.dead('caravanMira',yard)||c.dead('caravanScout',yard)||c.dead('courtyardTrader',yard)||c.s.act1Outcome)c.q.freight='missed';
  });
  news.set('voucher',{where:yard,return:true,after:180,unless:c=>c.dead('caravanMira'),note:'Mira has a boot to match the left one now. The right one squeaks.'});
  news.set('roadbed',{where:stack,return:true,after:150,note:'Three new stones make a step up to the wash line. Water runs around the edge instead of through the beds.'});
  news.set('lostJob',{where:yard,return:true,after:120,unless:c=>c.dead('keeper','processingGate'),heat:1,
    note:'A left-handed guard is asking the wagoners about you. Someone on the load crew has lost a job.'});
  journals.push(c=>c.d.hoist&&{
    title:'Thirty pounds of road',done:!!c.q.freight,failed:c.q.freight==='missed',
    note:({weighedIn:'Mira was paid for the whole load.',payPave:'We put the road back down outside the beds.',
      ownCut:'I took the loader’s wages.',shutUp:'The master paid me to keep quiet. Mira lost the job.',
      crew:'Mira got eight caps and an hour off. It came out of my pocket.',
      missed:'No wages due. The freight account closed.'})[c.q.freight]||(
        c.q.lift==='guiltLoad'?'We guessed thirty pounds. I can try the caravan master in the yard from the second day.':
        c.q.lift?'Thirty pounds of street cobbles. The master is in the Courtyard from the second morning.':
          'Three extra sacks. The people who weigh, wash and load them work in the Courtyard.')
  });
  greetings.push((c,id)=>{
    if(id==='keeper'&&c.d.lostJob)return 'You’ve been asking about a friend of mine.';
    if(id==='courtyardTrader'&&c.q.freight==='shutUp')return 'The master’s sent me a boy with hands like a piano player.';
  });
})(window.DistrictLife);
