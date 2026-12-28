// II · The scout on the hoist gets his name after a share reaches
// the survivors and somebody takes the other sling. No gate encounter.
import {say,close,back,exit,choose as act,once,text,done,earn,DAY,threeDays} from './counter.mjs'
import {announce} from '../almanac.mjs'
import {aboard} from './march.mjs'
import {crewOpen} from './watch.mjs'

function hoard(x,key,src,id){
  const {f,k,s,skill}=x
  if(id==='scrip-front')return close('The receipts used to be for ore, then salt, then water. The last firm is buying the same water again.')
  if(id==='hills-front-samples')return say('A leather loop for the counter. They scratched LAST DAY on the side in six different hands.',
    !k['little-counter']&&once('rads','Lift the counter out of its jaws.',{'bh-meter':true},null,{issue:'little-counter'}),exit())
  if(id==='tailings-crew')return say('Mine rescue kit. A new belt of black rubber holds a whole wooden toolbox shut.',
    !f['bh-cave']&&f['bh-clear']&&!f['bh-kit']&&once('pit-kit','Take the shift gear.',{'bh-kit':true},null,{bag:{radX:1,shovel:1,tool:1}}),exit())
  if(!f['work-hills'])return say(text('They’ve hauled a tanker in here and put the pump on air. Someone below is paying for water by the breath.',
    'There are boots on the ladder. Hold your ear to it. Each man takes two steps and stops for a third.'),
    {label:x.low?'Go down. Three sleeps.':'Take on the lift and the water watch. Three days.',apply:earn('hills',threeDays,{'bh-air':true}),next:'listen'},
    exit('Just looking.'))
  if(f['bh-delivered'])return close(f['bh-split']?'Halfway down the tank, a dent. The water has stopped slapping against it.':
    'An empty chain rattles in the chute. There’s a trail of wet footprints going east.')
  if(f['bh-clear'])return close('The slope is clear. A man below asks for a small cup with no hole in it.')
  return close(text('A voice over the pipe. “We’re from Marcus’s outfit. There’s two of us. They stole a load off our pack rail. Now they’re selling it back to those folks down there.”',
    '“One to send the cage down at the works. Two to open the stair in the house. Break their wire before they fire it. Methane.”'))
}
function basement(x,key,src,id){
  const {f,t,k,s,low,skill}=x
  if(id==='cubby-paper')return say('Power of sale. The claimant bought the tank on a wager, then sold it to Sierra Escrow without the contents. The unpaid account is for water.',
    !k['ore-orders']&&once('pit-orders','Fold up the warehouse copy.',{'bh-papers':true},null,{issue:'ore-orders'}),exit())
  if(id==='cubby-bed')return say(f['bh-reading']?'Higher every time he puts a new lamp in.':
    'A fresh sheet on the cot every night. A little yellow on each one. The blanket is warm where he lies.',
    (k['little-counter']||s.bag.geigerCounter)&&!f['bh-reading']&&act('Put the counter on the foreman’s pillow.',{'bh-reading':true},null,
      {note:'Fast clicks. It doesn’t drop back when you take away the covers.'}),
    exit('Check the old assay shelves.'))
  if(f['bh-clear'])return close('The wet gallery is open. Air comes in through the far end.')
  if(id==='cubby-draft'){
    if(f['bh-vent'])return close('A little blue ribbon on the bars is standing out straight.')
    return say('The rag goes up when the big compressor is on. Through the grille the shaft is filling with gas.',
      act(low?'Air first.':'Open the vent and draw the methane uphill.',{'bh-vent':true},null,{note:'Air through. Now pull the caps by the lift.'}),exit())
  }
  if(id==='hook-horn')return close('“They’ll dig out the tool room first. Same number of caps either way. Come at them down the trolley line.”')
  if(!f['bh-vent'])return close('A match! It goes out before you hear it strike. Try the air return under the houses.')
  const turn=(label,how,extra)=>act(label,{'bh-clear':true,'bh-win':how},'clear',{xp:58,...extra})
  return say('With the gas out you can see the twin leads. One of them goes to the cartridges. Somebody has put a piece of clean tape around each of them.',
    skill('traps',31)&&turn('Pin the arming spring. [Traps]','spring'),
    s.bag.wrench&&turn('Hold the shoe with a wrench. Pull both.','shoe'),
    turn('Curl them around your hand. Take the snap. Lose 4 HP.','both',{harm:4}),exit())
}
function slope(x,key,src,id){
  const {f,d,t}=x
  if(f['bh-clear'])return close('A man down by the sluice is waving something white. The grade’s clear.')
  if(d.jumper&&d.pistoleer)return say('No one left on the tracks. The trolley has run down to the stops.',
    act('Drop the white flag for the tenants.',{'bh-clear':true,'bh-win':'guns'}),exit())
  if(id==='gunpit-box'||id==='gunpit-safe'){
    if(f['bh-flank'])return close('The trolley is down. One rifle firing on each side of it. Someone has to clear the claim.')
    return say('“When you wave that thing we’ll send the ore car down. You take this end. We’ll be right behind you.”',
      act('Give the scouts the signal. Take the slope by force.',{'bh-flank':true},null,{alarm:'jumpers'}),exit('Keep them back.'))
  }
  return say(text(id==='jumper'?'“I get a bed and five percent a head. Can you offer more?”':'“You’ll be wanting the man with a room of his own.”',
    f['bh-reading']?'The foreman turns the little dial down. It ticks faster.':'The man’s tongue is the same yellow as the dust on his blanket.'),
    f['bh-reading']&&act('Leave the counter on the bed. Open the sluice for the people below.',
      {'bh-win':'counter','bh-clear':true},null,{xp:58,note:'The claimants head back up the slope.'}),
    {label:'Make them give it back.',fight:true},exit())
}
export const introduction=x=>!!(x.f['bh-clear']&&x.f['bh-split']&&x.f['bh-relieved']&&
  x.f['bh-delivered']&&!x.d['dry-shift']&&crewOpen(x))
