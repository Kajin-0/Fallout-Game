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
    ask:'Repeat both dates he just stamped, in reverse order. “Which of us was born tomorrow?”',
    simple:'“Wrong date.” Read it back to him twice.',discovery:'work detail',
    line:'That stamp is for the next shift. Sneed’s lot are back on drains at first light. If you want his attention tell him someone’s sent warm water up his drain.'})
  add('fitter',[{id:'warmLine',when:c=>clinic(c)&&c.d.twoBeats,minutes:10,set:{gaugeSeen:true},
    ask:'“Your people get hot water on the way back up. Any call for that in a drain?”',
    line:'That’s what he told you? Someone’s reversed the feed. Come over here, I’ll draw you a picture. Look for this little valve under the rinse tank.'}])
  at('dtCitizen2','gifted','mirrorType',{
    quest:'bed',when:c=>bed(c)&&c.d.bedTerms&&!c.d.brickRefused,
    ask:'Read the backwards type on her lap. “There’s a room in the rent. Who’s living in it?”',
    simple:'Read through the paper. “Her bed. You pay for it.”',
    rep:{vaultCity:-2,stacks:1},xp:60,reason:'finding the room on the back of the rent slip',
    apply:c=>{c.d.pegHeld=0},
    line:'My son uses it for his pigeons. She can have it. What am I supposed to tell a little boy about the rights of a grown woman?'})
  at('followersMedic','goodNatured','nightSit',{
    when:c=>clinic(c)&&c.rep('followers')>-3&&!c.s.caughtBy?.followersMedic,
    minutes:100,set:{gaugeSeen:true,linDrain:true},rep:{followers:1},
    ask:'“Go close your eyes. I’ll sit with him and call when the rinse light comes on.” A hundred minutes.',
    simple:'“Sleep. I sit with him.” Stay a hundred minutes.',
    line:'Still no light? The gauge is against the peg. I don’t think that tank has emptied once since we set him down.'})
  at('barCaravan1','goodNatured','footCloth',{
    quest:'soles',when:c=>!c.q.soles&&(c.d.evens||c.d.spikes||c.d.woodenFoot)&&!c.dead('barPatron1'),
    cost:4,rep:{stacks:1,caravan:1},xp:35,reason:'making both pairs of boots last',
    ask:'“Four for a set of soles. He keeps his boots. You get yours sewn in the morning.”',
    simple:'“Four to fix both. Nobody barefoot.”',
    line:'That’s my brother at the door. You thought I wanted to walk home without him? Give me the four.'})

  at('sump','smallFrame','insidePipe',{
    quest:'grate',when:work,set:{conduitOpened:true},minutes:30,xp:60,reason:'pulling the cotter from inside the drain',
    ask:'Get both shoulders through the inspection ring. Work the pin out with your teeth. Half an hour.',
    simple:'Climb inside. Bite the pin out.',
    line:'The pin tastes better than the pipe. You can get a boot behind the grate now. Somewhere below you a man clears his throat.'})
  at('caravanMira','smallFrame','counterbag',{
    quest:'lift',when:freight,minutes:15,rep:{caravan:-1},
    ask:'“They won’t let you put a person on the beam. I’ll fit in the bag.” Weigh yourself with the cargo.',
    simple:'“I fit.” Climb into the sack.',
    line:'Thirty pounds left over. Three paving stones. The scale man says you’re barred for life. He wants to know how to spell it.'})
  at('valerieMech','skilled','apprentice',{
    when:c=>!c.s.valerieTrust,minutes:105,set:{valerieTrust:true},xp:45,reason:'earning bench space',
    ask:'“I can pack bearings, plumb a still and cut a new thread. Put down whatever you want done.”',
    simple:'“Know lots. Show me rest.” Work an hour and three quarters.',
    line:'There’s some profit in teaching a man who knows when to shut up. Wash those hands. We’ll use the clean bench.'})
  at('fitter','skilled','reliefList',{
    when:c=>live(c)&&!(c.s.coatClaim||c.s.caughtBy?.fitter)&&c.s.tomaSaved&&c.s.tomaSpokeStacks,
    minutes:120,caps:10,set:{coatClaim:'relief'},bargain:'pay',
    ask:'“Keep Toma’s coat for the next man. I can cover both your jobs for ten caps.” Two hours.',
    simple:'“Keep coat. Ten for both jobs.” Two hours.',
    line:'He can cover the pumps. I’ll have you on the socks and the teeth. I boil them in separate pots.'})

  at('redGambler','fastShot','cupCatch',{
    when:c=>!c.s.redCaught&&!c.s.redHighStakes,set:{redCaught:true},rep:{caravan:-1},later:'underCup',
    ask:'Snatch the cup away before he can close his fist over it. Let the table see what drops.',
    simple:'Take cup. Fast.',
    line:'A little cube rolls off his cuff. He sweeps the stakes onto the floor. You’ve ruined a very profitable evening for half this room.'})
  news.set('underCup',{where:'vcSpittoon',after:80,return:true,unless:c=>c.dead('redGambler'),
    note:'The new rule is sleeves up. Red is playing in his undershirt and winning just as often.'})
  at('pitPromoter','fastShot','shortBell',{
    when:c=>!c.s.pitRank,minutes:25,caps:3,rep:{caravan:-1},
    ask:'“Three caps says I can catch your boy jumping the bell.” Watch the sparring for twenty-five minutes.',
    simple:'“Three. I see him start.” Watch.',
    line:'That was my boy, all right. That was also my bell. Think very carefully before you open your mouth tomorrow night.'})

  at('tunnelLurker','heavyHanded','threadDent',{
    when:c=>!c.s.griggsPacified&&!c.s.tunnelCacheLooted,heat:1,set:{griggsPacified:true},xp:40,
    reason:'letting the bulkhead do the talking',
    ask:'Drive the bent bolt flush with one blow. “We could settle up in repairs.”',
    simple:'Flatten the bolt. “We square?”',
    line:'I got another bolt in the same condition. On second thought it might be holding up the ceiling. We’re square. Watch the wire.'})
  at('caravanMira','heavyHanded','underBed',{
    quest:'lift',when:freight,minutes:25,rep:{caravan:-2},later:'newAxle',
    ask:'Knock out the wagon pin with the flat of your hand. Let the sacks roll out.',
    simple:'Hit the pin. Let go.',
    line:'Thirty pounds of road brick, all right. Now we’ve got to get a wagon off a pair of good wheels. What do you know about lifting?'})
  news.set('newAxle',{where:'outerCourtyard',after:200,return:true,unless:c=>c.dead('caravanMira'),
    note:'The teamsters have put a hoop over the wagon pin to keep people from helping.'})
  at('prisonerJora','finesse','fineCatch',{
    when:c=>free(c)&&!c.d.bootknife,
    ask:'Slide your thumbnail along the loose roller. Show her where to wedge the buckle.',
    simple:'“There.” Point out the nick.',
    line:'I can get the pin off my boot through that. You catch the roller when it kicks. Just make sure he isn’t looking.'})
  at('vault8WaterChips','finesse','unspool',{
    when:c=>!c.s.waterChipsFound&&c.d.shipNoise,
    ask:'Wind the intact seal round your finger without creasing it. Lift one chip and close up.',
    simple:'Unwind the wax. One chip. Shut.',
    minutes:50,set:{waterChipsFound:true},give:{waterChipRelic:1},xp:35,reason:'peeling a warehouse seal',
    line:'One socket full of dust. You fit the strip back along the pale line it left. The little wheel reads 409 again.'})

  at('fitter','oneHander','freeHand',{
    when:c=>live(c)&&clinic(c),
    ask:'Work his drain key with your good hand while he holds the lantern. “Isn’t there another valve?”',
    simple:'“Turn and listen.” One hand.',
    minutes:15,set:{gaugeSeen:true},discovery:'rinse',
    line:'Under the tub in the Courtyard. You could turn this one till your arm came off. Somebody’s got to free it at the other end.'})
  at('tunnelCache','oneHander','steadyLatch',{
    when:c=>c.s.griggsPacified&&!c.s.tunnelTrapDisarmed&&!c.s.tunnelCacheLooted,
    roll:['traps',36],minutes:15,xp:40,set:{tunnelTrapDisarmed:true},reason:'palming the spring in the crate',
    ask:'Cup the spring in your palm. Ease the latch through with the same thumb.',
    simple:'Hold it in one hand. Slow.',
    line:'The primer marks a little blue circle in your palm. You can put the lid down now.',
    fail:{minutes:15,heat:1,line:'It snaps against the wall and hangs there, cocked. You can hear someone coming to see what the noise was.'}})

  at('dornBounty','kamikaze','frontTeeth',{
    quest:'hunter',when:c=>c.s.joraFreed&&!c.s.dornResolved&&!c.dead('prisonerJora','vcDowntown'),
    ask:'Pull up a stool between his knees. “You can’t swing that thing without hitting the bar.”',
    simple:'Put your face against his. “Try.”',
    heat:2,rep:{caravan:-1},set:{dornResolved:'withdrawn'},apply:c=>c.api.refresh(),
    xp:70,reason:'crowding a bounty hunter off the job',
    line:'Jesus, you can have the contract. I’m making a cup of coffee. You want to sit on my shoulders while I do that?'})
  at('ridgeTrailProp','kamikaze','ridgeRace',{
    when:c=>!c.s.ridgeTracked,minutes:15,heat:2,set:{ridgeTracked:true,ridgeDiscovered:true},xp:25,
    reason:'drawing out the ridge sentries',
    ask:'Walk straight across the skyline. Watch where the glints come from.',
    simple:'Step out. Count the lights.',
    line:'One flash on either side of the gulch. The field set below you is repeating the description of a lunatic.'})

  at('probateCrimeScene','bloodyMess','rinsePattern',{
    when:c=>c.s.murderStage===1&&!c.s.murderOutcome&&!c.s.murderClues?.autopsy,
    ask:'Count the missing drops. You know how far this sort of thing usually goes.',
    simple:'“Where’s the rest?” Check the hedge.',
    apply:c=>{(c.s.murderClues??={}).autopsy=true},xp:25,reason:'noticing the clean hedge',
    line:'No blood on the leaves. None on his soles. Someone cut a dead man to make him look dead.'})
  at('stServant2','bloodyMess','secondShift',{
    when:c=>bed(c)&&!c.dead('followersMedic','outerCourtyard'),
    ask:'“There’s piecework in the cold room. I can show you which pieces go together.”',
    simple:'“I match. You sew.” Work until supper’s cold.',
    quest:'bed',minutes:160,rep:{followers:-1},xp:60,reason:'getting Edie a job on late shift',
    apply:c=>{c.d.pegHeld=0},
    line:'I’ll do it. When the children ask I’m still making dolls. Would you see to it the doctor stops telling them how good I am?'})

  greetings.push((c,id)=>{
    if(id==='followersMedic'&&c.q.bed==='secondShift')return 'Edie’s got the best stitch in the house. Leave the demonstrations to her.'
    if(id==='clerk'&&c.d.twoBeats)return 'You read those in order this time, understand?'
  })
})(window.DistrictLife);
