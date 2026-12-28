'use strict';
// An unrepeatable bad roll opens a different transaction. Keep the -1,
// including any lost stake, witnesses, broken parts or jammed locks.
(({add,rows})=>{
  const gate='processingGate',yard='outerCourtyard',town='vcDowntown',stack='stacksTenements',bar='vcSpittoon';
  function salvage(failed,id,ask,simple,line,{who,when,...terms}){
    const parent=rows.get(failed);
    if(!parent?.fail) throw Error('No failed check '+failed);
    add(who||parent.who,[{id,failed,ask,simple,line,...terms,
      when:c=>c.d[failed]===-1&&!c.s.act1Outcome&&!c.s.chiefServant&&(!when||when(c))}]);
  }
  const prisoner=c=>!c.s.joraFreed&&!c.s.imprisoned&&c.s.dornResolved!=='soldJora'&&!c.dead('prisonerJora',town);
  const pay=(xp,reason)=>({xp,reason});

  salvage('pinch','backStitch','“I’ll spend three hours stitching your torn mattresses if you let Edie sleep in the drying room.”',
    '“I sew mattresses three hours. Let Edie sleep warm.”',
    'Fine — I’ll put a cot in the drying room till she’s settled. And sit where I can see your hands while you sew.',
    {quest:'bed',minutes:180,...pay(30,'working for a temporary cot'),
      when:c=>c.d.pillow&&!c.d.pegHeld&&!c.d.bedded&&c.p.clockMin+180<2640&&!c.dead('stServant2',stack)});
  salvage('ghostSeal','publicStamp','“That was me messing with the press. Read the auction list aloud and I’ll swear to the prices in person.” (2 hours)',
    '“It was me. Read the list out loud — I’ll vouch for it.” (2 hours)',
    'All the way down to Lot Nine, then. Stand right there. Half the line starts laughing at the lowball bids — by the time I read yours, the yard goes dead silent.',
    {who:'fieldClerk',quest:'impression',minutes:120,heat:2,rep:{vaultCity:-1},set:{sealDelivered:true},
      when:c=>c.s.raidLedgerCopied&&c.bag.raidLedger&&!c.s.sealDelivered&&!c.s.stampLifted&&!c.bag.notarySeal&&!c.s.burned?.taggart,
      ...pay(40,'attesting to the prices in public'),apply:c=>c.api.cell('ledger',1)});
  salvage('line','bucketChain','Bail the flooded sump out one bucket at a time and latch the bypass flap by hand. (3 hours)',
    'Bail the water by hand for three hours. Keep lights intact.',
    'At the muddy bottom you find your snagged wire knotted cleanly around a dead rat. The bypass flap locks open — the quiet tunnel route is clear.',
    {quest:'collar',minutes:180,set:{manifoldStatus:'mapped'},...pay(45,'emptying the lower sump'),
      when:c=>!c.s.manifoldStatus&&c.s.conduitOpened&&!c.dead('fitter',gate),
      apply:c=>{c.api.cell('gate',1);c.api.cell('bell',-2);}});
  salvage('fuse','torchPost','Use a small energy cell to weld the exposed floodlight contacts shut — blows the lights, floods the escape tunnel. (1 hour)',
    'Burn one small battery to short the lights. Closes the tunnel. (1 hour)',
    'Molten metal drips straight into the valve gear as drain water backs up. Somewhere overhead, a main floodlight breaker pops loudly.',
    {quest:'collar',minutes:60,take:{smallCell:1},heat:1,set:{manifoldStatus:'sabotaged'},
      when:c=>!c.s.manifoldStatus&&!c.dead('walker21',gate),...pay(45,'fusing the wrecked linkage'),
      apply:c=>{c.api.cell('bell',1);c.api.cell('gate',-2);c.api.cell('ledger',-1);}});
  salvage('yellow','handCrank','Manually crank the cell shutter open from the unpowered side before anyone walks in. (1 hour)',
    'Turn the manual shutter crank for an hour.',
    'The crank barely clears the frame — half a turn, pull out, repeat. Every finger is blistered raw by the time Della squeezes underneath.',
    {quest:'cell',minutes:60,heat:2,set:{joraFreed:true},...pay(45,'lifting the shutter by hand'),
      when:c=>prisoner(c)&&(c.s.barkusDistracted||c.dead('correctionsGuard',town)),apply:c=>c.api.refresh()});
  salvage('splitPot','cutCards','“Either show Curtis the card you’ve been palming, or sell me Della’s bounty warrant right now for twenty caps.”',
    '“Sell me her warrant for twenty caps, or I tell Curtis you cheated.”',
    'Twenty caps — fine, tear it up yourself. You have any idea how hard it is palming a bottom card? Had to practice on my dog.',
    {quest:'hunter',cost:20,set:{dornResolved:'withdrawn'},rep:{caravan:-1},...pay(35,'buying back the warrant'),
      when:c=>c.s.joraFreed&&!c.s.dornResolved&&!c.dead('joraStacks',stack)&&!c.dead('curtisBar',bar),apply:c=>c.api.refresh()});
  salvage('slideRule','pinkMatter','Leave your torn sleeve jammed in the registry drum, present your bond at lost property, and wait three hours.',
    'Show your bond at the claims window and wait three hours.',
    'A clerk finally slides out two items: half your sleeve and the Patron Charter wrapped inside it. Article IV bars reselling you without a Vault 8 witness.',
    {quest:'drawer',minutes:180,heat:1,set:{patronCharterFound:true},give:{patronCharter:1},
      when:c=>c.s.jammed?.drawer09&&!c.s.patronCharterFound&&!c.bag.patronCharter&&c.bag.bondReceipt,
      ...pay(40,'getting the charter out through lost property')});
  salvage('strapLine','oilBath','“Hand over the grimy weapon brackets anyway — I’ll spend three hours scrubbing the grease off every one of them.”',
    '“Let me scrub the grease off those brackets for three hours.”',
    'Go on into the Annex. Don’t rub your eyes — if your skin starts tingling, that just means the solvent is working.',
    {minutes:180,set:{annexAccess:true},when:c=>!c.s.annexAccess&&!c.bag.annexCard&&!c.s.caughtBy?.keeper});
  salvage('ringThrow','drainWait','“I’ll wait two hours for the puddle to drain and recover your iron washer.”',
    '“Wait two hours for the water to drop and find your washer.”',
    'Found it — still snagged on Griggs’s tripwire. Warning: the line’s wound so tight it’s practically sawing through the trap spring.',
    {minutes:120,when:c=>!c.s.griggsPacified&&!c.s.tunnelTrapDisarmed&&!c.dead('tunnelLurker')});
  salvage('pile','lowShelf','“Keep my five caps. What if I spend three hours building you a dry bunk above the flood line so you let me pass?”',
    '“Keep the five caps. I build you a dry bunk in three hours, you let me pass?”',
    'Deal — stay off my new bunk and I’ll stay out of your way. Still watch the tripwire on that north crate; I’m not disarming it for free.',
    {minutes:180,set:{griggsPacified:true},when:c=>!c.s.griggsPacified,...pay(20,'moving Griggs out of the water')});
  salvage('slowThrow','bareFeet','“No more throwing signals over the fence — give me forty minutes to carry the warning on foot under the wall.”',
    '“I’ll walk the warning over myself. Forty minutes.”',
    'Kick off your noisy boots and keep the drainage ditch to your right. Flash two fingers to the woman at the window — good, she caught it.',
    {minutes:40,when:c=>!c.s.manifoldStatus&&!c.dead('vexStacks',stack)&&c.p.clockMin+40<c.book.due?.cradle});
  salvage('redRag','realCot','“Fine, you caught my bluff. Take the Stimpak yourself and go inspect Della’s mattress for blood.”',
    '“Okay, you caught me. Take my Stimpak and check her bed yourself.”',
    'You point toward the one blind corner he can’t see from his desk. Barkus logs your Stimpak and stomps around to inspect the far side of the cell.',
    {take:{shot:1},heat:1,set:{barkusDistracted:true},when:c=>prisoner(c)&&!c.s.barkusDistracted});
  salvage('stick','leanBack','“Let’s see what’s keeping your elbow stuck to that bar.” Peel the tacky leather grip strip off the rail. (20 minutes)',
    'Peel the sticky leather strip off the bar rail. (20 minutes)',
    'Fair catch — I’ll refund you one cap for ruining my grip strip, keeping two for the lesson. A gambler’s got to eat.',
    {minutes:20,caps:1,when:c=>!c.s.redCaught});
  salvage('cloth','dryGlasses','“Tell him I’ll buy him a replacement drink for two caps, and I’ll wash your bar glasses for two hours to make up for bouncing him.”',
    '“Sorry! Two caps for his drink, and I’ll wash glasses two hours.”',
    'Now he’s insisting on buying you a drink back — dump it in the sink when he looks away, you’ll need steady hands for my glassware.',
    {minutes:120,cost:2,rep:{caravan:1}});
  salvage('skid','axlePins','“They spotted me. Let’s rent a proper floor jack for nine caps and lower the whole wagon in front of everybody.” (1 hour)',
    '“Nine caps to rent a jack and dump the hidden sacks in front of everyone.” (1 hour)',
    'Every caravan driver in the yard chimes in with advice as three hidden sacks tumble straight onto the scale — thirty pounds of road paving stones.',
    {minutes:60,cost:9,quest:'lift',when:c=>c.d.hoist&&c.s.metBram&&!c.q.freight&&!c.dead('caravanScout',yard)&&!c.dead('courtyardTrader',yard)});
  salvage('coldCut','unwind','Disassemble the booby-trapped crate’s hinge pin by pin while Griggs watches the striker hammer. (70 minutes)',
    'Take the hinge apart slow while Griggs watches the trap. (70 minutes)',
    'Once the lid lifts clean, it takes another ten minutes convincing Griggs to let go of the striker. The live shell drops harmlessly into your lap.',
    {minutes:70,when:c=>!c.s.tunnelTrapDisarmed&&!c.s.tunnelCacheLooted&&c.s.griggsPacified&&!c.dead('tunnelLurker'),
      set:{tunnelTrapDisarmed:true},...pay(20,'backing the hinge off the trap')});
  salvage('spread','markStone','“My four caps paid for that chalk line. Give the old guy his boots back and I’ll scrub the floor clean.” (40 minutes)',
    '“Give him his boots back and I’ll scrub the floor.” (40 minutes)',
    'Down on both knees in the sawdust, friend — the crowd loves a show. Go on, old man, take your boots and lace them outside.',
    {minutes:40,quest:'soles',karma:3,when:c=>!c.dead('barPatron1',bar),...pay(15,'getting the loser shod')});
  salvage('hidePurse','listenIn','“Forget the warning bell — pass the dice cup around the bar and I’ll bet ten caps so everyone hears Red tap the bottom.”',
    '“Bet ten caps and pass the dice cup so everyone hears him cheat.”',
    'Listen closely: two rattles and a metallic click on every losing throw — that’s his loaded cup. Suddenly the whole bar goes dead quiet.',
    {cost:10,heat:1,set:{redCaught:true},when:c=>!c.s.redCaught&&!c.dead('redGambler',bar),...pay(20,'letting the room hear the trick')});
  salvage('floatLatch','fray','Saw through the soaked strap with the broken lockpick tip for ninety minutes — saves only Connar’s holotape.',
    'Saw the wet cord for ninety minutes. Save only the tape.',
    'The cord finally parts. Your hand grabs the oilskin pouch as the heavy footlocker plunges straight to the bottom of the cistern.',
    {minutes:90,quest:'pouch',when:c=>rows.get('floatLatch').when(c),later:'underWater',...pay(35,'cutting Connar’s tape loose'),
      set:{connarLastStandLooted:true,tapeOnly:true},give:{connarHolotape:1}});
  salvage('ringBait','keepWatch','“Forget the axle bell — I’ll sit guard right on your wagon axle for three hours until your relief shows up.”',
    '“No bell — I’ll guard your wagon wheel myself for three hours.”',
    'Just remember: the first guy who walks over claiming to relieve you is actually trying to steal the wheel. Wait for the second one.',
    {minutes:180,rep:{caravan:1}});
  salvage('silverWrap','breakMast','Snap the relay antenna mast in plain view to kill the broadcast, leaving the Enclave disk behind. (30 minutes)',
    'Snap the radio pole in half. Leave the disk behind. (30 minutes)',
    'Scout Torrence sees you climbing and lowers his binoculars in disgust. Down in the dirt, the relay’s broadcast range drops to about nine feet.',
    {minutes:30,heat:2,rep:{bos:-2},set:{relaySilenced:true},
      when:c=>!c.s.haleOutcome&&!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&!c.dead('haldenBos'),
      ...pay(20,'bringing down the antenna')});
  salvage('oldWax','countBack','Chip the cracked wax seal off the pins and unscrew Crate 409 by hand. (3 hours)',
    'Pick off the wax and unscrew the tiny pins by hand. (3 hours)',
    'The last pin finally yields. Inside sit four hundred and twenty spotless Vault-Tec Water Chips — you pocket one.',
    {minutes:180,heat:1,give:{waterChipRelic:1},set:{waterChipsFound:true},...pay(35,'getting into crate 409'),
      when:c=>!c.s.waterChipsFound&&!c.bag.waterChipRelic});
  salvage('backShelf','rentRelay','“You caught me snooping — Dr. Lin’s clinic Auto-Doc uses that exact relay and hers is burned out. Rent me one for twelve caps?”',
    '“Sorry! Dr. Lin needs that part. Can I rent it for twelve caps?”',
    'Only if you bring back her burned-out relay. And if I manage to repair it, you’ll owe me another twelve.',
    {who:'valerieMech',cost:12,when:c=>c.s.valerieTrust&&!c.s.courtyardAutoDocFixed&&!c.dead('followersMedic',yard)});
  add('rinse',[{id:'loanReturn',ask:'Install Valerie’s borrowed relay in the clinic Auto-Doc and set the dead part aside for her. (1 hour)',
    simple:'Put Valerie’s good relay in and save the broken one. (1 hour)',minutes:60,set:{courtyardAutoDocFixed:true},rep:{followers:1},
    ...pay(40,'getting the clinic running on a loan'),
    when:c=>c.d.rentRelay&&!c.s.courtyardAutoDocFixed,
    line:'The Auto-Doc whirs to life, politely demands your Vault City insurance code, and begins running diagnostics before you can make one up.'}]);
  salvage('kinPay','ownUp','“All right, I lied — I wasn’t his cousin. Give me the shovel to dig his grave and leave the bounty money for his real family.” (2 hours)',
    '“I lied about being his kin. I’ll dig his grave — give his family the money.” (2 hours)',
    'When you bring the shovel back, an old man is standing at the bounty desk counting out his son’s payout in neat stacks of ten.',
    {minutes:120,set:{bountyWaybill:true},take:{reddingWaybill:1},rep:{caravan:1},karma:4,
      when:c=>!c.s.bountyWaybill,...pay(20,'leaving the runner’s pay to his family')});
  salvage('payTongue','houseBottle','“Fine, put it on my own tab — twenty-four caps for a bottle of whiskey and a round for the bar.”',
    '“Fine, I’ll pay twenty-four caps for the whiskey and a round.”',
    'Well look who suddenly has caps to spare. Take this bottle over to Cass — the rest stays right here at the counter.',
    {cost:24,give:{whiskey:1},when:c=>!c.s.cassDrinkShared&&!c.dead('cassVisitor',bar)});
})(window.DistrictLife);
