// Laterals. One way in and the same way out, all on the cleared side of
// the encounter they belong to. No spare recorder, truce or spare key.
import {quarter,top,foot,left,right,bar,bulk,bulb,desk,shade} from './plans.mjs'
import {flat,low,talk,use} from '../author.mjs'
import {claim,end,leave,open,opt} from '../lines.mjs'
import {west,north} from '../districts/street.mjs'

const bin={...low,foot:[40,21]}
const lid={...flat,offset:[0,-30]}
const motor={...bulk,foot:[84,39]}

function shop(root,links,id,title,type,level,bounds,source,a,b){
  const h=links.hall(id,title,type,level,bounds)
  h.work=(label,first,second,change,start=[4.34,9.32])=>{
    const seq='reset-'+id
    const nodes={},when=[]
    const rows=[first,second].map(([key,words,display,effect,test])=>{
      nodes[key]=end(display)
      when.push(open({flags:{[seq]:key}},key))
      return opt(words,claim(seq,{...effect,set:{[seq]:key}}),key,test)
    })
    talk(root,seq,label,[...rows,leave()],nodes,when)
    h.get('main').action={verb:'Use ',dialogue:seq}
    const p=h.get('main')
    h.put('shown',change[0],p.x+change[1],p.y+change[2],{...flat,effectFlag:seq,...change[3]})
    h.finish(...start)
    links.way(source,a,id,b,2)
  }
  return h
}

