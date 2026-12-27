'use strict';
// A fight started by words can be called off by a named intermediary.
// No live combat exit, timer amnesty, heal, refund, XP or clearing witnesses.
(({add,news,greetings,journals,listeners})=>{
  add('annexNoise',[{
    id:'spareLatch',when:c=>c.s.annexLoudBreak&&c.s.vanceConfrontedLoud&&c.bag.wrench&&
      (c.s.returnGauge||c.d.cone)&&c.s.heat<6&&!c.s.vcWantedMurder&&!c.dead('keeper','processingGate'),
    minutes:160,rep:{vaultCity:1},later:'newLatch',
    ask:'“All right. I broke it. You can spend the shift turning out pockets or hold the light while I fix it.” Two hours and forty.',
    simple:'“Me broke. Me fix. You shine light.” Two hours and forty.',
    line:'You’ve got till my relief comes on. And I want the other three done while you’re at it. No, I don’t care what you’ve got in the bag. Just mind my fingers.'
  }])
  news.set('newLatch',{after:80,where:'processingAnnex',return:true,
    note:'There’s a neat row of bright screws down the side of the cabinet. Somebody left your old latch for a handle.'})
  add('loadedDice',[{
    id:'breadTin',when:c=>c.s.redCaught&&!c.dead('curtisBar','vcSpittoon')&&!c.dead('redGambler','vcSpittoon'),
    rep:{stacks:1},karma:5,later:'runningTab',
    ask:'“Keep the game. Put the seventy on the kitchen tab. Let Curtis tell them dinner’s on you.”',
    simple:'“Put it there. Buy dinner. Nobody mad.”',
    line:'Whole house heard you say that. All right. Charitable impulse. If they ask, I’ve had them before.'
  }])
  news.set('runningTab',{after:60,where:'vcSpittoon',return:true,unless:c=>c.dead('curtisBar'),
    note:'Curtis has put the pot on. A man with a spoon is asking Red whether he feels any more impulses coming on.'})
  const quarrels={
    griggs:['maintenanceTunnels','tunnelLurker'],
    red:['vcSpittoon','redGambler'],
    corporal:['vcPerimeterRidge','haleEnclave']
  };
  const opponent=(c,k)=>c.p.npcCombat?.[quarrels[k].join(':')];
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
      c.api.note(k==='red'?'Red will shoot if I go back. Bram could carry a word.':'Griggs will shoot if I go back. Sneed knows him.');
    }
  });
  const clean=(c,k)=>{
    const a=opponent(c,k);
    if(c.p.combat?.active||c.s.act1Outcome||!a||!a.hostile||a.dead||a.hp!==a.maxHP||a.ko||a.assaulted||a.reported)return false;
    if(a.witnessedCrime||Object.values(a.alerts||{}).some(x=>x>0)||c.s.caughtBy?.[a.id])return false;
    return c.book.challenges?.[k]===true && c.zone!==a.zoneId &&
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
      ask:'“I shot my mouth off at Griggs. Can you get him his thirty-five? Four for you.”',
      simple:'“Take thirty-five down. Four for you.”',
      line:'Wait for the boy. If he comes back with the same number of holes he left with, it’s settled. Check that box yourself. You paid for peace.'},
    {id:'newPockets',when:c=>c.s.caughtBy?.fitter&&!c.s.chiefServant&&!c.s.witnessedMurders?.stacks,
      cost:6,minutes:100,karma:4,bargain:'debt',
      ask:'“I had my hands in your pockets. I can sew up the hole and pay you for your time.” Six caps.',
      simple:'“Sorry. I fix. Six.”',
      apply:c=>{delete c.s.caughtBy.fitter;},
      line:'You can keep your new stitches. Mine won’t come out the next time you get an idea like that. We can do business again.'}
  ]);
  add('courtyardTrader',[
    {id:'chalkPeace',when:c=>clean(c,'red')&&c.s.redCaught&&!c.dead('curtisBar','vcSpittoon'),
      take:{whiskey:1},minutes:50,apply:settle('red'),bargain:'favor',
      ask:'“Tell Curtis the argument over Red’s dice is over. Put this bottle on the table and I’ll make it good.”',
      simple:'“No fight. Bottle for table.”',
      line:'You owe him a drink, you owe me the trip. You can earn it right here stacking crates. Hang around till he whistles back.'}
  ]);
  add('tunnelRunner',[
    {id:'callBack',when:c=>clean(c,'corporal')&&!c.s.haleOutcome&&!c.s.relaySilenced&&!c.s.chiefServant&&c.s.ridgeTracked,
      minutes:100,apply:settle('corporal'),rep:{bos:-1},later:'outAgain',
      ask:'“Send my challenge back up Relay Four as a drill. I’ll give you my route behind his bunker.”',
      simple:'“Tell him just practice. Show you way.”',
      line:'He wants the exercise number. I gave him my birthday. Said he’d throw out his first report. I wouldn’t yell at him again.'}
  ]);
  add('barracksServant',[
    {id:'runSoap',when:c=>c.s.caughtBy?.barracksServant&&!c.s.chiefServant&&!c.s.witnessedMurders?.stacks,
      minutes:130,rep:{stacks:1},apply:c=>{delete c.s.caughtBy.barracksServant;},
      ask:'“I shouldn’t have gone for the peg. Show me which end of the tub needs scrubbing.” Two hours and change.',
      simple:'“Sorry. I scrub.”',
      line:'The trick is where to stand when the drain lets go. No. You can find that out yourself.'}
  ]);
  news.set('outAgain',{where:'vcPerimeterRidge',after:60,return:true,unless:c=>c.dead('haleEnclave')||c.s.haleOutcome,
    note:'The corporal has scratched a date into the rock and drawn two lines through it.'});
  journals.push(c=>{
    const lines=[];
    if(c.book.challenges?.red==='leaving')lines.push('Red will let me out. Next time he shoots.');
    if(c.book.challenges?.griggs==='leaving')lines.push('Griggs gave me one chance to clear out.');
    if(clean(c,'red'))lines.push('Bram sends bottles into the Spittoon. He could carry a word to Red.');
    if(clean(c,'griggs'))lines.push('Sneed used to pay the tunnel tolls.');
    if(clean(c,'corporal')&&!c.s.relaySilenced)lines.push('Trix knows the field sets. He might get through to the corporal.');
    return lines.length?{title:'Out of range',note:lines.join(' ')}:null;
  });
  greetings.push((c,id)=>{
    if(id==='redGambler'&&c.d.chalkPeace)return 'The bottle’s empty. Mind your mouth this time.';
    if(id==='haleEnclave'&&c.d.callBack)return 'Exercise concluded. Waiting on orders.';
    if(id==='fitter'&&c.d.newPockets)return 'Leave the pockets to me today.';
  });
})(window.DistrictLife);
