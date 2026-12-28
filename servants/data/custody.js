'use strict';
// Two things Vault City prefers to move after hours. A medical diversion
// spends the same numbered case, and every release opens the same Cell B.
(({add,cast,news,greetings,journals})=>{
  const downtown='vcDowntown', yard='outerCourtyard', stacks='stacksTenements';
  const pack=c=>c.bag.autoDocMeds>0 && c.s.chemDilemma==='smuggled';
  const handoff={quest:'meds',take:{autoDocMeds:1},when:pack};
  add('permitClerk',[
    {id:'watchIce',skill:['doctor',28],when:c=>!c.s.chemDilemma,discovery:'expiry',
      ask:'“Those red tags only mean the hospital warranty expired. The tamper seals are still white — the medicine is fine.”',
      simple:'“Red tag outside, white seal inside. Medicine still good.”',
      line:'You know your way around a dispensary. Look at the other side of that warranty: Vault City collects a credit on every expired case we incinerate. Dr. Troy signs off on the returns.'},
    {id:'hurtKid',onlyLow:true,when:c=>!c.s.chemDilemma,
      ask:'“That cooler isn’t for food. It’s medicine for sick people with hot heads, right?”',
      line:'Right in one. You see the clinic tent with the green cross out in the Courtyard? Take the medicine there. Just don’t hand it to the armed guard — last time he kept the cooler too.'}
  ]);
  add('drTroy',[
    {...handoff,id:'warranty',skill:['science',40],when:c=>pack(c)&&(c.d.watchIce||c.d.lotCold||c.s.vault8MedLooted),
      ask:'“Log six cartridges as an official stability trial for Dr. Lin. She sends back the empty vials, and you still claim the warranty credit on the rest.”',
      simple:'“Give six doses to Lin. You keep the rest.”',rep:{vaultCity:1,followers:1},xp:95,reason:'opening a supervised fever practice',
      set:{chemDilemma:'trial'},later:'sixEmpty',minutes:60,
      line:'That’s surprisingly sharp for a servant. Fine — six registered fever patients a month, no names leaked, and no recreational chems. That goes for your friends too.'},
    {id:'officialDry',refusal:true,stat:['IN',8],when:c=>c.s.chemDilemma==='exposed'&&!c.s.murderOutcome,
      ask:'“Your countersignature authorized that diverted med crate. Are you really claiming Hollis acted alone?”',discovery:'discipline',
      line:'Every medical crate requires two countersignatures. The other one belongs to the officer who just made the arrest.'}
  ]);
  add('followersMedic',[
    {...handoff,id:'triage',skill:['doctor',32],minutes:90,karma:20,rep:{followers:2,stacks:1},
      ask:'“I’ll stay ninety minutes and help sort the fever cases. We can hold back two courses for the night shift.”',
      simple:'“I help sick people now. Save some for tonight.” (90 minutes)',
      xp:110,reason:'working Lin’s triage line',set:{chemDilemma:'delivered'},later:'nightCases',
      apply:c=>{c.api.cell('gate',1);},
      line:'Start with the man in the clean shirt — he’s here for his sister. Go fetch her first. If you tell him we’re putting her name on a patient list, he’ll panic and run.'},
    {id:'sixReturns',when:c=>c.d.sixEmpty,ask:'“How did Troy’s six-dose fever trial turn out?”',simple:'“All six people get better?”',
      line:'Five gave their names. The sixth man refused to be listed, so I put my own name on his bottle. Vault City can come count me if they want.'}
  ]);
  add('rinse',[
    {...handoff,id:'loadCold',when:c=>pack(c)&&c.s.courtyardAutoDocFixed,minutes:15,
      skill:['repair',32],set:{chemDilemma:'dispenser'},rep:{stacks:1,followers:1},
      ask:'Load the medicine cooler into the repaired Auto-Doc and set it to dispense one dose per fingerprint. (15 minutes)',
      simple:'Put the medicine in the machine. One hand, one dose.',xp:90,reason:'opening the night dispensary',
      later:'spent',line:'The hopper cycles smoothly. A servant presses a lifetime of cracked, calloused skin onto the scanner. NO PRINT. Without missing a beat, she tries her bare toe.'}
  ]);
  news.set('nightCases',{after:300,where:stacks,return:true,rep:{stacks:1},
    note:'Two night-shift servants are back on their feet taking down their own laundry. Dr. Lin just crossed them off the fever list.'});
  news.set('sixEmpty',{after:480,where:yard,unless:c=>c.dead('followersMedic'),
    note:'Six empty med bottles are lined up in the sun outside Lin’s clinic tent. Only one still has medicine inside.'});
  news.set('spent',{after:720,where:yard,rep:{stacks:-1},note:'Someone scratched the Auto-Doc’s fingerprint scanner down to bare glass. The last medicine cartridge is gone.'});
  const captive=c=>!c.s.joraFreed && !c.s.imprisoned && c.s.dornResolved!=='soldJora' && !c.dead('prisonerJora',downtown);
  const after=c=>{c.api.cell('gate',1);c.api.refresh();};
  const free={quest:'cell',when:captive,set:{joraFreed:true},xp:95,reason:'getting Della through Corrections',apply:after};
  add('prisonerJora',[
    {id:'kin',when:captive,stat:['CH',6],discovery:'kin',
      ask:'“If I tell them your family can cover your release, who do you actually trust to come looking for you?”',
      simple:'“Who in your family can help you?”',
      line:'My cousins. The bounty hunter Butch already got paid for all three of us back in the Den. If word gets out he’s collecting on my name twice, his own employers will skin him.'},
    {id:'bootknife',when:captive,skill:['meleeWeapons',42],discovery:'cage',
      ask:'“That’s a knife-fighting scar on your wrist. Know how to jam a metal edge into a shutter joint?”',simple:'“You got a scar. Know how to wedge this door?”',
      line:'You get Barkus to look the other way and I’ll pry the door roller up with my belt buckle. Just watch my heels when you hold the shutter.'},
    {id:'dummy',onlyLow:true,when:captive,
      ask:'“Guard can’t count good. What if we trick him into thinking there’s two of you?”',
      line:'You know what? That might actually work. Look at those two yellow safety squares on the floor. Tell Barkus one of us shifted squares and see if he falls for it.'}
  ]);
  add('correctionsGuard',[
    {...free,id:'surety',cost:35,rep:{vaultCity:1},bargain:'favor',later:'forfeit',
      ask:'“I’ll put up thirty-five caps bail to sign her out for a day’s farm labor under my servant number.”',simple:'“Thirty-five caps and she comes out to work with me.”',
      line:'You understand your collar’s on the line if she doesn’t report back by tomorrow. Fine. Sign the slip — she’s on your shift.'},
    {...free,id:'ward',skill:['doctor',33],when:c=>captive(c)&&(c.s.metLin||c.s.vault8Access),
      rep:{followers:1},minutes:35,ask:'“There’s almost no airflow through that vent. Release her for medical observation, or you can fill out a death report instead.”',
      simple:'“Cell’s too hot. She needs a doctor now.”',line:'Fine, take her. I swear I’m bolting a fan into that wall even if I have to charge the next prisoner rent.'},
    {...free,id:'double',when:c=>captive(c)&&c.d.dummy,stat:['IN',-3],heat:2,
      ask:'“Look at the two yellow squares! If you open the barrier, do both people leave? Show me!”',
      line:'Pay attention, idiot. When I flip the switch, this square— Hey! How’d she get past me?! I’ve got your number, Thirteen!'}
  ]);
  const safe=c=>c.dead('correctionsGuard',downtown)||c.s.barkusDistracted||c.skill('sneak')>=55;
  add('forceFieldEmitter',[
    {...free,id:'roller',when:c=>captive(c)&&safe(c)&&(c.d.bootknife||c.d.fineCatch),stat:['AG',6],
      ask:'Grab the cell shutter roller the instant Della jams her belt buckle underneath it.',simple:'Grab the door when Della kicks it.',
      line:'Your fingers lock onto the steel roller. Della slips straight underneath in one stocking foot as the shutter clatters all the way open.'},
    {...free,id:'yellow',when:c=>captive(c)&&safe(c),skill:['energyWeapons',29],roll:['energyWeapons',35],
      ask:'Short the emitter leads the way you’d clear a laser weapon fault to trip the safety breaker.',
      simple:'Cross the yellow wires to shut the wall off.',minutes:5,later:'surge',
      line:'The yellow forcefield flickers out. The power meter on the wall jumps two clicks — someone’s going to notice the surge when they review the logs.',
      fail:{heat:1,line:'Only the outer circuit breaker trips. The key socket and main field generator still have power.'}}
  ]);
  news.set('forfeit',{after:1440,unless:c=>c.dead('correctionsGuard',downtown),rep:{vaultCity:-2},heat:1,
    note:'Della’s bail period expired. Corrections has a new name on the hook for her escape: yours.'});
  news.set('surge',{after:180,where:downtown,return:true,unless:c=>c.dead('correctionsGuard'),heat:1,
    note:'A Corrections guard is cross-checking the power surge against the visitor log.'});
  const risk=c=>c.s.joraFreed && !c.s.dornResolved && !c.dead('joraStacks',stacks);
  const shake={quest:'hunter',when:risk,set:{dornResolved:'withdrawn'},apply:c=>c.api.refresh()};
  add('dornBounty',[
    {...shake,id:'secondFee',when:c=>risk(c)&&c.d.kin,crime:'blackmail',xp:85,reason:'turning the bounty back on Butch',
      ask:'“Della’s cousins already paid you off for all three of them. Want the Den to find out you’re double-collecting on a settled bounty?”',
      simple:'“You got paid twice. I’ll tell the Den.”',rep:{stacks:1},later:'doubleFee',
      line:'Keep your mouth shut — I’ve got a good racket going. Fine, I’ll take the south road. You won’t see me around Vault City again.'},
    {...shake,id:'splitPot',skill:['gambling',38],roll:['gambling',25],xp:70,reason:'winning Della’s bounty in a cut',
      when:c=>risk(c)&&c.p.caps>=15,ask:'“High card cut: my fifteen caps against Della’s bounty warrant. We’ll even use your deck.”',
      simple:'“Cut cards. My fifteen caps for her paper.”',line:'A six? You’re beating me with a damn six? ...Christ. Fine, I’ll burn the warrant myself.',
      fail:{cost:15,line:'His thumb never leaves the bottom card as he pockets your fifteen caps. The warrant stays right in his coat.'}},
    {...shake,id:'backstop',skill:['smallGuns',48],xp:75,reason:'backing Butch away from a bad shot',
      ask:'“That shotgun spreads wide. Pull the trigger in here and you’ll clip half the bar — look at how many armed men are sitting behind me.”',
      simple:'“You shoot, you hit them too. They shoot back.”',rep:{caravan:1},
      line:'Didn’t notice the caravan guards by the stove. A hundred and eighty caps won’t buy me a new jaw. Forget it — keep her.'}
  ]);
  add('joraStacks',[
    {id:'courierRate',when:c=>c.q.hunter==='secondFee'&&!c.d.tellKin&&!c.s.soldHands&&!c.s.dellaLeft,
      skill:['speech',34],minutes:70,bargain:'pay',caps:6,
      ask:'“Give me six caps for the caravan runners. I’ll make sure your cousins hear about Butch’s scam before the Den sends another hunter.” (70 minutes)',
      simple:'“Give me six caps. I pay runners to warn your family.”',
      line:'I can scrape together six caps if you go right now. Three from my coat pocket and three sewn into my hem. Here — take the thread too.'},
    {id:'burnCard',when:c=>c.q.hunter==='splitPot',
      ask:'“I won your bounty warrant from Butch on a card cut. You’re free.”',simple:'“I won your paper playing cards.”',rep:{stacks:-1},
      line:'And what was he supposed to get if you lost? Don’t even tell me. I’ll never trust you near a deck of cards again.'},
    {id:'tellKin',when:c=>c.q.hunter==='secondFee'&&!c.d.courierRate,minutes:40,rep:{stacks:1},
      ask:'“I’ll pass word to the caravan runners so your cousins know Butch tried to collect twice.” (40 minutes)',
      simple:'“I tell your family Butch is gone.”',
      line:'Tell them nobody owes him a single cap. And use all my family names, or they’ll think it’s a con.'},
    {id:'safeAngle',when:c=>c.q.hunter==='backstop',
      ask:'“Butch backed down because he couldn’t risk shooting through a crowded bar to hit me.”',
      simple:'“Too many guns behind me. He left.”',
      line:'Smart. Last man he hunted tried hiding behind a brahmin herd, and Butch just shot through the cattle. Always keep your back to the wall from now on.'}
  ]);
  news.set('doubleFee',{after:600,where:'vcSpittoon',return:true,unless:c=>c.dead('curtisBar'),
    note:'Curtis kept the last coin Butch paid with. Both faces have been filed completely smooth.'});
  journals.push(c=>c.met.prisonerJora && !c.s.joraFreed && !c.s.dornResolved && {
    title:'The woman in Cell B',done:false,failed:!aliveInCell(c),
    note:!aliveInCell(c)?'Della died in detention.':c.d.dummy?'Della’s plan: use the two yellow squares on the floor to confuse Barkus into opening the cell.':
      c.d.bootknife||c.d.fineCatch?'Della can wedge the shutter roller open with her buckle if Barkus is distracted.':'Della wants out of Cell B. Officer Barkus carries the cell key.'
  });
  function aliveInCell(c) {return !c.dead('prisonerJora',downtown);}
  greetings.push((c,id)=>{
    if (id==='correctionsGuard' && c.d.forfeit) return 'Thirty-five caps doesn’t come close to covering a runaway detainee.';
    if (id==='followersMedic' && c.q.meds==='dispenser') return 'That repaired Auto-Doc is better at rationing doses than I am.';
    if (id==='drTroy' && c.d.sixEmpty) return 'Funny thing about that fever trial — the sixth patient has the exact same name as Dr. Lin.';
    if (id==='curtisBar' && c.d.doubleFee) return 'If you’re going to cheat the Den, never leave receipts behind.';
  });
})(window.DistrictLife);
