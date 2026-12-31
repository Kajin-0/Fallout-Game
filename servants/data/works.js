'use strict';
// Water goes uphill to the Citizen taps. A blocked return has an owner
// for just long enough to make a work claim on the impound cage.
(({add,cast,news,greetings})=>{
  const dry=c=>!c.s.returnGauge && !c.s.gaugeSeen;
  const unresolved=c=>!c.s.returnPaid && !c.s.annexArmoryOpen && !c.p.annexStock;
  const available=c=>unresolved(c) && c.s.returnGauge && c.s.conduitOpened;
  const weights={set:{gaugeSeen:true},discovery:'return'};
  add('stormGrate',[
    {...weights,id:'saltLine',stat:['PE',6],when:dry,ask:'Trace the dried mineral watermark inside the drain pipe.',
      simple:'“White crust up here, dry down below.” Feel inside the pipe.',
      line:'Your finger comes back dry and dusty. The green cross stamped on the fitting matches the Followers clinic — their return line has been blocked solid.'},
    {...weights,id:'coldPipe',stat:['EN',-3],when:dry,ask:'Sit down to catch your breath and lean against the warm return pipe.',
      simple:'Sit down — too tired to stand.',
      line:'Wait — it’s stone cold. Whatever warm water used to drain back from the Followers clinic rinse tank has completely stopped.'}
  ]);
  add('followersMedic',[
    {...weights,id:'ragCount',stat:['IN',7],when:dry,ask:'“You just washed thirty bandages in that bucket — why is the clinic’s drain tub still brimming full?”',
      line:'Good catch. Go check under the tent eaves — fill the Auto-Doc rinse tank and see if the outflow pipe moves at all.',
      apply:c=>{c.s.linDrain=true;}},
    {id:'blueCup',onlyLow:true,when:c=>!c.s.returnGauge,ask:'Hold your cupped hands under the clinic rinse pipe. “Good to drink?”',
      line:'No, don’t drink that! Look — water goes in up top, nothing drains out the bottom. Go test that rinse tank under the eaves for me, from the clean end.',
      set:{gaugeSeen:true,linDrain:true},discovery:'return'}
  ]);
  const rinse=c=>c.s.gaugeSeen && !c.s.returnGauge;
  add('rinse',[
    {id:'lung',when:rinse,stat:['EN',7],minutes:5,xp:20,reason:'clearing the test hose',set:{returnGauge:true},
      ask:'Blow hard down the Auto-Doc test hose to check where the blockage sits.',simple:'Blow hard into the rubber tube.',
      line:'A thick plug of wet lint slams against the sight-glass while the lower pipe stays choked solid. Report the blockage to Officer Vance at the gate.'},
    {id:'glass',when:rinse,skill:['firstAid',32],minutes:10,xp:20,reason:'isolating the bad wash line',
      set:{returnGauge:true},ask:'Pinch the rubber outflow tube closed like a bleeding artery and compare both pressure sight-glasses.',
      simple:'Pinch the soft hose and watch the bubbles.',
      line:'No drop in pressure — the clog is past the check valve inside the Processing Annex. Officer Vance needs to know.'}
  ]);
  const sealed=c=>!c.s.conduitOpened;
  const unlatch={quest:'grate',xp:60,reason:'freeing the shaft',set:{conduitOpened:true}};
  add('sump',[
    {...unlatch,id:'shim',skill:['meleeWeapons',45],when:c=>sealed(c) && (c.bag.knife||c.bag.spear),
      ask:'Work a sturdy blade along the rusted grate hinge to pry the pin loose. (20 minutes)',
      simple:'Pry the rusted hinge pin out with your blade. (20 minutes)',minutes:20,
      line:'The hinge pin snaps free in a shower of rust flakes, leaving the mounting bolts untouched. A maintenance shaft opens right below.'},
    {...unlatch,id:'feet',stat:['AG',8],when:sealed,minutes:15,
      ask:'Swing from the overhead rail, hook both heels under the loose grate lip, and catch the hinge pin.',simple:'Hang from the bar and kick the pin loose.',
      line:'For one dizzy second you’re dangling upside down over a dark shaft — then you snag the pin before it drops.'},
    {...unlatch,id:'rollGrate',stat:['ST',8],when:sealed,heat:1,
      ask:'Rip the entire iron grate frame straight out of the concrete floor. (Loud — the whole yard will hear.)',simple:'Yank the whole heavy grate out loud.',
      apply:c=>{c.s.annexLoudBreak=true;},
      line:'A chunk of cracked concrete tears loose with it. The next maintenance crew will have to brace the edge before climbing down.'}
  ]);
  // Paying the work claim cancels every other release, including picking
  // the same cabinet. No duplicate stock and no fabricated replacement gun.
  const release=(id)=>({
    id,quest:'rinse',when:available,
    apply:({s,p})=>{s.returnPaid=id;s.annexArmoryOpen=true;p.annexStock={};}
  });
  add('dispatch',[
    {...release('ration'),stat:['CH',6],rep:{stacks:2},karma:6,later:'boiler',
      ask:'Sign your impound claim credit over to the Stacks laundry fund to pay for hot water instead of taking the weapon.',
      simple:'“Trade my reward for hot laundry water for everyone.”',
      line:'A strip of blue boiler tokens drops into the laundry bin. The broker keeps the impounded gun, and the Stacks get hot water.'},
    {...release('clerkPay'),skill:['barter',40],bargain:'pay',caps:17,rep:{followers:-1,caravan:1},later:'lien',
      ask:'Cash out the impounded parcel at the freight desk’s posted liquidation rate for seventeen caps.',
      simple:'Sell the box to the caravan desk for seventeen caps.',
      line:'Seventeen caps clatter into the tray. Scratched right beside the rate is a smaller sum — looks suspiciously like the courier’s lost wages.'},
    {...release('hold'),stat:['IN',-3],rep:{followers:1},later:'runner',
      ask:'Draw a big X beside Dr. Lin’s clinic mark and push the cash payout back across the counter.',
      line:'No cash, no red tape. The clinic courier lifts the parcel out through the hatch and mouths, “Come find me at Lin’s tent.”'}
  ]);
  news.set('boiler',{after:180,where:'stacksTenements',return:true,
    note:'A fresh row of clean towels steams over the Stacks cookfire — for once, the laundry smells genuinely clean.'});
  news.set('lien',{after:90,where:'outerCourtyard',unless:c=>c.dead('caravanMira'),
    note:'Mira walks back from the freight desk with a small impounded parcel tucked under her coat.'});
  news.set('runner',{after:60,where:'outerCourtyard',unless:c=>c.dead('followersMedic'),
    note:'A clinic runner is whispering to Dr. Lin while tracing a big X in the dirt.'});
  add('followersMedic',[
    {id:'cross',when:c=>c.d.runner && !c.s.passRevoked && !c.s.downtownCleared,
      ask:'“Did your clinic runner get her impounded box back?”',line:'She did! Show Sergeant Stark that same cross mark and he’ll clear you onto our Downtown medical run. Honestly, you could’ve charged us.',
      apply:c=>{c.s.runnerVouches=true;},rep:{followers:1}}
  ]);
  add('caravanMira',[
    {id:'receipts',when:c=>c.d.lien,
      ask:'“What did you end up doing with that impounded parcel I liquidated?”',simple:'“What’d you do with that box?”',
      line:'Flipped it to a driver on the Redding run for double what the broker paid you. Figured you ought to know.'}
  ]);
  add('ricoStacks',[
    {id:'hotWater',when:c=>c.d.boiler && !c.s.chiefServant,minutes:15,ask:'“Save me fifteen minutes in the hot wash tub so I can scrub up.”',
      simple:'Wash up in the hot water for fifteen minutes.',heat:-1,
      line:'Whoa — forgot what color a clean jumpsuit even looks like! A guard searching for you just walked right past without recognizing you.'}
  ]);
  // The signet, the schedule and a usable impression are different things.
  // A field impression helps the petition but cannot forge an entry pass.
  const missing=c=>!c.s.stampLifted && !c.s.sealDelivered && !c.s.chiefServant && !c.bag.notarySeal;
  const copy={quest:'impression',xp:70,reason:'securing a court impression',rep:{stacks:1},
    apply:c=>{c.s.sealDelivered=true;c.api.cell('ledger',1);}};
  add('fieldClerk',[
    {...copy,id:'filers',stat:['IN',8],when:c=>missing(c)&&c.s.raidLedgerDelivered,
      ask:'“Your office only certifies receipt, not contents — stamp the sealed outer wrapper and I’ll have Marta pick it up.”',
      line:'Precisely! If a clerk had to read every petition he stamped, nobody would ever break for lunch. One official seal, right on the wrapper.'},
    {id:'buyDie',when:c=>missing(c)&&!c.s.burned?.taggart,crime:'bribe',cost:22,
      give:{notarySeal:1},set:{stampLifted:true},xp:50,heat:1,reason:'buying the field clerk’s silence',
      ask:'Slide twenty-two caps quietly into his stamp drawer. “Forget to lock up your notary embosser tonight.”',
      simple:'“Twenty-two caps to look away while I take your stamp.”',tone:'bad',
      line:'“Worn-out notary die, sent upstairs for retooling” — that’s what my log will say when anyone asks.'}
  ]);
  add('stampPress',[
    {...copy,id:'ghostSeal',skill:['sneak',38],roll:['sneak',15],crime:'burglary',
      when:c=>missing(c)&&c.s.raidLedgerCopied&&!c.s.burned?.stampSteal,
      ask:'Slide the raid schedule beneath the desk press and lean your weight down as the clerk’s noisy carriage clacks back.',
      simple:'Slip the paper under the stamp and press when the machine clacks.',
      line:'The mechanical clatter masks the stamp strike. Your petition now bears Vault City’s official seal, while the metal die stays chained to the desk.',
      fail:{heat:1,apply:c=>{(c.s.burned??={}).stampSteal=true;},
        line:'The press jams mid-stroke over a blank page, tripping a sharp warning bell behind the counter!'}},
    {...copy,id:'pegSeal',when:c=>missing(c)&&c.q.bed==='hem'&&c.s.raidLedgerCopied,
      ask:'Use Edie’s damp-muslin press trick to lift a clean reverse impression off the notary die. (30 minutes)',minutes:30,
      simple:'Press wet cloth on the stamp and peel the mark off. (30 minutes)',
      line:'The damp linen picks up every crisp ridge of the seal — good for one clean transfer onto the petition.'}
  ]);
  const seal=c=>c.s.raidLedgerCopied && !c.s.raidLedgerDelivered && !c.s.chiefServant && c.bag.raidLedger;
  add('tessaStacks',[
    {id:'readAloud',when:seal,minutes:40,xp:80,reason:'sharing the schedule at the fire',
      ask:'“Gather everyone around the fire — read out the upcoming raid dates, leaving off individual names.” (40 minutes)',
      simple:'“Read the raid dates out loud, no names.” (40 minutes)',
      set:{raidLedgerDelivered:true},apply:c=>{c.api.cell('ledger',1);c.s.cellChosen||='ledger';},
      line:'Everybody was coughing when I started — by the third date, the whole yard went dead quiet. People are already spreading the warning to every house.'}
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
      ask:'Wade into the freezing runoff and brace the bypass flap open for fifty minutes until the tunnel drains. (Keeps yard lights on.)',
      simple:'Stand in cold water and hold the tunnel gate open. (Keeps lights on, 50 min)',
      line:'The valve clicks shut as the runoff drains past your boots — clearing a dry crawlspace wide enough for servants to slip out one by one.'},
    {...flank,id:'line',skill:['throwing',38],roll:['throwing',25],minutes:15,
      ask:'Lasso the bypass lever across the sump with the survey rope to drain the culvert. (Rules out cutting the floodlights.)',
      simple:'Toss a rope loop to haul the drain open. (Lights stay on.)',
      line:'The loop catches cleanly and hauls the bypass open — draining the escape tunnel at the cost of the survey crew’s last dry rope.',
      fail:{minutes:10,line:'The rope slips clean off the lever and washes down the sump. The valve is still untouched.'}},
    {...dark,id:'glow',skill:['energyWeapons',32],minutes:20,later:'arc',
      ask:'Discharge the floodlight capacitor bank cleanly like an overheated laser pack, burning out the culvert motor. (Blackout route; closes tunnel.)',
      simple:'Short out the floodlight cells for a blackout. (Closes escape tunnel.)',
      line:'A single quiet blue spark zips along the housing. The yard floodlights are primed to cut out on cue, while the tunnel valve jams dead.'},
    {...dark,id:'fuse',skill:['traps',35],roll:['traps',20],heat:1,
      ask:'Rig the service switch into a pull-trap and snap the culvert linkage so Roxy can kill the yard floodlights.',
      simple:'Rig the switch to kill the yard lights. (Breaks the tunnel gate.)',
      line:'The linkage snaps with a sharp crack. One tug now lets Roxy plunge the entire Processing yard into pitch dark.',
      fail:{heat:2,line:'Your counterweight crashes down and shatters the mounting bracket — loud enough to echo upstairs, while the switch stays jammed.'}}
  ]);
  news.set('muddyBoots',{after:120,where:'stacksTenements',return:true,
    note:'A trail of muddy footprints leads out from the cellar hatch — and a second set leads right back down.',rep:{stacks:1}});
  news.set('arc',{after:60,where:'processingGate',unless:c=>c.dead('keeper'),heat:1,
    note:'Officer Vance is clutching a fistful of blown floodlight fuses and interrogating everyone about a missing work crew.'});
  greetings.push((c,id)=>{
    if (id==='cook' && c.d.readAloud) return 'Tessa read the raid ledger out twice — everyone knows the dates now.';
    if (id==='fitter' && c.d.line===1) return 'Lost my safety rope draining that sump? Nobody tell the shorter folks.';
    if (id==='walker21' && c.d.glow) return 'Clean electrical cut — didn’t even flash bright enough to ruin the lookouts’ night vision.';
    if (id==='followersMedic' && c.d.boiler) return 'Hot laundry water instead of a gun — guess we’ll bury the next runner in a spotless shirt.';
    if (id==='keeper' && c.d.rollGrate) return 'You owe Vault City a brand-new section of concrete floor.';
  });
})(window.DistrictLife);
