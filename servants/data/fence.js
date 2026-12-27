'use strict';
// A tip is not a transfer. Players must actually use Steal and take the
// thing while the owner lives. Keep the existing rolls, stock and witnesses.
(({add,listeners,news,greetings})=>{
  const jobs={
    followersMedic:['nightDose','shot'],courtyardTrader:['testRound','fmj223'],
    cassVisitor:['tallBottle','whiskey'],correctionsGuard:['castKey','cellKey'],
    valerieMech:['blueGlass','opticKit']
  };
  const handled=(c,id)=>c.book.pockets?.[id];
  listeners.push((c,type,event)=>{
    if(type!=='pocket'||!event)return;
    const {id,item,taking}=event, job=jobs[id];
    if(!job||item!==job[1])return;
    const [tip]=job, hot=c.book.pockets??={};
    if(!taking){
      if(hot[tip]==='held')hot[tip]='returned';
      return;
    }
    if(hot[tip]||!c.d[tip])return;
    hot[tip]='held';
    c.api.note('You got the right one.');
  });
  const hot=(c,tip)=>handled(c,tip)==='held';
  const use=tip=>c=>{c.book.pockets[tip]='spent';};
  const live=(c,id,z)=>!c.dead(id,z)&&!c.s.caughtBy?.[id];
  const yard='outerCourtyard',bar='vcSpittoon',town='vcDowntown';
  add('oldSkeev',[
    {id:'nightDose',when:c=>live(c,'followersMedic',yard),skill:['steal',29],crime:'pocket',
      ask:'“Who’s carrying a spare Stimpak round the yard?”',simple:'“Need a shot. Who’s got one?”',
      line:'That woman from the Followers carries a good one for the night watch. Right pocket. Bram’s men take them without the box if you wipe the paint off.'},
    {id:'sellBlue',when:c=>hot(c,'blueGlass'),take:{opticKit:1},caps:28,karma:-9,bargain:'goods',
      ask:'“Twenty-eight for Valerie’s glass. Don’t sell it here.”',simple:'“Twenty-eight. Far away.”',
      apply:use('blueGlass'),later:'nearSight',
      line:'Right. You give it to me in a busy bar. My instinct would be to go straight home to Reno and wait for it to hatch.'},
    {id:'noQuestions',when:c=>hot(c,'testRound'),take:{fmj223:1},apply:use('testRound'),heat:1,
      set:{bramUnderUnlocked:true},karma:-6,
      ask:'“It’s Bram’s own round. Give me an introduction to his night man.”',
      simple:'“Back counter?”',line:'Show the man your empty hand. He’ll know which one you are. You owe me a favor when he comes up short.'}
  ]);
  add('vexStacks',[
    {id:'testRound',when:c=>live(c,'courtyardTrader',yard)&&!c.s.chiefServant,skill:['steal',32],crime:'pocket',
      ask:'“What’s Bram keep loose under the flap? Too small for a knife.”',simple:'“What rattles?”',
      line:'Two good .223 rounds. Full jackets. I want a sample. So does Skeev. Bram gets awfully attached to his little friends.'},
    {id:'dummyRound',when:c=>hot(c,'testRound')&&!c.s.chiefServant,take:{fmj223:1},apply:use('testRound'),
      karma:-3,rep:{stacks:1},later:'newStock',ask:'“One for testing. Leave his name out of it.”',
      simple:'“Keep one. Quiet.”',line:'I’ll keep the lead. He’ll get the shell back. Put enough salt in it and he’ll know who sent it.'}
  ]);
  add('caravanScout',[
    {id:'washDose',when:c=>hot(c,'nightDose'),take:{shot:1},caps:15,karma:-9,apply:use('nightDose'),
      crime:'contraband',bargain:'goods',later:'lampOut',
      ask:'“Fifteen for the shot. I’ve already got the paint off.”',simple:'“Fifteen. No paint.”',
      line:'They’ve got you scraping it with your teeth? No, don’t tell me. I can read the number all right.'}
  ]);
  add('followersMedic',[
    {id:'admitDose',when:c=>hot(c,'nightDose'),take:{shot:1},apply:use('nightDose'),karma:2,
      ask:'“I took one out of your pocket. Here.”',simple:'“I took. Sorry.”',
      line:'Put it on the shelf. We’ll tell the man who went without it we lost count.'}
  ]);
  add('barPatron2',[
    {id:'tallBottle',skill:['steal',30],crime:'pocket',when:c=>live(c,'cassVisitor',bar),
      ask:'“Where’s the original label on that whiskey come from?”',simple:'“Old bottle?”',
      line:'Woman over there’s got one with the old picture of the cow. I’ll trade you for it. Has to be the one out of her coat.'},
    {id:'wrongCow',when:c=>hot(c,'tallBottle'),take:{whiskey:1},give:{soda:1},caps:7,karma:-6,
      apply:use('tallBottle'),later:'shelf',bargain:'goods',ask:'“Here’s the cow. Seven and something cold.”',
      simple:'“Seven. Cold drink.”',line:'That’s her. I spent half my wedding staring at that cow. See? One head never looks at the other.'}
  ]);
  add('cassVisitor',[
    {id:'drinkBack',when:c=>hot(c,'tallBottle'),take:{whiskey:1},apply:use('tallBottle'),rep:{caravan:-1},
      ask:'“I fished this out of your pocket. Sorry.”',simple:'“Stole it. Take back.”',
      line:'That’s mighty gracious. Hold up a minute while I count the rest.'}
  ]);
  add('prisonerJora',[
    {id:'castKey',when:c=>!c.s.joraFreed&&!c.s.imprisoned&&!c.bag.cellKey&&live(c,'correctionsGuard',town),
      skill:['steal',35],crime:'pocket',ask:'“Does he carry the brass key in his hand when he turns the field off?”',
      simple:'“Key where?”',line:'On the left, under the spare clip. Even if you can’t get me out with it, get me one look at the cuts. My cellmate’s still here.'},
    {id:'cutMate',when:c=>hot(c,'castKey')&&!c.s.joraFreed&&!c.s.imprisoned,skill:['lockpick',38],
      take:{cellKey:1},apply:use('castKey'),minutes:45,rep:{stacks:2,vaultCity:-1},heat:1,karma:5,later:'emptyTwo',
      set:{barkusDistracted:true},ask:'Give her the key to spring the next cell. Keep Barkus busy. Forty-five minutes.',
      simple:'“Friend first. I get you next.” Hand over the key.',
      line:'A man with a permanent stoop comes out blinking. Barkus chases him. “White wire down by my feet. Do it quick.”'}
  ]);
  add('deputyRook',[
    {id:'blueGlass',when:c=>live(c,'valerieMech','vcMaintenance')&&!c.bag.opticKit,
      skill:['steal',34],crime:'pocket',ask:'“If I wanted to lift an optics kit, where would I have to stand?”',
      simple:'“Where’s the good glass?”',
      line:'I wouldn’t know. I can tell you the woman in Maintenance keeps our requisition in her overalls. I’d pay the finder. I’m not hiring him.'},
    {id:'billEye',when:c=>hot(c,'blueGlass'),take:{opticKit:1},apply:use('blueGlass'),rep:{ncr:2},karma:-8,
      caps:19,later:'brokenCase',bargain:'goods',
      ask:'“Found it. Nineteen for expenses, and I want a good word down south.”',simple:'“Good glass. Pay up.”',
      line:'Nineteen. Our boys will be able to read a dinner menu from half a mile off. Get it out of my sight.'}
  ]);
  news.set('lampOut',{where:yard,return:true,after:130,rep:{followers:-2,caravan:-1},heat:1,
    unless:c=>c.dead('followersMedic')||c.dead('caravanScout'),
    note:'The master is pointing you out to Lin. He’s got a wet red rag in his hand.'});
  news.set('newStock',{where:yard,return:true,after:120,unless:c=>c.dead('courtyardTrader'),
    note:'Bram is examining an empty cartridge at arm’s length. Something in it makes him sneeze.'});
  news.set('shelf',{where:bar,return:true,after:60,unless:c=>c.dead('cassVisitor'),rep:{caravan:-2},
    note:'Your drinking companion has told Cass where the bottle came from. He left the money out of it.'});
  news.set('emptyTwo',{where:town,return:true,after:60,unless:c=>c.dead('correctionsGuard'),
    note:'Barkus is offering a reward for a man who used to have trouble standing up.'});
  news.set('nearSight',{where:'vcMaintenance',return:true,after:180,unless:c=>c.dead('valerieMech'),
    note:'A very clean case sits open under a badly spelled notice offering a reward for the glass.'});
  news.set('brokenCase',{where:'vcMaintenance',return:true,after:210,rep:{vaultCity:-2},heat:1,
    unless:c=>c.dead('valerieMech')||c.dead('deputyRook',town),
    note:'The deputy sent the case back. He left your name on the claim.'});
  greetings.push((c,id)=>{
    if(id==='followersMedic'&&c.d.lampOut)return 'You sold it to him. Remember that next time you ask why the shelf is empty.';
    if(id==='cassVisitor'&&c.d.shelf)return 'He said you asked for something cold. I’d have obliged you myself.';
    if(id==='valerieMech'&&c.d.brokenCase)return 'The Republic found what I lost. Now I’ve found who lost it for me.';
    if(id==='correctionsGuard'&&c.d.emptyTwo)return 'Anybody asks, that one was released on orders.';
  });
})(window.DistrictLife);
