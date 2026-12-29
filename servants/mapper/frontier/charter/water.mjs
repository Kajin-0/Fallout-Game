// II · The scout on the hoist gets his name after a share reaches
// the survivors and somebody takes the other sling. No gate encounter.
import {say,close,back,exit,choose as act,once,text,done,earn,DAY,threeDays} from './counter.mjs'
import {announce} from '../almanac.mjs'
import {aboard} from './march.mjs'
import {crewOpen} from './watch.mjs'

function hoard(x,key,src,id){
  const {f,k,s,skill}=x
  if(id==='scrip-front')return close('Old scrip receipts stacked on the counter: first for ore, then salt, then water. The newest firm is buying the exact same water a second time.')
  if(id==='hills-front-samples')return say('A leather holster loop holding a Geiger counter. Six different miners have scratched LAST DAY into the casing.',
    !k['little-counter']&&once('rads','Lift the counter out of its bracket.',{'bh-meter':true},null,{issue:'little-counter'}),exit())
  if(id==='tailings-crew')return say('A mine rescue kit—a heavy black rubber belt strapped around a wooden supply box.',
    !f['bh-cave']&&f['bh-clear']&&!f['bh-kit']&&once('pit-kit','Take the mine rescue gear.',{'bh-kit':true},null,{bag:{radX:1,shovel:1,tool:1}}),exit())
  if(!f['work-hills'])return say(text('Claim jumpers hauled a water tanker up to the shaft and hooked the pump to an air compressor. Someone trapped down below is buying water by the breath.',
    'Press your ear to the iron ladder: boots climbing up slowly, two steps at a time, pausing to gasp on every third.'),
    {label:x.low?'Go down and work the lift. Three sleeps.':'Sign on for the hoist and water watch. Three days.',apply:earn('hills',threeDays,{'bh-air':true}),next:'listen'},
    exit('Just looking.'))
  if(f['bh-delivered'])return close(f['bh-split']?'Halfway down the tanker wall sits a deep dent—water no longer sloshes above that mark.':
    'An empty hoist chain rattles down the chute, and wet bootprints lead east out of town.')
  if(f['bh-clear'])return close('The mine slope is clear. Someone down the shaft calls up asking for a small tin cup without holes in it.')
  return close(text('A voice echoes up through the air pipe: “We’re scouts from Marcus’s outfit—two of us down here. Claim jumpers hijacked our water tanker off the pack rail and are selling it back to the miners trapped below.”',
    '“Send one guy to drop the mine cage, and two to open the basement stairs. Cut their detonator wire before they spark the methane.”'))
}
function basement(x,key,src,id){
  const {f,t,k,s,low,skill}=x
  if(id==='cubby-paper')return say('A power-of-sale bill: the claim jumper won the empty tanker on a bet, then sold the whole claim to Sierra Escrow without the water. The miners are being billed for air and water.',
    !k['ore-orders']&&once('pit-orders','Fold up the warehouse copy of the bill.',{'bh-papers':true},null,{issue:'ore-orders'}),exit())
  if(id==='cubby-bed')return say(f['bh-reading']?'The Geiger counter clicks faster every time the foreman swaps in another ore-lamp.':
    'A fresh white sheet is spread on the foreman’s cot every night—each one dusted faintly yellow with uranium ore. The blanket is still warm.',
    (k['little-counter']||s.bag.geigerCounter)&&!f['bh-reading']&&act('Set the Geiger counter on the foreman’s pillow.',{'bh-reading':true},null,
      {note:'The counter rattles fast—and doesn’t slow down even when you pull the sheets back.'}),
    exit('Check the old assay shelves.'))
  if(f['bh-clear'])return close('The wet mine gallery stands open, drawing fresh air straight through from the far shaft.')
  if(id==='cubby-draft'){
    if(f['bh-vent'])return close('A thin blue ribbon tied to the vent bars streams straight outward in the draft.')
    return say('The airflow rag only lifts when the main compressor runs—through the floor grille, thick methane is pooling inside the shaft.',
      act(low?'Let the bad gas out first.':'Open the return vent and clear the methane uphill.',{'bh-vent':true},null,{note:'Fresh air surges through. Now pull the blasting caps by the lift.'}),exit())
  }
  if(id==='hook-horn')return close('“They’ll dig out the tool room first—same payout in caps either way. Hit them from down the ore-trolley line.”')
  if(!f['bh-vent'])return close('You strike a match and the stale methane snuffs it out instantly. Open the air return vent under the houses first.')
  const turn=(label,how,extra)=>act(label,{'bh-clear':true,'bh-win':how},'clear',{xp:58,...extra})
  return say('With the methane cleared, you can see the twin blasting leads running straight to the detonator caps, each neatly wrapped in clean tape.',
    skill('traps',31)&&turn('Pin the arming spring open cleanly. [Traps]','spring'),
    s.bag.wrench&&turn('Brace the firing shoe with your wrench and pull both leads free.','shoe'),
    turn('Wrap both wires around your hand and yank them loose before they snap. (Lose 4 HP)','both',{harm:4}),exit())
}
function slope(x,key,src,id){
  const {f,d,t}=x
  if(f['bh-clear'])return close('A man down by the water sluice waves a white rag—the track grade is clear.')
  if(d.jumper&&d.pistoleer)return say('No claim jumpers left standing on the tracks. The heavy ore trolley has coasted down to the bumper stops.',
    act('Drop the white signal flag so the trapped miners know it’s safe.',{'bh-clear':true,'bh-win':'guns'}),exit())
  if(id==='gunpit-box'||id==='gunpit-safe'){
    if(f['bh-flank'])return close('The ore trolley is rolling down the slope with rifles firing from both sides—someone still has to clear the claim jumpers.')
    return say('“Wave that rag and we’ll roll the empty ore car down the grade as cover. You take this flank and we’ll push right behind you.”',
      act('Give Marcus’s scouts the signal and storm the slope.',{'bh-flank':true},null,{alarm:'jumpers'}),exit('Hold them back for now.'))
  }
  return say(text(id==='jumper'?'“I get a private bunk and five percent off every head down there. Can you beat that offer?”':'“Talk to the boss—he’s the one with a private bunk.”',
    f['bh-reading']?'The foreman tries turning down the Geiger counter’s volume knob—it only chatters louder.':'His tongue is stained the same sickly uranium yellow as the dust on his pillow.'),
    f['bh-reading']&&act('Leave the screaming Geiger counter on his cot and open the water sluice for the miners below.',
      {'bh-win':'counter','bh-clear':true},null,{xp:58,note:'Terrified of the radiation reading, the claim jumpers retreat up the slope.'}),
    {label:'Take the shaft back by force.',fight:true},exit())
}
export const introduction=x=>!!(x.f['bh-clear']&&x.f['bh-split']&&x.f['bh-relieved']&&
  x.f['bh-delivered']&&!x.d['dry-shift']&&crewOpen(x))
