// II · The upper trail. The stock path runs past the Buckner baths, away
// from the pelt grade. Two independent ways down, one shared load.
import {north,south,east,west} from '../districts/street.mjs'
import {yes,no,low,flat,light,weapon} from '../author.mjs'
import {quarter,bulk,bulb,desk,upright,bar,shade,foot,top,left,right} from './plans.mjs'
import {job,pocket} from './counter.mjs'

export function maize(root,reg,connect){
  pocket(root,{'handy-key':'Custodian Mr. Handy’s winding key','black-maize':'Corn kernels · charred at the root'})
  job(root,'klamath','Dry weight','Two trappers vanished down the caves, and two buyers are already circling their haul.',[
    ['Find the trappers who followed the black corn roots—the stock path heads north.',yes('k-enter')],
    ['Save the grain before the magazine goes up: lower the auger, then post guards.',yes('k-safe'),yes('k-enter')],
    ['Check the rescue rope by the magazine door before lighting any fuse.',yes('k-over'),yes('k-enter')]
  ],{burned:'Black soot coats the cavern ceiling—the seed grain went up in smoke with the relay.',
    cold:'The magazine relay is dead and a truck waits under the chute, though two trapper pegs stay empty.',
    home:'Both trappers and the grain made it out, and the hidden cache still waits under the bath water.'})
  const {lane,hall,way,amend}=quarter(root,reg,'klamath',connect)
  const k=amend('klamath')
  k.task('buck','Black roots','A dirty corn cob pokes out of the hide from the wrong side, its roots blackened.','Turn it over')
  k.talk('peltry','Pelt buyer','Tannery','Leather',1.17,10.78,
    'Two columns of figures fill his little book, and only the right-hand side is in dollars.')
  k.task('shelter-pack','Two empty pegs','Two pairs of wool socks hang on the pegs, though both pairs of boots are missing.','Look')
  const t=lane('flats','Klamath · The trap lines',{surface:'pasture',main:12,cross:5,spur:'north'})
  t.block('shed','cure',-4,5)
  t.block('room','lodge',8,6)
  t.block('cottage','croft',-2,16)
  t.task('shed-split','Pelt gage','Blank lines sit open at the back of the pelt book for quiet changes to the account.','Read')
  t.wall('trail',5.94,15.14,'u',['round-rail','round-rail',1,'round-rail','round-rail'])
  t.furnish([['poles','tree',8.8,16.4,upright],['mark','stained-hide',7.6,17,flat],['dead','torn-tree',.31,11.81,upright],
    ['gear','windlass',2.2,9.9,desk,'Skinning hook','Fresh oil coats the winch screw, and only two sets of tracks head up the slope.'],
    ['sleigh','handcart',5.98,16.28,bulk],['pack','slat-case',4.17,15.5,low]])
  t.local('outfitter','Trapper','Footgear','Jacket',1.77,11.35,
    '“One pair of boots per hide—half that if the critter was already dead when you caught it.”',
    [65,47,{rubberBoots:2,rope:1,healingPowder:2,meatJerky:2}])
  t.talk('lookout','Night watch','Trap line','Vest',6.54,9.08,
    'Three oil lamps hang off her pack, two of them blackened above the vents.',{...weapon('huntingRifle',1,8,52)})
  t.story('cottage-spade','Lure box','A small pouch of peppermint lure carries a warning to keep it away from kids.')
  t.finish()
  way('klamath',west,'flats',east,5)
  const row=lane('pegs','Klamath · Lodgers’ Row',{surface:'street',main:13,cross:2,via:'west'})
  row.block('house','casal',-4,6)
  row.block('bunks','lodgings',8,5)
  row.block('steam','mender',7,16)
  row.furnish([['clothes','hanger',1.47,9.18,shade],['bath','bathtub',6.41,14.29,bulk],
    ['pipe','long-drain',5.31,14.08,flat],['tap','hand-valve',4.36,13.66,bulb(),'Pressure cock','The last couple of rubber washers in town sit on this valve, smelling faintly of corn mash.','Open'],
    ['stool','wooden-stool',7.11,13.31,low],['saddle','hitch',3.12,8.95,bar],['fire','pot-stove',2.41,16.06,bulb()]])
  row.local('rent','Lodger','Lantern filler','Skirt',7.89,11.24,
    '“Four bucks for a bed and five for a bath—at least I get the bath to myself.”')
  row.finish(3.1,12.4)
  way('klamath',east,'pegs',west,3)
  const bath=hall('bath','Klamath · Dry steam','suite',0)
  bath.wall('stall',4,5,'v',['boards-end','boards-end'])
  bath.furnish([['soak','bathtub',6.14,6.65,bulk],['cheap','basin',3,7.03,desk],
    ['bench','field-bed',8.06,10.81,bar],['fire','pot-stove',8.59,6.27,bulb(.9)],['rag','hanger',.52,10.28,shade],
    ['gear','bucket-lid',1.21,6.38,low,'Patcher’s bucket','A spare drive belt sits coiled inside from the last steam-pipe patch.','Search'],
    ['boots','empty-box',6.12,10.73,desk,'Clogs','Someone stapled two thick chunks of tire rubber straight onto a bath towel.','Feel underneath']])
  bath.talk('k-owner','Bath keeper','Buckner house','Skirt',2.24,8.33,
    'Two Dunton hides hang draped on the wrong side of the privacy curtain.')
  bath.finish()
  way('pegs',[5.57,15.07,.5],'bath',foot)
  const p=lane('stooks','Klamath · Wash pasture',{surface:'pasture',main:11,cross:3,spur:'south'})
  p.block('calve','byre',7,5)
  p.block('grain','seed',-4,15)
  p.wall('pens',6.43,15.14,'u',['round-rail','round-rail',1.2,'round-rail','round-rail','round-rail'])
  p.wall('stalls',13.43,15.14,'v',['split-corral','split-corral'])
  p.furnish([['brand','team-ox',9.71,17.04,{foot:[89,41]}],['field','sacks',6.21,7.29,desk],
    ['water','iron-well',4.01,9.4,desk,'Cold pump','Stagnant green water pools around the pump—not a blade of grass grows where the drain spills out.','Draw'],
    ['trough','ceramic-sinks',7.5,16.8,low],['furrow','tip-wagon',.54,13.19,bar],
    ['lid','square-hatch',-1,9.97,flat,'Stock chute','A hidden cattle chute ducks under the rail, its chain secured by two padlocks.','Test']])
  for(let i=0;i<10;i++)p.on('stalk-'+i,i===6?'crop-ears':'thin-sweetcorn',-3.4+i%5,6.52+1.31*Math.floor(i/5),low)
  p.talk('k-stock','Drover','Dunton pasture','Peasant',5.12,13.47,'He leans on two branding irons—one of them filed smooth.')
  p.task('grain-sieve','The sowing pans','Two grain sieves sit side by side—one with square holes, one round, each built for a different crop.','Sort')
  p.finish(3.7,11.4)
  way('klamath',north,'stooks',south,6)
  way('pegs',north,'stooks',east,5)
  const bluff=lane('wart','Toxic Caves · Black seep',{surface:'ore',main:14,cross:5,spur:'south',via:'west'})
  bluff.block('hollow','bolt',-4,5)
  bluff.block('shed','spring',8,16)
  bluff.furnish([['jaw','long-basalt-ledge',6.2,5.82],['slump','mine-rubble-fan',8.3,7.42,bulk],
    ['tooth','rock',3.15,5.07,bar],['throat','iron-grate',5,8.77,low,'Black seep','A warm chemical updraft rises through the grate, carrying the faint chime of a lift bell below.','Listen'],
    ['hose','long-drain',5.24,9.24,flat],['plate','gauge-post',2.75,9.1,bulb(),'Custodial service','The dial shows a painted cartoon man in a bowler hat, sweating bullets.','Turn'],
    ['line','stained-hide',2.32,12.7,flat],['dolly','handcart',9.83,13.09,bar],['stump','torn-tree',.31,15.91,upright]])
  bluff.story('hollow-bed','Linoleum pillow','The blanket is tucked tight around the linoleum pillow to keep cave bugs out.')
  bluff.finish(3.65,12)
  way('flats',north,'wart',west,14)
  way('stooks',west,'wart',south,9)
  const deep=hall('slough','Toxic Caves · Scalding house','adit',-1)
  deep.wall('lip',2.84,5,'v',['timberless-seam'])
  deep.wall('cut',6.7,10.76,'v',['timberless-seam'])
  deep.furnish([['lamp','blue-light',3.72,6.61,bulb()],['pool','oil',4.22,8.87,flat],['flood','long-drain',5.41,8.91,flat],
    ['hand','small-screen',1.17,7.38,bulb(),'Handy · Custodian','A little robotic hand pokes through a rubber flap, taped up with rags like a prizefighter.','Call'],
    ['bridge','iron-grate',4.84,10.67,low,'Acid sluice','Deep claw gouges scar the grate—and one gleaming gold scale still clings to something moving down in the sludge.','Cross'],
    ['rock','rock',8.43,6.46,bulk],['pit','mine-rubble-fan',7.64,7.11,desk],['stick','dry-plant',2.56,10.12,low]])
  deep.finish()
  way('wart',[4.96,7.79,-2.12],'slough',foot,7)
  const drill=hall('auger','Toxic Caves · Spring maize','adit',-2,[-2,5,14,9])
  drill.wall('mouth',-.13,10.79,'u',['rivets'])
  drill.furnish([['screw','winder-wheel',1.02,6.94,bulk,'Auger','The grain chute climbs straight up to a roadside hopper, its bottom bearing jammed full of corn.','Lower'],
    ['spring','sacks',7.18,7.24,bar],['bulk','pallets',7.56,6.48,desk],['ears','crop-ears',7.12,8.86,low],
    ['watch','callbox',3,6.22,bulb(),'Day watch','A long intercom wire runs past a pinned list of locals who sleep with loaded guns.','Ring'],
    ['wall','iron-well',8.12,11.22,desk],['salt','empty-box',.53,12.07,desk]])
  drill.talk('k-cold','Trapper','Lower spring','Leather',5.99,8.3,'He’s using half a pair of bootlaces as a belt.',{when:yes('k-trapped')})
  drill.talk('k-warm','Trapper','Lower spring','Jacket',5.09,7.63,'Two knotted half-laces tie his left boot shut.',{when:yes('k-trapped')})
  drill.finish(4.2,10)
  way('slough',right,'auger',left,4,{require:[yes('k-enter'),'Something dangerous is moving in the scalding water.']})
  way('stooks',[-1.1,9.47,-2.75],'auger',top,4,{require:[yes('k-back'),'The stock chute hatch is padlocked shut.']})
  const arms=hall('fume','Toxic Caves · Magazine','works',-2)
  arms.wall('barrier',4.76,5,'v',['safety-v','safety-v'])
  arms.furnish([['lock','iron-grate',1.48,7.12,desk,'Fume damper','The damper’s release wire splits into a second strand leading straight toward the lift.','Test'],
    ['rack','racks',8.42,6.71,bulk],['charge','lever',7.46,8.03,bulb(),'Magazine relay','The blasting primer cap is wired directly to the fume damper, its warning label already scorched once.','Arm'],
    ['rope','windlass',1.2,11.21,desk,'Rescue rope','Two rescue slings hang from the windlass—hauling them through jams the damper wide open.','Pull'],
    ['cart','empty-box',8.07,10.36,low],['case','green-locker',6.62,10.5,bar]])
  arms.finish()
  way('auger',right,'fume',left)
}
