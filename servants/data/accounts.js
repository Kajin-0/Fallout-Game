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
    '“I paid the cart that carried the stone. Put my name beside hers.”','“I paid. Me too.”',
    'Certainly. And one for the cart. I have to tell you it’s the cart that’s going to come out of this best.',
    {rep:{vaultCity:-2,stacks:1},heat:2,karma:4})
  settle('foldAgain','followersMedic','clothBook','clerkPay',
    '“I sold the courier’s gun. I can still take those bandages in. Here’s the seventeen.”','“Sold gun. Take money.”',
    'I’ll have somebody walk with her. I don’t think the two of you ought to be out on a road alone.',
    {cost:17,rep:{followers:1},when:c=>!c.d.otherSignature})
  settle('thinBed','followersMedic','informCot','cellHeat',
    '“It’s hard to breathe in that cell. I knew that when I gave Barkus your name.”','“No air in cell. I told on you.”',
    'I thought you were frightened of him. Well. I’m frightened too. See if you can get her some water on the way back.',
    {rep:{followers:-1},when:c=>!c.s.joraFreed&&!c.dead('prisonerJora','vcDowntown')})
  settle('falseSum','caravanScout','guiltLoad','weighedIn',
    '“We never weighed it. Those three caps were for a good guess.” Put them back.','“We guess. Here’s three.”',
    'I had the beams down at the depot. Wondered when you’d notice. I’m still sending somebody over to ask.',
    {cost:3,karma:4,when:c=>!c.d.newWeigh})
  settle('cageBreakfast','vexStacks','testPipe','spite',
    '“He could’ve watched the signal. I took his three. Can you get breakfast to him?”','“Took three. Give back. For food.”',
    'Three buys him breakfast. Where’s he going to get another pair of hands his age?',
    {cost:3,karma:3,when:c=>!c.dead('stServant4','stacksTenements')})
  settle('glassRecall','drTroy','warranty','glassFraud',
    '“I certified a dirty sample. Run those trial patients past somebody else. I’ll pay for the slides.”','“I lie. Test again. Eleven.”',
    'I’ll put a clean tray in. What I’d like to know is why I feel better about your work now than I did this morning.',
    {cost:11,minutes:40,rep:{followers:1,vaultCity:-1}})
  settle('saleLesson','valerieMech','pinFile','billEye',
    '“After you let me at the clean bench I sold your glass to the Republic. What would it take to make another?”','“Sold glass. New one?”',
    'A far better hand than yours. If I need the name of a man who can open a door and take a thing off a shelf I’ll call you.',
    {rep:{vaultCity:-1},heat:1})
  settle('emptySeats','tessaStacks','readAloud','openBarrel',
    '“I kept the names off your list. Then I told the Republic where to find the wagons.”','“No names. I told where.”',
    'Same thing if you’re on one. Get people up and tell them yourself. I’ve done my share of shouting.',
    {minutes:40,rep:{ncr:-1},karma:3,when:c=>!c.s.chiefServant})
  settle('cheapGrave','caravanMira','redSaddle','kinPay',
    '“I went for a saddlebag and came back a cousin. Can you find his real people?” Pay six for a message.','“Me not kin. Six for kin.”',
    'I saw the family. They were on the third wagon out. If you can wait till the next train you can tell his mother how much she saved.',
    {cost:6,rep:{caravan:-1},karma:3})
  settle('shortPot','pitPromoter','nines','breadTin',
    '“Red’s feeding the house with the pot. Who’s paying for the boy’s eyes?” Put in four.','“Four for boy. No dinner.”',
    'I’m paying. It’s my boy. And four more makes a lens. I don’t know what I’m going to tell him when he can see where I work.',
    {cost:4,karma:4})
  settle('secondKeeper','keeper','baitMoney','deadSeal',
    '“I stood your watch. I also lied to Taggart about a broken seal. Which goes on my record?”','“Guard good. Stamp lie.”',
    'Both. I’ll use the same pencil. You can see how that looks when you get down to the last line.',
    {heat:1,rep:{vaultCity:-1}})
  settle('allOrNone','joraStacks','kin','splitPot',
    '“I promised to find your kin. I won the warrant for just one of you.”','“Won you. No cousins.”',
    'Next time before you put me in a pot, ask. You ought to hear the things I’ve already been won with.',
    {minutes:10,when:c=>c.s.joraFreed&&c.s.dornResolved==='withdrawn'})
  settle('falseFriend','courtyardTrader','firstCover','noQuestions',
    '“I helped with your water and then I took a round to Skeev. Thought you ought to know.”','“I help. I steal too.”',
    'You carried two buckets. The hole would have emptied half of one by now. I did the arithmetic while you were out.',
    {rep:{caravan:-2},heat:1})
  settle('secondShiftPeg','barracksServant','pinch','wringer',
    '“I did the work for that bed. But I had your peg in my pocket the whole time.” Take the late shift too.','“I took peg. Work more.”',
    'I found it in the lint. I had her boots on my lap all night. I’d like to go to bed now.',
    {minutes:90,karma:3,when:c=>!c.s.chiefServant})
  settle('scopeAfter','haldenBos','shade','straps',
    '“I asked you to draw his fire. Then I got close enough to fix his pack. I want the sight off him.”','“I fix pack. You stop.”',
    'Sight’s off. Next time you want to see what a man’s made of, send him a postcard. That’s the last time I stand up on that rock for you.',
    {rep:{bos:-1},when:c=>!c.dead('haleEnclave','vcPerimeterRidge')})
})(window.DistrictLife);
