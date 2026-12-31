'use strict';
// Both things must have happened. Let the player bring a contradiction
// into the open, including cases where keeping quiet would pay better.
(({add,rows})=>{
  function settle(id,who,a,b,ask,simple,line,terms){
    if(!rows.has(a)||!rows.has(b))throw Error('Unknown history at '+id)
    const {when=()=>true,...effects}=terms
    add(who,[{id,accounts:[a,b],ask,simple,line,...effects,
      when:c=>c.d[a]===1&&c.d[b]===1&&!c.s.act1Outcome&&when(c)}])
  }
  settle('sharedGuilt','fieldClerk','payPave','nameLoader',
    '“I’m the one who paid the cart driver to haul those paving stones. Put my name down on the charge sheet next to Mira’s.”','“I paid for the stones too. Write my name down.”',
    'Gladly — and I’ll cite the cart driver too. Between the three of you, the cart’s the only one coming out ahead.',
    {rep:{vaultCity:-2,stacks:1},heat:2,karma:4})
  settle('foldAgain','followersMedic','clothBook','clerkPay',
    '“I sold the courier’s gun instead of turning it in, so here’s the seventeen caps. I can still run those bandages for you.”','“I sold the gun. Take the seventeen caps.”',
    'I’ll send an escort with the next runner instead. I don’t think you ought to be out on the road alone right now.',
    {cost:17,rep:{followers:1},when:c=>!c.d.otherSignature})
  settle('thinBed','followersMedic','informCot','cellHeat',
    '“I know you can barely breathe in that detention cell — and I still ratted you out to Officer Barkus.”','“Cell’s too hot, and I still told Barkus on you.”',
    'I figured you were scared of him. Well, I’m scared of him too. At least try to sneak Della some water when you pass.',
    {rep:{followers:-1},when:c=>!c.s.joraFreed&&!c.dead('prisonerJora','vcDowntown')})
  settle('falseSum','caravanScout','guiltLoad','weighedIn',
    '“We never actually weighed Mira’s wagon — I guessed the number and took your three caps. Here, take them back.”','“We didn’t weigh it. Here’s your three caps back.”',
    'I already had the real scale beams locked at the depot — wondered when you’d fess up. I’m still sending someone over to check.',
    {cost:3,karma:4,when:c=>!c.d.newWeigh})
  settle('cageBreakfast','vexStacks','testPipe','spite',
    '“I lied about the old man missing the signal and pocketed his three caps. Take this and make sure he gets breakfast.”','“I took the old man’s three caps. Buy him breakfast.”',
    'Three caps buys him breakfast, sure. Where’s he supposed to find another job at his age?',
    {cost:3,karma:3,when:c=>!c.dead('stServant4','stacksTenements')})
  settle('glassRecall','drTroy','warranty','glassFraud',
    '“I falsified a clinic sample earlier. Re-test those fever-trial patients through someone honest — I’ll pay eleven caps for fresh slides.”','“I lied on the sample. Here’s eleven caps for new tests.”',
    'I’ll run a fresh tray right away. Funny thing is, I actually trust your work more now than I did this morning.',
    {cost:11,minutes:40,rep:{followers:1,vaultCity:-1}})
  settle('saleLesson','valerieMech','pinFile','billEye',
    '“After you trusted me at your bench, I fenced your optics kit to the NCR. What would it take to make it right?”','“I stole and sold your lenses. How do I fix it?”',
    'A much better pair of hands than yours. If I ever need someone to rob a friend blind, I’ll know who to call.',
    {rep:{vaultCity:-1},heat:1})
  settle('emptySeats','tessaStacks','readAloud','openBarrel',
    '“I kept the servants’ names off your list — then I tipped off the NCR about where the wagons are parked.”','“Kept names secret, then told NCR where the wagons are.”',
    'Doesn’t do much good if they’re sitting inside those wagons! Go warn them yourself — I’ve done enough shouting today.',
    {minutes:40,rep:{ncr:-1},karma:3,when:c=>!c.s.chiefServant})
  settle('cheapGrave','caravanMira','redSaddle','kinPay',
    '“I pretended to be that dead courier’s cousin to claim his pay. Here’s six caps — can you get word to his real family?”','“I lied about being his family. Six caps to find his real kin.”',
    'I already saw his real family leaving on the third wagon out. Next caravan in, you can explain to his mother how much trouble you saved her.',
    {cost:6,rep:{caravan:-1},karma:3})
  settle('shortPot','pitPromoter','nines','breadTin',
    '“Red’s blowing the gambling pot feeding the whole bar. Who’s paying for that kid’s eye treatment? Here’s four caps.”','“Four caps for the kid’s eyes, not free drinks.”',
    'I’m paying — he’s my boy. And four more caps buys his new lens. Just don’t ask how I’ll explain this fighting pit once he can see it.',
    {cost:4,karma:4})
  settle('secondKeeper','keeper','baitMoney','deadSeal',
    '“I stood guard watch for you, and I also lied to Taggart about a broken notary seal. Which one goes on my record?”','“I did good watch, and I lied about a seal. Which counts?”',
    'Both. I’ll write them down with the exact same pencil so you can see how they balance out at the bottom.',
    {heat:1,rep:{vaultCity:-1}})
  settle('allOrNone','joraStacks','kin','splitPot',
    '“I promised to help clear your cousins too, but I only won your bounty warrant in that card cut.”','“I won your warrant, not your cousins’.”',
    'Next time you gamble my neck in a card game, ask me first. You wouldn’t believe the dumb things I’ve been traded for already.',
    {minutes:10,when:c=>c.s.joraFreed&&c.s.dornResolved==='withdrawn'})
  settle('falseFriend','courtyardTrader','firstCover','noQuestions',
    '“I helped haul water for your shop, and then I stole one of your .223 rounds for Skeev. Figured I owed you the truth.”','“I helped you out, then stole your bullet for Skeev.”',
    'You carried two buckets of water — which barely covers half the ammo you pocketed. I already did the math while you were gone.',
    {rep:{caravan:-2},heat:1})
  settle('secondShiftPeg','barracksServant','pinch','wringer',
    '“I worked the laundry shift for Edie’s bunk, even though I’d lifted your room peg the whole time. Let me cover your late shift to make up for it.”','“I took your peg earlier. I’ll work the extra shift.”',
    'I already found it in the lint trap after holding her boots all night. Fine — take the shift, I’m going to bed.',
    {minutes:90,karma:3,when:c=>!c.s.chiefServant})
  settle('scopeAfter','haldenBos','shade','straps',
    '“Earlier I asked you to draw Corporal McAllister’s fire, then I ended up helping fix his pack. Call off your sights — leave him alone.”','“I fixed that soldier’s pack. Don’t shoot him.”',
    'Rifle’s off him. Next time you want to test a soldier’s nerve, send him a postcard — that’s the last time I expose myself on that ridge for you.',
    {rep:{bos:-1},when:c=>!c.dead('haleEnclave','vcPerimeterRidge')})
})(window.DistrictLife);
