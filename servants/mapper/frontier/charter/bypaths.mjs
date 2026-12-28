// Fourteen walks to the existing first street. Each must pass its own
// landing, even if the traveller has been through the town before. No
// permissions, discoveries or free travel arise from crossing a local exit.
import {posts} from './landings.mjs'
import {quarter,shade,bulb,desk,bulk} from './plans.mjs'
import {flat,low,narrow,look,light} from '../author.mjs'
import {west,east,north,south} from '../districts/street.mjs'

const tree={...narrow,foot:[36,19]}
const pin={...low,foot:[48,25]}
const ring={...flat,...light(.63,182)}
// Keep a heel's width on room corners at this street's hex origin.
// Instance offsets only. The shared prefab, pivot and sprite stay put.
function slide(b,id,x,y=0){
  const o=b.get(id)
  o.x+=x
  o.y+=y
}
const edge={west:[-6.83,12.4,2.89],east:[15.3,12.4,-.24],north:[4.4,1.7,-2.16],south:[4.4,21.5,.68]}
const inroad={north:'south',west:'east',south:'north',east:'west'}
const start={west:[-4.7,12.3],east:[13.4,12.2],north:[4.3,4.4],south:[4.3,18.8]}

// The lateral, near and far tracks continue through the same gates as
// the freight road. Two local deviations may even share the last turn.
function spur(root,reg,connect,site){
  const {lane,way}=quarter(root,reg,site,connect)
  return function(id,title,from,road,surface,profile={}){
    const b=lane(id,title,{w:2992,h:1760,main:12,cross:4,surface,...profile})
    b.m.vergeOf=posts[site]
    b.join=(name,desc,reply,change,into=inroad[from])=>{
      b.operate('step',name,desc,reply,change)
      b.finish(...start[from])
      const [out]=way(posts[site],road,id,edge[into],3)
      out.arrivalSide=from
    }
    return b
  }
}

