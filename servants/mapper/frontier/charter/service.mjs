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
    ['main','iron-grate',8.57,8.47,bin,'Dog door','A dog could have squeezed out before anyone took a saw to the frame.'],
    ['bar','steel-return',8.66,7.63,flat],['tag','can-stack',9.47,11.14,bin],
    ['perch','bench',1.05,11.68,bulk,'Slatted bench','A row of collars hung under the slats. The last hook is bent straight.'],
    ['light','bent-lantern',-1.24,9.56,bulb()]])
  k.work('The biggest hatch has two sets of file marks.',
    ['fit','Fit the piece below the hole.','A second saw cut, made from outside. The pieces fit together behind a set of neatly trimmed nails.',{minutes:3}],
    ['lift','Ease the shutter off the stops.','A brass ring is stuck between them. A name on the inside, worn too thin to read. The scratches lead out.',{xp:12},{skills:{repair:34}}],
    ['iron-straps',21,7])
  const x=shop(root,s,'armature','Sierra · Generator test','works',-1,[-1,5,12,8],'grate',top,foot)
  x.wall('face',6.02,5,'v',['rust','rust','rust'])
  x.furnish([
    ['dynamo','generator',7.74,7.53,motor,'Field winding','Oil stains where the running crew kept in step with the machine.'],
    ['load','motor',8.86,10.47,motor],['main','dial-panel',3.79,7.06,desk,'Ground test','Two test pins. A spring pulls the right one down.'],
    ['bin','reel',1.07,6.72,bin],['mat','mat',3.82,7.79,flat],['red','red-pilot-light',.58,10.46,bulb()]])
  x.work('The gauge is stuck all the way over. Both glass fuses are black.',
    ['pole','Pull the low handle. Stand well back.','The machine spins up with a noise like a man running downstairs. The motor spits copper.',{minutes:8}],
    ['short','Put a conducting strip across the idle side.','The gauge finds zero. A flash under the bench shows you a shelf with a test cell.',{minutes:11,bag:{smallCell:1}},{skills:{science:48}}],
    ['shavings',52,8])
  const b=shop(root,s,'buttons','Sierra · Service dress','suite',-2,[-3,5,14,8],'wrist',foot,top)
  b.wall('rail',4.03,8.96,'u',['safety-u','safety-u'])
  b.furnish([
    ['set','drawers',.73,6.23,bulk],['rack','hanger',7.14,6.13,shade],
    ['main','press',3.71,6.58,bulk,'Button press','There are five sizes of shank and a little tray of unfinished brass.'],
    ['counter','plank-table',1.35,10.53,desk,'Sewing station','A row of loose epaulettes runs from one end to the other.'],
    ['clip','blanket',1.44,10.68,lid],['shot','chair',.19,10.1,shade],['blue','glass-light',8.3,10.14,bulb()]])
  b.work('The dies look much better cared for than the uniforms.',
    ['coat','Try the smallest die.','A single, very fine infantry button. It catches at your cuff. There is a human tooth in the shank.',{minutes:3}],
    ['cuff','Put in a cartridge as a blank. Lose a 10mm round.','You learn the cost of a perfect circle. The press punches through to a maker’s mark on the bed.',{bag:{ammo:-1},xp:16},{bag:{ammo:1}}],
    ['bucket-lid',27,9,{scale:.52}],[3.17,9.92])
  const r=shop(root,s,'bands','Sierra · Instrument recovery','clean',-3,[-2,5,13,8],'sorting',left,right)
  r.wall('sink',-.71,8.83,'u',['sockets-u','sockets-u'])
  r.furnish([
    ['tray','steri-bin',.31,6.36,bin,'Linen recovery','The basket weighs more with the linen out. Thin lead plates line the bottom.'],
    ['main','exam-bench',6.21,7.26,bulk,'Instrument tray','A magnet swings above a slot sealed in rubber.'],
    ['side','prep-table',1.83,10.37,desk],['spare','worn-chair',4.57,10.84,shade],
    ['bed','clean-bunk',7.63,10.49,bulk],['line','plate-light',4.03,6.18,bulb()]])
  r.work('The dial counts in pieces of steel. There is one piece missing.',
    ['throw','Drop a loose pin in the slot.','The number goes up one. Below it, the name of the last patient flickers and goes out.',{minutes:4}],
    ['check','Turn the magnet over the swab basket.','It comes up with a pair of forceps, still closed. A green lamp comes on beside the recovery station.',{xp:19,minutes:12},{skills:{doctor:39}}],
    ['blue-light',38,-23,{scale:.65}])
  const c=shop(root,s,'oxygen','Sierra · Lung repair','works',-4,[-3,5,16,9],'triage',left,right)
  c.wall('seal',1.98,5,'v',['sockets','sockets','sockets'])
  c.wall('turn',6.31,10.2,'u',['sockets-u','sockets-u'])
  c.furnish([
    ['pair','bound-storage-tank',-.81,6.52,bar],['pump','reciprocating-pump',-.73,9.03,motor],
    ['main','flow-light',4.54,7.24,bulb(.9),'Respirator','A meter marked in chest sizes. A rubber tube with a bite mark in it.'],
    ['sline','red-column',6.13,6.62,shade],['bed','control-bed',8.73,7.11,bulk,'Negative pressure bed','A thick bead of wax round the collar. You could not close this by yourself.'],
    ['small','hose',4.09,7.91,flat],['seat','backless',1.53,11.43,shade]])
  c.work('Two bellows. One gets larger as you breathe out.',
    ['pad','Ease the loose pad around your neck.','The air is cold enough to hurt. A little blue returns to your lips.',{minutes:6,heal:2}],
    ['pull','Set the rhythm to your pulse before closing the valve.','The ache in your ribs eases. One last clean breath before the cylinders go flat.',{minutes:18,heal:10},{skills:{firstAid:45}}],
    ['hose',17,5])

  const w=shop(root,n,'highline','Navarro · Winch tower','works',1,[-1,5,12,9],'berm',north,foot)
  w.wall('front',-.42,9.47,'u',['safety-u','safety-u'])
  w.wall('back',6.87,9.47,'u',['safety-u','safety-u'])
  w.furnish([
    ['main','winder-wheel',4.78,7.37,bulk,'Line drum','There is a little brass pawl at each end, and a badge wire twisted tight around both.'],
    ['pair','windlass',.86,7.68,desk],['mast','bent-mast',8.46,7.38,shade,'Weather vane','Four little airplanes welded to the arms. The wind has blown the tails off them.'],
    ['seat','worn-chair',2.34,11.61,bin],['spot','red-pilot-light',7.51,11.26,bulb()]])
  w.work('Somebody has run the line all the way out to sea. It pulls when the water falls away.',
    ['pay','Pay out enough line for one wave.','The wire tears. The winch bangs twice. Something under the tower slams against the pilings.',{minutes:2}],
    ['haul','Take in the slack between two waves.','A length of good rope comes in over the rail. The far end is tied around a broken spar.',{minutes:7,bag:{rope:1}},{stats:{strength:7}}],
    ['hose',57,12])
  const v=shop(root,n,'shoes','Navarro · Ground crews','cellar',0,[-1,5,13,9],'hangar',top,foot)
  v.wall('paint',5.91,5,'v',['common-brick','common-brick','common-brick'])
  v.furnish([
    ['cart','tip-wagon',7.77,6.7,bar],['barrel','acetylene',.28,8.64,shade],['rag','hide',1.98,7.44,flat],
    ['main','jack',4.19,7.02,motor,'Tail jack','A machinist’s rule lies across the shoes. There’s a socket for a half-inch pin.'],
    ['shelf','shelf-u',9.92,9.65,desk,'Chocks','Only one each of the light and heavy grades. Somebody took all the ones for left wheels.'],
    ['lamp','square-lamp',7.54,10.91,bulb()],['block','axle',1.47,11.47,bar]])
  v.work('The jack holds a wheel in a patch of yellow light. Its tire is down to the cord.',
    ['read','Rub the numbers clean.','The hub has been replaced four times. On the fifth they stopped ordering parts and wrote in the size of the old one.',{minutes:4}],
    ['pump','Use a wrench to tap the pin free.','A bent spring drops out, still fighting to keep the shoe up. You learn something about taking a load off an axle.',{xp:12,minutes:5},{bag:{wrench:1}}],
    ['halfshaft',39,14,{scale:.71}])
  const t=shop(root,n,'float-test','Navarro · Rescue pool','clean',-1,[-2,5,13,8],'culvert',right,left)
  t.wall('divider',4.81,5,'v',['sockets','sockets','sockets'])
  t.furnish([
    ['g','standpipe',.42,6.38,shade],['main','pressure-dial-side',3.08,7.35,bulb(),'Inflation gauge','A strip of rotten rubber joins the two needles.'],
    ['spout','long-drain',6.96,10.93,flat],['level','bound-storage-tank',6.52,7.7,bar],
    ['rack','twin-beds-u',8.67,7.31,bulk,'Practice bunks','Steel weights on the pillows. Each sewn into a man’s jacket.'],
    ['light','glass-light',.16,10.82,bulb()],['back','can-stack',1.78,10.58,bin]])
  t.work('A tin raft is folded into a bag under the dial. It has six white handles.',
    ['tug','Pull a handle.','The handle comes away in your hand. The rest of the raft is still very carefully folded.',{minutes:1}],
    ['test','Cut the arming cord before trying the valve.','The pin comes out in your hand. There was a flare attached to it.',{minutes:6,bag:{flare:1}},{skills:{traps:36}}],
    ['iron-straps',-19,7])
  const g=shop(root,n,'weather','Navarro · Boat weather','works',-2,[-2,5,13,9],'roster',right,left)
  g.wall('mast',-.3,7.55,'u',['patch','tin'])
  g.furnish([
    ['lead','link-rack',.11,6.21,desk],['plot','dispatch-map-table',4.98,7.4,bulk,'Rain chart','An island of ink in a warm current. The ink is a boot print.'],
    ['ink','lunch',5.18,7.51,lid],['main','radio',3.34,10.53,desk,'Floating band','The aerial is a length of ordinary tackle threaded up through a pipe.'],
    ['dial','dial-panel-u',7.9,6.81,bar],['l','blue-light',8.45,10.82,bulb(.74)],['n','tripod',6.43,11.28,shade]])
  g.work('The little dial is tuned just high enough to miss a voice.',
    ['wind','Move the aerial by hand.','“Gale. Strong gale. Violent storm.” Between categories somebody takes a long, unhurried drink.',{minutes:2}],
    ['listen','Hold the carrier steady with the line from the mast.','The sharper it comes in the older the forecast gets. There’s a forecast for Sunday. No Monday.',{minutes:9,xp:15},{skills:{science:42}}],
    ['bent-lantern',42,4,{scale:.68}])
  const a=shop(root,n,'salt-galley','Navarro · Salt galley','cellar',-2,[-2,5,14,9],'rough-sleep',left,right)
  a.wall('line',3.17,10.24,'u',['boards','shutter'])
  a.furnish([
    ['main','tapped-barrel',-.11,6.76,bar,'Curing barrel','A dark stain on the stave runs down to a ring of salt.'],
    ['r','sacks',1.9,6.48,desk],['f','pot-stove',7.77,7.48,bulb(.84)],
    ['g','can-stack',6.96,7.32,bin,'Travel tins','The lids read STOW LAST. Three of them have been soldered back on.'],
    ['eat','lunch-u',4.67,7.82,desk],['wash','bathtub',1.45,11.15,bar],['scrub','lumber',6.58,11.68,flat]])
  a.work('The newer cask is still sweating. A note on the tap says BOIL TWICE.',
    ['clean','Boil a little brine for a wash. 20 min.','It stings a little. When it cools you can see the grit in the bottom of the pan.',{minutes:20,heal:4}],
    ['test','Test the top layer with a piece of hot iron.','Fine bubbles, no stink. Somebody’s been keeping this up through the winter. You pack a slice.',{minutes:6,bag:{meatJerky:1}},{skills:{outdoorsman:47}}],
    ['tray',28,12])
}
