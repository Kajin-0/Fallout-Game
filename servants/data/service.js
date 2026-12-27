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
      ask:'“You’ve been filing that barrel. I’ll cut you four keys that don’t have to be hit.”',
      simple:'“No hammer. Four keys.”',
      line:'Nice. On the last one you even remembered the spring. Put your stuff on the bench and shut the door behind you.'},
    {...trust,id:'badHand',when:before,stat:['LK',-3],minutes:40,rep:{stacks:1},
      ask:'Hand her the screw you stepped on. “That’s the third one. I’ll sweep up.”',
      simple:'“Ow. Broom?”',
      line:'That’s stainless, you know. Every one went through the bottom of that little service cart. You’ve got a good eye in the bottom of your foot.'},
    {...allowance,id:'barStock',when:c=>qualify(c)&&c.bag.wrench,skill:['barter',39],minutes:50,
      ask:'“Ten off the next job if I reface these jaws for you.” Spend fifty minutes with your wrench.',
      simple:'“Ten off. I work.”',
      line:'Do the bottom ones first. Ten off once. You come back and say we agreed twenty and I’ll know you’re related to my father.'},
    {...allowance,id:'pocketDial',when:c=>qualify(c)&&c.d.blownGlass,skill:['repair',35],take:{smallCell:1},
      ask:'“My cell, your socket. Put the ten I’d get for fitting it toward a job here.”',
      simple:'“Cell. Ten less.”',
      line:'Fits. I put you down for ten on the first thing you bring me. Don’t bring me your teeth.'},
    {id:'glassPay',when:c=>after(c)&&c.d.blownGlass&&!c.q.labour,stat:['IN',7],minutes:30,
      quest:'labour',set:{rinseFault:true},rep:{followers:1},later:'glassPacked',
      ask:'“A zero’s a reading too. The gauge is all right. Let the clinic have it instead of paying me.”',
      simple:'“Gauge good. Take outside.”',
      line:'Damn. I could have put it on the bus yesterday. Tell Lin to keep the packing this time. Half the job is the box.'},
    {id:'chipClamp',when:c=>c.d.shipNoise&&!c.s.waterChipsFound&&after(c),skill:['repair',38],minutes:35,discovery:'shipment',
      ask:'“Can you put the leg back on this old shipping clamp?” Hold it while she brazes.',
      simple:'“Fix this? I hold.”',
      line:'It’s a key, stupid. Slide it through the wax. Don’t put your hand under it unless you want to be next in line.'},
    {id:'fileBite',when:c=>after(c)&&!c.q.sample&&c.d.strapVial,quest:'sample',skill:['science',40],minutes:15,rep:{followers:1},
      ask:'“Put the blue sample under the glass. Those floating bits aren’t rubber.”',
      simple:'“Look at blue.”',
      line:'Steel. I’ll get a new head in the machine downtown. Imagine waking up with a little more metal in you every morning.'}
  ]);
  add('maintTerminal',[
    {id:'blownGlass',skill:['science',37],minutes:10,discovery:'clinic',
      ask:'Read the last three calibration passes on the dead pressure gauge.',
      simple:'Look at the three marks.',
      line:'All three stop at zero. A small grease print crosses the bottom of the glass, on the inside. Ask at the bench about the socket.'},
    {id:'lampScout',when:c=>!c.s.murderOutcome,stat:['PE',7],discovery:'crime scene',
      ask:'Look across the screen at a low angle. Someone has scraped the phosphor.',
      simple:'Find the scratch.',
      line:'An old aide pass time is burned deep into the corner. 02:15. The mark above it is a line of dots from a receipt roller.'},
    {id:'feedBack',when:c=>(c.d.lampScout||c.d.clockSlip)&&c.s.murderStage===1&&!c.s.murderClues?.doorLog,
      skill:['repair',31],minutes:40,xp:30,reason:'rethreading the door counter',
      ask:'Join the broken drive belt. Run the roller backwards over the used ribbon.',
      simple:'Mend belt. Read old ink.',
      apply:c=>{(c.s.murderClues??={}).doorLog=true;},
      line:'AIDE 04 at 02:15. He went in through Medical and never came back out the way he went in.'}
  ]);
  const sealed=c=>!c.s.waterChipsFound;
  const relic={when:sealed,set:{waterChipsFound:true},give:{waterChipRelic:1},xp:65,reason:'opening the misrouted shipment'};
  add('vault8WaterChips',[
    {id:'shipNoise',when:sealed,stat:['LK',7],discovery:'shipment',more:true,
      ask:'Lift your boot off the piece of metal stuck to the wax.',simple:'“What’s on my shoe?”',
      line:'Two legs, one snapped clean off. The name of a shipping outfit is stamped deep in the good one. Somebody in Maintenance could braze it.'},
    {...relic,id:'clampIn',when:c=>sealed(c)&&c.d.chipClamp,minutes:5,
      ask:'Fit the repaired clamp through the wax and turn it. Take one sample.',simple:'Turn. Take one.',
      line:'All four hundred and twenty of them are here. Row after row of water chips addressed to Vault 13. You put one in your pocket.'},
    {...relic,id:'oldWax',when:c=>sealed(c)&&c.d.shipNoise,skill:['lockpick',40],roll:['lockpick',18],minutes:25,
      ask:'Use the paired impression in the wax to feel for the second leaf. Try for a sample now.',
      simple:'Feel for the other leg. Lift one chip out.',
      line:'The leaves give. A tray of water chips slides out, with a little 13 on each socket. You take just one. Nobody ever came to count them.',
      fail:{minutes:12,line:'The wax splits. You fish the broken piece back out. The code pad still lights up.'}}
  ]);
  const archive=c=>!c.s.phyllisCode;
  const index={set:{phyllisCode:true},xp:30,reason:'finding a way into the public archive'};
  add('citizenPhyllis',[
    {...index,id:'library',when:c=>archive(c)&&c.s.ardenVaultLogRead,stat:['IN',7],rep:{vaultCity:-1},
      ask:'“Calloway paid the reading fee in advance. Is there a second charge for knowing what’s in there?”',
      simple:'“He paid. My turn.”',
      line:'No second charge. There’s a mark against both our names now, though. ARCHIVE-08-CALLOWAY. Records only.'},
    {...index,id:'shortList',when:c=>archive(c)&&c.bag.waterChipRelic,stat:['CH',7],minutes:35,rep:{vaultCity:1},
      ask:'“Let me help you put the Thirteen entries in order. Will you show me the index?”',
      simple:'“Thirteen. Same. Help you?”',
      line:'The whole lot! Under miscellaneous because they couldn’t decide if it was one crate or four hundred and twenty entries. Here. ARCHIVE-08-CALLOWAY.'},
    {id:'clinicStamp',when:c=>c.d.fileBite&&!c.s.vault8ImplantDone&&!c.d.hospitalBid&&c.s.chemDilemma!=='delivered'&&!c.s.troyFreeImplant,skill:['speech',45],rep:{vaultCity:-1,followers:1},
      later:'feeLifted',bargain:'service',
      ask:'“Let the people you operated on come back in without paying for a second examination.”',
      simple:'“Hurt twice. No pay twice.”',
      line:'Give me two hours. You saw the machine, I’ll put you on it as a witness. I can cover fifteen. The rest is up to Troy.'}
  ]);
  add('vault8AutoDoc',[
    {id:'strapVial',skill:['science',38],when:c=>!c.s.vault8ImplantDone,discovery:'clinic',
      ask:'Spin the rinse cuvette in the optical comparator. Examine the sediment.',
      simple:'Look at the blue water.',
      line:'Little bright pieces big enough to catch in the strap. Someone’s been testing the cutting head with passengers in the chair. Put a drop under Valerie’s glass.'}
  ]);
  add('drTroy',[
    {id:'hospitalBid',when:c=>c.d.fileBite&&!c.s.vault8ImplantDone&&c.s.chemDilemma!=='delivered'&&
      !c.d.clinicStamp&&!c.s.troyFreeImplant&&!['blackmailed','exposed'].includes(c.s.chemDilemma),skill:['barter',42],rep:{followers:-1,vaultCity:1},bargain:'service',
      ask:'“You take fifteen off my operation, I’ll make sure the glass stays where it is.”',
      simple:'“Your secret. Fifteen off.”',tone:'bad',
      line:'Fifteen. I’ll have the head replaced, naturally. No need to give our nurse another patient.'}
  ]);
  news.set('feeLifted',{after:120,where:'vcVault8',return:true,unless:c=>c.dead('citizenPhyllis')||c.s.vault8ImplantDone,
    note:'The amount beside your number on Phyllis’s slate has come down by fifteen.'});
  news.set('glassPacked',{after:120,where:'outerCourtyard',return:true,unless:c=>c.dead('followersMedic'),
    note:'A small white box has been opened very carefully at the clinic. Even the string is intact.'});
  greetings.push((c,id)=>{
    if(id==='followersMedic'&&c.d.glassPacked)return 'I had to send it back. I kept the box, though.';
    if(id==='citizenPhyllis'&&c.d.feeLifted)return 'You’re on the list under casualties. Don’t take it personally.';
    if(id==='valerieMech'&&c.d.chipClamp&&c.s.waterChipsFound)return 'Don’t tell me. Lousy little shipping clips and the keys lasted two hundred years.';
  });
})(window.DistrictLife);
