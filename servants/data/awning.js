'use strict';
// One morning's debt. The injured man, his belongings and the old coat
// introduction still belong to the district. No second copy of the key.
((life) => {
  const saved = ({s}) => { s.tomaSaved = true; s.tomaDead = false; };
  const memory = {
    injection:'I slept right through count. That stuff’s wasted on the sick.',
    binding:'Got your strip of shirt drying by the fire. I’ll wash it first.',
    shoulder:'I weighed less before they started feeding me here. You should’ve asked for a lighter man.',
    laundry:'Those women will be telling me I was born in a laundry cart till the day I die.',
    whistle:'You got the signal right. Marta’s been using it since the first night they cut the lights.'
  };
  life.add('dose', [
    {
      id:'binding', skill:['firstAid',35], alternate:['doctor',30],
      ask:'“Hold still. I can bind your ribs and get you to the cookfire.”',
      simple:'“Short breaths. Hold here. I’ll tie.”',
      line:'That’s better. Your knots hurt less than theirs.'
    },{
      id:'injection', take:{shot:1},
      ask:'Inject Toma with the Stimpak instead to save his life.',
      simple:'“You keep the good needle.” Give Toma the Stimpak.',
      line:'You just gave me back my last bad habit.'
    },{
      id:'shoulder', stat:['ST',7], minutes:25,
      ask:'“Get on my back. It’s twenty-five minutes round by the fence. The guard might see.”',
      simple:'“I carry. Slow way. Maybe man sees.”',
      apply:c=>{if (!c.dead('keeper','processingGate')) c.api.heat(1);},
      line:'You can put me down now. Been trying to tell you that for the last hundred yards.'
    },{
      id:'laundry', cost:6, minutes:15, when:c=>!c.dead('barracksServant','outerCourtyard'),
      ask:'Pay the laundry crew six caps to slip him out under the sheets. A quarter hour.',
      simple:'“Six for a ride. Quiet in there.” Pay the laundry women.',
      line:'Six caps. You could have bought the sheets for that. Tell Nadia I owe her a wash.'
    },{
      id:'whistle', onlyLow:true, when:c=>!c.s.chiefServant && !c.dead('cook','processingGate'),
      ask:'Copy his two little bird noises. Answer the one under the tarp.',
      minutes:10, rep:{stacks:1},
      line:'Hear that? Three back. Marta heard you. They’ll carry me in. Well, now you know a secret.'
    }
  ].map(r=>({
    ...r, quest:'awning', xp:75, reason:'saving Toma’s life on Day 1', tone:'good',
    leave:c=>c.low?'“Fire. I’ll find you.”':'“Get to the cookfire safely, Toma.”',
    when:c=>c.s.metToma && c.s.day===1 && !c.s.tomaSaved && !c.s.tomaDead && (!r.when || r.when(c)),
    apply:c=>{
      saved(c);
      c.api.cell('ledger',1);
      c.api.cell('gate',1);
      c.api.standing('stacks',2);
      c.api.standing('followers',1);
      c.api.karma(25);
      if (r.id==='injection') c.api.sound('stimpak');
      r.apply?.(c);
    },
    line:r.line+' Find me by the fire in the Stacks.'
  })));
  life.rescueMemory = c=>memory[c.q.awning] || '';
  life.journals.push(({s,q,dead})=>s.metToma && {
    title:'Under the awning', done:!!s.tomaSaved, failed:!!s.tomaDead,
    note:s.tomaSaved&&dead('tomaStacks','stacksTenements') ? 'I got him as far as the fire. He died in the Stacks.' :
      s.tomaDead ? 'Toma died before the second shift.' : s.tomaSaved ?
      (q.awning==='laundry'?'The laundry cart took Toma home. ':'')+
      (s.tomaSpokeStacks?'Toma passed on his claim to a coat.':'Look for Toma by the Stacks fire.') :
      'Toma won’t last the night. He gave me his last Stimpak.'
  });
})(window.DistrictLife);
