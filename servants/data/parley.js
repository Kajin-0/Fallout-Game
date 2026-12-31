'use strict';
// A fight started by words can be called off by a named intermediary.
// No live combat exit, timer amnesty, heal, refund, XP or clearing witnesses.
(({add,news,greetings,journals,listeners})=>{
  add('annexNoise',[{
    id:'spareLatch',when:c=>c.s.annexLoudBreak&&c.s.vanceConfrontedLoud&&c.bag.wrench&&
      (c.s.returnGauge||c.d.cone)&&c.s.heat<6&&!c.s.vcWantedMurder&&!c.dead('keeper','processingGate'),
    minutes:160,rep:{vaultCity:1},later:'newLatch',
    ask:'“All right, I broke the Annex cabinet latch. You can waste your shift frisking servants, or hold the flashlight while I repair it.” (2 hrs 40 min)',
    simple:'“Yeah, I broke it. I fix it now while you hold the light.” (2 hrs 40 min)',
    line:'You’ve got until shift change — and you’re tightening the other three latches while you’re at it. I don’t care what’s in your pack, just watch my fingers.'
  }])
  news.set('newLatch',{after:80,where:'processingAnnex',return:true,
    note:'A neat row of bright new screws holds the Annex cabinet shut. Someone bolted your bent old latch on as a handle.'})
  add('loadedDice',[{
    id:'breadTin',when:c=>c.s.redCaught&&!c.dead('curtisBar','vcSpittoon')&&!c.dead('redGambler','vcSpittoon'),
    rep:{stacks:1},karma:5,later:'runningTab',
    ask:'“Keep your dice game going — just put seventy caps on Curtis’s kitchen tab and let everyone eat dinner on your dime.”',
    simple:'“Buy dinner for the bar and nobody stays mad at you.”',
    line:'Half the bar just heard you say that. Fine — call it a charitable impulse. If anyone asks, I’ve been known to have them.'
  }])
  news.set('runningTab',{after:60,where:'vcSpittoon',return:true,unless:c=>c.dead('curtisBar'),
    note:'Curtis has a huge stew pot simmering. A patron with a spoon keeps asking Red if he feels any more “charitable impulses” coming on.'})
  const quarrels={
    griggs:['maintenanceTunnels','tunnelLurker'],
    red:['vcSpittoon','redGambler'],
    corporal:['vcPerimeterRidge','haleEnclave']
  };
  const opponent=(c,k)=>c.p.npcCombat?.[k==='red'&&c.s.courtBuildings?'outerCourtyard:redGambler':quarrels[k].join(':')];
  // A grace period is good for one ordinary exit. Going back on the
  // agreement before leaving starts the same local fight as a direct threat.
  listeners.push((c,type,from)=>{
    if(type!=='arrival'||!c.book.challenges)return;
    for(const k of ['griggs','red']){
      if(from!==quarrels[k][0] || c.book.challenges[k]!=='leaving')continue;
      const a=opponent(c,k);
      c.book.challenges[k]=true;
      if(!a||a.dead||a.hp<=0||a.hostile||a.assaulted||a.reported)continue;
      a.watch=a.hostile=true;
      c.api.note(k==='red'?'Red will shoot on sight if I go back to the Spittoon. Bram might carry a peace offer.':'Griggs will shoot on sight if I go back down the tunnels. Old Sneed knows him.');
    }
  });
  const clean=(c,k)=>{
    const a=opponent(c,k);
    if(c.p.combat?.active||c.s.act1Outcome||!a||!a.hostile||a.dead||a.hp!==a.maxHP||a.ko||a.assaulted||a.reported)return false;
    if(a.witnessedCrime||Object.values(a.alerts||{}).some(x=>x>0)||c.s.caughtBy?.[a.id])return false;
    return c.book.challenges?.[k]===true && c.zone!==quarrels[k][0] &&
      !c.s.witnessedMurders?.[a.faction]&&!c.s.factionHostile?.[a.faction]&&!c.s.vcWantedMurder&&!c.s.vcLockdown;
  };
  const settle=k=>c=>{
    const a=opponent(c,k);
    a.hostile=false;a.watch=false;
    c.book.challenges[k]='settled';
  };
  add('fitter',[
    {id:'toolBond',when:c=>clean(c,'griggs')&&!c.s.chiefServant&&!c.s.griggsPacified,
      minutes:75,cost:39,set:{griggsPacified:true},apply:settle('griggs'),bargain:'debt',
      ask:'“I mouthed off to Griggs down in the tunnels. Take him his thirty-five caps to call off the feud — plus four for your trouble.”',
      simple:'“Give Griggs thirty-five caps so he stops shooting at me. Four caps for you.”',
      line:'Wait for my runner to come back. If he returns without extra holes in him, your feud’s settled. Still check that crate trap yourself — you only paid for peace.'},
    {id:'newPockets',when:c=>c.s.caughtBy?.fitter&&!c.s.chiefServant&&!c.s.witnessedMurders?.stacks,
      cost:6,minutes:100,karma:4,bargain:'debt',
      ask:'“I was out of line picking your pockets. Let me pay you six caps for your time and mend your torn apron.”',
      simple:'“Sorry I tried to steal from you. Here’s six caps, and I’ll sew your pocket.”',
      apply:c=>{delete c.s.caughtBy.fitter;},
      line:'Keep your fancy stitches — mine won’t rip next time you get sticky fingers. Fine, we can do business again.'}
  ]);
  add('courtyardTrader',[
    {id:'chalkPeace',when:c=>clean(c,'red')&&c.s.redCaught&&!c.dead('curtisBar','vcSpittoon'),
      take:{whiskey:1},minutes:50,apply:settle('red'),bargain:'favor',
      ask:'“Send word to Curtis that my beef over Red’s dice is over. Put this whiskey bottle on Red’s table as a peace offering.”',
      simple:'“Tell Red I don’t want a fight. Send him this bottle of whiskey.”',
      line:'You owe Red a drink and you owe me a delivery fee — work it off right here stacking crates until Curtis whistles back.'}
  ]);
  add('tunnelRunner',[
    {id:'callBack',when:c=>clean(c,'corporal')&&!c.s.haleOutcome&&!c.s.relaySilenced&&!c.s.chiefServant&&c.s.ridgeTracked,
      minutes:100,apply:settle('corporal'),rep:{bos:-1},later:'outAgain',
      ask:'“Radio Corporal McAllister on Relay 04 and pass off my standoff as a routine readiness drill. I’ll share my back route behind his bunker.”',
      simple:'“Tell the ridge soldier it was just practice. I’ll show you my secret trail.”',
      line:'He barked for a Navarro drill code, so I rattled off my birthday in phonetic. Carrier went quiet and he stood down — just don’t yell at him again.'}
  ]);
  add('barracksServant',[
    {id:'runSoap',when:c=>c.s.caughtBy?.barracksServant&&!c.s.chiefServant&&!c.s.witnessedMurders?.stacks,
      minutes:130,rep:{stacks:1},apply:c=>{delete c.s.caughtBy.barracksServant;},
      ask:'“I shouldn’t have tried lifting your room peg. Put me on the wash tub for two hours to make it right.”',
      simple:'“Sorry I tried to take your peg. Let me scrub laundry for two hours.”',
      line:'The real trick is knowing where to stand when the soap drain lets go — actually, no, you can learn that the hard way.'}
  ]);
  news.set('outAgain',{where:'vcPerimeterRidge',after:60,return:true,unless:c=>c.dead('haleEnclave')||c.s.haleOutcome,
    note:'Corporal McAllister scratched today’s date into the boulder and neatly crossed it out twice.'});
  journals.push(c=>{
    const lines=[];
    if(c.book.challenges?.red==='leaving')lines.push('Red let me walk out of the Spittoon once; if I go back, he’ll shoot.');
    if(c.book.challenges?.griggs==='leaving')lines.push('Griggs gave me one warning to clear out of the tunnels.');
    if(clean(c,'red'))lines.push('Bram supplies whiskey to the Spittoon — he could carry a peace offer to Red.');
    if(clean(c,'griggs'))lines.push('Old Sneed knows Griggs and could mediate a truce in the tunnels.');
    if(clean(c,'corporal')&&!c.s.relaySilenced)lines.push('Trix knows military radios — she might be able to call off Corporal McAllister.');
    return lines.length?{title:'Out of range',note:lines.join(' ')}:null;
  });
  greetings.push((c,id)=>{
    if(id==='redGambler'&&c.d.chalkPeace)return 'Your whiskey bottle’s empty — keep your mouth shut this time.';
    if(id==='haleEnclave'&&c.d.callBack)return 'Readiness drill concluded. Standing by for orders.';
    if(id==='fitter'&&c.d.newPockets)return 'Keep your hands out of my pockets today.';
  });
})(window.DistrictLife);
