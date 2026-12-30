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
    {id:'hoist',when:preparing,more:true,ask:'“Why are you unloading the same freight sacks twice?”',
      simple:'“Why move same bags twice?”',
      line:'Because I’m paid by weight. The manifest says eleven sacks came in, yet fourteen are sitting on this wagon bed — and the last three are dead heavy. Help me find out what’s inside and how much they weigh. The caravan master shows up on Day 2 and will pay if we prove the load weight.'},
    {...cargo,id:'backLoad',stat:['ST',8],minutes:45,rep:{caravan:1},
      ask:'Heave the corner of the wagon bed onto your shoulders while Mira pulls the three mystery sacks loose. (45 min)',
      simple:'“Me lift wagon, you pull bags.” (45 min)',
      line:'Paving stones wrapped in clean towels — thirty pounds dead even! Somebody padded my wagon with stolen street cobbles.'},
    {...cargo,id:'skid',stat:['AG',7],minutes:20,roll:['sneak',42],
      ask:'Squeeze underneath between the wagon bed and the fence pickets to slide the extra sacks out quietly. (20 min)',
      simple:'Crawl under wagon and drop bags quiet.',
      line:'Thirty pounds of Vault City cobblestones, with a stamped “8” on the underside. Good luck getting a guard to admit where they came from.',
      fail:{heat:1,minutes:10,line:'You snag your sleeve on a picket and draw a guard’s eye. Try asking Nadia at the barracks laundry if she recognizes the sacks.'}},
    {id:'lath',when:load,stat:['ST',-4],discovery:'freight',
      ask:'“These sacks are way too heavy for me to lift — hand me that wooden slat so I can poke them.”',
      simple:'“Too heavy. Poke with stick.”',
      line:'Wait — listen to that clunk! Stone hitting stone. That sounds like the heavy sacks Nadia was hauling down at the barracks laundry. Go ask her about them.'},
    {id:'glisten',when:load,stat:['PE',7],discovery:'freight',
      ask:'“There’s blue laundry powder on the sack cords. Who washed these?”',simple:'“Blue dust on ropes. Who washed?”',
      line:'Nadia at the barracks laundry! Blue cord means Vault City property. If she weighed those sacks before washing them, we won’t even have to unload the wagon.'},
    {...cargo,id:'roundTrip',minutes:150,
      ask:'“I’ll haul the extra sacks off one by one and weigh them myself.” (2.5 hours)',
      simple:'“Me carry one at a time.” (2.5 hours)',
      line:'All three sacks are packed with Council paving stones — thirty pounds of street cobbles! Somebody’s shipping Vault City’s pavement out on my wagon.'},
    {id:'gotMine',when:c=>c.q.freight==='ownCut',ask:'“Are we square on the freight job?”',simple:'“We still friends?”',
      line:'I asked you to help get me paid, not pocket my wages for yourself. Don’t expect any favors from me.'},
    {id:'thumbStone',when:c=>c.q.freight==='shutUp',ask:'“Did the caravan master tell you what was in those sacks?”',simple:'“Boss say what in bags?”',
      line:'No — he just fired me off the wagon and hired some quarry owner’s kid instead.'}
  ]);
  // Same three sacks, same settlement. Sorting at the hitch is an alternative
  // to unloading with Mira, borrowing Bram's weights or asking Nadia.
  add('packRail',[
    {...cargo,id:'railSeal',skill:['lockpick',32],minutes:10,
      ask:'Free the stuck catch on the spring scale. Weigh the sacks. (10 min)',
      simple:'Unstick little lock. Weigh bags. (10 min)',
      line:'The needle comes back to zero. Ten pounds apiece, three sacks. A broken stitch shows a corner of blue paving stone.'},
    {...cargo,id:'railSling',skill:['repair',30],minutes:15,
      ask:'Reeve the slipped sling through both eyes of the scale. (15 min)',
      simple:'Fix rope. Weigh all three. (15 min)',
      line:'The load hangs level at thirty pounds. Three cobbles in clean towels. Even the street gets laundry service.'},
    {...cargo,id:'railSwitch',skill:['steal',34],minutes:20,
      ask:'Feel for a switch in the seams. Check the inner tags. (20 min)',
      simple:'Feel inside bags for tricks. (20 min)',
      line:'The light tags slip off like a second skin. Underneath, three city paving tags at ten pounds each. You leave the goods in place.'},
    {...cargo,id:'railStone',minutes:60,
      ask:'Untie the cords and check each freight stamp by hand. (1 hour)',
      simple:'Undo knots. Count rocks. (1 hour)',
      line:'Three ten-pound stones wrapped in laundry. Thirty pounds. Your thumbs know each knot by name.'}
  ]);
  add('barracksServant',[
    {...cargo,id:'wetStones',when:c=>load(c)&&(c.d.glisten||c.d.lath||c.d.washTwo||c.d.corners)&&!c.s.chiefServant,
      minutes:25,ask:'“Help me out — what did those blue-cord sacks weigh before you washed the towels?” Help wring laundry. (25 min)',
      simple:'“How heavy blue bags? Me help wash.” (25 min)',
      line:'Thirty pounds even on my laundry scale before I unwrapped the towels. They were Vault City cobblestones — should’ve seen the inspector’s face.'}
  ]);
  add('courtyardTrader',[
    {...cargo,id:'pavers',skill:['barter',37],minutes:20,
      ask:'“Can I borrow your six-pound trade weights to balance Mira’s mystery sacks on the scale?” (20 min)',
      simple:'“Use your weights to weigh Mira bags?” (20 min)',
      line:'Five of my six-pound weights — thirty pounds dead even. I log mysterious stones like that under “road maintenance.”'},
    {...cargo,id:'buckle',skill:['repair',28],minutes:35,
      ask:'“Lend me your wagon jack — I’ll straighten the bent toe and tip those mystery sacks right off Mira’s bed.” (35 min)',
      simple:'Fix jack and tip bags out. (35 min)',
      line:'Three sacks of Vault City paving stones — thirty pounds on the nose. Keep that jack straight or the caravan master will claim you rigged the scale.'},
    {id:'localHaul',when:c=>c.q.freight==='weighedIn'&&c.d.voucher,
      ask:'“Are they still hauling paving stones out on the wagons?”',simple:'“Still moving heavy rocks?”',
      line:'Ha! Now they’re paying double to haul them back the other way. At least this side of town has decent paving again.'}
  ]);
  add('caravanScout',[
    {...pay,id:'weighedIn',when:ready,bargain:'pay',caps:3,rep:{caravan:2,stacks:1},karma:6,later:'voucher',
      ask:'“Mira’s extra sacks weighed thirty pounds of paving stone. Pay her what she’s owed — and 3 caps for my trouble.”',
      simple:'“Thirty pounds for Mira. Three caps for me.”',
      line:'Fair enough — I’ll pay Mira for the full weight, and here’s 3 caps for sorting it out. Tell her to check every sack by hand next time.'},
    {...pay,id:'ownCut',when:ready,stat:['CH',7],caps:12,bargain:'pay',rep:{caravan:-2},karma:-9,
      ask:'“Pay me 12 caps for catching the thirty-pound discrepancy, and write Mira’s cut off as breakage.”',
      simple:'“Give me twelve caps. Tell Mira stuff broke.”',tone:'bad',
      line:'Shrewd — I always say get your cut up front. Here’s twelve caps, and if Mira complains I’ll send her straight to you.'},
    {...pay,id:'payPave',when:c=>ready(c)&&c.p.caps>=5,rep:{caravan:-1,stacks:2},cost:5,later:'roadbed',
      ask:'“Pay Mira her full fee, and take 5 caps from me to dump those paving stones in The Stacks where people need dry walkways.”',
      simple:'“Pay Mira. Here five caps — drop stones in Stacks.”',
      line:'You’re paying out of your own pocket to pave the servants’ mud? Fine by me — Mira gets her pay and The Stacks gets the stones.'},
    {...pay,id:'shutUp',when:c=>ready(c)&&c.d.polished,crime:'blackmail',caps:9,rep:{caravan:-2,vaultCity:-1},
      karma:-10,heat:1,later:'lostJob',tone:'bad',
      ask:'“Your wagon’s padded with stolen Vault City cobbles, and Vance knows who’s skimming. What’s my silence worth?”',
      simple:'“Stolen city rocks! Pay me or me tell guard.”',
      line:'Nine caps — same bribe I pay the night watch to look the other way. Take it and keep your mouth shut.'}
  ]);
  listeners.push(c=>{
    if(!c.d.hoist||c.q.freight)return;
    if(c.dead('caravanMira',yard)||c.dead('caravanScout',yard)||c.dead('courtyardTrader',yard)||c.s.act1Outcome)c.q.freight='missed';
  });
  news.set('voucher',{where:yard,return:true,after:180,unless:c=>c.dead('caravanMira'),note:'Mira bought a matching right boot with her freight pay — it squeaks with every step.'});
  news.set('roadbed',{where:stack,return:true,after:150,note:'Three heavy paving stones now form a dry step by The Stacks wash line, keeping runoff out of the bedding.'});
  news.set('lostJob',{where:yard,return:true,after:120,unless:c=>c.dead('keeper','processingGate'),heat:1,
    note:'A left-handed guard has been asking the caravan crew about you — and Mira got fired off the wagon.'});
  journals.push(c=>c.d.hoist&&{
    title:'Thirty pounds of road',done:!!c.q.freight,failed:c.q.freight==='missed',
    note:({weighedIn:'The caravan master paid Mira for the full thirty-pound load.',payPave:'We laid the paving stones down as dry stepping stones in The Stacks.',
      ownCut:'I pocketed Mira’s freight wages as a checker’s fee.',shutUp:'I blackmailed the caravan master for hush money, and Mira lost her job.',
      crew:'I paid Mira out of my own pocket so she could take an hour off.',
      missed:'The freight dispute closed unpaid.'})[c.q.freight]||(
        c.q.lift==='guiltLoad'?'Mira and I guessed the extra sacks at thirty pounds. Talk to the caravan master in the Courtyard from Day 2.':
        c.q.lift?'The extra sacks are thirty pounds of stolen Vault City paving stones. Settle it with the caravan master in the Courtyard from Day 2.':
          'Mira has three unexplained heavy sacks on her wagon. Figure out what they weigh at the hitch south of the wash, or ask Bram or Nadia.')
  });
  greetings.push((c,id)=>{
    if(id==='keeper'&&c.d.lostJob)return 'Hear you’ve been snooping into a friend of mine on the night shift.';
    if(id==='courtyardTrader'&&c.q.freight==='shutUp')return 'The caravan master fired Mira and replaced her with some kid who’s never lifted a crate in his life.';
  });
})(window.DistrictLife);
