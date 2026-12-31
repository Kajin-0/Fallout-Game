'use strict';
(({add,news,greetings})=>{
  const ridge='vcPerimeterRidge';
  const waiting=c=>!c.s.haleOutcome&&!c.dead('haleEnclave',ridge);
  const truce={quest:'relay',when:waiting,set:{haleOutcome:'talked',relaySilenced:true},
    xp:105,reason:'standing down Relay Four',apply:c=>{c.bag.enclaveHolodisk ||= 1;}};
  add('haleEnclave',[
    {...truce,id:'straps',skill:['bigGuns',30],minutes:30,rep:{bos:-1},later:'rangeCard',
      ask:'“I know heavy gear — your armor power-pack yoke is shimmed crooked and binding your left servo. Give me 30 minutes and I’ll seat it straight.”',
      simple:'“Armor pack crooked. Me help fix?” (30 min)',
      line:'Navarro motor pool bolted it sideways during the scramble and I’ve been listing ever since. Easy there… all right, shoulders clear. Take the patrol holodisk and spare me another inspection.'},
    {...truce,id:'lastPost',when:c=>waiting(c)&&c.s.ridgeTracked&&!c.s.relaySilenced,
      skill:['barter',41],minutes:70,bargain:'pay',caps:13,rep:{bos:-2},later:'deadAir',
      ask:'“Pay me 13 caps and I’ll cover the radio for 70 minutes while you slip out down the gully.”',
      simple:'“Thirteen caps. Me talk on radio, you run.” (70 min)',
      line:'Deal — here’s thirteen caps, all the local scrap I pulled off a dead courier. Hold the mic while I break camp north. If Navarro ever answers, tell ’em McAllister held the hill.'},
    {...truce,id:'echo',onlyLow:true,rep:{bos:1},
      ask:'Pick up the radio handset. “Relay Four? This is Thirteen. You’re relieved — go home.”',
      line:'Say again, Thirteen? Permission to stand down… copy that! For the record, I put in for relief back in ’42. Take the patrol disk.'},
    {...truce,id:'dryGully',skill:['outdoorsman',38],when:c=>waiting(c)&&c.s.ridgeTracked,heat:1,later:'falseTrail',
      ask:'“Patrol tracks cross yours twice up here. I’ll lay a decoy trail so you can slip away cleanly.”',
      simple:'“Me make fake tracks so you get away.”',
      line:'Walk the flint shelf by the bend — even these steel boots won’t cut stone. I’ll move north once you’re clear — take the holodisk, nobody needs to know what was on it.'}
  ]);
  add('haldenBos',[
    {id:'witnessLine',stat:['PE',7],when:c=>waiting(c)&&!c.s.ridgeTracked,discovery:'gully',
      ask:'“Your survey stakes are leaning toward that dry gully. What’s down there?”',simple:'“What down in ditch?”',
      set:{ridgeTracked:true},line:'A windbreak gully that cuts off McAllister’s line of sight from the bunker. Do me a favor and use it before he spots it.'},
    {id:'redact',skill:['science',42],when:c=>c.bag.enclaveHolodisk&&!c.s.bosRecognized,
      ask:'Give Torrence the Enclave radio frequencies, but scrub the Vault 13 evacuee names first.',
      simple:'“Give numbers, wipe names.”',set:{bosRecognized:true},rep:{bos:1,followers:1},xp:85,reason:'protecting the evacuee list',
      line:'Just enough technical data to keep me from calling you a liar. Fair enough — I’ll take it, just don’t ask for our power armor manuals.'}
  ]);
  add('relayBeacon',[
    {id:'squelch',skill:['energyWeapons',36],minutes:15,
      when:c=>!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&(c.s.ridgeTracked||!waiting(c)),
      ask:'Short the rangefinder power socket to drain the beacon’s battery without pulling the tape. (15 min)',
      simple:'“Stop noise.” Drain beacon battery.',
      line:'The hum dies out and the armored shutter drops over the spool, locking the names safely inside.',
      xp:55,reason:'putting the relay to bed',rep:{bos:-1},set:{relaySilenced:true},later:'quietRidge'}
  ]);
  news.set('deadAir',{after:240,where:ridge,return:true,unless:c=>c.dead('haldenBos'),
    note:'Brotherhood scout Torrence has a recording of your fake radio sign-off. He’s replaying your voice over and over.'})
  news.set('rangeCard',{after:240,where:ridge,return:true,unless:c=>c.dead('haldenBos'),
    note:'Torrence crossed your name off his spotter card and underlined Corporal McAllister’s instead.'});
  news.set('falseTrail',{after:300,where:'outerCourtyard',return:true,rep:{vaultCity:-1},
    note:'A Vault City patrol returned from the ridge with a plaster boot cast — and gave you a long, hard look in the Courtyard.'});
  news.set('quietRidge',{after:60,where:ridge,return:true,
    note:'Only the wind rattles through the silent relay bunker now. Birds are already nesting in the dish.'});
  greetings.push((c,id)=>{
    if (id==='haldenBos' && c.d.deadAir)return 'Bit of static on my recorder — mind saying Corporal McAllister’s name again?';
    if (id==='haldenBos' && c.d.echo)return 'I caught your whole radio stunt on my scanner. Damn near saluted myself.';
    if (id==='haldenBos' && c.d.squelch)return 'Shame you bricked that beacon — there was a perfectly good holotape inside.';
  });
})(window.DistrictLife);