function shaft(x,key,source,id){
  const {t,f,k,d,s,low}=x
  if(!f['bh-clear'])return close('The tube is crushed. Try the inclined plane.')
  if(id==='cisterns-rail'){
    if(f['bh-delivered'])return hoard(x,key,source,id)
    const send=(label,split)=>once('hills-camp',label,{'bh-delivered':true,'bh-split':split},
      null,done('hills',split?'split':'east',{xp:75}))
    return say(text('The two scouts have an order to bring the water home. They’ll get there on half a load. The caravan won’t be able to keep its winter camp.',
      !d['dry-shift']?'The tenant is so thirsty he’s sucking the knot in the rope.':'One empty stool next to the water mark.'),
      send('Give half to the shafts. The scouts lose the camp.',true),
      send('Send both scouts east with the whole tank.',false),exit('Wait.'))
  }
  if(!f['bh-split'])return close(f['bh-delivered']?'The last sling has gone back up. Nothing in the line.':
    '“Would you ask them about the water? It’s their load. We’ll take what we can get.”')
  if(!f['bh-relieved']){
    if(d['dry-shift'])return close('The stool has fallen over. The second sling goes up empty.')
    if(id==='cisterns-fare')return close('“It takes two of us. Ask the fellow at the hoist who’s doing the carrying now.”')
    return say('“I could take a sling for the man who gave us his half. You’ll have to put me on the far side of my good foot.”',
      act('Fit him to the double block. Send him up as relief.',{'bh-relieved':true},null,{note:'Both ropes move. The pipe clears its throat.'}),exit())
  }
  if(!introduction(x))return close('“Word got here before you did. We’re not for sale.”')
  if(f['left-latch'])return close('The camp took back the harness. Nobody touched the cup.')
  if(f['latch-road'])return close('“You got a job you can do with a big gun. I got a small one needs doing. Fellow with a tune down in the tool room.”')
  if(key==='berth')return say(text('“Dipping rooms? Never kept a key for one. I tell them my rule. The littlest one has to be able to leave with his lunch.”',
    'Two bed spaces when he rides. One of the pack crates stays behind. He has his own harness. He can take a berth at camp.'),
    act(low?'You come.':'Make room in camp. Lose one crate.',{'latch-road':true,'promise-to-latch':'A tune by the mine gate.'},null,{note:'A little file on a string through a tin cup. He rounds off the sharp edges.'}),exit('Keep your share.'))
  return say('“Latch. You’ll remember. What’s got two mouths and no gate?” You hear a big man filing something. “I been here three days and I still don’t know.”',
    act('One of Marcus’s scouts? What will it cost me?',{'bh-met':true},'berth'),exit('Let him work.'))
}
function tools(x,key,src,id){
  const {t,f,d,low,s}=x
  if(!f['latch-road']||!introduction(x)||!aboard(s,'latch'))return close(id==='cup-man'?'“If you have to go, tell them you’ll be back tomorrow. They’ll sleep better.”':
    'That one pin is taking the whole weight of the lintel. A wrench will fit.')
  if(f['paid-latch'])return close(f['bh-braced']?'They can get to the racks again. The hinge pins are on the other side of the door.':
    'A note scratched in the sill. All the gear that’s left is what they carried up.')
  if(!f['bh-gate-down'])return say('His pack is on the tool man’s bunk. In the time since you turned away he’s got the door out of its frame. A ridge of dust creeps down the beam.',
    act('Push the post under the beam. Brace it. One day.',{'bh-braced':true,'bh-gate-down':true},'song',{minutes:DAY}),
    act('Shout for everyone to leave. Lose the lower tool shelf. One day.',{'bh-cave':true,'bh-gate-down':true},'song',{minutes:DAY}))
  if(d['cup-man'])return close('Someone was writing a tune down. Two notes, the second one lower. That’s all.')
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
