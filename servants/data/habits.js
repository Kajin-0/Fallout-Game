'use strict';
// The sheet still owns the bonuses. In conversation let the player decide
// when a habit is worth showing. Nobody gets to read a stranger's traits.
(({add,news,greetings})=>{
  const live=c=>!c.s.act1Outcome&&!c.s.chiefServant;
  const work=c=>live(c)&&!c.s.conduitOpened;
  const freight=c=>c.d.hoist&&c.s.metBram&&!c.q.lift&&!c.q.freight&&!c.dead('caravanScout','outerCourtyard');
  const free=c=>live(c)&&!c.s.joraFreed&&!c.s.imprisoned&&!c.s.dornResolved&&!c.dead('prisonerJora','vcDowntown');
  const bed=c=>live(c)&&c.d.pillow&&!c.q.bed&&!c.d.bedded&&c.p.clockMin<2640&&!c.dead('stServant2','stacksTenements');
  const clinic=c=>!c.s.returnGauge&&!c.s.gaugeSeen&&!c.s.courtyardAutoDocFixed;
  function at(who,trait,id,o){add(who,[{...o,trait,id}])}

  at('clerk','gifted','twoBeats',{
    when:c=>!c.s.annexAccess&&!c.s.caughtBy?.clerk,
    ask:'Read back both dates he just stamped in reverse order. “You’ve got tomorrow’s date on this — what shift is it for?”',
    simple:'“Wrong date!” Read the numbers right back at him.',discovery:'work detail',
    line:'That’s for the early shift. Old Sneed’s drain crew goes back on at first light. If you want him to pay attention, tell him warm water’s backing up into his drain.'})
  add('fitter',[{id:'warmLine',when:c=>clinic(c)&&c.d.twoBeats,minutes:10,set:{gaugeSeen:true},
    ask:'“Lindner’s ledger shows hot water backing up out of your drain. Isn’t that backwards?”',
    line:'He actually logged that? Someone reversed the feed valve! Come here, I’ll sketch it out — look for a small shutoff valve under the clinic rinse tank.'}])
  at('dtCitizen2','gifted','mirrorType',{
    quest:'bed',when:c=>bed(c)&&c.d.bedTerms&&!c.d.brickRefused,
    ask:'Read the ink bleed through the back of her rent slip. “You’re already paying rent on a spare room. Who’s using it?”',
    simple:'Read the back of her paper. “You got a spare room. Let Edie sleep there.”',
    rep:{vaultCity:-2,stacks:1},xp:60,reason:'finding the room on the back of the rent slip',
    apply:c=>{c.d.pegHeld=0},
    line:'My boy keeps his pigeons in there! Fine — Edie can have it. What am I supposed to tell a child about grown women needing housing?'})
  at('followersMedic','goodNatured','nightSit',{
    when:c=>clinic(c)&&c.rep('followers')>-3&&!c.s.caughtBy?.followersMedic,
    minutes:100,set:{gaugeSeen:true,linDrain:true},rep:{followers:1},
    ask:'“Go catch some sleep. I’ll sit with your patient and wake you if the Auto-Doc rinse light comes on.” (100 minutes)',
    simple:'“You sleep. I watch sick man.” (100 minutes)',
    line:'Still no rinse light? Look — the pressure gauge is pinned against the stop. That tank hasn’t drained once since we set him on the cot.'})
  at('barCaravan1','goodNatured','footCloth',{
    quest:'soles',when:c=>!c.q.soles&&(c.d.evens||c.d.spikes||c.d.woodenFoot)&&!c.dead('barPatron1'),
    cost:4,rep:{stacks:1,caravan:1},xp:35,reason:'making both pairs of boots last',
    ask:'“Here’s four caps for spare boot soles. Let your friend keep his boots, and get yours resoled in the morning.”',
    simple:'“Four caps to fix both boots. Nobody goes barefoot.”',
    line:'That’s my brother standing by the door. You really think I wanted to hike home without him? Hand over the four caps.'})

  at('sump','smallFrame','insidePipe',{
    quest:'grate',when:work,set:{conduitOpened:true},minutes:30,xp:60,reason:'pulling the cotter from inside the drain',
    ask:'Squeeze both shoulders through the narrow inspection ring and pull the cotter pin loose with your teeth. (30 minutes)',
    simple:'Squeeze inside the pipe and bite the pin loose.',
    line:'The rusty pin tastes better than the drain water. Now you can kick the grate free — and somewhere down in the dark, a man clears his throat.'})
  at('caravanMira','smallFrame','counterbag',{
    quest:'lift',when:freight,minutes:15,rep:{caravan:-1},
    ask:'“They won’t let a person stand on the scale, so I’ll curl up inside a freight sack and balance the cargo myself.”',
    simple:'“I’m small, I fit in the sack.” Climb in.',
    line:'Thirty pounds off — three paving stones hidden in the load. The weigh-man says you’re banned for life, once he figures out how to spell your name.'})
  at('valerieMech','skilled','apprentice',{
    when:c=>!c.s.valerieTrust,minutes:105,set:{valerieTrust:true},xp:45,reason:'earning bench space',
    ask:'“I can pack bearings, solder a line, and cut fresh pipe threads. Point me at whatever jobs are backed up.” (105 minutes)',
    simple:'“I’m handy. Let me work your bench.” (105 minutes)',
    line:'It’s actually worth teaching someone who knows when to listen and work. Wash up — I’ll let you use the clean bench.'})
  at('fitter','skilled','reliefList',{
    when:c=>live(c)&&!(c.s.coatClaim||c.s.caughtBy?.fitter)&&c.s.tomaSaved&&c.s.tomaSpokeStacks,
    minutes:120,caps:10,set:{coatClaim:'relief'},bargain:'pay',
    ask:'“Keep Toma’s spare coat for the next servant who needs it. I can cover both your maintenance shifts for ten caps.” (2 hours)',
    simple:'“Keep the coat. Ten caps and I do both jobs.” (2 hours)',
    line:'Toma can watch the pumps while you handle the laundry repairs and gear teeth. Don’t worry — I boil them in separate pots.'})

  at('redGambler','fastShot','cupCatch',{
    when:c=>!c.s.redCaught&&!c.s.redHighStakes,set:{redCaught:true},rep:{caravan:-1},later:'underCup',
    ask:'Snatch his dice cup off the table before he can palm the loaded die, exposing it to the room.',
    simple:'Grab his dice cup real fast!',
    line:'A loaded die tumbles right out of his sleeve. Red curses and sweeps the pot onto the floor — you just ruined a profitable evening for half the bar.'})
  news.set('underCup',{where:'vcSpittoon',after:80,return:true,unless:c=>c.dead('redGambler'),
    note:'New house rule: sleeves rolled up. Red’s playing in his undershirt and still winning just as often.'})
  at('pitPromoter','fastShot','shortBell',{
    when:c=>!c.s.pitRank,minutes:25,caps:3,rep:{caravan:-1},
    ask:'“Three caps says I can catch your fighter jumping the bell before you even strike it.” Watch the sparring. (25 minutes)',
    simple:'“Bet three caps I spot your guy cheating the bell.”',
    line:'Yeah, that was my fighter — and my bell. Here’s three caps. Think carefully before you shoot your mouth off tomorrow night.'})

  at('tunnelLurker','heavyHanded','threadDent',{
    when:c=>!c.s.griggsPacified&&!c.s.tunnelCacheLooted,heat:1,set:{griggsPacified:true},xp:40,
    reason:'letting the bulkhead do the talking',
    ask:'Smash a bent bulkhead bolt flush with one bare-handed strike. “Want to settle this quietly, or in repairs?”',
    simple:'Hammer the steel bolt flat with your fist. “We even?”',
    line:'I’ve got another bolt bent like that — wait, no, that one’s holding up the ceiling. All right, we’re square. Just watch the tripwire.'})
  at('caravanMira','heavyHanded','underBed',{
    quest:'lift',when:freight,minutes:25,rep:{caravan:-2},later:'newAxle',
    ask:'Strike the wagon lock-pin loose with the heel of your palm so the rigged sacks spill right out.',
    simple:'Slam the wagon pin out and dump the sacks.',
    line:'Thirty pounds of hidden road stones, plain as day. Of course, now we have to lift a wagon bed back onto its axle. Hope you’re good at heavy lifting.'})
  news.set('newAxle',{where:'outerCourtyard',after:200,return:true,unless:c=>c.dead('caravanMira'),
    note:'The caravan drivers welded a safety hoop over the wagon pin so nobody else can knock it loose.'})
  at('prisonerJora','finesse','fineCatch',{
    when:c=>free(c)&&!c.d.bootknife,
    ask:'Run your thumb along the shutter track and show her the exact worn notch where her buckle can wedge the roller.',
    simple:'Point to the worn groove. “Put your buckle right there.”',
    line:'I can jam my boot pin straight into that notch. You grab the roller when it pops — just make sure Barkus isn’t watching.'})
  at('vault8WaterChips','finesse','unspool',{
    when:c=>!c.s.waterChipsFound&&c.d.shipNoise,
    ask:'Carefully peel the inventory seal without creasing it, take one Water Chip, and reseal the crate cleanly. (50 minutes)',
    simple:'Peel the seal gentle. Take one chip. Seal it back up.',
    minutes:50,set:{waterChipsFound:true},give:{waterChipRelic:1},xp:35,reason:'peeling a warehouse seal',
    line:'One dusty socket emptied, and the strip goes right back down along its faint mark. The crate counter ticks back to 409.'})

  at('fitter','oneHander','freeHand',{
    when:c=>live(c)&&clinic(c),
    ask:'Turn his heavy drain wrench with one hand while he holds the lantern. “Isn’t there a second valve on this line?”',
    simple:'“Turn and listen — there’s another valve, right?”',
    minutes:15,set:{gaugeSeen:true},discovery:'rinse',
    line:'Right under the clinic rinse tub in the Courtyard. You could crank this end all day and get nowhere until someone opens the other side.'})
  at('tunnelCache','oneHander','steadyLatch',{
    when:c=>c.s.griggsPacified&&!c.s.tunnelTrapDisarmed&&!c.s.tunnelCacheLooted,
    roll:['traps',36],minutes:15,xp:40,set:{tunnelTrapDisarmed:true},reason:'palming the spring in the crate',
    ask:'Cup the trap spring steady in one palm and slide the latch clear with your thumb.',
    simple:'Hold the spring steady in one hand and undo it slow.',
    line:'The firing pin leaves a cold blue ring pressed into your palm, then goes slack. Safe to open now.',
    fail:{minutes:15,heat:1,line:'The spring snaps against the wall and stays cocked. Footsteps echo nearby — somebody heard the clatter.'}})

  at('dornBounty','kamikaze','frontTeeth',{
    quest:'hunter',when:c=>c.s.joraFreed&&!c.s.dornResolved&&!c.dead('prisonerJora','vcDowntown'),
    ask:'Pull a barstool right up between his knees. “Go ahead and draw that gun — you can’t swing the barrel in here without hitting the counter.”',
    simple:'Shove your face right up to his. “Go on, try me!”',
    heat:2,rep:{caravan:-1},set:{dornResolved:'withdrawn'},apply:c=>c.api.refresh(),
    xp:70,reason:'crowding a bounty hunter off the job',
    line:'Jesus Christ, take the warrant! I’m just trying to drink my coffee — you want to climb onto my shoulders while I do that?'})
  at('ridgeTrailProp','kamikaze','ridgeRace',{
    when:c=>!c.s.ridgeTracked,minutes:15,heat:2,set:{ridgeTracked:true,ridgeDiscovered:true},xp:25,
    reason:'drawing out the ridge sentries',
    ask:'Stride right out across the open ridgeline and watch where the scope glints answer from.',
    simple:'Walk straight out on the ridge and count the flashes.',
    line:'Two lens flashes spark from opposite sides of the gulch. Below you, a crackly field radio starts relaying the description of a lunatic.'})

  at('probateCrimeScene','bloodyMess','rinsePattern',{
    when:c=>c.s.murderStage===1&&!c.s.murderOutcome&&!c.s.murderClues?.autopsy,
    ask:'Study the missing blood splatter — you know how far an arterial wound should spray.',
    simple:'“Where’s the rest of the blood?” Check the hedge.',
    apply:c=>{(c.s.murderClues??={}).autopsy=true},xp:25,reason:'noticing the clean hedge',
    line:'No spray on the hedge leaves, and nothing on his boot soles. Someone cut Guthrie after he was already dead to stage the murder.'})
  at('stServant2','bloodyMess','secondShift',{
    when:c=>bed(c)&&!c.dead('followersMedic','outerCourtyard'),
    ask:'“Dr. Lin needs someone to sew up bodies in the clinic morgue. I know enough anatomy to show you how it’s done.”',
    simple:'“Clinic needs stitches on dead folks. I show you how.”',
    quest:'bed',minutes:160,rep:{followers:-1},xp:60,reason:'getting Edie a job on late shift',
    apply:c=>{c.d.pegHeld=0},
    line:'I’ll take the work. If the kids ask, I’ll tell them I’m still mending dolls. Just ask Dr. Lin to stop praising my stitches in front of them.'})

  greetings.push((c,id)=>{
    if(id==='followersMedic'&&c.q.bed==='secondShift')return 'Edie’s got the neatest stitches in the Courtyard. Leave the demonstrations to her.';
    if(id==='clerk'&&c.d.twoBeats)return 'Next time you read my dates back, read them in the proper order.';
  })
})(window.DistrictLife);
