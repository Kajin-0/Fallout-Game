'use strict';
(({add,news,greetings})=>{
  const ridge='vcPerimeterRidge';
  const waiting=c=>!c.s.haleOutcome&&!c.dead('haleEnclave',ridge);
  const truce={quest:'relay',when:waiting,set:{haleOutcome:'talked',relaySilenced:true},
    xp:105,reason:'standing down Relay Four',apply:c=>{c.bag.enclaveHolodisk ||= 1;}};
  add('haleEnclave',[
    {...truce,id:'straps',skill:['bigGuns',30],minutes:30,rep:{bos:-1},later:'rangeCard',
      ask:'“I’ve carried a feed pack. That yoke’s backwards. Give me half an hour and I’ll take the weight.”',
      simple:'“Pack hurts. Help lift?” Spend thirty minutes.',
      line:'Quartermaster put it on me. Had it that way ever since. Easy there. Here. Take the log and spare me another inspection.'},
    {...truce,id:'lastPost',when:c=>waiting(c)&&c.s.ridgeTracked&&!c.s.relaySilenced,
      skill:['barter',41],minutes:70,bargain:'pay',caps:13,rep:{bos:-2},later:'deadAir',
      ask:'“Thirteen for a last message. You take the gully. I’ll keep the office talking till you’re clear.” Seventy minutes.',
      simple:'“Thirteen. I talk. You run.”',
      line:'That flat one spends. I just got it in change. Tell them I’m still on post. My boy can draw my pay another month.'},
    {...truce,id:'echo',onlyLow:true,rep:{bos:1},
      ask:'Answer in the dead air. “Four? This is Thirteen. You can go home now.”',
      line:'Say again, Thirteen. Permission to… Copy. For the record I asked for relief in the summer. You can have the record.'},
    {...truce,id:'dryGully',skill:['outdoorsman',38],when:c=>waiting(c)&&c.s.ridgeTracked,heat:1,later:'falseTrail',
      ask:'“Their tracks cross yours twice. I’ll walk back in your prints. You go when I turn the bend.”',
      simple:'“I make tracks. You rest.”',
      line:'That flint shelf by the bend. Step there. I’ll move on when you’re clear. Nobody needs to know what was on this tape.'}
  ]);
  add('haldenBos',[
    {id:'witnessLine',stat:['PE',7],when:c=>waiting(c)&&!c.s.ridgeTracked,discovery:'gully',
      ask:'“Your range stakes are leaning. What’s hiding in that wash?”',simple:'“Bendy stakes. What’s there?”',
      set:{ridgeTracked:true},line:'Windbreak. Cuts off his view of the bunker. Do me a favor. Use it before he notices.'},
    {id:'redact',skill:['science',42],when:c=>c.bag.enclaveHolodisk&&!c.s.bosRecognized,
      ask:'Give Torrence the frequency table. Blank out the names on his copy.',
      simple:'“Numbers, no names.”',set:{bosRecognized:true},rep:{bos:1,followers:1},xp:85,reason:'protecting the evacuee list',
      line:'Just enough to keep me from calling you a liar. I’ll take it. Don’t ask for the training manual.'}
  ]);
  add('relayBeacon',[
    {id:'squelch',skill:['energyWeapons',36],minutes:15,
      when:c=>!c.s.relaySilenced&&!c.bag.enclaveHolodisk&&(c.s.ridgeTracked||!waiting(c)),
      ask:'Use the laser rangefinder socket to drain the last charge. Leave the spool behind.',
      simple:'“No more noise.” Ground the socket.',
      line:'Silence. The shutter drops with the names still inside. You can see your reflection in the dead meter.',
      xp:55,reason:'putting the relay to bed',rep:{bos:-1},set:{relaySilenced:true},later:'quietRidge'}
  ]);
  news.set('deadAir',{after:240,where:ridge,return:true,unless:c=>c.dead('haldenBos'),
    note:'Torrence has a recording of the last call. He’s playing the first three words. Your voice.'})
  news.set('rangeCard',{after:240,where:ridge,return:true,unless:c=>c.dead('haldenBos'),
    note:'Torrence has crossed out your name on the range card. The corporal’s is underlined.'});
  news.set('falseTrail',{after:300,where:'outerCourtyard',return:true,rep:{vaultCity:-1},
    note:'A patrol comes back with the cast of one boot. It takes an uncomfortably long time to get through the yard.'});
  news.set('quietRidge',{after:60,where:ridge,return:true,
    note:'You can hear the wind rattle through the tin shed. Something has built a nest inside the horn.'});
  greetings.push((c,id)=>{
    if (id==='haldenBos' && c.d.deadAir)return 'A little static. Try saying the corporal’s name again.';
    if (id==='haldenBos' && c.d.echo)return 'I heard the whole thing. For a second I nearly saluted.';
    if (id==='haldenBos' && c.d.squelch)return 'A perfectly good tape in there, too.';
  });
})(window.DistrictLife);