export function bypaths(root,reg,connect){
  const kl=spur(root,reg,connect,'klamath')
  const a=kl('bristle','Klamath · Bark cut','north',[1.2,2,-1.76],'pasture',{via:'west'})
  a.wall('crib',-3,8,'u',['rail','rail','rail'])
  a.block('house','croft',8,11)
  a.story('house-bowl','Tanning liquor','Tannin rings inside this basin have eaten clean through the enamel.')
  a.furnish([
    ['bark','tree',8.4,6.23,tree,'Stripped tree','Half the bark has been stripped off—on every tree, it’s always the side facing town.'],
    ['dead','snag',9.4,7.3,tree],['sap','sapling',10.4,7.8,shade],['chip','split-wood',7.25,7.85,pin],
    ['step','windlass',1.68,9.81,desk],['cart','handcart',-.44,9.7,bulk],['hide','hide',.27,10.22,flat],
    ['tea','black-pot',6.6,14.35,pin],['f','camp-coals',6.37,14.66,ring],['p','juniper',1.35,17,shade]])
  a.join('Bark press','A sack of wet oak bark sits wedged between the press jaws.','There’s just enough tannin left to stain your hands as a brown trickle runs into the hide below.',['spill',22,13])
  const b=kl('trackbed','Klamath · The dragged log','south',south,'gravel',{via:'east',half:2})
  b.block('hut','bolt',-4,6)
  b.story('hut-pack','Trapper’s gear','Someone stuffed rags between the jaws of three traps—enough to pin a leg without taking it off.')
  b.wall('arms',9,12,'v',['safety-v',1,'safety-v'])
  b.furnish([
    ['log','torn-tree',6.34,15.3,bulk,'Drag mark','A long drag furrow cuts through the dirt, with boot tracks tramped along the uphill side.'],
    ['step','iron-hub',7.55,14.64,pin],['rope','iron-straps',7.25,14.97,flat],['seat','ash-chair',.22,11,low],
    ['root','grey-tree',1.7,15.1,tree],['brush','juniper',1.4,14.45,low],['root2','tree',9.7,9.54,tree],
    ['sled','cart',11.7,10.09,bulk],['ax','axle',12.69,10.46,pin]])
  b.lamp('pole',5.8,10.2)
  b.join('Tow ring','The iron ring is bolted to a stump with its teeth pointed downhill.','You wrap the slack around the ring, and for the first time the heavy log holds on its own.',['shavings',21,4])

  const den=spur(root,reg,connect,'den')
  const c=den('spine','The Den · Ash end','west',west,'ash',{spur:'south',avenue:2})
  c.wall('fire',-4,7,'u',['tin','scrap','tin','scrap'])
  c.wall('neck',8,7,'v',['rust','rust'])
  c.block('kitchen','mess',7,15)
  c.story('kitchen-board','Grooved board','A clean knife groove the width of a little finger runs down the board—every cut starts right in it.')
  c.furnish([
    ['step','stove-burn',1.47,9.11,flat],['heat','pot-stove',.37,8.85,bulb()],
    ['coal','coal',-2,8.9,pin,'Kiln ash','Three black coal stacks stand with gaps between them just wide enough to carry a stretcher.'],
    ['stack','coal',-3.51,8.37,low],['bricks','pallets',6.39,8.24,bulk],['work','sacks',6.08,9.8,desk],
    ['cab','burnt-frame',-1.85,15.3,bulk],['tyre','tyre',-.27,16.21,low]])
  c.join('Oven tiles','A curl of smoke squeezes between the oven tiles, and there’s a wire loop twisted into the top one.','You lift the tile and a pair of tongs snatches it out of your hands. “Don’t stop—keep passing ’em.”',['split-wood',2,-5])
  const d=den('steps','The Den · Going rate','south',south,'street',{spur:'south'})
  d.block('home','lodgings',9.3,6.1)
  slide(d,'home-bed',10,-5)
  d.wall('board',-3,9,'u',['boards','boards','shutter'])
  d.furnish([
    ['step','register',-.35,10.38,pin],['iron','handcart',-2.85,11,bulk],
    ['pad','book',.46,10.67,flat,'Register of hands','Every worker’s name gets one of three jobs: MINER, DRILLER, or OTHER.'],
    ['cases','three-cartons',7.49,14.9,bulk],['box','empty-box',6.86,15.73,low],
    ['sled','cart',-.19,14.35,bulk],['bill','yellow-board',.91,14.26,shade]])
  d.lamp('wick',.45,8.09)
  d.local('hand','Baggage boy','Loading','Jacket',1.69,11.6,'“Three caps for the first bag—and keep a hand on your second, or it’ll go up on somebody else’s cart.”')
  d.join('Baggage tally','The register has two keys: bags with owners, and bags without.','The first key rings a service bell; the second opens a drop chute, and something expensive clatters into a bin.',['case',31,10,{scale:.63}])

  const bh=spur(root,reg,connect,'hills')
  const e=bh('racks','Broken Hills · Mineral dust','east',[13,13.1,-.18],'ore',{half:2,spur:'north'})
  e.wall('rack',4.6,7.3,'u',['safety-u','safety-u','safety-u','safety-u'])
  e.block('sleep','bunkhouse',-3.17,14.17)
  slide(e,'sleep-bed',-15,-7)
  slide(e,'sleep-wardrobe',-5)
  e.furnish([
    ['step','sluice-tube',7.23,9.5,desk],['brush','green-reeds',6.94,10.17,flat],
    ['slag','loose-ironstone',5.25,9.1,pin],['bin','tip-wagon',10.22,9.09,bulk],
    ['rock','cone-rock',9.94,15.5,bulk],['bag','sacks',8.11,15.65,low],
    ['mask','hide',7.6,15.97,flat,'Face piece','It’s a respirator mask cut down from a much larger pattern, with a row of tiny holes punched around the mouth.']])
  e.lamp('pan',5.34,8.27,'oil-light')
  e.join('Boot wash','A perforated wash pipe aims straight at the loose ore.','One last spurt of cloudy water clears the grit—looks like somebody was panning gold teeth out of the boot wash.',['stones',41,14])
  const f=bh('towelling','Broken Hills · No soap','north',north,'gravel',{via:'east',avenue:2})
  f.block('plant','spring',7,6)
  f.story('plant-valve','Intake','Someone jammed a cleaning brush down the intake pipe as far as the string would reach.')
  f.wall('rear',-3,6.4,'u',['boards','boards'])
  f.wall('stall',.25,6.4,'v',['boards-end','boards-end'])
  f.furnish([
    ['stand','shower',-1.45,7.76,tree],['soap','bathtub',-.91,9.78,desk],
    ['towel','blanket',-1.99,10.1,flat,'Bath sheet','This towel is way too big for a normal man, and the ID number has been unpicked from the hem.'],
    ['step','foot-tap',2.4,10.27,pin],['pipe','pipes',3.44,10,flat],['tree','torn-tree',6.94,14.9,tree],
    ['salt','mounds',6.57,15.84,flat]])
  f.lamp('pass',2.47,7.84)
  f.join('Foot treadle','A rubber hose runs from the foot treadle up to a painted tin can.','The can tips over and drops a dry bar of soap neatly into your palm, where it crumbles to dust.',['shavings',3,13])

const reno=spur(root,reg,connect,'reno')
  const g=reno('redline','New Reno · Last bus','east',east,'ash',{half:2,spur:'north'})
  g.block('rear','bolt',-4,7)
  g.story('rear-fire','Cookpot','A thick, sweet skin has formed over the milk, with two drinking straws poked clean through it.')
  g.wall('rail',6,16.52,'u',['safety-u','safety-u','safety-u','safety-u'])
  g.furnish([
    ['bench','bench',7.36,10.01,bulk,'Bench','Broken glass litters the ground around the bench, though the middle seat has been swept clean enough to sit.'],
    ['step','callbox',9.86,9.96,tree],['bulb','drive-light',11.06,9.92,bulb(.97)],['sign','right-board',-.64,14.6,shade],
    ['bus','long-wreck',9.61,14.48,{...bulk,foot:[168,46]}],['rim','sunk-wheel',8.31,15.09,flat],['line','iron-straps',6.52,14.78,flat]])
  g.local('driver','Retired driver','Last run','Peasant',6.12,11.14,'“They run a private game after hours. I can tell you where the bus lets you off, just not when.”')
  g.join('Request stop','The return slot is jammed full of paper tickets.','Somewhere deep inside the bus wreck a chime rings, and the sleeping driver raises a hand without waking.',['receipt',20,12])
  const h=reno('empties','New Reno · The bottle road','west',west,'street',{spur:'south'})
  h.block('repair','winder',7,5)
  h.story('repair-snips','Bottle cutter','The red-handled cutter is for wine bottles; the blue one is for empties that pay a better deposit.')
  h.wall('shade',-3,9,'u',['shutter','shutter','boards'])
  h.furnish([
    ['step','press',.12,9.81,bulk],['shop','bottles',-.81,10.28,low],['lift','handcart',-3.41,10.39,desk],
    ['cash','curio',8.75,15.59,desk,'Clean glass','Someone melted broken bottle glass into little hearts and threaded them along a wire.'],
    ['cart','three-cartons',-.51,14.91,bulk],['post','square-lamp',9.66,15.64,bulb(.86)],['ash','camp-coals',8.48,16.06,ring]])
  h.local('buyer','Glass merchant','Seconds','Skirt',6.68,14.64,'“No deposit back on the blue bottles—I gotta pay somebody just to knock the round bottoms off.”')
  h.join('Foot press','A rack of empty bottles sits in the press cage beneath a piston studded with rubber caps.','The press slams corks into every neck—full or empty, every bottle gets the exact same label.',['bottles',19,13])

  const sad=spur(root,reg,connect,'depot')
  const i=sad('baseline','Sierra · Short range','east',east,'apron',{spur:'north',half:2})
  i.block('hood','guard',-4,7)
  i.wall('back',6,8,'u',['safety-u','safety-u',1,'safety-u','safety-u'])
  i.furnish([
    ['radar','tripod',6.94,9.22,tree],['step','gauge-post',9.29,9.86,pin],
    ['plate','round-slab',10.59,10.15,flat,'Circular plate','The target’s center ring is untouched; all the bullet dents cluster on the side facing the road.'],
    ['shelter','barrier-block',.45,15.2,bulk],['bench','barrier-block',3.1,15.18,bulk],
    ['rest','bottles',.7,14.5,flat],['green','blue-light',10.07,8.5,bulb(.82)]])
  i.join('Calibration clock','A damp field manual has been pasted right over the clock dial.','The dial hums and spins a half turn. The shed stays closed, and something hidden behind it just locked onto your range.',['bucket-lid',-24,10])
  const j=sad('levee','Sierra · Flash flood basin','south',south,'gravel',{via:'west'})
  j.wall('flume',6.75,8,'v',['rust','rust','rust','rust'])
  j.block('room','spring',-3.79,5.14)
  slide(j,'room-unit',-5)
  j.story('room-pipe','Rain gauge','This rain gauge measures water depth in companies of soldiers—and the old waterline ran past a whole battalion.')
  j.furnish([
    ['step','iron-grate',6.27,14.73,flat],['rack','filter-cap',8.62,14.28,bulk],
    ['sluice','sluice-tube',8.72,10.74,desk],['dam','pump-foot',8.7,8.48,bulk],
    ['grit','mounds',6.31,16.21,flat],['tree','snag',.69,14.87,tree],['root','drum',1.44,15.46,pin]])
  j.lamp('red',6.28,8.28,'oil-light')
  j.join('Leaf screen','Someone cut a corner out of the leaf screen, though the gap is packed solid with rotted leaves.','The leaves pull out in one damp plug, revealing a second intact screen underneath—no way through here.',['green-reeds',14,6])

  const coast=spur(root,reg,connect,'navarro')
  const k=coast('davit','Navarro · Dry beach','east',east,'gravel',{main:11,spur:'south'})
  k.block('hut','bolt',-4,15)
  k.story('hut-bed','Dry patch','The ends of the tarp were turned up and stitched tight, with the sides waterproofed in grease.')
  k.wall('buried',9,7.6,'u',['safety-u','safety-u'])
  k.furnish([
    ['mast','bent-mast',8.52,7.93,tree],['step','windlass',6.73,9.23,bulk],
    ['buoy','yellow-board',5.36,8.1,shade],['lines','hose',6.16,9.83,flat],['salt','mounds',10.31,8.44,flat],
    ['f','oil-light',.43,15.64,bulb()],['rack','pallets',8.95,15.4,bulk],['pots','empty-box',8.63,16.02,pin]])
  k.join('Rescue winch','A stencil of a little white boat on the metal pole points straight down into the sand.','The handle turns a notch and drags up two empty life belts, knotted together.',['rim',17,4])
  const l=coast('jetty','Navarro · Wind alley','north',north,'ash',{cross:5,avenue:2,via:'west'})
  l.wall('flag',.45,7,'v',['rust','rust','rust'])
  l.wall('flank',9,8,'v',['rust','rust','rust','rust'])
  l.furnish([
    ['wind','bent-mast',10.94,11.32,tree,'Signal mast','Every cleat on the signal mast holds a length of red string, each one blowing a different way in the gusts.'],
    ['step','camp-coals',2.62,10.41,ring],['night','bedroll',1.74,10,flat],['bar','lunch',2.78,9.19,pin],
    ['rack','sacks',7.56,9.71,desk],['rope','lumber',7.22,13.46,low],['arm','cantilever',9.09,17.12,bulk],
    ['pit','ground-crack',1.17,14.13,flat],['root','palm-stump',1.94,15.34,tree]])
  l.join('Ground fire','A loop of wire hangs right over the hot coals.','The heat loosens a tiny lead weight, and wind chimes shudder all the way down the alley.',['bucket-lid',-17,6])

  const snow=spur(root,reg,connect,'vault')
  const n=snow('chalk','Sierra · The white trail','north',north,'ore',{via:'east'})
  n.wall('rail',7,4.83,'v',['boards-end','boards-end','boards-end'])
  n.block('cot','bolt',-4,9)
  n.story('cot-fuel','White kindling','One end of every piece of kindling has been dipped in milk-white paint.')
  n.furnish([
    ['post','bent-lantern',5.83,8.46,bulb()],['step','gauge-post',2.49,6.55,tree],
    ['fir','juniper',.37,6.37,tree],['rock','rock',1.22,6.9,bulk],['tree','grey-tree',7.63,13.75,tree],
    ['fall','loose-ironstone',10.75,13.97,low],['wash','mounds',8.92,14.19,flat],
    ['bar','cobble-bank',9.37,9.44,desk],['yoke','rail-lip',1.43,15.72,bulk]])
  n.join('Measuring stick','Depth notches run up the sheltered side of the post, with a plumb bob frozen solid against the wood.','Your warm hand thaws the weight loose, and it settles at the top notch—just above the height of a truck.',['stones',4,10])
  const o=snow('long-drift','Sierra · The bad bend','east',[12.61,15.08,-.31],'ash',{main:13,half:2,spur:'north'})
  o.wall('wall',1,7.38,'u',['safety-u','safety-u',1,'safety-u'])
  o.furnish([
    ['step','road-cross',6.16,9.63,shade],['spring','bent-roadlamp',9.55,9.43,bulb()],
    ['tyres','tyre',2.17,10.49,pin],['split','long-wreck',-.64,9.44,bulk],
    ['cab','car-door',-.39,10.71,flat,'Crash door','A muddy boot print marks the inside of the door—the driver kicked it open from within to get at somebody.'],
    ['tree','snag',8.19,16.34,tree],['wide','rock',1.64,15.96,bulk],
    ['cold','campbed',9.54,16.38,desk],['wood','black-pot',10.39,16.14,pin]])
  o.join('Ice warning','It takes both hands to budge the bent sign post, and tire tracks scar the metal.','The sign springs back half a turn, hiding its ice warning from oncoming traffic.',['iron-straps',13,11])
}
