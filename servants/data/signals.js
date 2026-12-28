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
    light:'The paint crew now hangs a white warning cloth where the deaf old painter can see it. He keeps his job safely.',
    tether:'I rigged a pull-line to his apron that tugs whenever the lift moves. It works, though he’s stuck tied to his bench.',
    duty:'He’s got a safe counting seat at the gate now, though Vance bumped two other servants off the shift to make room.',
    spite:'Vance pulled the deaf painter off the lift without pay. Everyone else still relies on the warning bell.',
    late:'The falling paint lift crushed the old man’s hand. He won’t go near the shaft anymore.',
    dead:'He’ll never have to worry about the lift cage again.'
  };
  listeners.push(c=>{
    if (!c.d.countKnuckles || c.q.signs) return;
    if (!alive(c)) c.q.signs='dead';
    else if (c.s.day>2 || c.p.clockMin>=2880 || c.s.act1Outcome) c.q.signs='late';
  });
  journals.push(c=>c.d.countKnuckles && {
    title:'Five fingers going up',done:!!c.q.signs,failed:['late','dead'].includes(c.q.signs),
    note:end[c.q.signs] || (c.d.whitePaint?'Bring the white signal cloth to the old painter before Day 3.':
      signal(c)?'The old painter is deaf and can’t hear the lift bell. Get a white signal cloth from Nadia, rig a tether with Rico, or talk to Officer Vance.':
      'The old painter by the Stacks board keeps tapping five beats. Ask Vex or Nadia what he’s trying to warn you about.')
  });
  cast.stServant4={name:'The painter',skin:'Peasant',opts:{actor:{skin:'Peasant',appearance:'D'},narration:true},line:c=>
    c.q.signs==='late'?'His bandaged hand has bled red again.':c.d.countKnuckles?
    'He presses one paint-stained palm over his ear and points nervously up the lift shaft.':
    'He catches you watching, raises five fingers up and down, and holds out his paint-stiffened sleeve for you to feel.'};
  const undecided=c=>start(c) && !c.d.whitePaint;
  add('stServant4',[
    {id:'countKnuckles',onlyLow:true,when:c=>c.s.day<=2 && !c.s.act1Outcome && alive(c),
      ask:'Hold five fingers up to match his and tap out the same five-beat rhythm on the board.',
      line:'He grins when you match his rhythm — then cups his hands like a falling lift cage crushing his thumb and points toward the paint shed. Next lift run is Day 3 morning.',more:true},
    {id:'touchBell',when:start,ask:'Tap his shoulder gently and mouth: “Warning bell?”',
      line:'He presses your palm against his chest and taps a vibration, then shakes his head — he can feel heavy shakes, but he’s completely deaf to the bell.'},
    {...shelter,id:'light',when:c=>start(c) && c.d.whitePaint,rep:{stacks:1},karma:12,
      ask:'Raise the white signal cloth, lower it, and hold the lift brake still until he signals back.',
      line:'He has you rehearse it twice more. When he turns back around, all six painters on the scaffold raise their hands in sync. He counted right.'},
    {id:'pointAtFive',when:c=>c.q.signs==='light' && c.s.day>=2,ask:'Hold up five fingers to greet him.',
      line:'He shakes his head, holds up six fingers, and points happily at you.'}
  ]);
  cast.vexStacks={name:'Vex',skin:'LongHairJacket',line:'Hey — why are you drumming on my fuse box?'};
  add('vexStacks',[
    {id:'testPipe',when:c=>undecided(c) && !c.d.watchRags && !c.s.chiefServant,
      ask:'Tap the old painter’s five-beat rhythm on the box. “What drops down from above here?”',
      line:'The heavy paint lift! I ring the bell before dropping it, and that old guy never even turns — he’s deaf! Grab a bright white sheet from Nadia; white raised means hold the brake.'}
  ]);
  add('barracksServant',[
    {id:'watchRags',when:c=>undecided(c) && !c.d.testPipe,more:true,minutes:15,
      ask:'Watch Nadia sort laundry for fifteen minutes while tapping out the old painter’s five-beat rhythm.',
      line:'Wait — the clothesline shakes whenever the paint lift starts moving! That poor deaf man’s been watching white sheets instead of listening for the warning bell!'},
    {id:'whitePaint',when:c=>signal(c) && !c.s.chiefServant && !c.s.caughtBy?.barracksServant,minutes:20,ask:'“Give me one clean white rag for a signal flag — I’ll scrub laundry for twenty minutes to earn it.”',
      line:'Last spotless white cloth I’ve got. Make sure he waves once for you and once for whoever’s running the lift brake.'}
  ]);
  cast.ricoStacks={name:'Rico',skin:'PrimitiveMale',line:'Careful leaning on that board — it’s holding the water tank steady.'};
  add('ricoStacks',[
    {...shelter,id:'tether',when:c=>signal(c) && !c.s.chiefServant,minutes:40,
      ask:'“Help me rig a safety pull-cord from the lift to the old painter’s apron.” (40 minutes)',
      line:'He’ll definitely feel that tug in his bones — though he won’t be able to step away from his bench to pee. Somebody bring him a tin bucket.'}
  ]);
  add('keeper',[
    {id:'spite',when:start,quest:'signs',rep:{vaultCity:1,stacks:-2},karma:-15,caps:3,xp:25,reason:'selling a painter’s job',
      ask:'“That old painter in the Stacks is deaf and can’t hear the lift bell. Pay me three caps for the safety tip.”',tone:'bad',
      line:'Here’s three caps — saves Corrections the hassle of scraping him out of the lift shaft. I’ll yank him off the crew without pay.'},
    {...shelter,id:'duty',when:signal,rep:{vaultCity:1,stacks:-1},
      ask:'“The old painter is deaf, but his eyes are sharp — put him on gate headcount instead of the lift.”',
      line:'Fine, he gets the gate counter’s stool. I’ve only got one stool, though, so two other servants are going home empty-handed.'}
  ]);
  // Vance may be dead and the yard may be hostile. The board itself will do.
  add('noticeBoard',[
    {id:'chalkFlag',when:c=>start(c)&&c.d.touchBell&&!c.d.whitePaint,
      ask:'Fold a clean white sheet corner into a bright signal flag and pin it to the notice line. (10 minutes)',minutes:10,
      apply:c=>{c.d.whitePaint=1;},
      line:'You run the white flag up on a bent pin — bright enough that even people across the fire turn to look.'}
  ]);
  greetings.push((c,k)=>k==='fitter' && c.q.signs==='tether'?'The old painter sends his thanks — though you might want to go untangle him from his bench first.':null);
})(window.DistrictLife);
