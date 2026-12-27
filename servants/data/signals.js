'use strict';
// A person who answers with their hands notices another person doing it.
// A temporary change to Intelligence can open the conversation, never
// cancel a promise. Learn the painter's signs before trying them at the gate.
(({add,cast,journals,listeners,greetings})=>{
  const alive=c=>!c.dead('stServant4','stacksTenements');
  const start=c=>!!c.d.countKnuckles && !c.q.signs && alive(c);
  const signal=c=>start(c) && (c.d.lipRead===1 || c.d.testPipe || c.d.watchRags);
  const shelter={quest:'signs',xp:65,reason:'getting a warning through to the painters'};
  const end={
    light:'The painters hang a white rag where the old man can see it. He keeps his job.',
    tether:'I made a loop that tugs his apron when the lift moves. He has to stay tied to his bench.',
    duty:'He has a seat at the gate now. Vance struck two other workers off the shift.',
    spite:'Vance took the painter off the lift without pay. The rest of them still use the bell.',
    late:'The lift took a hand. The old man won’t go near it.',
    dead:'He’ll never hear the cage again.'
  };
  listeners.push(c=>{
    if (!c.d.countKnuckles || c.q.signs) return;
    if (!alive(c)) c.q.signs='dead';
    else if (c.s.day>2 || c.p.clockMin>=2880 || c.s.act1Outcome) c.q.signs='late';
  });
  journals.push(c=>c.d.countKnuckles && {
    title:'Five fingers going up',done:!!c.q.signs,failed:['late','dead'].includes(c.q.signs),
    note:end[c.q.signs] || (c.d.whitePaint?'Show the painter the white sign before day three.':
      signal(c)?'He can’t hear the lift. There’s chalk on the laundry, string on the barrel and a man at the gate.':
      'The old man by the board keeps tapping five times. Look for somebody who works with his hands.')
  });
  cast.stServant4={name:'The painter',skin:'Peasant',opts:{actor:{skin:'Peasant',appearance:'D'},narration:true},line:c=>
    c.q.signs==='late'?'His bandages have gone red again.':c.d.countKnuckles?
    'He puts one dry palm over his ear and looks up the lift shaft.':
    'He sees you watching. Five fingers up. Down. He holds his paint-stiff cuff out for you to feel.'};
  const undecided=c=>start(c) && !c.d.whitePaint;
  add('stServant4',[
    {id:'countKnuckles',onlyLow:true,when:c=>c.s.day<=2 && !c.s.act1Outcome && alive(c),
      ask:'Put five fingers against his five. Knock on the board just as he does.',
      line:'He grins when you get the rhythm. He makes a little cage of his two hands and lets it crush his thumb. Points from the rags to the shed. The next lift is on the third morning.',more:true},
    {id:'touchBell',when:start,ask:'Tap his shoulder. “Bell?”',
      line:'He puts your hand to his chest, taps a warning, lets go. He can feel it. He can’t hear it.'},
    {...shelter,id:'light',when:c=>start(c) && c.d.whitePaint,rep:{stacks:1},karma:12,
      ask:'Raise the white cloth. Lower it. Hold the cage still till he signals back.',
      line:'He makes you do it twice more. When he turns around, six hands go up on the platform. He counted right.'},
    {id:'pointAtFive',when:c=>c.q.signs==='light' && c.s.day>=2,ask:'Show him five again.',
      line:'Six, he insists. He points to you.'}
  ]);
  cast.vexStacks={name:'Vex',skin:'LongHairJacket',line:'What are you drumming on my fuse box for?'};
  add('vexStacks',[
    {id:'testPipe',when:c=>undecided(c) && !c.d.watchRags && !c.s.chiefServant,
      ask:'Knock the five beats on the box. “What falls?”',
      line:'The paint cage! I ring before I let it go. He never turns. Can’t hear a damn thing. Get one of Nadia’s whites. White up means hold.'}
  ]);
  add('barracksServant',[
    {id:'watchRags',when:c=>undecided(c) && !c.d.testPipe,more:true,minutes:15,
      ask:'Watch Nadia sort for a quarter hour. Copy the old man’s five beats.',
      line:'So the laundry shakes when the paint lift runs. He’s been watching the white shirts instead of listening for the bell!'},
    {id:'whitePaint',when:c=>signal(c) && !c.s.chiefServant && !c.s.caughtBy?.barracksServant,minutes:20,ask:'“One white. I’ll scrub for it.” Twenty minutes.',
      line:'Last clean one. You make him wave once for you and once for whoever’s working the brake.'}
  ]);
  cast.ricoStacks={name:'Rico',skin:'PrimitiveMale',line:'Don’t lean on that. It’s holding the water in.'};
  add('ricoStacks',[
    {...shelter,id:'tether',when:c=>signal(c) && !c.s.chiefServant,minutes:40,
      ask:'“Run a string like this.” Show Rico how to rig it. Forty minutes.',
      line:'Old fellow can feel that in his bones. Won’t be able to leave the bench to piss, though. Bring him a tin.'}
  ]);
  add('keeper',[
    {id:'spite',when:start,quest:'signs',rep:{vaultCity:1,stacks:-2},karma:-15,caps:3,xp:25,reason:'selling a painter’s job',
      ask:'“Old paint man can’t hear. Give me his breakfast money.”',tone:'bad',
      line:'Here. Saves Corrections the trouble of scraping him off that cage. I’ll replace him.'},
    {...shelter,id:'duty',when:signal,rep:{vaultCity:1,stacks:-1},
      ask:'“He sees hands. He could count your people.”',
      line:'Fine. He sits on the gate stool. I only get one stool. The other two can go home hungry.'}
  ]);
  // Vance may be dead and the yard may be hostile. The board itself will do.
  add('noticeBoard',[
    {id:'chalkFlag',when:c=>start(c)&&c.d.touchBell&&!c.d.whitePaint,
      ask:'Fold a blank corner of the sheet into a little flag.',minutes:10,
      apply:c=>{c.d.whitePaint=1;},
      line:'You run it up the line on a bent pin. Even the woman at the far fire looks around.'}
  ]);
  greetings.push((c,k)=>k==='fitter' && c.q.signs==='tether'?'The painter says to thank you. I’d go help him untangle himself first.':null);
})(window.DistrictLife);
