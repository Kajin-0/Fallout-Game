'use strict';
// Water goes uphill to the Citizen taps. A blocked return has an owner
// for just long enough to make a work claim on the impound cage.
(({add,cast,news,greetings})=>{
  const dry=c=>!c.s.returnGauge && !c.s.gaugeSeen;
  const unresolved=c=>!c.s.returnPaid && !c.s.annexArmoryOpen && !c.p.annexStock;
  const available=c=>unresolved(c) && c.s.returnGauge && c.s.conduitOpened;
  const weights={set:{gaugeSeen:true},discovery:'return'};
  add('stormGrate',[
    {...weights,id:'saltLine',stat:['PE',6],when:dry,ask:'Trace the tide mark inside the pipe.',
      simple:'“White up here. Dry down there.” Feel inside the pipe.',
      line:'A finger comes back dusty. The green cross on the fitting matches the Courtyard clinic. The outlet’s been dry longer than the yard.'},
    {...weights,id:'coldPipe',stat:['EN',-3],when:dry,ask:'Sit down for a minute. Lean against the warm pipe.',
      simple:'Sit. Too tired.',
      line:'Cold. Whatever heated the bench stopped coming back from the Followers’ rinse tank.'}
  ]);
  add('followersMedic',[
    {...weights,id:'ragCount',stat:['IN',7],when:dry,ask:'“You wash thirty bandages in a bucket. How come the waste tub’s still full?”',
      line:'Good question. Look under the eaves. Fill the Auto-Doc tank and watch the drain.',
      apply:c=>{c.s.linDrain=true;}},
    {id:'blueCup',onlyLow:true,when:c=>!c.s.returnGauge,ask:'“Drink?” Hold out a hand under the rinse pipe.',
      line:'No! Look, water in here. Nothing’s coming out there. Try filling that tank under the eaves for me. From the clean end, mind.',
      set:{gaugeSeen:true,linDrain:true},discovery:'return'}
  ]);
  const rinse=c=>c.s.gaugeSeen && !c.s.returnGauge;
  add('rinse',[
    {id:'lung',when:rinse,stat:['EN',7],minutes:5,xp:20,reason:'clearing the test hose',set:{returnGauge:true},
      ask:'Blow a lungful back down the test hose.',simple:'Blow in the tube.',
      line:'A plug of grey lint strikes the far window. The lower line stays full. Show Vance where it stops.'},
    {id:'glass',when:rinse,skill:['firstAid',32],minutes:10,xp:20,reason:'isolating the bad wash line',
      set:{returnGauge:true},ask:'Clamp the outflow as you would a bleed. Compare both sight glasses.',
      simple:'Pinch the soft hose. Watch the bubbles.',
      line:'No change. The block is beyond the check valve in the Annex. Vance will want to know.'}
  ]);
  const sealed=c=>!c.s.conduitOpened;
  const unlatch={quest:'grate',xp:60,reason:'freeing the shaft',set:{conduitOpened:true}};
  add('sump',[
    {...unlatch,id:'shim',skill:['meleeWeapons',45],when:c=>sealed(c) && (c.bag.knife||c.bag.spear),
      ask:'Work a blade down the long axis of the hinge. Allow twenty minutes.',
      simple:'Get the point under the pin. Take twenty minutes.',minutes:20,
      line:'The hinge pin comes out on a curl of rust. Leave the bolts where they are. There’s a shaft under here.'},
    {...unlatch,id:'feet',stat:['AG',8],when:sealed,minutes:15,
      ask:'Hang from the rail. Lift the loose end with both heels and catch the pin.',simple:'Hang and kick the pin loose.',
      line:'For one bad second you’re upside down looking down a shaft. You catch the pin before it goes in after you.'},
    {...unlatch,id:'rollGrate',stat:['ST',8],when:sealed,heat:1,
      ask:'Force the frame out of its bed. The whole yard will hear.',simple:'Pull it all out. Loud.',
      apply:c=>{c.s.annexLoudBreak=true;},
      line:'A foot of cement comes with it. The next crew will have to shore it before they go down.'}
  ]);
  // Paying the work claim cancels every other release, including picking
  // the same cabinet. No duplicate stock and no fabricated replacement gun.
  const release=(id)=>({
    id,quest:'rinse',when:available,
    apply:({s,p})=>{s.returnPaid=id;s.annexArmoryOpen=true;p.annexStock={};}
  });
  add('dispatch',[
    {...release('ration'),stat:['CH',6],rep:{stacks:2},karma:6,later:'boiler',
      ask:'Pool the impound credit with the laundry shift. Sign it over for hot water.',
      simple:'“Warm water for all.” Give up the parcel.',
      line:'A strip of little blue chits tumbles out into the laundry bin. The broker keeps the gun. The next wash is paid for.'},
    {...release('clerkPay'),skill:['barter',40],bargain:'pay',caps:17,rep:{followers:-1,caravan:1},later:'lien',
      ask:'Liquidate the parcel at the freight desk’s posted rate. Take seventeen caps.',
      simple:'Sell to wagons. Seventeen caps.',
      line:'Seventeen caps hit the tray. A smaller figure, scratched in the enamel, looks suspiciously like the runner’s wages.'},
    {...release('hold'),stat:['IN',-3],rep:{followers:1},later:'runner',
      ask:'Put a big X by the picture of the lady. Push the money back.',
      line:'No payment. No signature. The runner lifts the parcel out through the little door. She mouths, “Come find me at the clinic.”'}
  ]);
  news.set('boiler',{after:180,where:'stacksTenements',return:true,
    note:'Someone has hung a row of towels above the fire. For once the rags smell clean.'});
  news.set('lien',{after:90,where:'outerCourtyard',unless:c=>c.dead('caravanMira'),
    note:'Mira comes back from the freight desk carrying a little parcel under her coat.'});
  news.set('runner',{after:60,where:'outerCourtyard',unless:c=>c.dead('followersMedic'),
    note:'A runner is talking to Lin. She’s tracing a big X in the dust.'});
  add('followersMedic',[
    {id:'cross',when:c=>c.d.runner && !c.s.passRevoked && !c.s.downtownCleared,
      ask:'“Lady get her box?”',line:'She did. Show Stark the same mark and he’ll take you in on the clinic run. You might have charged us something.',
      apply:c=>{c.s.runnerVouches=true;},rep:{followers:1}}
  ]);
  add('caravanMira',[
    {id:'receipts',when:c=>c.d.lien,
      ask:'“What did you do with that parcel?”',simple:'“That my box?”',
      line:'Sold it to a driver on the Redding run. Paid the broker twice what you got. Just so you know.'}
  ]);
  add('ricoStacks',[
    {id:'hotWater',when:c=>c.d.boiler && !c.s.chiefServant,minutes:15,ask:'“Save me a turn in the tub.” Fifteen minutes.',
      simple:'Wash for fifteen minutes.',heat:-1,
      line:'Nice to see what colour the suit is. Even the man looking for you walked right by.'}
  ]);
  // The signet, the schedule and a usable impression are different things.
  // A field impression helps the petition but cannot forge an entry pass.
  const missing=c=>!c.s.stampLifted && !c.s.sealDelivered && !c.s.chiefServant && !c.bag.notarySeal;
  const copy={quest:'impression',xp:70,reason:'securing a court impression',rep:{stacks:1},
    apply:c=>{c.s.sealDelivered=true;c.api.cell('ledger',1);}};
  add('fieldClerk',[
    {...copy,id:'filers',stat:['IN',8],when:c=>missing(c)&&c.s.raidLedgerDelivered,
      ask:'“You witness receipt, not contents. Seal the wrapper. I’ll call Marta to collect.”',
      line:'Precisely. If a man had to read everything he certified there wouldn’t be time for lunch. One seal, on the wrapper.'},
    {id:'buyDie',when:c=>missing(c)&&!c.s.burned?.taggart,crime:'bribe',cost:22,
      give:{notarySeal:1},set:{stampLifted:true},xp:50,heat:1,reason:'buying the field clerk’s silence',
      ask:'Slide twenty-two caps into the stamp drawer. “Forget to lock it tonight.”',
      simple:'“Twenty-two. You look away.”',tone:'bad',
      line:'Worn-out embosser. Sent up for retooling. That’s what it’ll say when they ask where it went.'}
  ]);
  add('stampPress',[
    {...copy,id:'ghostSeal',skill:['sneak',38],roll:['sneak',15],crime:'burglary',
      when:c=>missing(c)&&c.s.raidLedgerCopied&&!c.s.burned?.stampSteal,
      ask:'Slip the schedule under the press and lean on it as the carriage returns.',
      simple:'Put pages in. Wait for the clunk.',
      line:'The clack covers the strike. The paper has the City mark. The seal stays tethered to the desk.',
      fail:{heat:1,apply:c=>{(c.s.burned??={}).stampSteal=true;},
        line:'The press locks above a naked page. Somewhere behind the counter a warning bell starts up.'}},
    {...copy,id:'pegSeal',when:c=>missing(c)&&c.q.bed==='hem'&&c.s.raidLedgerCopied,
      ask:'Use the dresser’s damp muslin trick to take a reverse impression. Thirty minutes.',minutes:30,
      simple:'Wet cloth. Press. Peel. Thirty minutes.',
      line:'The damp sheet comes away with all its teeth. The impression will only transfer once, to the petition.'}
  ]);
  const seal=c=>c.s.raidLedgerCopied && !c.s.raidLedgerDelivered && !c.s.chiefServant && c.bag.raidLedger;
  add('tessaStacks',[
    {id:'readAloud',when:seal,minutes:40,xp:80,reason:'sharing the schedule at the fire',
      ask:'“Get everyone to the fire. Read out the dates. Leave off the names.” Forty minutes.',
      simple:'“Read the days. No names.” Stay forty minutes.',
      set:{raidLedgerDelivered:true},apply:c=>{c.api.cell('ledger',1);c.s.cellChosen||='ledger';},
      line:'All that coughing when I started. Then you could hear a pan go cold. They’re taking the dates to the other houses.'}
  ]);
  // Physical alternatives after a lockout. The underground switch stays
  // mutually exclusive with both its other settings, even on old saves.
  const on=c=>!c.s.manifoldStatus && !c.s.chiefServant;
  const detent=(status,cell,against,reason)=>({
    quest:'collar',xp:90,reason,set:{manifoldStatus:status},
    apply:c=>{c.api.cell(cell,2);c.api.cell(against,-2);if(cell==='bell')c.api.cell('ledger',-1);}
  });
  const flank={...detent('mapped','gate','bell','draining the culvert'),
    when:c=>on(c)&&c.s.conduitOpened&&!c.dead('fitter','processingGate')};
  const dark={...detent('sabotaged','bell','gate','cutting the lamp bus'),
    when:c=>on(c)&&!c.dead('walker21','processingGate')};
  add('geckoManifold',[
    {...flank,id:'wade',stat:['EN',7],minutes:50,later:'muddyBoots',
      ask:'Stand in the cold runoff and hold the flap up until it seats. Fifty minutes. The lights will stay on.',
      simple:'Stand in water. Hold flap. Keep lights. Fifty minutes.',
      line:'The ticking slows. Water drains past your boots. There’s room to crawl out, one person at a time.'},
    {...flank,id:'line',skill:['throwing',38],roll:['throwing',25],minutes:15,
      ask:'Cast the survey loop across the sump and haul open the bypass. That rules out a blackout.',
      simple:'Throw loop. Pull the door open. Lights stay.',
      line:'The loop settles over the stub. You get the bypass open at the cost of the survey crew’s only dry line.',
      fail:{minutes:10,line:'The loop slips off and goes down the drain. The valve is still free.'}},
    {...dark,id:'glow',skill:['energyWeapons',32],minutes:20,later:'arc',
      ask:'Quench the lamp bank like a hot laser pack. Burn out the culvert motor without a flash.',
      simple:'Pull the hot cells. Dark yard. No way out below.',
      line:'One blue spark runs along the casing and disappears. The lamps are on the trip now. The culvert is dead.'},
    {...dark,id:'fuse',skill:['traps',35],roll:['traps',20],heat:1,
      ask:'Make a deadfall of the service switch. Break the culvert linkage to trip the lights.',
      simple:'Rig switch. Lights out. Break tunnel gate.',
      line:'The link breaks with a crack like a shot. One tug and Roxy can kill every light in the yard.',
      fail:{heat:2,line:'The weight crashes to the floor and smashes the bracket. The handle is intact.'}}
  ]);
  news.set('muddyBoots',{after:120,where:'stacksTenements',return:true,
    note:'A trail of wet footprints leads out of the cellar. A second set goes the other way.',rep:{stacks:1}});
  news.set('arc',{after:60,where:'processingGate',unless:c=>c.dead('keeper'),heat:1,
    note:'Vance has a fistful of warm lamp fuses. He is asking about the missing crew.'});
  greetings.push((c,id)=>{
    if (id==='cook' && c.d.readAloud) return 'Tessa read it twice. We’ve got the dates.';
    if (id==='fitter' && c.d.line===1) return 'No safety line? Nobody tell the short ones.';
    if (id==='walker21' && c.d.glow) return 'Clean cut. Even the lookout kept his night sight.';
    if (id==='followersMedic' && c.d.boiler) return 'Hot wash, no gun. I suppose we’ll bury the next runner in a clean shirt.';
    if (id==='keeper' && c.d.rollGrate) return 'You owe me a piece of floor.';
  });
})(window.DistrictLife);
