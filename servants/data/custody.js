'use strict';
// Two things Vault City prefers to move after hours. A medical diversion
// spends the same numbered case, and every release opens the same Cell B.
(({add,cast,news,greetings,journals})=>{
  const downtown='vcDowntown', yard='outerCourtyard', stacks='stacksTenements';
  const pack=c=>c.bag.autoDocMeds>0 && c.s.chemDilemma==='smuggled';
  const handoff={quest:'meds',take:{autoDocMeds:1},when:pack};
  add('permitClerk',[
    {id:'watchIce',skill:['doctor',28],when:c=>!c.s.chemDilemma,discovery:'expiry',
      ask:'“Your red tabs mean the hospital guarantee ran out. The seals are still white.”',
      simple:'“Red today. White inside. Still good.”',
      line:'You’ve worked a dispensary. Take a look at the other end of the warranty. The City gets a refund on every case we burn. Troy signs the returns.'},
    {id:'hurtKid',onlyLow:true,when:c=>!c.s.chemDilemma,
      ask:'“No ice cream. For hot heads?” Put his hand on your forehead.',
      line:'Just so. Do you know the green cross outside? Take it there. Don’t give it to the man with the gun. Last time he kept the cooler, too.'}
  ]);
  add('drTroy',[
    {...handoff,id:'warranty',skill:['science',40],when:c=>pack(c)&&(c.d.watchIce||c.d.lotCold||c.s.vault8MedLooted),
      ask:'“Log six cartridges as a stability trial. Lin can send back the empties. You keep the refund on the rest.”',
      simple:'“Six outside. You keep six.”',rep:{vaultCity:1,followers:1},xp:95,reason:'opening a supervised fever practice',
      set:{chemDilemma:'trial'},later:'sixEmpty',minutes:60,
      line:'Your hour with my counters is evidently well spent. Six beds a month, all of them registered. No names, no drugs. That includes your friends.'},
    {id:'officialDry',refusal:true,stat:['IN',8],when:c=>c.s.chemDilemma==='exposed'&&!c.s.murderOutcome,
      ask:'“Your seal bought the diverted stock. Was Hollis acting alone?”',discovery:'discipline',
      line:'There are two countersignatures on every crate. The other one belongs to the man who made the arrest.'}
  ]);
  add('followersMedic',[
    {...handoff,id:'triage',skill:['doctor',32],minutes:90,karma:20,rep:{followers:2,stacks:1},
      ask:'“I’ll stay and sort the fever cases. Save two courses for the night shift.” An hour and a half.',
      simple:'“Me help. Some now. Some tonight.” Ninety minutes.',
      xp:110,reason:'working Lin’s triage line',set:{chemDilemma:'delivered'},later:'nightCases',
      apply:c=>{c.api.cell('gate',1);},
      line:'The one in the new shirt’s here for his sister. Go fetch her first. If you tell him we put her on a list he’ll sell his shoes.'},
    {id:'sixReturns',when:c=>c.d.sixEmpty,ask:'“How did the trial go?”',simple:'“All six?”',
      line:'Five. The sixth man wouldn’t tell us his name. I put mine on the bottle. They can come count me.'}
  ]);
  add('rinse',[
    {...handoff,id:'loadCold',when:c=>pack(c)&&c.s.courtyardAutoDocFixed,minutes:15,
      skill:['repair',32],set:{chemDilemma:'dispenser'},rep:{stacks:1,followers:1},
      ask:'Feed the cooler into the repaired Auto-Doc. Release one dose per fingerprint. Fifteen minutes.',
      simple:'Put the medicine here. One hand, one go.',xp:90,reason:'opening the night dispensary',
      later:'spent',line:'The feed wheel turns. A woman brushes a lifetime of cracked skin across the glass. NO PRINT. She tries a toe.'}
  ]);
  news.set('nightCases',{after:300,where:stacks,return:true,rep:{stacks:1},
    note:'Two of the night crew are taking their own washing down. Lin has just taken their names off the sick list.'});
  news.set('sixEmpty',{after:480,where:yard,unless:c=>c.dead('followersMedic'),
    note:'There are six little bottles baking in the sun outside Lin’s tent. One is still full.'});
  news.set('spent',{after:720,where:yard,rep:{stacks:-1},note:'Someone has scraped the skin reader down to bare glass. The last cartridge is gone.'});
  const captive=c=>!c.s.joraFreed && !c.s.imprisoned && c.s.dornResolved!=='soldJora' && !c.dead('prisonerJora',downtown);
  const after=c=>{c.api.cell('gate',1);c.api.refresh();};
  const free={quest:'cell',when:captive,set:{joraFreed:true},xp:95,reason:'getting Della through Corrections',apply:after};
  add('prisonerJora',[
    {id:'kin',when:captive,stat:['CH',6],discovery:'kin',
      ask:'“I’ll tell them your people can pay. Who do you trust to come looking?”',
      simple:'“Who comes for you?”',
      line:'My cousins. Butch got paid for all three of us. If he turns in my claim twice he’ll have to answer to his own people.'},
    {id:'bootknife',when:captive,skill:['meleeWeapons',42],discovery:'cage',
      ask:'“That’s a pruning hook scar. You know how to set a blade in a joint?”',simple:'“Cut here. See?”',
      line:'You get Barkus to look away and I’ll pry the roller up with my buckle. Watch for the heel when you hold that door.'},
    {id:'dummy',onlyLow:true,when:captive,
      ask:'“I can count you twice. One here. One home.”',
      line:'That might just work. Look at the floor. Two yellow squares. Tell the guard one of us moved. See if he can count.'}
  ]);
  add('correctionsGuard',[
    {...free,id:'surety',cost:35,rep:{vaultCity:1},bargain:'favor',later:'forfeit',
      ask:'“Thirty-five caps surety for a day’s farm labor. On my number.”',simple:'“Thirty-five and she goes out to work.”',
      line:'You understand you’re responsible if she doesn’t come back by tomorrow. Very well. The woman’s on your shift.'},
    {...free,id:'ward',skill:['doctor',33],when:c=>captive(c)&&(c.s.metLin||c.s.vault8Access),
      rep:{followers:1},minutes:35,ask:'“No air through that grille. I want her out for observation. You can sign the death report instead.”',
      simple:'“Too hot. She goes under my care.”',line:'Done. I’m putting a fan in that wall if I have to charge the next one rent.'},
    {...free,id:'double',when:c=>captive(c)&&c.d.dummy,stat:['IN',-3],heat:2,
      ask:'“One on each yellow bit. Both gone if you open it? Show me.”',
      line:'Watch carefully. When I touch the switch, this one… Hey! How’d she get the other side of it? I’ve got your number, Thirteen.'}
  ]);
  const safe=c=>c.dead('correctionsGuard',downtown)||c.s.barkusDistracted||c.skill('sneak')>=55;
  add('forceFieldEmitter',[
    {...free,id:'roller',when:c=>captive(c)&&safe(c)&&(c.d.bootknife||c.d.fineCatch),stat:['AG',6],
      ask:'Catch the roller the instant Della drives the buckle under it.',simple:'Grab when she kicks.',
      line:'Your nails catch on steel. Della is already through, limping on one stocking foot. The shutter rolls all the way up.'},
    {...free,id:'yellow',when:c=>captive(c)&&safe(c),skill:['energyWeapons',29],roll:['energyWeapons',35],
      ask:'Cross the emitter feeds the way you’d clear a beam fault. Trip the cutoff.',
      simple:'Make yellow eat yellow.',minutes:5,later:'surge',
      line:'The yellow curtain winks out. The counter on the wall rolls over twice. Somebody will notice when they check the load.',
      fail:{heat:1,line:'The cutoff trips on your side only. The key socket and maintenance panel still have power.'}}
  ]);
  news.set('forfeit',{after:1440,unless:c=>c.dead('correctionsGuard',downtown),rep:{vaultCity:-2},heat:1,
    note:'Della’s surety has run out. Corrections has a new name on the hook. Yours.'});
  news.set('surge',{after:180,where:downtown,return:true,unless:c=>c.dead('correctionsGuard'),heat:1,
    note:'A guard is matching excess power draws against the visitor roll.'});
  const risk=c=>c.s.joraFreed && !c.s.dornResolved && !c.dead('joraStacks',stacks);
  const shake={quest:'hunter',when:risk,set:{dornResolved:'withdrawn'},apply:c=>c.api.refresh()};
  add('dornBounty',[
    {...shake,id:'secondFee',when:c=>risk(c)&&c.d.kin,crime:'blackmail',xp:85,reason:'turning the bounty back on Butch',
      ask:'“Three people. Three fees paid. Want the Den to know you’re collecting twice?”',
      simple:'“You got paid twice. I tell.”',rep:{stacks:1},later:'doubleFee',
      line:'Don’t have me thrown out of a decent line of work. I’ll take the south road. You won’t see me again.'},
    {...shake,id:'splitPot',skill:['gambling',38],roll:['gambling',25],xp:70,reason:'winning Della’s bounty in a cut',
      when:c=>risk(c)&&c.p.caps>=15,ask:'“One cut for that warrant against fifteen caps. Your deck.”',
      simple:'“My fifteen against her name.”',line:'A six. You’re turning over a six. You’d better not… Christ. I’ll light the stove with it myself.',
      fail:{cost:15,line:'His thumb is still on the bottom card when he takes your money. The warrant never left his hand.'}},
    {...shake,id:'backstop',skill:['smallGuns',48],xp:75,reason:'backing Butch away from a bad shot',
      ask:'“That shot patterns wide. You’d have to hit half the bar to hit me. Count the holsters behind me.”',
      simple:'“You miss. They don’t.”',rep:{caravan:1},
      line:'Didn’t see the one by the stove. A hundred and eighty won’t buy me a new jaw. Keep her.'}
  ]);
  add('joraStacks',[
    {id:'courierRate',when:c=>c.q.hunter==='secondFee'&&!c.d.tellKin&&!c.s.soldHands&&!c.s.dellaLeft,
      skill:['speech',34],minutes:70,bargain:'pay',caps:6,
      ask:'“Six for the runners. I’ll see your cousins hear about Butch before the Den sends another man.” Seventy minutes.',
      simple:'“Tell your kin first. Takes six.”',
      line:'I can do six if you leave now. Three in the blue pocket and three down the hem. Take the thread with you.'},
    {id:'burnCard',when:c=>c.q.hunter==='splitPot',
      ask:'“I won your warrant cutting cards.”',simple:'“Won your paper.”',rep:{stacks:-1},
      line:'What did he get if you lost? Don’t tell me. I’ll be wanting to cut your hand off every time you let go of your gun.'},
    {id:'tellKin',when:c=>c.q.hunter==='secondFee'&&!c.d.courierRate,minutes:40,rep:{stacks:1},
      ask:'“Butch mentioned your cousins. I can carry word to the runners.” Forty minutes.',
      simple:'“Tell family. Gone.”',
      line:'Tell them nobody owes him a thing. Use all my names. Otherwise they’ll think I want money.'},
    {id:'safeAngle',when:c=>c.q.hunter==='backstop',
      ask:'“He wouldn’t chance a shot with that many people behind me.”',
      simple:'“Too many to shoot.”',
      line:'Last man he took used to hide in the herd. Butch found a partner who liked beef. You take the door end of the table from now on.'}
  ]);
  news.set('doubleFee',{after:600,where:'vcSpittoon',return:true,unless:c=>c.dead('curtisBar'),
    note:'The bartender has kept Butch’s last coin. Both faces have been ground smooth.'});
  journals.push(c=>c.met.prisonerJora && !c.s.joraFreed && !c.s.dornResolved && {
    title:'The woman in Cell B',done:false,failed:!aliveInCell(c),
    note:!aliveInCell(c)?'Della died in detention.':c.d.dummy?'Two yellow squares. One guard who likes to explain.':
      c.d.bootknife||c.d.fineCatch?'Della can pry up the roller. Keep the guard off it.':'Della wants out. Barkus keeps the key on him.'
  });
  function aliveInCell(c) {return !c.dead('prisonerJora',downtown);}
  greetings.push((c,id)=>{
    if (id==='correctionsGuard' && c.d.forfeit) return 'Thirty-five doesn’t cover losing a worker.';
    if (id==='followersMedic' && c.q.meds==='dispenser') return 'The machine’s better at keeping count than I am.';
    if (id==='drTroy' && c.d.sixEmpty) return 'Lin. Funny. The last patient has the same name as the doctor.';
    if (id==='curtisBar' && c.d.doubleFee) return 'If you’re going to lie to the Den you should never take receipts.';
  });
})(window.DistrictLife);