export function service(root,reg,connect){
  const s=quarter(root,reg,'depot',connect),n=quarter(root,reg,'navarro',connect)
  // P10. The enlarged hatch is the one in road story 33. Any dog left
  // here went out a long time before the new arrival on the perimeter.
  const k=shop(root,s,'kennels','Sierra · Dog detail','cellar',-1,[-2,5,14,9],'striae',west,right)
  for(let j=0;j<3;j++){
    k.wall('wire-'+j,1.42+j*3.13,5.19,'v',['safety-v','safety-v'])
    k.on('bowl-'+j,'bucket-lid',.03+j*3.12,7.69,flat)
  }
  k.furnish([
    ['main','iron-grate',8.57,8.47,bin,'Dog door','A dog could easily have squeezed out before someone took a hacksaw to the iron frame.'],
    ['bar','steel-return',8.66,7.63,flat],['tag','can-stack',9.47,11.14,bin],
    ['perch','bench',1.05,11.68,bulk,'Slatted bench','A row of leather dog collars hangs under the slats; the last iron hook has been bent straight.'],
    ['light','bent-lantern',-1.24,9.56,bulb()]])
  k.work('The widest kennel hatch bears two distinct sets of file marks.',
    ['fit','Fit the cut bar back below the opening.','The second saw cut was made from outside—the cut bars line up right behind a row of neatly trimmed nails.',{minutes:3}],
    ['lift','Ease the jammed shutter off its stops.','A tarnished brass ring is wedged between the stops, its inside engraving worn too thin to read. Claw scratches lead straight out the hatch.',{xp:12},{skills:{repair:34}}],
    ['iron-straps',21,7])
  const x=shop(root,s,'armature','Sierra · Generator test','works',-1,[-1,5,12,8],'grate',top,foot)
  x.wall('face',6.02,5,'v',['rust','rust','rust'])
  x.furnish([
    ['dynamo','generator',7.74,7.53,motor,'Field winding','Dark oil stains mark the concrete where the maintenance crew paced beside the spinning generator.'],
    ['load','motor',8.86,10.47,motor],['main','dial-panel',3.79,7.06,desk,'Ground test','Two brass test pins wired to the panel; a taut spring pulls the right-hand pin down.'],
    ['bin','reel',1.07,6.72,bin],['mat','mat',3.82,7.79,flat],['red','red-pilot-light',.58,10.46,bulb()]])
  x.work('The voltage needle is pinned all the way to the right, and both glass fuses are scorched black.',
    ['pole','Pull the lower cutoff handle and stand well back.','The generator roars to life like a heavy crate tumbling downstairs, spitting sparks and shredded copper.',{minutes:8}],
    ['short','Bridge the idle terminals with a conducting strip.','The needle snaps back to zero. A blue spark under the bench reveals a hidden shelf holding a live energy cell.',{minutes:11,bag:{smallCell:1}},{skills:{science:48}}],
    ['shavings',52,8])
  const b=shop(root,s,'buttons','Sierra · Service dress','suite',-2,[-3,5,14,8],'wrist',foot,top)
  b.wall('rail',4.03,8.96,'u',['safety-u','safety-u'])
  b.furnish([
    ['set','drawers',.73,6.23,bulk],['rack','hanger',7.14,6.13,shade],
    ['main','press',3.71,6.58,bulk,'Button press','Five sizes of brass button shanks sit beside a sorting tray of unfinished blanks.'],
    ['counter','plank-table',1.35,10.53,desk,'Sewing station','A neat row of unstitched rank epaulettes stretches from one end of the plank table to the other.'],
    ['clip','blanket',1.44,10.68,lid],['shot','chair',.19,10.1,shade],['blue','glass-light',8.3,10.14,bulb()]])
  b.work('The brass button dies look far better maintained than the rotting uniforms.',
    ['coat','Stamp a blank with the smallest die.','Out pops a crisp infantry tunic button that snags on your cuff—and wedged inside the metal shank is a human tooth.',{minutes:3}],
    ['cuff','Feed a 10mm cartridge into the press as a blank. (Costs 1 round)','You learn the price of a perfect brass circle: the die punches straight through to an old factory maker’s mark on the press bed.',{bag:{ammo:-1},xp:16},{bag:{ammo:1}}],
    ['bucket-lid',27,9,{scale:.52}],[3.17,9.92])
  const r=shop(root,s,'bands','Sierra · Instrument recovery','clean',-3,[-2,5,13,8],'sorting',left,right)
  r.wall('sink',-.71,8.83,'u',['sockets-u','sockets-u'])
  r.furnish([
    ['tray','steri-bin',.31,6.36,bin,'Linen recovery','The laundry basket feels heavier empty than full—thin sheets of lead line the bottom.'],
    ['main','exam-bench',6.21,7.26,bulk,'Instrument tray','A heavy recovery magnet dangles over a rubber-sealed drop slot.'],
    ['side','prep-table',1.83,10.37,desk],['spare','worn-chair',4.57,10.84,shade],
    ['bed','clean-bunk',7.63,10.49,bulk],['line','plate-light',4.03,6.18,bulb()]])
  r.work('The counter dial tracks surgical steel by the piece, and it’s reading one instrument short.',
    ['throw','Drop a loose steel pin into the slot.','The counter ticks up by one. Directly beneath it, the last patient’s name flickers on the screen and goes dark.',{minutes:4}],
    ['check','Sweep the magnet across the surgical swab basket.','It drags up a pair of stainless forceps, still clamped shut. A green clearance lamp blinks on beside the recovery station.',{xp:19,minutes:12},{skills:{doctor:39}}],
    ['blue-light',38,-23,{scale:.65}])
  const c=shop(root,s,'oxygen','Sierra · Lung repair','works',-4,[-3,5,16,9],'triage',left,right)
  c.wall('seal',1.98,5,'v',['sockets','sockets','sockets'])
  c.wall('turn',6.31,10.2,'u',['sockets-u','sockets-u'])
  c.furnish([
    ['pair','bound-storage-tank',-.81,6.52,bar],['pump','reciprocating-pump',-.73,9.03,motor],
    ['main','flow-light',4.54,7.24,bulb(.9),'Respirator','An intake dial marked off in chest sizes, its rubber breathing tube scarred with deep teeth marks.'],
    ['sline','red-column',6.13,6.62,shade],['bed','control-bed',8.73,7.11,bulk,'Negative pressure bed','A thick bead of sealing wax rings the steel neck collar—nobody could have locked themselves inside alone.'],
    ['small','hose',4.09,7.91,flat],['seat','backless',1.53,11.43,shade]])
  c.work('Two heavy rubber bellows wheeze in sequence; one inflates every time you breathe out.',
    ['pad','Ease the loose collar pad around your neck.','The canned oxygen blasts in cold enough to sting, though a healthy warmth creeps back into your chest.',{minutes:6,heal:2}],
    ['pull','Match the valve rhythm to your pulse before closing it.','The tight ache in your ribs eases—one deep, clean lungful before the old pressure tanks hiss flat.',{minutes:18,heal:10},{skills:{firstAid:45}}],
    ['hose',17,5])

  const w=shop(root,n,'highline','Navarro · Winch tower','works',1,[-1,5,12,9],'berm',north,foot)
  w.wall('front',-.42,9.47,'u',['safety-u','safety-u'])
  w.wall('back',6.87,9.47,'u',['safety-u','safety-u'])
  w.furnish([
    ['main','winder-wheel',4.78,7.37,bulk,'Line drum','A brass ratchet pawl guards each end of the drum, lashed tight with a twisted badge wire.'],
    ['pair','windlass',.86,7.68,desk],['mast','bent-mast',8.46,7.38,shade,'Weather vane','Four tiny tin airplanes are welded to the vane arms; coastal gales have snapped every tail fin off.'],
    ['seat','worn-chair',2.34,11.61,bin],['spot','red-pilot-light',7.51,11.26,bulb()]])
  w.work('Someone ran the winch cable straight out over the surf—it groans taut every time a wave pulls back.',
    ['pay','Pay out enough slack for one wave.','The frayed cable snaps with two rifle-loud bangs as something heavy slams against the pilings below.',{minutes:2}],
    ['haul','Haul the slack in between swells.','You heave a solid length of dry rope over the rail, its far end knotted to a snapped wooden spar.',{minutes:7,bag:{rope:1}},{stats:{strength:7}}],
    ['hose',57,12])
  const v=shop(root,n,'shoes','Navarro · Ground crews','cellar',0,[-1,5,13,9],'hangar',top,foot)
  v.wall('paint',5.91,5,'v',['common-brick','common-brick','common-brick'])
  v.furnish([
    ['cart','tip-wagon',7.77,6.7,bar],['barrel','acetylene',.28,8.64,shade],['rag','hide',1.98,7.44,flat],
    ['main','jack',4.19,7.02,motor,'Tail jack','A steel machinist’s rule lies across the jack pads beside an empty socket for a half-inch locking pin.'],
    ['shelf','shelf-u',9.92,9.65,desk,'Chocks','Only one light chock and one heavy chock left—somebody walked off with every chock for left wheels.'],
    ['lamp','square-lamp',7.54,10.91,bulb()],['block','axle',1.47,11.47,bar]])
  v.work('The hydraulic jack props up an aircraft wheel under a yellow work lamp, its rubber tire worn right down to the cord.',
    ['read','Scrub the grease off the wheel hub numbers.','The hub’s been swapped four times; on the fifth repair, the crew gave up ordering parts and just chalked in the old size.',{minutes:4}],
    ['pump','Tap the seized locking pin free with a wrench.','A bent coil spring pops clear, still fighting the load. You pick up a neat trick for taking weight off a jammed axle.',{xp:12,minutes:5},{bag:{wrench:1}}],
    ['halfshaft',39,14,{scale:.71}])
  const t=shop(root,n,'float-test','Navarro · Rescue pool','clean',-1,[-2,5,13,8],'culvert',right,left)
  t.wall('divider',4.81,5,'v',['sockets','sockets','sockets'])
  t.furnish([
    ['g','standpipe',.42,6.38,shade],['main','pressure-dial-side',3.08,7.35,bulb(),'Inflation gauge','A crumbling strip of dry-rotted rubber connects the two pressure needles.'],
    ['spout','long-drain',6.96,10.93,flat],['level','bound-storage-tank',6.52,7.7,bar],
    ['rack','twin-beds-u',8.67,7.31,bulk,'Practice bunks','Heavy steel weights sit on the pillows, each one sewn neatly inside a serviceman’s jacket.'],
    ['light','glass-light',.16,10.82,bulb()],['back','can-stack',1.78,10.58,bin]])
  t.work('An emergency raft lies tightly folded in a canvas pack under the dial, ringed with six white pull-handles.',
    ['tug','Yank one of the white pull-handles.','The stitched handle rips clean off in your fist while the rest of the raft stays stubbornly folded.',{minutes:1}],
    ['test','Cut the arming cord before touching the inflation valve.','The safety pin slips cleanly into your palm—along with a live signal flare wired to it.',{minutes:6,bag:{flare:1}},{skills:{traps:36}}],
    ['iron-straps',-19,7])
  const g=shop(root,n,'weather','Navarro · Boat weather','works',-2,[-2,5,13,9],'roster',right,left)
  g.wall('mast',-.3,7.55,'u',['patch','tin'])
  g.furnish([
    ['lead','link-rack',.11,6.21,desk],['plot','dispatch-map-table',4.98,7.4,bulk,'Rain chart','A dark smudge of ink stains the warm-current chart—shaped unmistakably like a muddy boot print.'],
    ['ink','lunch',5.18,7.51,lid],['main','radio',3.34,10.53,desk,'Floating band','The radio aerial is just a length of ordinary fishing line threaded up through a copper pipe.'],
    ['dial','dial-panel-u',7.9,6.81,bar],['l','blue-light',8.45,10.82,bulb(.74)],['n','tripod',6.43,11.28,shade]])
  g.work('The frequency dial is tuned just a hair off a clear human voice.',
    ['wind','Adjust the aerial wire by hand.','“Gale. Strong gale. Violent storm.” Between each weather warning, the recorded announcer pauses to take a long, unhurried drink.',{minutes:2}],
    ['listen','Stabilize the carrier signal using the mast line.','The sharper the broadcast comes in, the older the date gets—a clear forecast for Sunday, and nothing at all for Monday.',{minutes:9,xp:15},{skills:{science:42}}],
    ['bent-lantern',42,4,{scale:.68}])
  const a=shop(root,n,'salt-galley','Navarro · Salt galley','cellar',-2,[-2,5,14,9],'rough-sleep',left,right)
  a.wall('line',3.17,10.24,'u',['boards','shutter'])
  a.furnish([
    ['main','tapped-barrel',-.11,6.76,bar,'Curing barrel','A dark brine stain runs down the wooden stave to a crusted ring of white salt.'],
    ['r','sacks',1.9,6.48,desk],['f','pot-stove',7.77,7.48,bulb(.84)],
    ['g','can-stack',6.96,7.32,bin,'Travel tins','The tin lids are stamped STOW LAST; three of them have been crudely soldered shut a second time.'],
    ['eat','lunch-u',4.67,7.82,desk],['wash','bathtub',1.45,11.15,bar],['scrub','lumber',6.58,11.68,flat]])
  a.work('The newer brine cask is still sweating cold salt. A grease-pencil note on the tap reads BOIL TWICE.',
    ['clean','Boil a pan of brine to clean your cuts. (20 min)','It stings like fire, and once the pan cools you can see the grey grit settled on the bottom.',{minutes:20,heal:4}],
    ['test','Test the cured meat with a hot iron.','Clean sizzle, no rot—somebody kept tending this brine barrel right through the winter. You pack a strip of jerky.',{minutes:6,bag:{meatJerky:1}},{skills:{outdoorsman:47}}],
    ['tray',28,12])
}
