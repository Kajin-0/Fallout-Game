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
    c.api.note('You lifted the exact item they described.');
  });
  const hot=(c,tip)=>handled(c,tip)==='held';
  const use=tip=>c=>{c.book.pockets[tip]='spent';};
  const live=(c,id,z)=>!c.dead(id,z)&&!c.s.caughtBy?.[id];
  const yard='outerCourtyard',bar='vcSpittoon',town='vcDowntown';
  add('oldSkeev',[
    {id:'nightDose',when:c=>live(c,'followersMedic',yard),skill:['steal',29],crime:'pocket',
      ask:'“Who in the Courtyard carries a loose Stimpak I could lift?”',simple:'“Who carries a spare Stimpak?”',
      line:'Dr. Lin from the Followers keeps a fresh Stimpak in her right pocket for night emergencies. The caravan scouts will buy it off the books if you scrub the clinic paint off.'},
    {id:'sellBlue',when:c=>hot(c,'blueGlass'),take:{opticKit:1},caps:28,karma:-9,bargain:'goods',
      ask:'“Twenty-eight caps for Valerie’s optics kit. Just promise you won’t resell it in Vault City.”',simple:'“Twenty-eight caps for the lenses. Sell it far away.”',
      apply:use('blueGlass'),later:'nearSight',
      line:'Sure thing — you hand me stolen Vault City optics in a packed bar, and I’ll stroll straight down to New Reno with it. Deal.'},
    {id:'noQuestions',when:c=>hot(c,'testRound'),take:{fmj223:1},apply:use('testRound'),heat:1,
      set:{bramUnderUnlocked:true},karma:-6,
      ask:'“I lifted one of Bram’s .223 rounds. Trade it for an introduction to his under-the-counter stock.”',
      simple:'“Got Bram’s bullet. Let me buy from his secret stash.”',line:'Just walk up to Bram and show him an empty palm. He’ll know you’re connected. And you owe me one when he notices his pocket’s light.'}
  ]);
  add('vexStacks',[
    {id:'testRound',when:c=>live(c,'courtyardTrader',yard)&&!c.s.chiefServant,skill:['steal',32],crime:'pocket',
      ask:'“What does Bram keep rattling loose in his jacket pocket? Too small for a knife.”',simple:'“What’s rattling in Bram’s pocket?”',
      line:'Two high-grade .223 FMJ rounds. I want one to test, and Skeev wants one too. Good luck lifting one — Bram guards his pockets closely.'},
    {id:'dummyRound',when:c=>hot(c,'testRound')&&!c.s.chiefServant,take:{fmj223:1},apply:use('testRound'),
      karma:-3,rep:{stacks:1},later:'newStock',ask:'“Here’s one of Bram’s .223 rounds to test. Keep his name out of it.”',
      simple:'“Got the bullet. Keep it quiet.”',line:'I’ll pull the lead and send the empty casing back to him packed with salt and pepper. He’ll get the message.'}
  ]);
  add('caravanScout',[
    {id:'washDose',when:c=>hot(c,'nightDose'),take:{shot:1},caps:15,karma:-9,apply:use('nightDose'),
      crime:'contraband',bargain:'goods',later:'lampOut',
      ask:'“Fifteen caps for this Stimpak. I already wiped the Followers clinic stamp off it.”',simple:'“Fifteen caps. Clean Stimpak.”',
      line:'Did you scrape the paint off with your teeth? Never mind, don’t tell me. I can still read the serial number, and it’s clean enough.'}
  ]);
  add('followersMedic',[
    {id:'admitDose',when:c=>hot(c,'nightDose'),take:{shot:1},apply:use('nightDose'),karma:2,
      ask:'“I pickpocketed this Stimpak from you earlier. Here — take it back.”',simple:'“I stole your shot. Sorry. Take it back.”',
      line:'Put it back on the shelf. Next time a patient goes without, I’ll just tell them we miscounted.'}
  ]);
  add('barPatron2',[
    {id:'tallBottle',skill:['steal',30],crime:'pocket',when:c=>live(c,'cassVisitor',bar),
      ask:'“Where did that old-label whiskey bottle come from?”',simple:'“Who has the old whiskey bottle?”',
      line:'That woman Cass over there has a vintage bottle with the two-headed brahmin label tucked in her coat. Lift it off her and I’ll pay you for it.'},
    {id:'wrongCow',when:c=>hot(c,'tallBottle'),take:{whiskey:1},give:{soda:1},caps:7,karma:-6,
      apply:use('tallBottle'),later:'shelf',bargain:'goods',ask:'“Got Cass’s brahmin-label whiskey. Seven caps and a cold drink, right?”',
      simple:'“Here’s the bottle. Seven caps and a cold drink.”',line:'That’s the one! I spent half my wedding staring at that label. Look — the two brahmin heads aren’t even looking at each other.'}
  ]);
  add('cassVisitor',[
    {id:'drinkBack',when:c=>hot(c,'tallBottle'),take:{whiskey:1},apply:use('tallBottle'),rep:{caravan:-1},
      ask:'“I lifted this whiskey bottle out of your coat pocket. Sorry — here it is.”',simple:'“I stole your whiskey. Here, take it back.”',
      line:'Mighty polite of you. Now hold still a second while I check what else is missing.'}
  ]);
  add('prisonerJora',[
    {id:'castKey',when:c=>!c.s.joraFreed&&!c.s.imprisoned&&!c.bag.cellKey&&live(c,'correctionsGuard',town),
      skill:['steal',35],crime:'pocket',ask:'“Where does Barkus keep the brass cell key when he cycles the forcefield?”',
      simple:'“Where does the guard hide the cell key?”',line:'Left hip, right under his spare ammo clip. Even if you can’t spring me right away, lift it so we can open the next cell — my cellmate’s still locked up.'},
    {id:'cutMate',when:c=>hot(c,'castKey')&&!c.s.joraFreed&&!c.s.imprisoned,skill:['lockpick',38],
      take:{cellKey:1},apply:use('castKey'),minutes:45,rep:{stacks:2,vaultCity:-1},heat:1,karma:5,later:'emptyTwo',
      set:{barkusDistracted:true},ask:'Slip her Barkus’s key so she can free the next cell while you distract him. (45 minutes)',
      simple:'“Free your friend first. I’ll get you out next.” Hand over the key.',
      line:'A hunched prisoner stumbles out blinking, and Barkus bolts after him. “Hit the white override wire by my feet — quick!”'}
  ]);
  add('deputyRook',[
    {id:'blueGlass',when:c=>live(c,'valerieMech','vcMaintenance')&&!c.bag.opticKit,
      skill:['steal',34],crime:'pocket',ask:'“If someone happened to find an optics kit, where should they look?”',
      simple:'“Where can I find a good optics kit?”',
      line:'I couldn’t say. Though I hear Valerie over in Maintenance keeps an NCR requisition kit in her coveralls. I’d pay a finder’s fee — just don’t claim I hired you.'},
    {id:'billEye',when:c=>hot(c,'blueGlass'),take:{opticKit:1},apply:use('blueGlass'),rep:{ncr:2},karma:-8,
      caps:19,later:'brokenCase',bargain:'goods',
      ask:'“Found your optics kit. Nineteen caps for my trouble, and put in a good word with the NCR.”',simple:'“Got the optics kit. Pay up.”',
      line:'Nineteen caps. Our scouts will be able to read a menu from half a mile out. Now get out of my sight.'}
  ]);
  news.set('lampOut',{where:yard,return:true,after:130,rep:{followers:-2,caravan:-1},heat:1,
    unless:c=>c.dead('followersMedic')||c.dead('caravanScout'),
    note:'The caravan scout is pointing you out to Dr. Lin, waving the red-stained rag he used on the stolen Stimpak.'});
  news.set('newStock',{where:yard,return:true,after:120,unless:c=>c.dead('courtyardTrader'),
    note:'Bram is holding a hollowed-out .223 casing at arm’s length. The pepper inside makes him sneeze.'});
  news.set('shelf',{where:bar,return:true,after:60,unless:c=>c.dead('cassVisitor'),rep:{caravan:-2},
    note:'The drunk at the bar told Cass you lifted her whiskey. Conveniently, he left out the part where he paid you for it.'});
  news.set('emptyTwo',{where:town,return:true,after:60,unless:c=>c.dead('correctionsGuard'),
    note:'Officer Barkus has posted a reward for a missing hunched detainee.'});
  news.set('nearSight',{where:'vcMaintenance',return:true,after:180,unless:c=>c.dead('valerieMech'),
    note:'An empty optics case sits on Valerie’s bench beneath a furious handwritten reward notice.'});
  news.set('brokenCase',{where:'vcMaintenance',return:true,after:210,rep:{vaultCity:-2},heat:1,
    unless:c=>c.dead('valerieMech')||c.dead('deputyRook',town),
    note:'Deputy Commissioner Castellano returned Valerie’s empty optics case — with your name still written on the claim slip.'});
  greetings.push((c,id)=>{
    if(id==='followersMedic'&&c.d.lampOut)return 'You stole my Stimpak and sold it to a caravan guard. Remember that when someone dies for lack of supplies.';
    if(id==='cassVisitor'&&c.d.shelf)return 'He told me you traded my whiskey for a cold soda. I’d have bought you one myself.';
    if(id==='valerieMech'&&c.d.brokenCase)return 'The Republic kindly returned my optics case — along with the name of the thief who took it.';
    if(id==='correctionsGuard'&&c.d.emptyTwo)return 'If anyone asks, that prisoner in the next cell was released on official orders.';
  });
})(window.DistrictLife);