function shaft(x,key,source,id){
  const {t,f,k,d,s,low}=x
  if(!f['bh-clear'])return close('The water pipe is pinched shut. Clear the claim jumpers up on the rail slope first.')
  if(id==='cisterns-rail'){
    if(f['bh-delivered'])return hoard(x,key,source,id)
    const send=(label,split)=>once('hills-camp',label,{'bh-delivered':true,'bh-split':split},
      null,done('hills',split?'split':'east',{xp:75}))
    return say(text('Marcus’s two scouts are under orders to haul the water tanker back east. They can make it on half a load, though the caravan will have to abandon its winter camp.',
      !d['dry-shift']?'The parched miner beside the rail is literally sucking moisture off the wet hoist rope.':'An empty stool sits beside the dry water gauge.'),
      send('Give half the water to the trapped miners. (Caravan loses its winter camp)',true),
      send('Send both scouts east with the full water tanker.',false),exit('Hold off for now.'))
  }
  if(!f['bh-split'])return close(f['bh-delivered']?'The last hoist sling just came back up empty—no water left on this line.':
    '“Talk to the scouts up by the rail about splitting that water load—we’ll take whatever they can spare.”')
  if(!f['bh-relieved']){
    if(d['dry-shift'])return close('The hoist stool has tipped over, and the second sling comes up empty.')
    if(id==='cisterns-fare')return close('“Takes two people to haul this line. Ask the miner at the hoist who’s taking the other sling.”')
    return say('“I can take the hoist sling to relieve the scout who shared his water—just strap me on the side of my good leg.”',
      act('Rig him into the double pulley block and send him up as relief.',{'bh-relieved':true},null,{note:'Both hoist ropes heave smoothly as the water pipe clears.'}),exit())
  }
  if(!introduction(x))return close('“Word of your dealings reached Broken Hills before you did. We’re not hiring on with a slaver.”')
  if(f['left-latch'])return close('Camp crew took back Latch’s harness, though nobody touched his filed tin cup.')
  if(f['latch-road'])return close('“You got a job you can do with a big gun. I got a small one needs doing. Fellow with a tune down in the tool room.”')
  if(key==='berth')return say(text('“Dipping rooms? Never kept a key for one. I tell them my rule. The littlest one has to be able to leave with his lunch.”',
    'Two bed spaces when he rides. One of the pack crates stays behind. He has his own harness. He can take a berth at camp.'),
    act(low?'You come.':'Make room in camp. Lose one crate.',{'latch-road':true,'promise-to-latch':'A tune by the mine gate.'},null,{note:'A little file on a string through a tin cup. He rounds off the sharp edges.'}),exit('Keep your share.'))
  return say('“Latch. You’ll remember. What’s got two mouths and no gate?” You hear a big man filing something. “I been here three days and I still don’t know.”',
    act('One of Marcus’s scouts? What will it cost me?',{'bh-met':true},'berth'),exit('Let him work.'))
}
function tools(x,key,src,id){
  const {t,f,d,low,s}=x
  if(!f['latch-road']||!introduction(x)||!aboard(s,'latch'))return close(id==='cup-man'?'“If you’re heading back out, tell the others you’ll return tomorrow—helps folks sleep easier.”':
    'That single rusted hinge pin is carrying the whole door beam’s weight. A heavy wrench would fit it.')
  if(f['paid-latch'])return close(f['bh-braced']?'They can get to the tool racks again—the hinge pins now sit safely on the other side of the doorframe.':
    'Only a farewell note scratched into the door sill. All the gear left is whatever they carried out.')
  if(!f['bh-gate-down'])return say('Latch’s pack sits on the tool keeper’s bunk—in the minute you looked away, he lifted the heavy iron door straight off its hinges while dust trickles off the sagging ceiling beam.',
    act('Shove the timber post under the sagging beam to brace the tool room. (1 day)',{'bh-braced':true,'bh-gate-down':true},'song',{minutes:DAY}),
    act('Shout for everyone to get clear—saves them, collapses the lower tool shelf. (1 day)',{'bh-cave':true,'bh-gate-down':true},'song',{minutes:DAY}))
  if(d['cup-man'])return close('Someone scratched two musical notes onto the doorframe, the second lower than the first—nothing else left.')
  return say('The tool keeper whistles two notes. “You did have a key.” The answer comes from the other side of the door. “The Master promised nobody’d be alone again. You have to have been very lonely to know what a good offer that was.”',
    act('Let the man finish. Make him listen.',{'paid-latch':'heard'}),
    act('He can walk away.',{'paid-latch':'walk'}),
    act('Have him guard the door from this side.',{'paid-latch':'guard'}))
}
export const shafts={
  'scrip-front':hoard,'hills-front-samples':hoard,'hills-water':hoard,'tailings-crew':hoard,
  'tailings-signal':hoard,'tailings-head-lever':hoard,'airline-line':hoard,'airline-fan':hoard,
  'cubby-paper':basement,'cubby-bed':basement,'cubby-draft':basement,'hook-horn':basement,'hook-wire':basement,
  'gunpit-box':slope,'gunpit-safe':slope,jumper:slope,pistoleer:slope,
  'cisterns-fare':shaft,'cisterns-open':shaft,'cisterns-rail':shaft,'dry-shift':shaft,
  'rest-gear':tools,'rest-frame':tools,'cup-man':tools
}
export function aquifer(x,c){
  const {f,d,t,s,v,e,r,api}=x
  if(c['bh-clear'])t.broken_hills_siege_broken=true
  if(c['bh-delivered']){
    t.broken_hills_split=f['bh-split']
    t.broken_hills_water=f['bh-split']?'shared':'east'
    t.winter_camp_lost=f['bh-split']
    announce(r,s.clockMin,t.winter_camp_lost?'Half a tanker. The caravan gives up its winter camp.':'The tanker leaves the shafts without stopping.')
  }
  if(c['bh-flank'])api.note('Ore car across the track. The scouts have the upper lane.')
  if(c['latch-road']){
    t.marchOrder=[...new Set([...(t.marchOrder||[]),'latch'])]
    t.latch_joined=true
    t.latch_harness=true
    t.pack_crate_lost=true
  }
  if(f['latch-road']&&!crewOpen(x))f['left-latch']='sale'
  if(c['paid-latch'])t.latch_response=c['paid-latch']
}
