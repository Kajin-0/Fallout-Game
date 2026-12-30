'use strict';
// One morning's debt. The injured man, his belongings and the old coat
// introduction still belong to the district. No second copy of the key.
((life) => {
  const saved = ({s}) => {
    s.tomaSaved = true;
    s.tomaDead = false;
    // This is a new rescue, unlike a pre-existing saved verdict.
    if (s.courtBuildings) s.tomaRecovery = {phase:'waiting', age:0};
  };
  const memory = {
    injection:'I slept right through roll call after that Stimpak. Good medicine’s almost wasted on a guy like me.',
    binding:'I’ve got the strip of your shirt you bandaged me with drying by the fire. I’ll wash it before I give it back.',
    shoulder:'I weighed a lot less before they started feeding me here. You should’ve picked a lighter man to haul.',
    laundry:'The laundry crew’s going to tease me about being smuggled out in a sheet cart for the rest of my life.',
    whistle:'You nailed the Stacks whistle signal. Marta’s used that tune ever since the first night they cut the yard lights.'
  };
  life.add('dose', [
    {
      id:'binding', skill:['firstAid',35], alternate:['doctor',30],
      ask:'“Hold still. I can bind your ribs and get you back to The Stacks cookfire.”',
      simple:'“Breathe slow. Hold still — me tie up ribs.”',
      line:'Ugh… that’s much better. Your bandages hurt a hell of a lot less than the patrol’s batons.'
    },{
      id:'injection', take:{shot:1},
      ask:'Inject Toma with your Stimpak instead to save his life.',
      simple:'“You take good needle.” Give Toma the Stimpak.',
      line:'*Gasps as the Stimpak kicks in.* Damn… you just gave me back my breath.'
    },{
      id:'shoulder', stat:['ST',7], minutes:25,
      ask:'“Climb on my back. I’ll carry you around the fence to The Stacks.” (25 min — the guard might spot us.)',
      simple:'“Me carry you round fence. Might be seen.”',
      apply:c=>{if (!c.dead('keeper','processingGate')) c.api.heat(1);},
      line:'You can put me down now! I’ve been trying to tell you I can walk for the last hundred yards.'
    },{
      id:'laundry', cost:6, minutes:15, when:c=>!c.dead('barracksServant','outerCourtyard'),
      ask:'Pay the laundry crew 6 caps to smuggle Toma into The Stacks under the dirty sheets. (15 min)',
      simple:'“Six caps for quiet ride under sheets.” Pay the laundry crew.',
      line:'Six caps? You could’ve bought the whole cart of sheets for that. Tell Nadia I owe her a wash.'
    },{
      id:'whistle', onlyLow:true, when:c=>!c.s.chiefServant && !c.dead('cook','processingGate'),
      ask:'Copy Toma’s two-note bird whistle to signal Marta from under the tarp.',
      minutes:10, rep:{stacks:1},
      line:'Hear those three whistles back? Marta heard you. Her crew’s coming to carry me in — guess you know our secret signal now.'
    }
  ].map(r=>({
    ...r, quest:'awning', xp:75, reason:'saving Toma’s life on Day 1', tone:'good',
    leave:c=>c.low?'“Me find you by fire.”':'“Get to The Stacks cookfire safely, Toma.”',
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
    line:r.line+' Find me by the cookfire in The Stacks.'
  })));
  life.rescueMemory = c=>memory[c.q.awning] || '';
  life.journals.push(({s,q,dead})=>s.metToma && {
    title:'Under the awning', done:!!s.tomaSaved, failed:!!s.tomaDead,
    note:s.tomaSaved&&dead('tomaStacks','stacksTenements') ? 'I got Toma safely to The Stacks cookfire, but he was killed afterward.' :
      s.tomaDead ? 'Toma died beneath the awning before the second day.' : s.tomaSaved ?
      (q.awning==='laundry'?'The laundry cart smuggled Toma safely home. ':'')+
      (s.tomaSpokeStacks?'Toma told me to claim his spare coat from Old Sneed.':'Check on Toma by the cookfire in The Stacks.') :
      'Toma is bleeding out under the gate awning and won’t last the night. He gave me Connar’s key and his last Stimpak.'
  });
})(window.DistrictLife);
