'use strict';
// Work at the clean end of town. The oil on a tool and the patient's
// number both have to cross the line before anybody will book the job.
(({add,news,greetings})=>{
  const trust={set:{valerieTrust:true},xp:45,reason:'earning a place at Valerie’s bench'};
  const before=c=>!c.s.valerieTrust;
  const after=c=>c.s.valerieTrust;
  const qualify=c=>after(c)&&!c.q.labour&&!c.s.districtLife.labourUsed&&
    !['pistol','huntingRifle','combatShotgun'].every(k=>c.s.weaponMods?.[k]);
  const allowance={quest:'labour',bargain:'service',apply:c=>{c.book.labour=10;}};
  add('valerieMech',[
    {...trust,id:'pinFile',when:before,skill:['lockpick',32],minutes:50,
      ask:'“You’ve been filing that lock cylinder all morning — let me cut you four smooth keys that won’t need hammering.”',
      simple:'“Let me cut four keys that fit without hammering.”',
      line:'Clean work — you even remembered the tension spring on the last one. Put your gear on the bench and shut the door behind you.'},
    {...trust,id:'badHand',when:before,stat:['LK',-3],minutes:40,rep:{stacks:1},
      ask:'Hand her the loose screw you just stepped on. “That’s the third one I’ve found — hand me a broom and I’ll sweep your shop.”',
      simple:'“Ow! Stepped on another screw. Want me to sweep up?”',
      line:'Stainless steel, too — every one fell right through the bottom of my service cart. You’ve got a sharp eye on the bottom of your boot.'},
    {...allowance,id:'barStock',when:c=>qualify(c)&&c.bag.wrench,skill:['barter',39],minutes:50,
      ask:'“Knock ten caps off my next weapon upgrade if I spend fifty minutes refacing your worn vise jaws with my wrench.”',
      simple:'“Take ten caps off my next fix if I repair your vise.”',
      line:'Start with the lower jaws. Ten caps off, one time — and if you come back claiming we agreed on twenty, I’ll know you’re related to my father.'},
    {...allowance,id:'pocketDial',when:c=>qualify(c)&&c.d.blownGlass,skill:['repair',35],take:{smallCell:1},
      ask:'“I’ve got a spare small energy cell for that dead socket. Credit the ten caps toward my next shop job.”',
      simple:'“Trade you my energy cell for ten caps off a weapon mod.”',
      line:'Fits clean. Ten caps credit toward the first weapon you bring me — just don’t ask me to work on your teeth.'},
    {id:'glassPay',when:c=>after(c)&&c.d.blownGlass&&!c.q.labour,stat:['IN',7],minutes:30,
      quest:'labour',set:{rinseFault:true},rep:{followers:1},later:'glassPacked',
      ask:'“A zero reading still proves the pressure gauge works — the needle’s fine. Send it out to Dr. Lin’s clinic instead of paying me.”',
      simple:'“That gauge still works. Give it to Dr. Lin’s clinic instead of paying me.”',
      line:'Damn, I could’ve sent it out yesterday. Tell Dr. Lin to return my wooden packing crate this time — half the hassle is the box.'},
    {id:'chipClamp',when:c=>c.d.shipNoise&&!c.s.waterChipsFound&&after(c),skill:['repair',38],minutes:35,discovery:'shipment',
      ask:'“Can you braze the broken prong back onto this old shipping clamp? I’ll hold it steady.”',
      simple:'“Fix this broken metal key? I’ll hold it steady.”',
      line:'That’s a crate key, rookie — slide it through the wax seal. Keep your fingers out from under it unless you want to lose one.'},
    {id:'fileBite',when:c=>after(c)&&!c.q.sample&&c.d.strapVial,quest:'sample',skill:['science',40],minutes:15,rep:{followers:1},
      ask:'“Check this Vault 8 Auto-Doc rinse sample under your magnifier — those shiny specks floating in it aren’t rubber.”',
      simple:'“Look at the shiny specks in this blue doctor-machine water.”',
      line:'Steel shavings! Someone’s running a worn cutting head inside the Vault Auto-Doc. Imagine waking up with metal filings left inside you.'}
  ]);
  add('maintTerminal',[
    {id:'blownGlass',skill:['science',37],minutes:10,discovery:'clinic',
      ask:'Inspect the last three calibration logs for the Courtyard clinic’s pressure gauge.',
      simple:'Check the three test lines on the broken gauge.',
      line:'All three tests read flat zero — and a smudge of grease sits inside the glass. Ask Valerie at her bench about a replacement socket.'},
    {id:'lampScout',when:c=>!c.s.murderOutcome,stat:['PE',7],discovery:'crime scene',
      ask:'Tilt your head and inspect the terminal screen at a low angle for burn-in marks.',
      simple:'Look closely at the scratched screen.',
      line:'An old Council aide timestamp is burned straight into the phosphor: 02:15 — right above faint sprocket dots from a paper printer roller.'},
    {id:'feedBack',when:c=>(c.d.lampScout||c.d.clockSlip)&&c.s.murderStage===1&&!c.s.murderClues?.doorLog,
      skill:['repair',31],minutes:40,xp:30,reason:'rethreading the door counter',
      ask:'Splice the snapped printer drive belt and wind the old ink ribbon backward to read the door log.',
      simple:'Fix the little belt and read the old ink strip.',
      apply:c=>{(c.s.murderClues??={}).doorLog=true;},
      line:'AIDE 04 logged in at 02:15 through Medical — and never swiped back out the same door.'}
  ]);
  const sealed=c=>!c.s.waterChipsFound;
  const relic={when:sealed,set:{waterChipsFound:true},give:{waterChipRelic:1},xp:65,reason:'opening the misrouted shipment'};
  add('vault8WaterChips',[
    {id:'shipNoise',when:sealed,stat:['LK',7],discovery:'shipment',more:true,
      ask:'Check the snapped piece of metal that just stuck to your boot heel in the wax.',simple:'“Hey, what’s stuck to my boot?”',
      line:'A two-pronged crate key with one leg snapped clean off, stamped with a freight company mark. Valerie in Maintenance could braze it back together.'},
    {...relic,id:'clampIn',when:c=>sealed(c)&&c.d.chipClamp,minutes:5,
      ask:'Insert Valerie’s repaired key through the wax seal, turn the lock, and pocket one Water Chip.',simple:'Turn the fixed key and take one Water Chip.',
      line:'All four hundred and twenty misrouted Water Chips sit inside in neat rows addressed to Vault 13. You slip one into your pack.'},
    {...relic,id:'oldWax',when:c=>sealed(c)&&c.d.shipNoise,skill:['lockpick',40],roll:['lockpick',18],minutes:25,
      ask:'Use the twin impressions in the wax seal to feel for the second lock leaf and pick Crate 409 open.',
      simple:'Pick the crate lock through the wax and take one chip.',
      line:'Both leaves click open. A tray of Vault 13 Water Chips slides out — you take just one. Nobody ever bothered counting them.',
      fail:{minutes:12,line:'The brittle wax splits and your pick slips. The electronic keypad beside it still glows.'}}
  ]);
  const archive=c=>!c.s.phyllisCode;
  const index={set:{phyllisCode:true},xp:30,reason:'finding a way into the public archive'};
  add('citizenPhyllis',[
    {...index,id:'library',when:c=>archive(c)&&c.s.ardenVaultLogRead,stat:['IN',7],rep:{vaultCity:-1},
      ask:'“Patron Calloway paid the Vault archive reading fee in advance. Surely you aren’t charging twice to look at his own file?”',
      simple:'“Calloway already paid the fee. Let me read his file.”',
      line:'No second fee — though accessing it flags both our names. The code is ARCHIVE-08-CALLOWAY. Records section only.'},
    {...index,id:'shortList',when:c=>archive(c)&&c.bag.waterChipRelic,stat:['CH',7],minutes:35,rep:{vaultCity:1},
      ask:'“I can help you organize the Vault 13 shipping entries if you’ll give me access to the archive index.”',
      simple:'“I’ve got a Vault 13 chip — let me help sort the list for the code?”',
      line:'All of them! Somebody filed them under miscellaneous because they couldn’t decide whether it was one crate or four hundred and twenty entries. Here: ARCHIVE-08-CALLOWAY.'},
    {id:'clinicStamp',when:c=>c.d.fileBite&&!c.s.vault8ImplantDone&&!c.d.hospitalBid&&c.s.chemDilemma!=='delivered'&&!c.s.troyFreeImplant,skill:['speech',45],rep:{vaultCity:-1,followers:1},
      later:'feeLifted',bargain:'service',
      ask:'“Since the Auto-Doc left metal shavings in patients, waive follow-up exam fees for anyone you operated on.”',
      simple:'“The machine hurt people — don’t charge them twice for checkups.”',
      line:'Give me two hours. Since you spotted the faulty head, I’ll log you as a witness and knock fifteen caps off the fee — the rest is up to Dr. Troy.'}
  ]);
  add('vault8AutoDoc',[
    {id:'strapVial',skill:['science',38],when:c=>!c.s.vault8ImplantDone,discovery:'clinic',
      ask:'Spin the Auto-Doc rinse fluid sample in the optical analyzer and check the sediment.',
      simple:'Inspect the specks floating in the blue rinse water.',
      line:'Tiny metallic shavings big enough to shred tissue. Someone’s been running a worn surgical head on live patients — show a sample to Valerie in Maintenance.'}
  ]);
  add('drTroy',[
    {id:'hospitalBid',when:c=>c.d.fileBite&&!c.s.vault8ImplantDone&&c.s.chemDilemma!=='delivered'&&
      !c.d.clinicStamp&&!c.s.troyFreeImplant&&!['blackmailed','exposed'].includes(c.s.chemDilemma),skill:['barter',42],rep:{followers:-1,vaultCity:1},bargain:'service',
      ask:'“Knock fifteen caps off my implant procedure, and I’ll keep quiet about the steel shavings in your Auto-Doc.”',
      simple:'“Give me fifteen caps off and I won’t tell anyone about the bad machine.”',tone:'bad',
      line:'Fifteen caps off, done. I’ll have Valerie replace the surgical head immediately — no sense creating unnecessary panic.'}
  ]);
  news.set('feeLifted',{after:120,where:'vcVault8',return:true,unless:c=>c.dead('citizenPhyllis')||c.s.vault8ImplantDone,
    note:'The medical fee next to your number on Nurse Phyllis’s ledger has dropped by fifteen caps.'});
  news.set('glassPacked',{after:120,where:'outerCourtyard',return:true,unless:c=>c.dead('followersMedic'),
    note:'A small wooden shipping box sits carefully opened at Dr. Lin’s tent, even the twine neatly untied.'});
  greetings.push((c,id)=>{
    if(id==='followersMedic'&&c.d.glassPacked)return 'Had to send the gauge back, though I kept Valerie’s nice wooden box.';
    if(id==='citizenPhyllis'&&c.d.feeLifted)return 'I listed your discount under “equipment casualties” — don’t take it personally.';
    if(id==='valerieMech'&&c.d.chipClamp&&c.s.waterChipsFound)return 'Figures — flimsy pre-war crate clips, and somehow the keys lasted two hundred years.';
  });
})(window.DistrictLife);
